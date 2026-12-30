const { validationResult } = require('express-validator');
const rideService = require('../services/ride.service');
const mapService = require('../services/maps.service');
const { createAndEmitNotification } = require('../services/notification.service');
const { sendMessageToSocketId, getFreshCaptainIds } = require('../socket');
const { PLATFORM_FEE_RATE } = require('../services/pricing.service');
const { escapeRegex } = require('../middlewares/avatar.middleware');
const rideModel = require('../models/ride.model');

const ALLOWED_HISTORY_STATUSES = new Set(['pending', 'accepted', 'ongoing', 'completed', 'cancelled']);
const ALLOWED_HISTORY_VEHICLES = new Set(['car', 'auto', 'bike']);

module.exports.createRide = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() });
    }

    const { pickup, destination, vehicleType, paymentMethod } = req.body;
    const freshCaptainIds = getFreshCaptainIds();

    const { ride, pricingMeta, pricingBreakdown } = await rideService.createRideWithPricing({
        user: req.user._id,
        userDoc: req.user,
        pickup,
        destination,
        vehicleType,
        paymentMethod,
        freshCaptainIds,
    });

    const pickupCoords = mapService.parseCoordinateString(pickup);
    const responsePayload = ride.toJSON();
    responsePayload.surgeMultiplier = pricingBreakdown.surgeMultiplier;
    responsePayload.pricingBreakdown = pricingBreakdown;
    responsePayload.pricingMeta = pricingMeta;

    res.status(201).json(responsePayload);

    if (!pickupCoords) {
        return;
    }

    try {
        const busyCaptainIds = await rideService.getBusyCaptainIds();
        // Query up to 15 km then apply each captain's personal maxPickupKm, payment prefs, and safety priority
        const captainsInRadius = await mapService.getCaptainsInTheRadius(
            pickupCoords.lat,
            pickupCoords.lng,
            15,
            {
                vehicleType,
                excludeCaptainIds: busyCaptainIds,
                freshCaptainIds,
                respectCaptainRadius: true,
                paymentMethod: ride.paymentMethod,
            }
        );

        const rideWithUser = await rideModel
            .findById(ride._id)
            .populate('user', 'fullname avatar')
            .lean();

        if (!rideWithUser) return;
        delete rideWithUser.otp;

        // Check if any matched captain has autoAcceptRides enabled
        const autoAcceptCaptain = captainsInRadius.find(
            (cap) => cap.preferences?.autoAcceptRides === true
        );

        if (autoAcceptCaptain) {
            try {
                const confirmedRide = await rideService.confirmRide({
                    rideId: ride._id,
                    captain: autoAcceptCaptain,
                });

                if (confirmedRide.user?.socketId) {
                    sendMessageToSocketId(confirmedRide.user.socketId, {
                        event: 'ride-confirmed',
                        data: confirmedRide,
                    });
                }

                const safeRideForCaptain = confirmedRide.toJSON();
                delete safeRideForCaptain.otp;
                if (autoAcceptCaptain.socketId) {
                    sendMessageToSocketId(autoAcceptCaptain.socketId, {
                        event: 'ride-auto-accepted',
                        data: safeRideForCaptain,
                    });
                }

                await Promise.all([
                    createAndEmitNotification({
                        recipientId: confirmedRide.user._id,
                        role: 'user',
                        category: 'ride',
                        title: 'Captain Auto-Assigned',
                        body: `${autoAcceptCaptain.fullname?.firstname || 'Your captain'} is on the way to your pickup.`,
                        meta: { rideId: String(confirmedRide._id) },
                        sendMessageToSocketId,
                    }),
                    createAndEmitNotification({
                        recipientId: autoAcceptCaptain._id,
                        role: 'captain',
                        category: 'ride',
                        title: 'Ride Auto-Accepted',
                        body: `Pickup at ${confirmedRide.pickup}. Navigate to meet your rider.`,
                        meta: { rideId: String(confirmedRide._id) },
                        sendMessageToSocketId,
                    }),
                ]);
                return;
            } catch (_autoErr) {
                // Fall back to broadcasting to all matching captains
            }
        }

        captainsInRadius.forEach((captain) => {
            if (captain.socketId) {
                sendMessageToSocketId(captain.socketId, {
                    event: 'new-ride',
                    data: {
                        ...rideWithUser,
                        distanceToPickupKm: captain._distanceToPickupKm,
                    },
                });
            }
        });
    } catch (err) {
        console.error('[Ride Dispatch Error]', err.message);
    }
};

module.exports.getFare = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() });
    }

    const { pickup, destination } = req.query;
    const fare = await rideService.getFare(pickup, destination, {
        freshCaptainIds: getFreshCaptainIds(),
    });
    return res.status(200).json(fare);
};

