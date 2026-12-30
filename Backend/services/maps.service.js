const axios = require('axios');
const captainModel = require('../models/captain.model');
const { normalizeCaptainVehicleType } = require('./pricing.service');

const getApiKey = () => process.env.HERE_MAPS_API_KEY;

function createTtlCache({ ttlMs, maxSize = 200 }) {
    const store = new Map();

    return {
        get(key) {
            const entry = store.get(key);
            if (!entry) return undefined;
            if (Date.now() >= entry.expiresAt) {
                store.delete(key);
                return undefined;
            }
            return entry.value;
        },
        set(key, value) {
            if (store.size >= maxSize) {
                const oldestKey = store.keys().next().value;
                if (oldestKey !== undefined) {
                    store.delete(oldestKey);
                }
            }
            store.set(key, {
                value,
                expiresAt: Date.now() + ttlMs,
            });
        },
        clear() {
            store.clear();
        },
        size() {
            return store.size;
        },
    };
}

const geocodeCache = createTtlCache({ ttlMs: 10 * 60 * 1000, maxSize: 200 });
const revGeocodeCache = createTtlCache({ ttlMs: 10 * 60 * 1000, maxSize: 250 });
const suggestCache = createTtlCache({ ttlMs: 60 * 1000, maxSize: 200 });

function toRadians(degrees) {
    return (degrees * Math.PI) / 180;
}

function haversineDistanceKm(lat1, lng1, lat2, lng2) {
    const earthRadiusKm = 6371;
    const dLat = toRadians(lat2 - lat1);
    const dLng = toRadians(lng2 - lng1);
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) *
        Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return earthRadiusKm * c;
}

function getTransportModeForVehicle(vehicleType) {
    if (vehicleType === 'bike' || vehicleType === 'motorcycle') return 'scooter';
    return 'car';
}

function parseCoordinateString(value) {
    if (typeof value !== 'string') return null;
    const parts = value.split(',').map((part) => Number(part.trim()));
    if (parts.length !== 2) return null;
    const [lat, lng] = parts;
    if (
        !Number.isFinite(lat) ||
        !Number.isFinite(lng) ||
        lat < -90 ||
        lat > 90 ||
        lng < -180 ||
        lng > 180
    ) {
        return null;
    }
    return { lat, lng };
}

module.exports.createTtlCache = createTtlCache;
module.exports.haversineDistanceKm = haversineDistanceKm;
module.exports.getTransportModeForVehicle = getTransportModeForVehicle;
module.exports.parseCoordinateString = parseCoordinateString;

module.exports.getAddressCoordinate = async (address) => {
    const apiKey = getApiKey();
    if (!apiKey) {
        const err = new Error('Maps service is not configured');
        err.statusCode = 503;
        throw err;
    }

    const cacheKey = String(address || '').trim().toLowerCase();
    if (cacheKey) {
        const cached = geocodeCache.get(cacheKey);
        if (cached) return cached;
    }

    const url = 'https://geocode.search.hereapi.com/v1/geocode';
    const response = await axios.get(url, {
        params: { q: address, apikey: apiKey },
        timeout: 8000,
    });

    const items = response.data?.items || [];
    if (items.length > 0 && items[0].position) {
        const coords = {
            lat: items[0].position.lat,
            lng: items[0].position.lng,
        };
        if (cacheKey) geocodeCache.set(cacheKey, coords);
        return coords;
    }

    const error = new Error('Unable to fetch coordinates');
    error.statusCode = 404;
    throw error;
};

module.exports.getAddressFromCoordinates = async (lat, lng) => {
    const numericLat = Number(lat);
    const numericLng = Number(lng);
    if (!Number.isFinite(numericLat) || !Number.isFinite(numericLng)) {
        return 'Unknown Location';
    }

    const cacheKey = `${numericLat.toFixed(4)},${numericLng.toFixed(4)}`;
    const cached = revGeocodeCache.get(cacheKey);
    if (cached) return cached;

    const apiKey = getApiKey();
    if (!apiKey) {
        return 'Unknown Location';
    }

    try {
        const response = await axios.get('https://revgeocode.search.hereapi.com/v1/revgeocode', {
            params: {
                at: `${numericLat},${numericLng}`,
                apiKey,
            },
            timeout: 8000,
        });

        const items = response.data?.items || [];
        const label = items.length > 0
            ? (items[0].address?.label || items[0].title || 'Unknown Location')
            : 'Unknown Location';

        if (label !== 'Unknown Location') {
            revGeocodeCache.set(cacheKey, label);
        }
        return label;
    } catch (_error) {
        return 'Unknown Location';
    }
};

async function fetchHereRoute(originCoords, destCoords, transportMode, apiKey) {
    const url = 'https://router.hereapi.com/v8/routes';
    return axios.get(url, {
        params: {
            transportMode,
            origin: `${originCoords.lat},${originCoords.lng}`,
            destination: `${destCoords.lat},${destCoords.lng}`,
            return: 'summary',
            apikey: apiKey,
        },
        timeout: 8000,
    });
}

