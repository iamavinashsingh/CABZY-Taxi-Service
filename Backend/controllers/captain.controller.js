const captainModel = require('../models/captain.model');
const rideModel = require('../models/ride.model');
const captainService = require('../services/captain.service');
const blackListTokenModel = require('../models/blackListToken.model');
const { validationResult } = require('express-validator');
const { getCookieOptions } = require('../middlewares/security.middleware');
const { extractToken } = require('../middlewares/auth.middleware');

module.exports.registerCaptain = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() });
    }

    const { fullname, email, password, vehicle } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const isCaptainAlreadyExist = await captainModel.findOne({ email: normalizedEmail }).lean();
    if (isCaptainAlreadyExist) {
        return res.status(409).json({ message: 'A captain account with this email already exists' });
    }

    const hashedPassword = await captainModel.hashPassword(password);

    const captain = await captainService.createCaptain({
        firstname: fullname.firstname,
        lastname: fullname.lastname,
        email: normalizedEmail,
        password: hashedPassword,
        color: vehicle.color,
        plate: vehicle.plate,
        capacity: vehicle.capacity,
        vehicleType: vehicle.vehicleType,
        model: vehicle.model,
    });

    const token = captain.generateAuthToken();
    res.cookie('token', token, getCookieOptions());

    return res.status(201).json({ token, captain });
};

module.exports.loginCaptain = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() });
    }

    const { email, password } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const captain = await captainModel.findOne({ email: normalizedEmail }).select('+password');
    if (!captain) {
        return res.status(401).json({ message: 'Invalid email or password' });
    }

    const isMatch = await captain.comparePassword(password);
    if (!isMatch) {
        return res.status(401).json({ message: 'Invalid email or password' });
    }

    const token = captain.generateAuthToken();
    res.cookie('token', token, getCookieOptions());

    return res.status(200).json({ token, captain: captain.toJSON() });
};

module.exports.getCaptainProfile = async (req, res) => {
    return res.status(200).json({ captain: req.captain });
};

module.exports.updateCaptainStatus = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() });
    }

    const { status } = req.body;
    const captain = await captainModel.findByIdAndUpdate(
        req.captain._id,
        { status },
        { new: true }
    );

    return res.status(200).json({ captain });
};

module.exports.getCaptainStats = async (req, res) => {
    const rides = await rideModel.find({
        captain: req.captain._id,
        status: 'completed',
    }).select('fare distance duration completedAt updatedAt').lean();

    const totalRides = rides.length;
    const totalFare = rides.reduce((sum, ride) => sum + (Number(ride.fare) || 0), 0);
    const totalEarned = Math.round(totalFare * 0.75);
    const totalDistance = Number(rides.reduce((sum, ride) => sum + (Number(ride.distance) || 0), 0).toFixed(1));
    const totalMinutes = rides.reduce((sum, ride) => sum + (Number(ride.duration) || 0), 0);

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const todayRides = rides.filter((ride) => {
        const dt = new Date(ride.completedAt || ride.updatedAt || 0);
        return dt >= startOfDay;
    });
    const todayEarned = Math.round(
        todayRides.reduce((sum, ride) => sum + (Number(ride.fare) || 0), 0) * 0.75
    );

    return res.status(200).json({
        totalRides,
        totalEarned,
        totalDistance,
        hoursOnline: Number((totalMinutes / 60).toFixed(1)),
        todayRides: todayRides.length,
        todayEarned,
    });
};

module.exports.logoutCaptain = async (req, res) => {
    const token = req.token || extractToken(req);
    const cookieOpts = getCookieOptions();
    res.clearCookie('token', {
        httpOnly: cookieOpts.httpOnly,
        secure: cookieOpts.secure,
        sameSite: cookieOpts.sameSite,
    });

    if (token) {
        await blackListTokenModel.findOneAndUpdate(
            { token },
            { token },
            { upsert: true, new: true }
        );
    }

    await captainModel.findByIdAndUpdate(req.captain._id, {
        status: 'inactive',
        socketId: null,
    });

    return res.status(200).json({ message: 'Logout successfully' });
};