module.exports.confirmRide = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() });
    }

    const { rideId } = req.body;
    const ride = await rideService.confirmRide({ rideId, captain: req.captain });

    if (ride.user?.socketId) {
        sendMessageToSocketId(ride.user.socketId, {
            event: 'ride-confirmed',
            data: ride,
        });
    }

    createAndEmitNotification({
        recipientId: ride.user?._id,
        role: 'user',
        category: 'ride',
        title: 'Captain Confirmed',
        body: `${req.captain.fullname?.firstname || 'Your captain'} is on the way (${req.captain.vehicle?.plate || ''}).`,
        meta: { rideId: String(ride._id) },
        preferences: ride.user?.preferences,
        socketId: ride.user?.socketId,
        sendMessageToSocketId,
    });

    const safeRideForCaptain = ride.toJSON();
    delete safeRideForCaptain.otp;
    return res.status(200).json(safeRideForCaptain);
};

module.exports.startRide = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() });
    }

    // Support both POST body (preferred, keeps OTP out of URLs) and GET query (legacy compat)
    const rideId = req.body?.rideId || req.query?.rideId;
    const otp = req.body?.otp || req.query?.otp;
    const ride = await rideService.startRide({ rideId, otp, captain: req.captain });

    if (ride.user?.socketId) {
        sendMessageToSocketId(ride.user.socketId, {
            event: 'ride-started',
            data: ride,
        });
    }

    createAndEmitNotification({
        recipientId: ride.user?._id,
        role: 'user',
        category: 'ride',
        title: 'Trip Started',
        body: `Heading to ${ride.destination}. Have a safe ride!`,
        meta: { rideId: String(ride._id) },
        preferences: ride.user?.preferences,
        socketId: ride.user?.socketId,
        sendMessageToSocketId,
    });

    return res.status(200).json(ride);
};

module.exports.endRide = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() });
    }

    const { rideId } = req.body;
    const ride = await rideService.endRide({ rideId, captain: req.captain });

    if (ride.user?.socketId) {
        sendMessageToSocketId(ride.user.socketId, {
            event: 'ride-ended',
            data: ride,
        });
    }

    const captainNet = Math.round((Number(ride.fare) || 0) * (1 - PLATFORM_FEE_RATE));
    createAndEmitNotification({
        recipientId: ride.user?._id,
        role: 'user',
        category: 'receipt',
        title: 'Trip Receipt Ready',
        body: `Completed ride to ${ride.destination}. Total paid: ₹${Math.round(ride.fare)} (${(ride.paymentMethod || 'cash').toUpperCase()}).`,
        meta: { rideId: String(ride._id) },
        preferences: ride.user?.preferences,
        socketId: ride.user?.socketId,
        sendMessageToSocketId,
    });
    createAndEmitNotification({
        recipientId: req.captain._id,
        role: 'captain',
        category: 'earnings',
        title: 'Earnings Credited',
        body: `Trip complete! Net payout (75%): ₹${captainNet} from ₹${Math.round(ride.fare)} fare.`,
        meta: { rideId: String(ride._id) },
        preferences: req.captain.preferences,
        socketId: req.captain.socketId,
        sendMessageToSocketId,
    });

    return res.status(200).json(ride);
};

module.exports.cancelRide = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() });
    }

    const { rideId } = req.body;
    const actorRole = req.captain ? 'captain' : 'user';
    const actorId = req.captain ? req.captain._id : req.user._id;

    const ride = await rideService.cancelRide({ rideId, actorId, actorRole });

    const recipientSocketId = actorRole === 'captain'
        ? ride.user?.socketId
        : ride.captain?.socketId;

    if (recipientSocketId) {
        sendMessageToSocketId(recipientSocketId, {
            event: 'ride-cancelled',
            data: { rideId: ride._id, cancelledBy: actorRole },
        });
    }

    return res.status(200).json(ride);
};

module.exports.getUserRideHistory = async (req, res) => {
    const filter = { user: req.user._id };
    const status = String(req.query.status || '').toLowerCase();
    const vehicleType = String(req.query.vehicleType || '').toLowerCase();
    const search = String(req.query.search || '').trim();
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
    const skip = Math.max(0, Number(req.query.skip) || 0);

    if (status && status !== 'all' && ALLOWED_HISTORY_STATUSES.has(status)) {
        filter.status = status;
    }
    if (vehicleType && vehicleType !== 'all' && ALLOWED_HISTORY_VEHICLES.has(vehicleType)) {
        filter.vehicleType = vehicleType;
    }
    if (search) {
        const pattern = new RegExp(escapeRegex(search.slice(0, 80)), 'i');
        filter.$or = [{ pickup: pattern }, { destination: pattern }];
    }

    const [rides, totalFiltered, allSummaryRows] = await Promise.all([
        rideModel
            .find(filter)
            .populate('captain', 'fullname vehicle avatar')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),
        rideModel.countDocuments(filter),
        rideModel
            .find({ user: req.user._id })
            .select('status fare distance')
            .lean(),
    ]);

    const summary = {
        total: allSummaryRows.length,
        completed: 0,
        cancelled: 0,
        totalSpent: 0,
        totalDistance: 0,
    };
    for (const r of allSummaryRows) {
        if (r.status === 'completed') {
            summary.completed += 1;
            summary.totalSpent += Math.round(Number(r.fare) || 0);
            summary.totalDistance += Number(r.distance) || 0;
        } else if (r.status === 'cancelled') {
            summary.cancelled += 1;
        }
    }
    summary.totalDistance = Number(summary.totalDistance.toFixed(1));

    return res.status(200).json({
        rides,
        summary,
        totalFiltered,
        hasMore: skip + rides.length < totalFiltered,
    });
};

