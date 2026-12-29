const axios = require('axios');
const captainModel = require('../models/captain.model');

const getApiKey = () => process.env.HERE_MAPS_API_KEY;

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

module.exports.parseCoordinateString = parseCoordinateString;

module.exports.getAddressCoordinate = async (address) => {
    const apiKey = getApiKey();
    if (!apiKey) {
        const err = new Error('Maps service is not configured');
        err.statusCode = 503;
        throw err;
    }

    const url = 'https://geocode.search.hereapi.com/v1/geocode';
    const response = await axios.get(url, {
        params: { q: address, apikey: apiKey },
        timeout: 8000,
    });

    const items = response.data?.items || [];
    if (items.length > 0 && items[0].position) {
        return {
            lat: items[0].position.lat,
            lng: items[0].position.lng,
        };
    }

    const error = new Error('Unable to fetch coordinates');
    error.statusCode = 404;
    throw error;
};

module.exports.getDistanceTime = async (origin, destination) => {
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

    const url = 'https://router.hereapi.com/v8/routes';
    const response = await axios.get(url, {
        params: {
            transportMode: 'car',
            origin: `${originCoords.lat},${originCoords.lng}`,
            destination: `${destCoords.lat},${destCoords.lng}`,
            return: 'summary',
            apikey: apiKey,
        },
        timeout: 8000,
    });

    const routes = response.data?.routes || [];
    if (routes.length > 0 && routes[0].sections?.[0]?.summary) {
        const summary = routes[0].sections[0].summary;
        return {
            distance: summary.length / 1000,
            duration: summary.baseDuration / 60,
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
    return items
        .filter((item) => item?.title)
        .map((item) => ({
            title: item.title,
            address: item.address?.label || item.title,
            position: item.position || null,
        }));
};

module.exports.getCaptainsInTheRadius = async (lat, lng, radius = 5) => {
    const numericLat = Number(lat);
    const numericLng = Number(lng);
    const radiusKm = Math.max(1, Number(radius) || 5);

    if (!Number.isFinite(numericLat) || !Number.isFinite(numericLng)) {
        return [];
    }

    const latDelta = radiusKm / 111;
    const lngScale = Math.max(0.1, Math.cos(toRadians(numericLat)));
    const lngDelta = radiusKm / (111 * lngScale);

    const candidates = await captainModel.find({
        socketId: { $ne: null },
        status: { $ne: 'inactive' },
        'location.lat': { $gte: numericLat - latDelta, $lte: numericLat + latDelta },
        'location.lng': { $gte: numericLng - lngDelta, $lte: numericLng + lngDelta },
    }).lean();

    return candidates.filter((captain) => {
        if (
            typeof captain.location?.lat !== 'number' ||
            typeof captain.location?.lng !== 'number'
        ) {
            return false;
        }
        return haversineDistanceKm(numericLat, numericLng, captain.location.lat, captain.location.lng) <= radiusKm;
    });
};
