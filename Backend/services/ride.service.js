const crypto = require('crypto');
const mongoose = require('mongoose');
const rideModel = require('../models/ride.model');
const mapService = require('./maps.service');
const pricingService = require('./pricing.service');
const weatherService = require('./weather.service');
const { safeCompareOtp } = require('../middlewares/security.middleware');

const DEFAULT_DISPATCH_RADIUS_KM = 5;
const DEFAULT_PENDING_DEMAND_WINDOW_MS = 10 * 60 * 1000;
const DEFAULT_PENDING_TTL_MS = Math.max(
    60_000,
    Number(process.env.RIDE_PENDING_TTL_MS) || 5 * 60 * 1000
);

function generateOtp(digits = 6) {
    const min = Math.pow(10, digits - 1);
    const max = Math.pow(10, digits);
    return crypto.randomInt(min, max).toString();
}

function toRadians(degrees) {
    return (degrees * Math.PI) / 180;
}

async function getBusyCaptainIds() {
    const busy = await rideModel.distinct('captain', {
        status: { $in: ['accepted', 'ongoing'] },
        captain: { $ne: null },
    });
    return busy.map((id) => String(id));
}

async function getSupplyDemandSnapshot(pickupCoords, options = {}) {
    const emptySnapshot = {
        auto: { availableCaptains: 0, pendingRequests: 0 },
        car: { availableCaptains: 0, pendingRequests: 0 },
        bike: { availableCaptains: 0, pendingRequests: 0 },
    };

    if (!pickupCoords || !Number.isFinite(pickupCoords.lat) || !Number.isFinite(pickupCoords.lng)) {
        return emptySnapshot;
    }

    const radiusKm = Math.max(1, Number(options.radiusKm) || DEFAULT_DISPATCH_RADIUS_KM);
    const freshCaptainIds = Array.isArray(options.freshCaptainIds) ? options.freshCaptainIds : null;
    const since = new Date(Date.now() - DEFAULT_PENDING_DEMAND_WINDOW_MS);

    const latDelta = radiusKm / 111;
    const lngScale = Math.max(0.1, Math.cos(toRadians(pickupCoords.lat)));
    const lngDelta = radiusKm / (111 * lngScale);

    try {
        const busyCaptainIds = await getBusyCaptainIds();
        const [availableCaptains, pendingRides] = await Promise.all([
            mapService.getCaptainsInTheRadius(pickupCoords.lat, pickupCoords.lng, radiusKm, {
                excludeCaptainIds: busyCaptainIds,
                freshCaptainIds,
            }),
            rideModel.find({
                status: 'pending',
                createdAt: { $gte: since },
                'pickupCoords.lat': { $gte: pickupCoords.lat - latDelta, $lte: pickupCoords.lat + latDelta },
                'pickupCoords.lng': { $gte: pickupCoords.lng - lngDelta, $lte: pickupCoords.lng + lngDelta },
            }).select('vehicleType pickupCoords').lean(),
        ]);

        const snapshot = {
            auto: { availableCaptains: 0, pendingRequests: 0 },
            car: { availableCaptains: 0, pendingRequests: 0 },
            bike: { availableCaptains: 0, pendingRequests: 0 },
        };

        for (const captain of availableCaptains) {
            const rideType = pricingService.normalizeRideVehicleType(captain?.vehicle?.vehicleType);
            if (rideType && snapshot[rideType]) {
                snapshot[rideType].availableCaptains += 1;
            }
        }

        for (const pendingRide of pendingRides) {
            const rideType = pricingService.normalizeRideVehicleType(pendingRide?.vehicleType);
            if (!rideType || !snapshot[rideType]) continue;

            if (
                typeof pendingRide.pickupCoords?.lat === 'number' &&
                typeof pendingRide.pickupCoords?.lng === 'number'
            ) {
                const dist = mapService.haversineDistanceKm(
                    pickupCoords.lat,
                    pickupCoords.lng,
                    pendingRide.pickupCoords.lat,
                    pendingRide.pickupCoords.lng
                );
                if (dist <= radiusKm) {
                    snapshot[rideType].pendingRequests += 1;
                }
            } else {
                snapshot[rideType].pendingRequests += 1;
            }
        }

        return snapshot;
    } catch (_err) {
        // Fallback to zero supply/demand adjustments if DB snapshot fails transiently
        return emptySnapshot;
    }
}

