const crypto = require('crypto');
const axios = require('axios');
const rideModel = require('../models/ride.model');
const mapService = require('./maps.service');
const { safeCompareOtp } = require('../middlewares/security.middleware');

const BASE_FARE = {
    auto: 30,
    car: 50,
    bike: 20,
};

const PER_KM_RATE = {
    auto: 8,
    car: 13,
    bike: 6,
};

const PER_MINUTE_RATE = {
    auto: 1.25,
    car: 2.25,
    bike: 1,
};

function computeFaresFromDistanceTime(distanceTime) {
    return {
        auto: Math.round(BASE_FARE.auto + distanceTime.distance * PER_KM_RATE.auto + distanceTime.duration * PER_MINUTE_RATE.auto),
        car: Math.round(BASE_FARE.car + distanceTime.distance * PER_KM_RATE.car + distanceTime.duration * PER_MINUTE_RATE.car),
        bike: Math.round(BASE_FARE.bike + distanceTime.distance * PER_KM_RATE.bike + distanceTime.duration * PER_MINUTE_RATE.bike),
    };
}

async function getAddressFromCoordinates(lat, lng) {
    try {
        const response = await axios.get('https://revgeocode.search.hereapi.com/v1/revgeocode', {
            params: {
                at: `${lat},${lng}`,
                apiKey: process.env.HERE_MAPS_API_KEY,
            },
            timeout: 8000,
        });

        const items = response.data?.items || [];
        if (items.length > 0) {
            return items[0].address?.label || items[0].title || 'Unknown Location';
        }
        return 'Unknown Location';
    } catch (_error) {
        return 'Unknown Location';
    }
}

function generateOtp(digits = 6) {
    const min = Math.pow(10, digits - 1);
    const max = Math.pow(10, digits);
    return crypto.randomInt(min, max).toString();
}

async function getFare(pickup, destination) {
    if (!pickup || !destination) {
        const err = new Error('Pickup and destination are required');
        err.statusCode = 400;
        throw err;
    }

    const distanceTime = await mapService.getDistanceTime(pickup, destination);
    return computeFaresFromDistanceTime(distanceTime);
}

module.exports.getFare = getFare;

module.exports.createRide = async ({ user, pickup, destination, vehicleType }) => {
    if (!user || !pickup || !destination || !vehicleType) {
        const err = new Error('All fields are required');
        err.statusCode = 400;
        throw err;
    }

    const pickupCoords = mapService.parseCoordinateString(pickup);
    const destinationCoords = mapService.parseCoordinateString(destination);
    if (!pickupCoords || !destinationCoords) {
        const err = new Error('Pickup and destination must be valid coordinates');
        err.statusCode = 400;
        throw err;
    }

    const [pickupAddress, destinationAddress, distanceTime] = await Promise.all([
        getAddressFromCoordinates(pickupCoords.lat, pickupCoords.lng),
        getAddressFromCoordinates(destinationCoords.lat, destinationCoords.lng),
        mapService.getDistanceTime(pickup, destination),
    ]);

    const fares = computeFaresFromDistanceTime(distanceTime);
    if (!Number.isFinite(fares[vehicleType])) {
        const err = new Error('Invalid vehicle type');
        err.statusCode = 400;
        throw err;
    }

    const ride = await rideModel.create({
        user,
        pickup: pickupAddress,
        destination: destinationAddress,
        pickupCoords,
        destinationCoords,
        vehicleType,
        otp: generateOtp(6),
        distance: Math.max(0.1, Number(distanceTime.distance.toFixed(1))),
        duration: Math.max(1, Math.round(distanceTime.duration)),
        fare: fares[vehicleType],
    });

    return ride;
};

module.exports.confirmRide = async ({ rideId, captain }) => {
    if (!rideId) {
        const err = new Error('Ride id is required');
        err.statusCode = 400;
        throw err;
    }

    const updatedRide = await rideModel.findOneAndUpdate(
        { _id: rideId, status: 'pending' },
        { status: 'accepted', captain: captain._id },
        { new: true }
    )
        .populate('user')
        .populate('captain')
        .select('+otp');

    if (!updatedRide) {
        const existing = await rideModel.findById(rideId).select('status').lean();
        if (!existing) {
            const err = new Error('Ride not found');
            err.statusCode = 404;
            throw err;
        }
        const err = new Error('This ride is no longer available');
        err.statusCode = 409;
        throw err;
    }

    return updatedRide;
};

module.exports.startRide = async ({ rideId, otp, captain }) => {
    if (!rideId || !otp) {
        const err = new Error('Ride id and OTP are required');
        err.statusCode = 400;
        throw err;
    }

    const ride = await rideModel
        .findOne({ _id: rideId })
        .populate('user')
        .populate('captain')
        .select('+otp');

    if (!ride) {
        const err = new Error('Ride not found');
        err.statusCode = 404;
        throw err;
    }

    if (!ride.captain || String(ride.captain._id) !== String(captain._id)) {
        const err = new Error('You are not assigned to this ride');
        err.statusCode = 403;
        throw err;
    }

    if (ride.status !== 'accepted') {
        const err = new Error('Ride is not in accepted state');
        err.statusCode = 409;
        throw err;
    }

    if (!safeCompareOtp(ride.otp, String(otp))) {
        const err = new Error('Invalid OTP');
        err.statusCode = 400;
        throw err;
    }

    const updatedRide = await rideModel.findOneAndUpdate(
        { _id: rideId, captain: captain._id, status: 'accepted' },
        { status: 'ongoing' },
        { new: true }
    )
        .populate('user')
        .populate('captain');

    return updatedRide;
};

module.exports.endRide = async ({ rideId, captain }) => {
    if (!rideId) {
        const err = new Error('Ride id is required');
        err.statusCode = 400;
        throw err;
    }

    const ride = await rideModel.findOneAndUpdate(
        { _id: rideId, captain: captain._id, status: 'ongoing' },
        { status: 'completed', completedAt: new Date() },
        { new: true }
    )
        .populate('user')
        .populate('captain');

    if (!ride) {
        const existing = await rideModel.findOne({ _id: rideId, captain: captain._id }).select('status').lean();
        if (!existing) {
            const err = new Error('Ride not found');
            err.statusCode = 404;
            throw err;
        }
        const err = new Error('Ride is not currently ongoing');
        err.statusCode = 409;
        throw err;
    }

    return ride;
};

module.exports.cancelRide = async ({ rideId, actorId, actorRole }) => {
    if (!rideId) {
        const err = new Error('Ride id is required');
        err.statusCode = 400;
        throw err;
    }

    const query = actorRole === 'captain'
        ? { _id: rideId, captain: actorId, status: { $in: ['accepted'] } }
        : { _id: rideId, user: actorId, status: { $in: ['pending', 'accepted'] } };

    const ride = await rideModel.findOneAndUpdate(
        query,
        { status: 'cancelled', cancelledBy: actorRole },
        { new: true }
    )
        .populate('user')
        .populate('captain');

    if (!ride) {
        const err = new Error('Ride cannot be cancelled');
        err.statusCode = 409;
        throw err;
    }

    return ride;
};
