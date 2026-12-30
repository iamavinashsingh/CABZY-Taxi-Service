const test = require('node:test');
const assert = require('node:assert/strict');
const {
    RATE_CARDS,
    calculateDynamicFares,
    computeDistanceCharge,
    buildReceiptBreakdown,
    normalizeRideVehicleType,
    normalizeCaptainVehicleType,
} = require('../services/pricing.service');
const { createTtlCache, getTransportModeForVehicle } = require('../services/maps.service');
const { classifyWeather, getWeatherForCoordinates } = require('../services/weather.service');
const { estimatePickupEta } = require('../socket');
const { errorHandler } = require('../middlewares/security.middleware');
const rideRouter = require('../routes/ride.routes');

// Helper: build a Date matching a specific wall-clock time in Asia/Kolkata (UTC+05:30)
function istDate(year, month, day, hour, minute) {
    const utcMs = Date.UTC(year, month - 1, day, hour, minute) - (5 * 60 + 30) * 60 * 1000;
    return new Date(utcMs);
}

test('off-peak standard hours produce 1.0x multiplier with no false zero-captain surge', () => {
    // Wednesday 2026-01-14 14:00 IST (standard weekday afternoon)
    const result = calculateDynamicFares({
        distanceKm: 5,
        durationMin: 15,
        baseDurationMin: 15,
        trafficRatio: 1,
        supplyDemand: {
            auto: { availableCaptains: 0, pendingRequests: 0 },
            car: { availableCaptains: 0, pendingRequests: 0 },
            bike: { availableCaptains: 0, pendingRequests: 0 },
        },
        now: istDate(2026, 1, 14, 14, 0),
        timeZone: 'Asia/Kolkata',
    });

    assert.equal(typeof result.auto, 'number');
    assert.equal(typeof result.car, 'number');
    assert.equal(typeof result.bike, 'number');
    assert.equal(result.breakdown.auto.surgeMultiplier, 1);
    assert.equal(result.breakdown.car.surgeMultiplier, 1);
    assert.equal(result.breakdown.bike.surgeMultiplier, 1);
    assert.equal(result.meta.timeBand, 'standard');
    assert.equal(result.meta.trafficLevel, 'light');
    assert.equal(result.meta.factors.length, 0);
    assert.ok(result.bike < result.auto && result.auto < result.car);
    assert.ok(new Date(result.meta.quoteExpiresAt).getTime() > new Date(result.meta.quotedAt).getTime());
});

test('morning office hours, evening office hours, late-night, and midnight pricing adjust realistically', () => {
    const baseInput = {
        distanceKm: 8,
        durationMin: 22,
        baseDurationMin: 22,
        trafficRatio: 1,
        timeZone: 'Asia/Kolkata',
    };

    const offPeak = calculateDynamicFares({ ...baseInput, now: istDate(2026, 1, 14, 14, 0) });
    const morning = calculateDynamicFares({ ...baseInput, now: istDate(2026, 1, 14, 9, 0) });
    const evening = calculateDynamicFares({ ...baseInput, now: istDate(2026, 1, 14, 18, 30) });
    const lateNight = calculateDynamicFares({ ...baseInput, now: istDate(2026, 1, 14, 22, 45) });
    const midnight = calculateDynamicFares({ ...baseInput, now: istDate(2026, 1, 15, 1, 0) });
    const fridayEve = calculateDynamicFares({ ...baseInput, now: istDate(2026, 1, 16, 19, 0) });

    assert.equal(morning.meta.timeBand, 'morning_peak');
    assert.equal(evening.meta.timeBand, 'evening_peak');
    assert.equal(lateNight.meta.timeBand, 'late_night');
    assert.equal(midnight.meta.timeBand, 'midnight');

    assert.ok(morning.car > offPeak.car);
    assert.ok(evening.car > morning.car);
    assert.ok(fridayEve.car > evening.car);
    assert.ok(midnight.car > lateNight.car);
    assert.ok(midnight.breakdown.auto.surgeMultiplier >= midnight.breakdown.car.surgeMultiplier);
});