async function getFare(pickup, destination, options = {}) {
    if (!pickup || !destination) {
        const err = new Error('Pickup and destination are required');
        err.statusCode = 400;
        throw err;
    }

    const pickupCoords = mapService.parseCoordinateString(pickup);
    const [distanceTime, supplyDemand, weather] = await Promise.all([
        mapService.getDistanceTime(pickup, destination),
        pickupCoords
            ? getSupplyDemandSnapshot(pickupCoords, { freshCaptainIds: options.freshCaptainIds })
            : Promise.resolve({}),
        options.weather !== undefined
            ? Promise.resolve(options.weather)
            : pickupCoords
                ? weatherService.getWeatherForCoordinates(pickupCoords.lat, pickupCoords.lng)
                : Promise.resolve(null),
    ]);

    return pricingService.calculateDynamicFares({
        distanceKm: distanceTime.distance,
        durationMin: distanceTime.duration,
        baseDurationMin: distanceTime.baseDuration,
        trafficRatio: distanceTime.trafficRatio,
        supplyDemand,
        weather,
        now: options.now,
    });
}

async function createRideWithPricing({
    user,
    userDoc = null,
    pickup,
    destination,
    vehicleType,
    paymentMethod = null,
    freshCaptainIds = null,
}) {
    if (!user || !pickup || !destination || !vehicleType) {
        const err = new Error('All fields are required');
        err.statusCode = 400;
        throw err;
    }

    if (!pricingService.VEHICLE_TYPES.includes(vehicleType)) {
        const err = new Error('Invalid vehicle type');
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

    // Prevent concurrent duplicate active rides for the same rider
    const existingActiveRide = await rideModel
        .findOne({
            user,
            status: { $in: ['pending', 'accepted', 'ongoing'] },
        })
        .select('_id status')
        .lean();

    if (existingActiveRide) {
        const err = new Error('You already have an active ride. Complete or cancel it before booking another.');
        err.statusCode = 409;
        err.activeRideId = existingActiveRide._id;
        throw err;
    }

    const [pickupAddress, destinationAddress, distanceTime, supplyDemand, weather] = await Promise.all([
        mapService.getAddressFromCoordinates(pickupCoords.lat, pickupCoords.lng),
        mapService.getAddressFromCoordinates(destinationCoords.lat, destinationCoords.lng),
        mapService.getDistanceTime(pickup, destination, { vehicleType }),
        getSupplyDemandSnapshot(pickupCoords, { freshCaptainIds }),
        weatherService.getWeatherForCoordinates(pickupCoords.lat, pickupCoords.lng),
    ]);

    const pricing = pricingService.calculateDynamicFares({
        distanceKm: distanceTime.distance,
        durationMin: distanceTime.duration,
        baseDurationMin: distanceTime.baseDuration,
        trafficRatio: distanceTime.trafficRatio,
        supplyDemand,
        weather,
    });

    if (!Number.isFinite(pricing[vehicleType])) {
        const err = new Error('Invalid vehicle type');
        err.statusCode = 400;
        throw err;
    }

    const allowedPayments = new Set(['cash', 'upi', 'card', 'wallet']);
    const userPrefs = userDoc?.preferences || {};
    const requestedPayment = String(paymentMethod || userPrefs.defaultPayment || 'cash').toLowerCase();
    const finalPaymentMethod = allowedPayments.has(requestedPayment) ? requestedPayment : 'cash';
    const otpRequired = userPrefs.ridePinEnabled !== false;
    const shareToken = userPrefs.shareLiveLocation !== false
        ? crypto.randomBytes(12).toString('base64url')
        : null;

    const ride = await rideModel.create({
        user,
        pickup: pickupAddress,
        destination: destinationAddress,
        pickupCoords,
        destinationCoords,
        vehicleType,
        paymentMethod: finalPaymentMethod,
        paymentStatus: 'pending',
        otpRequired,
        riderPreferences: {
            quietRide: Boolean(userPrefs.quietRide),
            acPreference: userPrefs.acPreference || 'auto',
            communicationPref: userPrefs.communicationPref || 'call_or_chat',
            accessibilityNeed: userPrefs.accessibilityNeed || 'none',
            shareLiveLocation: userPrefs.shareLiveLocation !== false,
            audioSafety: Boolean(userPrefs.audioSafety),
        },
        shareToken,
        otp: generateOtp(6),
        distance: Math.max(0.1, Number(distanceTime.distance.toFixed(1))),
        duration: Math.max(1, Math.round(distanceTime.duration)),
        fare: pricing[vehicleType],
    });

    return {
        ride,
        pricingMeta: pricing.meta,
        pricingBreakdown: pricing.breakdown[vehicleType],
    };
}

async function createRide(params) {
    const { ride } = await createRideWithPricing(params);
    return ride;
}

async function confirmRide({ rideId, captain }) {
    if (!rideId) {
        const err = new Error('Ride id is required');
        err.statusCode = 400;
        throw err;
    }

    const captainActiveRide = await rideModel.exists({
        captain: captain._id,
        status: { $in: ['accepted', 'ongoing'] },
    });

    if (captainActiveRide) {
        const err = new Error('Finish your current ride before accepting another.');
        err.statusCode = 409;
        err.activeRideId = captainActiveRide._id;
        throw err;
    }

    const captainRideType = pricingService.normalizeRideVehicleType(captain?.vehicle?.vehicleType);
    const updateFilter = { _id: rideId, status: 'pending' };
    if (captainRideType) {
        updateFilter.vehicleType = captainRideType;
    }

    const updatedRide = await rideModel.findOneAndUpdate(
        updateFilter,
        { status: 'accepted', captain: captain._id },
        { new: true }
    )
        .populate('user')
        .populate('captain')
        .select('+otp');

    if (!updatedRide) {
        const existing = await rideModel.findById(rideId).select('status vehicleType').lean();
        if (!existing) {
            const err = new Error('Ride not found');
            err.statusCode = 404;
            throw err;
        }
        if (existing.status !== 'pending') {
            const err = new Error('This ride is no longer available');
            err.statusCode = 409;
            throw err;
        }
        if (captainRideType && existing.vehicleType !== captainRideType) {
            const err = new Error('This ride requires a different vehicle type');
            err.statusCode = 403;
            throw err;
        }
        const err = new Error('This ride is no longer available');
        err.statusCode = 409;
        throw err;
    }

    return updatedRide;
}

async function startRide({ rideId, otp, captain }) {
    if (!rideId) {
        const err = new Error('Ride id is required');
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

    const mustVerifyOtp = ride.otpRequired !== false;
    if (mustVerifyOtp) {
        if (!otp || !safeCompareOtp(ride.otp, String(otp))) {
            const err = new Error('Invalid OTP');
            err.statusCode = 400;
            throw err;
        }
    }

    const updatedRide = await rideModel.findOneAndUpdate(
        { _id: rideId, captain: captain._id, status: 'accepted' },
        { status: 'ongoing' },
        { new: true }
    )
        .populate('user')
        .populate('captain');

    return updatedRide;
}

async function endRide({ rideId, captain }) {
    if (!rideId) {
        const err = new Error('Ride id is required');
        err.statusCode = 400;
        throw err;
    }

    const ride = await rideModel.findOneAndUpdate(
        { _id: rideId, captain: captain._id, status: 'ongoing' },
        {
            status: 'completed',
            paymentStatus: 'paid',
            audioCheckInActive: false,
            completedAt: new Date(),
        },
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
}

async function cancelRide({ rideId, actorId, actorRole }) {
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
}

async function getRideByIdForActor({ rideId, actorId, actorRole }) {
    if (!rideId) {
        const err = new Error('Ride id is required');
        err.statusCode = 400;
        throw err;
    }

    const baseQuery = rideModel
        .findById(rideId)
        .populate('user', 'fullname email avatar')
        .populate('captain', 'fullname vehicle location avatar');

    const ride = actorRole === 'user'
        ? await baseQuery.select('+otp')
        : await baseQuery;

    if (!ride) {
        const err = new Error('Ride not found');
        err.statusCode = 404;
        throw err;
    }

    const ownerId = actorRole === 'user' ? ride.user?._id : ride.captain?._id;
    if (!ownerId || String(ownerId) !== String(actorId)) {
        const err = new Error('You do not have access to this ride');
        err.statusCode = 403;
        throw err;
    }

    const payload = ride.toJSON();
    // Hide OTP on non-accepted rides or captain requests
    if (actorRole !== 'user' || !['pending', 'accepted'].includes(payload.status)) {
        delete payload.otp;
    }

    return payload;
}

async function getRideReceiptForActor({ rideId, actorId, actorRole }) {
    const ride = await getRideByIdForActor({ rideId, actorId, actorRole });
    if (ride.status !== 'completed') {
        const err = new Error('Receipt is only available for completed rides');
        err.statusCode = 409;
        throw err;
    }

    const receipt = pricingService.buildReceiptBreakdown(ride, actorRole);
    return {
        ...receipt,
        rider: ride.user ? { fullname: ride.user.fullname } : null,
        captain: ride.captain
            ? {
                fullname: ride.captain.fullname,
                vehicle: ride.captain.vehicle,
            }
            : null,
    };
}

async function expireStalePendingRides({ maxAgeMs = DEFAULT_PENDING_TTL_MS, onExpired } = {}) {
    if (mongoose.connection.readyState !== 1) {
        return 0;
    }

    const cutoff = new Date(Date.now() - Math.max(60_000, Number(maxAgeMs) || DEFAULT_PENDING_TTL_MS));
    const staleRides = await rideModel
        .find({ status: 'pending', createdAt: { $lte: cutoff } })
        .select('_id')
        .limit(50)
        .lean();

    let expiredCount = 0;
    for (const candidate of staleRides) {
        // Schema-free expiry: mark cancelled without setting cancelledBy (enum is strictly ['user', 'captain'])
        const expiredRide = await rideModel.findOneAndUpdate(
            { _id: candidate._id, status: 'pending', createdAt: { $lte: cutoff } },
            { status: 'cancelled' },
            { new: true }
        )
            .populate('user', 'socketId')
            .lean();

        if (!expiredRide) continue;
        expiredCount += 1;

        if (typeof onExpired === 'function') {
            try {
                onExpired(expiredRide);
            } catch (_err) {
                // Non-fatal socket notification error
            }
        }
    }

    return expiredCount;
}

function startPendingRideExpirySweep({ intervalMs = 60_000, maxAgeMs = DEFAULT_PENDING_TTL_MS, onExpired } = {}) {
    if (process.env.NODE_ENV === 'test') {
        return null;
    }

    const timer = setInterval(() => {
        expireStalePendingRides({ maxAgeMs, onExpired }).catch((err) => {
            console.error('[Ride Expiry Sweep Error]', err.message);
        });
    }, Math.max(15_000, intervalMs));

    if (typeof timer.unref === 'function') {
        timer.unref();
    }
    return timer;
}

async function generateShareTokenForRide({ rideId, userId }) {
    const ride = await rideModel.findOne({ _id: rideId, user: userId });
    if (!ride) {
        const err = new Error('Ride not found');
        err.statusCode = 404;
        throw err;
    }
    if (!ride.shareToken) {
        ride.shareToken = crypto.randomBytes(12).toString('base64url');
        await ride.save();
    }
    return ride.shareToken;
}

async function getPublicTrackInfo(shareToken) {
    if (typeof shareToken !== 'string' || !shareToken.trim()) {
        const err = new Error('Invalid tracking link');
        err.statusCode = 400;
        throw err;
    }
    const ride = await rideModel
        .findOne({ shareToken: shareToken.trim() })
        .select('status pickup destination pickupCoords destinationCoords vehicleType distance duration createdAt completedAt sosTriggered')
        .populate('captain', 'fullname.firstname vehicle location avatar')
        .lean();
    if (!ride) {
        const err = new Error('Tracking link not found or expired');
        err.statusCode = 404;
        throw err;
    }
    return ride;
}

module.exports = {
    DEFAULT_DISPATCH_RADIUS_KM,
    DEFAULT_PENDING_TTL_MS,
    getBusyCaptainIds,
    getSupplyDemandSnapshot,
    getFare,
    createRide,
    createRideWithPricing,
    confirmRide,
    startRide,
    endRide,
    cancelRide,
    getRideByIdForActor,
    getRideReceiptForActor,
    generateShareTokenForRide,
    getPublicTrackInfo,
    expireStalePendingRides,
    startPendingRideExpirySweep,
};