module.exports.getDistanceTime = async (origin, destination, options = {}) => {
    if (!origin || !destination) {
        const err = new Error('Origin and destination are required');
        err.statusCode = 400;
        throw err;
    }

    const originCoords = parseCoordinateString(origin);
    const destCoords = parseCoordinateString(destination);
    if (!originCoords || !destCoords) {
        const err = new Error('Origin and destination must be valid lat,lng coordinates');
        err.statusCode = 400;
        throw err;
    }

    const apiKey = getApiKey();
    if (!apiKey) {
        const err = new Error('Maps service is not configured');
        err.statusCode = 503;
        throw err;
    }

    let transportMode = getTransportModeForVehicle(options.vehicleType);
    let response;
    try {
        response = await fetchHereRoute(originCoords, destCoords, transportMode, apiKey);
    } catch (err) {
        // Fallback to standard car routing if scooter mode is unsupported in the region
        if (transportMode !== 'car') {
            transportMode = 'car';
            response = await fetchHereRoute(originCoords, destCoords, transportMode, apiKey);
        } else {
            throw err;
        }
    }

    const routes = response.data?.routes || [];
    if (routes.length > 0 && routes[0].sections?.[0]?.summary) {
        const summary = routes[0].sections[0].summary;
        const distance = summary.length / 1000;
        const rawBaseSec = Number(summary.baseDuration);
        const rawTrafficSec = Number(summary.duration);
        const baseSec = Number.isFinite(rawBaseSec) && rawBaseSec > 0 ? rawBaseSec : rawTrafficSec;
        const trafficSec = Number.isFinite(rawTrafficSec) && rawTrafficSec > 0 ? rawTrafficSec : baseSec;
        const baseDuration = baseSec / 60;
        const duration = trafficSec / 60;
        const trafficRatio = baseDuration > 0
            ? Math.max(1, Number((duration / baseDuration).toFixed(2)))
            : 1;

        return {
            distance,
            duration,
            baseDuration,
            trafficRatio,
            transportMode,
        };
    }

    const err = new Error('No routes found');
    err.statusCode = 404;
    throw err;
};

module.exports.getAutoCompleteSuggestions = async (input, latitude, longitude) => {
    const apiKey = getApiKey();
    if (!apiKey) {
        const err = new Error('Maps service is not configured');
        err.statusCode = 503;
        throw err;
    }

    const lat = Number(latitude);
    const lng = Number(longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
        const err = new Error('Invalid coordinates');
        err.statusCode = 400;
        throw err;
    }

    const cacheKey = `${String(input || '').trim().toLowerCase()}|${lat.toFixed(2)},${lng.toFixed(2)}`;
    const cached = suggestCache.get(cacheKey);
    if (cached) return cached;

    const url = 'https://autosuggest.search.hereapi.com/v1/autosuggest';
    const response = await axios.get(url, {
        params: {
            q: input,
            at: `${lat},${lng}`,
            limit: 6,
            apikey: apiKey,
        },
        timeout: 8000,
    });

    const items = response.data?.items || [];
    const results = items
        .filter((item) => item?.title)
        .map((item) => ({
            title: item.title,
            address: item.address?.label || item.title,
            position: item.position || null,
        }));

    suggestCache.set(cacheKey, results);
    return results;
};

module.exports.getCaptainsInTheRadius = async (lat, lng, radius = 5, options = {}) => {
    const numericLat = Number(lat);
    const numericLng = Number(lng);
    const radiusKm = Math.max(1, Number(radius) || 5);

    if (!Number.isFinite(numericLat) || !Number.isFinite(numericLng)) {
        return [];
    }

    const latDelta = radiusKm / 111;
    const lngScale = Math.max(0.1, Math.cos(toRadians(numericLat)));
    const lngDelta = radiusKm / (111 * lngScale);

    const query = {
        socketId: { $ne: null },
        status: { $ne: 'inactive' },
        'location.lat': { $gte: numericLat - latDelta, $lte: numericLat + latDelta },
        'location.lng': { $gte: numericLng - lngDelta, $lte: numericLng + lngDelta },
    };

    if (options.vehicleType) {
        const normalizedType = normalizeCaptainVehicleType(options.vehicleType);
        if (normalizedType) {
            query['vehicle.vehicleType'] = normalizedType;
        }
    }

    if (Array.isArray(options.excludeCaptainIds) && options.excludeCaptainIds.length > 0) {
        query._id = { $nin: options.excludeCaptainIds };
    }

    if (Array.isArray(options.freshCaptainIds)) {
        if (options.freshCaptainIds.length === 0) {
            return [];
        }
        if (query._id) {
            query._id.$in = options.freshCaptainIds;
        } else {
            query._id = { $in: options.freshCaptainIds };
        }
    }

    const candidates = await captainModel.find(query).lean();
    const respectCaptainRadius = Boolean(options.respectCaptainRadius);
    const paymentMethod = options.paymentMethod ? String(options.paymentMethod).toLowerCase() : null;

    const matched = candidates.filter((captain) => {
        if (
            typeof captain.location?.lat !== 'number' ||
            typeof captain.location?.lng !== 'number'
        ) {
            return false;
        }
        const distKm = haversineDistanceKm(numericLat, numericLng, captain.location.lat, captain.location.lng);
        const effectiveRadius = respectCaptainRadius
            ? Math.min(15, Math.max(1, Number(captain.preferences?.maxPickupKm) || radiusKm))
            : radiusKm;
        if (distKm > effectiveRadius) {
            return false;
        }
        if (paymentMethod === 'cash' && captain.preferences?.acceptCash === false) {
            return false;
        }
        if (paymentMethod === 'upi' && captain.preferences?.acceptUpi === false) {
            return false;
        }
        captain._distanceToPickupKm = Number(distKm.toFixed(2));
        return true;
    });

    // Prioritize closest captains (and womenSafetyPriority during late hours 19:00-06:00)
    const hour = new Date().getHours();
    const isEvening = hour >= 19 || hour < 6;
    matched.sort((a, b) => {
        const aPriority = isEvening && a.preferences?.womenSafetyPriority ? -0.5 : 0;
        const bPriority = isEvening && b.preferences?.womenSafetyPriority ? -0.5 : 0;
        return (a._distanceToPickupKm + aPriority) - (b._distanceToPickupKm + bPriority);
    });

    return matched;
};