test('classifyWeather maps WMO codes, rainfall thresholds, fog, snow, and extreme heat', () => {
    assert.equal(classifyWeather({ weather_code: 0, temperature_2m: 28 }).condition, 'clear');
    assert.equal(classifyWeather({ weather_code: 2, temperature_2m: 26 }).condition, 'cloudy');
    assert.equal(classifyWeather({ weather_code: 53, precipitation: 0.8 }).condition, 'light_rain');
    assert.equal(classifyWeather({ weather_code: 63, precipitation: 3.5 }).condition, 'moderate_rain');
    assert.equal(classifyWeather({ weather_code: 61, precipitation: 9.0 }).condition, 'heavy_rain');
    assert.equal(classifyWeather({ weather_code: 95, precipitation: 12.0 }).condition, 'thunderstorm');
    assert.equal(classifyWeather({ weather_code: 73, temperature_2m: -2 }).condition, 'snow');
    assert.equal(classifyWeather({ weather_code: 45, temperature_2m: 12 }).condition, 'fog');
    assert.equal(classifyWeather({ weather_code: 0, temperature_2m: 42.5 }).condition, 'extreme_heat');
    assert.equal(classifyWeather({ weather_code: 0, wind_speed_10m: 50 }).condition, 'strong_wind');
});

test('rain, thunderstorm, and extreme heat affect pricing with vehicle-specific sensitivity', () => {
    const baseInput = {
        distanceKm: 7,
        durationMin: 20,
        baseDurationMin: 20,
        trafficRatio: 1,
        now: istDate(2026, 1, 14, 14, 0),
        timeZone: 'Asia/Kolkata',
    };

    const clear = calculateDynamicFares({
        ...baseInput,
        weather: classifyWeather({ weather_code: 0, temperature_2m: 27 }),
    });
    const lightRain = calculateDynamicFares({
        ...baseInput,
        weather: classifyWeather({ weather_code: 61, precipitation: 1.0, temperature_2m: 24 }),
    });
    const heavyRain = calculateDynamicFares({
        ...baseInput,
        weather: classifyWeather({ weather_code: 65, precipitation: 10.2, temperature_2m: 22 }),
    });
    const storm = calculateDynamicFares({
        ...baseInput,
        weather: classifyWeather({ weather_code: 95, precipitation: 14.0, temperature_2m: 21 }),
    });
    const heat = calculateDynamicFares({
        ...baseInput,
        weather: classifyWeather({ weather_code: 0, temperature_2m: 43 }),
    });

    assert.equal(clear.car, calculateDynamicFares(baseInput).car);
    assert.ok(lightRain.car > clear.car);
    assert.ok(heavyRain.car > lightRain.car);
    assert.ok(storm.car > heavyRain.car);
    assert.ok(storm.meta.factors.some((f) => f.code === 'weather_thunderstorm'));
    assert.equal(storm.meta.weather.condition, 'thunderstorm');

    // Extreme heat lifts AC cars more than open bikes
    assert.ok(heat.breakdown.car.surgeMultiplier > heat.breakdown.bike.surgeMultiplier);
});

test('getWeatherForCoordinates caches responses and fails open on upstream error', async () => {
    let calls = 0;
    const okClient = {
        async get() {
            calls += 1;
            return {
                data: {
                    current: {
                        weather_code: 63,
                        temperature_2m: 25.4,
                        precipitation: 3.1,
                        wind_speed_10m: 14.2,
                        time: '2026-12-30T13:30:00Z',
                    },
                },
            };
        },
    };

    const first = await getWeatherForCoordinates(19.076, 72.8777, {
        allowInTest: true,
        httpClient: okClient,
    });
    const second = await getWeatherForCoordinates(19.0761, 72.8778, {
        allowInTest: true,
        httpClient: okClient,
    });

    assert.equal(first.condition, 'moderate_rain');
    assert.equal(second.condition, 'moderate_rain');
    assert.equal(calls, 1);

    const failingClient = {
        async get() {
            throw new Error('upstream timeout');
        },
    };
    const fallback = await getWeatherForCoordinates(12.9716, 77.5946, {
        allowInTest: true,
        httpClient: failingClient,
    });
    assert.equal(fallback, null);
});

