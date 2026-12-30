const socketIo = require('socket.io');
const jwt = require('jsonwebtoken');
const userModel = require('./models/user.model');
const captainModel = require('./models/captain.model');
const rideModel = require('./models/ride.model');
const blackListTokenModel = require('./models/blackListToken.model');
const { getAllowedOrigins } = require('./middlewares/security.middleware');
const { haversineDistanceKm } = require('./services/maps.service');

let io;

const DEFAULT_LOCATION_FRESH_MS = 2 * 60 * 1000;
const AVG_SPEED_KMH = {
    bike: 26,
    motorcycle: 26,
    auto: 22,
    car: 25,
};
const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

// In-memory GPS freshness tracking (zero DB schema changes required)
const captainLocationTimestamps = new Map();
const captainSocketToId = new Map();
const captainIdToSocketId = new Map();

function markCaptainFresh(captainId, timestamp = Date.now()) {
    if (!captainId) return;
    captainLocationTimestamps.set(String(captainId), timestamp);
}

function isCaptainFresh(captainId, maxAgeMs = DEFAULT_LOCATION_FRESH_MS) {
    const lastSeen = captainLocationTimestamps.get(String(captainId));
    if (!lastSeen) return false;
    return Date.now() - lastSeen <= maxAgeMs;
}

function getFreshCaptainIds(maxAgeMs = DEFAULT_LOCATION_FRESH_MS) {
    if (!io) return null;
    const now = Date.now();
    const freshIds = [];
    for (const [captainId, lastSeen] of captainLocationTimestamps.entries()) {
        if (now - lastSeen <= maxAgeMs) {
            freshIds.push(captainId);
        } else {
            captainLocationTimestamps.delete(captainId);
        }
    }
    return freshIds;
}

function estimatePickupEta(fromCoords, toCoords, vehicleType) {
    if (
        !fromCoords ||
        !toCoords ||
        typeof fromCoords.lat !== 'number' ||
        typeof fromCoords.lng !== 'number' ||
        typeof toCoords.lat !== 'number' ||
        typeof toCoords.lng !== 'number'
    ) {
        return { distanceKm: null, etaMinutes: null };
    }

    const distanceKm = Number(
        haversineDistanceKm(fromCoords.lat, fromCoords.lng, toCoords.lat, toCoords.lng).toFixed(2)
    );
    const speedKmh = AVG_SPEED_KMH[vehicleType] || AVG_SPEED_KMH.car;
    const etaMinutes = distanceKm <= 0.05 ? 1 : Math.max(1, Math.round((distanceKm / speedKmh) * 60));

    return { distanceKm, etaMinutes };
}

function isValidCoordinatePair(location) {
    if (!location || typeof location !== 'object') return false;
    const { lat, lng } = location;
    return (
        typeof lat === 'number' &&
        typeof lng === 'number' &&
        Number.isFinite(lat) &&
        Number.isFinite(lng) &&
        lat >= -90 &&
        lat <= 90 &&
        lng >= -180 &&
        lng <= 180
    );
}

async function verifySocketToken(token) {
    if (typeof token !== 'string' || !token.trim()) return null;
    const cleanToken = token.startsWith('Bearer ') ? token.slice(7).trim() : token.trim();
    if (!cleanToken) return null;

    const isBlacklisted = await blackListTokenModel.findOne({ token: cleanToken }).lean();
    if (isBlacklisted) return null;

    try {
        return jwt.verify(cleanToken, process.env.JWT_SECRET);
    } catch (_err) {
        return null;
    }
}