module.exports.getCaptainRideHistory = async (req, res) => {
    const filter = { captain: req.captain._id };
    const status = String(req.query.status || '').toLowerCase();
    const search = String(req.query.search || '').trim();
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
    const skip = Math.max(0, Number(req.query.skip) || 0);

    if (status && status !== 'all' && ALLOWED_HISTORY_STATUSES.has(status)) {
        filter.status = status;
    }
    if (search) {
        const pattern = new RegExp(escapeRegex(search.slice(0, 80)), 'i');
        filter.$or = [{ pickup: pattern }, { destination: pattern }];
    }

    const [rides, totalFiltered, allSummaryRows] = await Promise.all([
        rideModel
            .find(filter)
            .populate('user', 'fullname avatar')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),
        rideModel.countDocuments(filter),
        rideModel
            .find({ captain: req.captain._id })
            .select('status fare distance')
            .lean(),
    ]);

    const earnShare = 1 - PLATFORM_FEE_RATE;
    const summary = {
        total: allSummaryRows.length,
        completed: 0,
        cancelled: 0,
        grossFare: 0,
        totalEarnings: 0,
        totalDistance: 0,
    };
    for (const r of allSummaryRows) {
        if (r.status === 'completed') {
            summary.completed += 1;
            const fare = Number(r.fare) || 0;
            summary.grossFare += Math.round(fare);
            summary.totalEarnings += Math.round(fare * earnShare);
            summary.totalDistance += Number(r.distance) || 0;
        } else if (r.status === 'cancelled') {
            summary.cancelled += 1;
        }
    }
    summary.totalDistance = Number(summary.totalDistance.toFixed(1));

    return res.status(200).json({
        rides,
        summary,
        totalFiltered,
        hasMore: skip + rides.length < totalFiltered,
    });
};

module.exports.getActiveUserRide = async (req, res) => {
    const ride = await rideModel
        .findOne({
            user: req.user._id,
            status: { $in: ['pending', 'accepted', 'ongoing'] },
        })
        .populate('captain', 'fullname vehicle location avatar')
        .select('+otp')
        .sort({ createdAt: -1 });

    return res.status(200).json({ ride: ride || null });
};

module.exports.getActiveCaptainRide = async (req, res) => {
    const ride = await rideModel
        .findOne({
            captain: req.captain._id,
            status: { $in: ['accepted', 'ongoing'] },
        })
        .populate('user', 'fullname avatar')
        .sort({ createdAt: -1 });

    return res.status(200).json({ ride: ride || null });
};

module.exports.getRideById = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() });
    }

    const actorRole = req.captain ? 'captain' : 'user';
    const actorId = req.captain ? req.captain._id : req.user._id;
    const ride = await rideService.getRideByIdForActor({
        rideId: req.params.rideId,
        actorId,
        actorRole,
    });

    return res.status(200).json({ ride });
};

module.exports.getRideReceipt = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() });
    }

    const actorRole = req.captain ? 'captain' : 'user';
    const actorId = req.captain ? req.captain._id : req.user._id;
    const receipt = await rideService.getRideReceiptForActor({
        rideId: req.params.rideId,
        actorId,
        actorRole,
    });

    return res.status(200).json({ receipt });
};

module.exports.createShareLink = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() });
    }

    const shareToken = await rideService.generateShareTokenForRide({
        rideId: req.params.rideId,
        userId: req.user._id,
    });

    return res.status(200).json({
        shareToken,
        trackPath: `/track/${shareToken}`,
    });
};

module.exports.getTrackedRide = async (req, res) => {
    const ride = await rideService.getPublicTrackInfo(req.params.token);
    return res.status(200).json({ ride });
};

module.exports.updateAudioCheckIn = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() });
    }

    const active = Boolean(req.body?.active);
    const ride = await rideModel.findOneAndUpdate(
        { _id: req.params.rideId, user: req.user._id, status: { $in: ['accepted', 'ongoing'] } },
        { $set: { audioCheckInActive: active } },
        { new: true }
    );
    if (!ride) {
        return res.status(404).json({ message: 'Active ride not found' });
    }

    return res.status(200).json({ audioCheckInActive: ride.audioCheckInActive });
};