test('live traffic ratio drives moderate and heavy traffic surcharges', () => {
    const now = istDate(2026, 1, 14, 14, 0);
    const light = calculateDynamicFares({
        distanceKm: 10,
        durationMin: 20,
        baseDurationMin: 20,
        trafficRatio: 1.05,
        now,
        timeZone: 'Asia/Kolkata',
    });
    const moderate = calculateDynamicFares({
        distanceKm: 10,
        durationMin: 24,
        baseDurationMin: 20,
        trafficRatio: 1.2,
        now,
        timeZone: 'Asia/Kolkata',
    });
    const heavy = calculateDynamicFares({
        distanceKm: 10,
        durationMin: 34,
        baseDurationMin: 20,
        trafficRatio: 1.7,
        now,
        timeZone: 'Asia/Kolkata',
    });

    assert.equal(light.meta.trafficLevel, 'light');
    assert.equal(moderate.meta.trafficLevel, 'moderate');
    assert.equal(heavy.meta.trafficLevel, 'heavy');
    assert.ok(moderate.car > light.car);
    assert.ok(heavy.car > moderate.car);
});

test('supply/demand surge respects vehicle caps and handles zero available captains safely', () => {
    const now = istDate(2026, 1, 16, 19, 0); // Friday evening rush
    const extreme = calculateDynamicFares({
        distanceKm: 6,
        durationMin: 25,
        baseDurationMin: 14,
        trafficRatio: 1.79,
        supplyDemand: {
            auto: { availableCaptains: 1, pendingRequests: 25 },
            car: { availableCaptains: 1, pendingRequests: 25 },
            bike: { availableCaptains: 1, pendingRequests: 25 },
        },
        now,
        timeZone: 'Asia/Kolkata',
    });

    assert.equal(extreme.breakdown.bike.surgeMultiplier, RATE_CARDS.bike.maxSurge);
    assert.equal(extreme.breakdown.auto.surgeMultiplier, RATE_CARDS.auto.maxSurge);
    assert.equal(extreme.breakdown.car.surgeMultiplier, RATE_CARDS.car.maxSurge);

    const zeroSupply = calculateDynamicFares({
        distanceKm: 5,
        durationMin: 15,
        baseDurationMin: 15,
        supplyDemand: {
            car: { availableCaptains: 0, pendingRequests: 2 },
        },
        now: istDate(2026, 1, 14, 14, 0),
        timeZone: 'Asia/Kolkata',
    });
    assert.ok(Number.isFinite(zeroSupply.car));
    assert.ok(zeroSupply.breakdown.car.surgeMultiplier > 1);
    assert.ok(zeroSupply.breakdown.car.surgeMultiplier <= RATE_CARDS.car.maxSurge);
    assert.ok(zeroSupply.breakdown.car.factors.some((f) => f.code === 'low_supply'));
});

test('distance slabs taper for long trips and minimum fare floor applies to short trips', () => {
    const shortRatePerKm = computeDistanceCharge(2, RATE_CARDS.car.slabs) / 2;
    const longRatePerKm = computeDistanceCharge(25, RATE_CARDS.car.slabs) / 25;
    assert.ok(longRatePerKm < shortRatePerKm);

    const microTrip = calculateDynamicFares({
        distanceKm: 0.2,
        durationMin: 1,
        baseDurationMin: 1,
        now: istDate(2026, 1, 14, 14, 0),
        timeZone: 'Asia/Kolkata',
    });
    assert.equal(microTrip.breakdown.car.minFareApplied, true);
    assert.equal(microTrip.breakdown.car.rideSubtotal, RATE_CARDS.car.minFare);
    assert.equal(
        microTrip.breakdown.car.rideSubtotal +
            microTrip.breakdown.car.bookingFee +
            microTrip.breakdown.car.tax,
        microTrip.car
    );
});

