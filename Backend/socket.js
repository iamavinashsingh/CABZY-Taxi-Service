const socketIo = require('socket.io');
const jwt = require('jsonwebtoken');
const userModel = require('./models/user.model');
const captainModel = require('./models/captain.model');
const rideModel = require('./models/ride.model');
const blackListTokenModel = require('./models/blackListToken.model');
const { getAllowedOrigins } = require('./middlewares/security.middleware');

let io;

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
                    await captainModel.findByIdAndUpdate(userId, { socketId: socket.id });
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

                const activeRide = await rideModel.findOne({
                    captain: verifiedId,
                    status: { $in: ['accepted', 'ongoing'] },
                }).populate('user', 'socketId').lean();

                if (activeRide?.user?.socketId) {
                    io.to(activeRide.user.socketId).emit('captain-location-updated', {
                        rideId: activeRide._id,
                        location: { lat: location.lat, lng: location.lng },
                    });
                }
            } catch (_err) {
                socket.emit('error', { message: 'Unable to update location' });
            }
        });

        socket.on('disconnect', async () => {
            try {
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

module.exports = { initializeSocket, sendMessageToSocketId };
