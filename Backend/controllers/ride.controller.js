const { validationResult } = require('express-validator');
const rideService = require('../services/ride.service');
const mapService = require('../services/maps.service');
const { sendMessageToSocketId } = require('../socket');
const rideModel = require('../models/ride.model');

module.exports.createRide = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() });
    }

    const { pickup, destination, vehicleType } = req.body;
    const ride = await rideService.createRide({
        user: req.user._id,
        pickup,
        destination,
        vehicleType,
    });

    const pickupCoords = mapService.parseCoordinateString(pickup);
    res.status(201).json(ride);

    if (!pickupCoords) {
        return;
    }

    try {
        const captainsInRadius = await mapService.getCaptainsInTheRadius(
            pickupCoords.lat,
            pickupCoords.lng,
            5
        );

        const rideWithUser = await rideModel
            .findById(ride._id)
            .populate('user')
            .lean();

        if (!rideWithUser) return;
        delete rideWithUser.otp;

        captainsInRadius.forEach((captain) => {
            if (captain.socketId) {
                sendMessageToSocketId(captain.socketId, {
                    event: 'new-ride',
                    data: rideWithUser,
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
    const fare = await rideService.getFare(pickup, destination);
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

    const safeRideForCaptain = ride.toJSON();
    delete safeRideForCaptain.otp;
    return res.status(200).json(safeRideForCaptain);
};

module.exports.startRide = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() });
    }

    const { rideId, otp } = req.query;
    const ride = await rideService.startRide({ rideId, otp, captain: req.captain });

    if (ride.user?.socketId) {
        sendMessageToSocketId(ride.user.socketId, {
            event: 'ride-started',
            data: ride,
        });
    }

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
    const rides = await rideModel
        .find({ user: req.user._id })
        .populate('captain', 'fullname vehicle')
        .sort({ createdAt: -1 })
        .limit(20)
        .lean();

    return res.status(200).json({ rides });
};

module.exports.getCaptainRideHistory = async (req, res) => {
    const rides = await rideModel
        .find({ captain: req.captain._id })
        .populate('user', 'fullname')
        .sort({ createdAt: -1 })
        .limit(20)
        .lean();

    return res.status(200).json({ rides });
};

module.exports.getActiveUserRide = async (req, res) => {
    const ride = await rideModel
        .findOne({
            user: req.user._id,
            status: { $in: ['pending', 'accepted', 'ongoing'] },
        })
        .populate('captain', 'fullname vehicle location')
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
        .populate('user', 'fullname')
        .sort({ createdAt: -1 });

    return res.status(200).json({ ride: ride || null });
};