function initializeSocket(server) {
    const allowedOrigins = getAllowedOrigins();

    io = socketIo(server, {
        cors: {
            origin: allowedOrigins,
            methods: ['GET', 'POST'],
            credentials: true,
        },
    });

    io.on('connection', (socket) => {
        socket.on('join', async (data = {}) => {
            try {
                const { userId, userType, token } = data;
                if (!userId || !['user', 'captain'].includes(userType)) {
                    return socket.emit('error', { message: 'Invalid join payload' });
                }

                const rawToken = token || socket.handshake.auth?.token;
                const decoded = await verifySocketToken(rawToken);
                if (!decoded || String(decoded._id) !== String(userId)) {
                    return socket.emit('error', { message: 'Unauthorized socket join' });
                }
                if (decoded.role && decoded.role !== userType) {
                    return socket.emit('error', { message: 'Forbidden socket role' });
                }

                if (userType === 'user') {
                    await userModel.findByIdAndUpdate(userId, { socketId: socket.id });
                } else {
                    const updatedCaptain = await captainModel.findByIdAndUpdate(
                        userId,
                        { socketId: socket.id },
                        { new: true }
                    ).select('location').lean();

                    captainSocketToId.set(socket.id, String(userId));
                    captainIdToSocketId.set(String(userId), socket.id);
                    if (
                        typeof updatedCaptain?.location?.lat === 'number' &&
                        typeof updatedCaptain?.location?.lng === 'number'
                    ) {
                        markCaptainFresh(userId);
                    }
                }

                socket.data.userId = String(userId);
                socket.data.userType = userType;
            } catch (_err) {
                socket.emit('error', { message: 'Unable to join realtime channel' });
            }
        });

        socket.on('update-location-captain', async (data = {}) => {
            try {
                const { userId, location, token } = data;
                if (!isValidCoordinatePair(location)) {
                    return socket.emit('error', { message: 'Invalid location data' });
                }

                const rawToken = token || socket.handshake.auth?.token;
                const decoded = await verifySocketToken(rawToken);
                const authenticatedId = socket.data.userType === 'captain' ? socket.data.userId : null;
                const verifiedId = decoded && (!decoded.role || decoded.role === 'captain')
                    ? String(decoded._id)
                    : authenticatedId;

                if (!verifiedId || (userId && String(userId) !== verifiedId)) {
                    return socket.emit('error', { message: 'Unauthorized location update' });
                }

                await captainModel.findByIdAndUpdate(verifiedId, {
                    location: {
                        lat: location.lat,
                        lng: location.lng,
                    },
                });
                markCaptainFresh(verifiedId);
                captainSocketToId.set(socket.id, verifiedId);
                captainIdToSocketId.set(verifiedId, socket.id);

                const activeRide = await rideModel.findOne({
                    captain: verifiedId,
                    status: { $in: ['accepted', 'ongoing'] },
                }).populate('user', 'socketId').lean();

                if (activeRide?.user?.socketId) {
                    const targetCoords = activeRide.status === 'ongoing'
                        ? activeRide.destinationCoords
                        : activeRide.pickupCoords;
                    const { distanceKm, etaMinutes } = estimatePickupEta(
                        location,
                        targetCoords,
                        activeRide.vehicleType
                    );

                    const payload = {
                        rideId: activeRide._id,
                        location: { lat: location.lat, lng: location.lng },
                        etaMinutes,
                        distanceToTargetKm: distanceKm,
                    };
                    if (activeRide.status === 'accepted') {
                        payload.distanceToPickupKm = distanceKm;
                    }

                    io.to(activeRide.user.socketId).emit('captain-location-updated', payload);
                }
            } catch (_err) {
                socket.emit('error', { message: 'Unable to update location' });
            }
        });

        // Transient in-ride quick chat (no database persistence)
        socket.on('ride-message', async (data = {}) => {
            try {
                const { rideId, text, token } = data;
                if (typeof rideId !== 'string' || !OBJECT_ID_REGEX.test(rideId)) {
                    return socket.emit('error', { message: 'Invalid ride id for chat' });
                }

                const cleanText = typeof text === 'string' ? text.trim() : '';
                if (!cleanText || cleanText.length > 240) {
                    return socket.emit('error', { message: 'Message must be 1 to 240 characters' });
                }

                const rawToken = token || socket.handshake.auth?.token;
                const decoded = await verifySocketToken(rawToken);
                const senderId = socket.data.userId || (decoded ? String(decoded._id) : null);
                const senderRole = socket.data.userType || decoded?.role || null;

                if (!senderId || !['user', 'captain'].includes(senderRole)) {
                    return socket.emit('error', { message: 'Unauthorized chat message' });
                }

                const ride = await rideModel.findById(rideId)
                    .populate('user', 'socketId fullname')
                    .populate('captain', 'socketId fullname')
                    .lean();

                if (!ride || !['accepted', 'ongoing'].includes(ride.status)) {
                    return socket.emit('error', { message: 'Chat is only available during an active ride' });
                }

                const isAuthorized = senderRole === 'user'
                    ? String(ride.user?._id) === senderId
                    : String(ride.captain?._id) === senderId;

                if (!isAuthorized) {
                    return socket.emit('error', { message: 'Forbidden chat message' });
                }

                const senderProfile = senderRole === 'user' ? ride.user : ride.captain;
                const recipientSocketId = senderRole === 'user'
                    ? ride.captain?.socketId
                    : ride.user?.socketId;

                const senderName = [senderProfile?.fullname?.firstname, senderProfile?.fullname?.lastname]
                    .filter(Boolean)
                    .join(' ') || (senderRole === 'user' ? 'Rider' : 'Captain');

                const messagePayload = {
                    rideId: String(ride._id),
                    senderRole,
                    senderName,
                    text: cleanText,
                    sentAt: new Date().toISOString(),
                };

                if (recipientSocketId) {
                    io.to(recipientSocketId).emit('ride-message', messagePayload);
                }
                socket.emit('ride-message', messagePayload);
            } catch (_err) {
                socket.emit('error', { message: 'Unable to send message' });
            }
        });

        socket.on('disconnect', async () => {
            try {
                const captainId = captainSocketToId.get(socket.id);
                if (captainId) {
                    captainSocketToId.delete(socket.id);
                    if (captainIdToSocketId.get(captainId) === socket.id) {
                        captainIdToSocketId.delete(captainId);
                        captainLocationTimestamps.delete(captainId);
                    }
                }

                await Promise.all([
                    userModel.updateMany({ socketId: socket.id }, { $set: { socketId: null } }),
                    captainModel.updateMany({ socketId: socket.id }, { $set: { socketId: null } }),
                ]);
            } catch (_err) {
                // Non-fatal cleanup error
            }
        });
    });
}

const sendMessageToSocketId = (socketId, messageObject) => {
    if (!io || !socketId || !messageObject?.event) {
        return;
    }
    io.to(socketId).emit(messageObject.event, messageObject.data);
};

module.exports = {
    initializeSocket,
    sendMessageToSocketId,
    DEFAULT_LOCATION_FRESH_MS,
    estimatePickupEta,
    isCaptainFresh,
    getFreshCaptainIds,
    markCaptainFresh,
};