test('buildReceiptBreakdown keeps line items exact for rider and captain', () => {
    const ride = {
        _id: '671234567890abcdef123456',
        status: 'completed',
        vehicleType: 'car',
        fare: 200,
        distance: 8.4,
        duration: 21,
        pickup: 'Connaught Place',
        destination: 'Cyber Hub',
    };

    const userReceipt = buildReceiptBreakdown(ride, 'user');
    assert.equal(
        userReceipt.lineItems.rideCharge +
            userReceipt.lineItems.bookingFee +
            userReceipt.lineItems.tax,
        200
    );
    assert.equal(userReceipt.captainSettlement, undefined);

    const captainReceipt = buildReceiptBreakdown(ride, 'captain');
    assert.equal(
        captainReceipt.captainSettlement.platformFee +
            captainReceipt.captainSettlement.netEarnings,
        200
    );
});

test('vehicle type normalization maps bike and motorcycle consistently', () => {
    assert.equal(normalizeRideVehicleType('motorcycle'), 'bike');
    assert.equal(normalizeRideVehicleType('bike'), 'bike');
    assert.equal(normalizeCaptainVehicleType('bike'), 'motorcycle');
    assert.equal(normalizeCaptainVehicleType('motorcycle'), 'motorcycle');
    assert.equal(getTransportModeForVehicle('bike'), 'scooter');
    assert.equal(getTransportModeForVehicle('car'), 'car');
});

test('maps TTL cache expires stale entries and enforces maxSize', async () => {
    const cache = createTtlCache({ ttlMs: 25, maxSize: 2 });
    cache.set('a', 1);
    cache.set('b', 2);
    assert.equal(cache.get('a'), 1);
    cache.set('c', 3); // Evicts oldest ('a')
    assert.equal(cache.get('a'), undefined);
    assert.equal(cache.get('c'), 3);
    assert.equal(cache.size(), 2);

    await new Promise((resolve) => setTimeout(resolve, 40));
    assert.equal(cache.get('c'), undefined);
});

test('estimatePickupEta calculates sensible ETA and distance', () => {
    const eta = estimatePickupEta(
        { lat: 28.6139, lng: 77.209 },
        { lat: 28.6304, lng: 77.2177 },
        'car'
    );
    assert.ok(eta.distanceKm > 1.5 && eta.distanceKm < 2.5);
    assert.ok(eta.etaMinutes >= 3 && eta.etaMinutes <= 8);

    const missing = estimatePickupEta(null, { lat: 28.6, lng: 77.2 }, 'car');
    assert.equal(missing.distanceKm, null);
    assert.equal(missing.etaMinutes, null);
});

test('ride routes register static routes before /:rideId and expose POST + GET /start-ride', () => {
    const routeEntries = rideRouter.stack
        .filter((layer) => layer.route)
        .map((layer) => ({
            path: layer.route.path,
            methods: layer.route.methods,
        }));

    const startRoutes = routeEntries.filter((r) => r.path === '/start-ride');
    assert.ok(startRoutes.some((r) => r.methods.post));
    assert.ok(startRoutes.some((r) => r.methods.get));

    const paramIndex = routeEntries.findIndex((r) => r.path === '/:rideId');
    assert.ok(paramIndex > 0);

    for (const staticPath of ['/history', '/captain/history', '/active', '/captain/active']) {
        const idx = routeEntries.findIndex((r) => r.path === staticPath);
        assert.ok(idx >= 0 && idx < paramIndex, `${staticPath} must precede /:rideId`);
    }
});

test('errorHandler preserves activeRideId on 409 conflicts', () => {
    let statusCode = 200;
    let payload = null;
    const res = {
        headersSent: false,
        status(code) { statusCode = code; return this; },
        json(body) { payload = body; return this; },
    };

    const conflictErr = new Error('You already have an active ride.');
    conflictErr.statusCode = 409;
    conflictErr.activeRideId = '671234567890abcdef123456';

    errorHandler(conflictErr, {}, res, () => {});
    assert.equal(statusCode, 409);
    assert.equal(payload.activeRideId, '671234567890abcdef123456');
});
