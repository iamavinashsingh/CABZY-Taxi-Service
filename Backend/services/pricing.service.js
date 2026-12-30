const TAX_RATE = 0.05;
const PLATFORM_FEE_RATE = 0.25;
const QUOTE_TTL_MS = 5 * 60 * 1000;
const DEFAULT_TIMEZONE = 'Asia/Kolkata';
const QUOTE_VERSION = 'dynamic-v1';

const RATE_CARDS = {
    auto: {
        baseFare: 25,
        slabs: [
            { uptoKm: 3, rate: 8.5 },
            { uptoKm: 12, rate: 7.5 },
            { uptoKm: Infinity, rate: 7.0 },
        ],
        perMinute: 1.15,
        minFare: 40,
        bookingFee: 5,
        surgeElasticity: 0.9,
        nightLift: 0.25,
        midnightLift: 0.3,
        rainSensitivity: 1.1,
        heatSensitivity: 0.95,
        maxSurge: 2.0,
    },
    car: {
        baseFare: 45,
        slabs: [
            { uptoKm: 3, rate: 13.5 },
            { uptoKm: 12, rate: 12.0 },
            { uptoKm: Infinity, rate: 10.5 },
        ],
        perMinute: 2.0,
        minFare: 75,
        bookingFee: 8,
        surgeElasticity: 1.0,
        nightLift: 0.2,
        midnightLift: 0.25,
        rainSensitivity: 1.0,
        heatSensitivity: 1.2,
        maxSurge: 2.2,
    },
    bike: {
        baseFare: 18,
        slabs: [
            { uptoKm: 3, rate: 6.0 },
            { uptoKm: 12, rate: 5.25 },
            { uptoKm: Infinity, rate: 4.75 },
        ],
        perMinute: 0.9,
        minFare: 25,
        bookingFee: 3,
        surgeElasticity: 0.75,
        nightLift: 0.15,
        midnightLift: 0.2,
        rainSensitivity: 1.15,
        heatSensitivity: 0.6,
        maxSurge: 1.8,
    },
};

const WEATHER_BASE_LIFTS = {
    thunderstorm: 0.35,
    heavy_rain: 0.28,
    snow: 0.25,
    moderate_rain: 0.18,
    light_rain: 0.1,
    fog: 0.1,
    extreme_heat: 0.1,
    strong_wind: 0.08,
};

const VEHICLE_TYPES = ['auto', 'car', 'bike'];

function normalizeRideVehicleType(value) {
    if (value === 'motorcycle' || value === 'bike') return 'bike';
    if (value === 'auto') return 'auto';
    if (value === 'car') return 'car';
    return null;
}

function normalizeCaptainVehicleType(value) {
    if (value === 'bike' || value === 'motorcycle') return 'motorcycle';
    if (value === 'auto') return 'auto';
    if (value === 'car') return 'car';
    return null;
}

function computeDistanceCharge(distanceKm, slabs) {
    let remaining = Math.max(0, Number(distanceKm) || 0);
    let prevLimit = 0;
    let charge = 0;

    for (const slab of slabs) {
        if (remaining <= 0) break;
        const span = slab.uptoKm === Infinity ? remaining : Math.max(0, slab.uptoKm - prevLimit);
        const billable = Math.min(remaining, span);
        charge += billable * slab.rate;
        remaining -= billable;
        prevLimit = slab.uptoKm;
    }

    return Number(charge.toFixed(2));
}

function getLocalClock(dateInput, timeZone = DEFAULT_TIMEZONE) {
    const date = dateInput instanceof Date ? dateInput : new Date(dateInput || Date.now());
    let resolvedTz = timeZone;
    let formatter;

    try {
        formatter = new Intl.DateTimeFormat('en-US', {
            timeZone: resolvedTz,
            weekday: 'short',
            hour: '2-digit',
            minute: '2-digit',
            hourCycle: 'h23',
        });
    } catch (_err) {
        resolvedTz = 'UTC';
        formatter = new Intl.DateTimeFormat('en-US', {
            timeZone: resolvedTz,
            weekday: 'short',
            hour: '2-digit',
            minute: '2-digit',
            hourCycle: 'h23',
        });
    }

    const parts = formatter.formatToParts(date);
    const map = {};
    for (const part of parts) {
        map[part.type] = part.value;
    }

    const weekday = map.weekday || 'Mon';
    const hour = Number(map.hour) % 24;
    const minute = Number(map.minute) || 0;
    const minutesOfDay = hour * 60 + minute;
    const isWeekend = weekday === 'Sat' || weekday === 'Sun';
    const isSocialWeekend = weekday === 'Fri' || isWeekend;

    return {
        date,
        timezone: resolvedTz,
        weekday,
        hour,
        minute,
        minutesOfDay,
        isWeekend,
        isSocialWeekend,
    };
}

function evaluateTimeBand(clock, vehicleConfig) {
    const t = clock.minutesOfDay;
    const isWeekday = !clock.isWeekend;

    // Deep midnight window (23:30–04:00) carries stronger night surcharge than shoulder hours
    if (t >= 23 * 60 + 30 || t < 4 * 60) {
        return {
            code: 'midnight',
            label: 'Midnight service',
            lift: vehicleConfig.midnightLift,
        };
    }

    if (t >= 22 * 60 + 30 || t < 5 * 60) {
        return {
            code: 'late_night',
            label: 'Late-night service',
            lift: vehicleConfig.nightLift,
        };
    }

    if (isWeekday && t >= 8 * 60 && t < 10 * 60 + 30) {
        return {
            code: 'morning_peak',
            label: 'Morning office hours',
            lift: 0.15,
        };
    }

    if (isWeekday && t >= 17 * 60 + 30 && t < 21 * 60) {
        return {
            code: 'evening_peak',
            label: 'Evening office hours',
            lift: 0.25,
        };
    }

    return {
        code: 'standard',
        label: 'Standard hours',
        lift: 0,
    };
}

function evaluateWeatherFactor(weather, vehicleConfig) {
    if (!weather || typeof weather !== 'object') {
        return { code: null, label: null, lift: 0 };
    }

    const baseLift = WEATHER_BASE_LIFTS[weather.condition] || 0;
    if (baseLift <= 0) {
        return { code: null, label: null, lift: 0 };
    }

    const sensitivity = weather.condition === 'extreme_heat'
        ? vehicleConfig.heatSensitivity
        : weather.condition === 'fog' || weather.condition === 'strong_wind'
            ? 1.0
            : vehicleConfig.rainSensitivity;

    const lift = Number((baseLift * sensitivity).toFixed(3));
    return {
        code: `weather_${weather.condition}`,
        label: weather.label || 'Weather demand',
        lift,
    };
}

function evaluateWeekendAdjustment(clock) {
    const t = clock.minutesOfDay;
    if (clock.isSocialWeekend && t >= 18 * 60 && t < 22 * 60 + 30) {
        return {
            code: 'weekend_evening',
            label: 'Weekend evening demand',
            lift: 0.08,
        };
    }
    if (clock.isWeekend && t >= 11 * 60 && t < 18 * 60) {
        return {
            code: 'weekend_day',
            label: 'Weekend demand',
            lift: 0.06,
        };
    }
    return {
        code: null,
        label: null,
        lift: 0,
    };
}

function evaluateTrafficFactor(trafficRatio) {
    const ratio = Number.isFinite(trafficRatio) ? Math.max(1, trafficRatio) : 1;
    if (ratio >= 1.3) {
        const lift = Math.min(0.35, Number((0.12 + (ratio - 1.3) * 0.45).toFixed(3)));
        return {
            level: 'heavy',
            ratio: Number(ratio.toFixed(2)),
            code: 'heavy_traffic',
            label: 'Heavy live traffic',
            lift,
        };
    }
    if (ratio >= 1.12) {
        const lift = Math.min(0.12, Number(((ratio - 1.1) * 0.6).toFixed(3)));
        return {
            level: 'moderate',
            ratio: Number(ratio.toFixed(2)),
            code: 'moderate_traffic',
            label: 'Moderate live traffic',
            lift,
        };
    }
    return {
        level: 'light',
        ratio: Number(ratio.toFixed(2)),
        code: null,
        label: null,
        lift: 0,
    };
}

function evaluateSupplyDemand(entry = {}) {
    const pendingRequests = Math.max(0, Math.floor(Number(entry.pendingRequests) || 0));
    const availableCaptains = Math.max(0, Math.floor(Number(entry.availableCaptains) || 0));

    if (pendingRequests === 0) {
        return {
            availableCaptains,
            pendingRequests,
            ratio: 0,
            code: null,
            label: null,
            lift: 0,
        };
    }

    if (availableCaptains === 0) {
        const lift = Math.min(0.6, Number((0.3 + (pendingRequests - 1) * 0.1).toFixed(3)));
        return {
            availableCaptains,
            pendingRequests,
            ratio: pendingRequests,
            code: 'low_supply',
            label: 'Very few nearby captains',
            lift,
        };
    }

    const ratio = Number((pendingRequests / availableCaptains).toFixed(2));
    if (ratio > 0.75) {
        const lift = Math.min(0.65, Number(((ratio - 0.75) * 0.45).toFixed(3)));
        return {
            availableCaptains,
            pendingRequests,
            ratio,
            code: 'high_demand',
            label: 'High demand nearby',
            lift,
        };
    }

    return {
        availableCaptains,
        pendingRequests,
        ratio,
        code: null,
        label: null,
        lift: 0,
    };
}

function roundMultiplier(value, min = 1, max = 2.2) {
    const stepped = Math.round(value * 20) / 20;
    const clamped = Math.min(max, Math.max(min, stepped));
    return Number(clamped.toFixed(2));
}

function calculateDynamicFares({
    distanceKm,
    durationMin,
    baseDurationMin,
    trafficRatio,
    supplyDemand = {},
    weather = null,
    now = new Date(),
    timeZone = process.env.PRICING_TIMEZONE || DEFAULT_TIMEZONE,
}) {
    const safeDistanceKm = Math.max(0.1, Number(distanceKm) || 0.1);
    const safeDurationMin = Math.max(1, Number(durationMin) || 1);
    const safeBaseDurationMin = Math.max(1, Number(baseDurationMin) || safeDurationMin);
    const derivedTrafficRatio = Number.isFinite(Number(trafficRatio))
        ? Math.max(1, Number(trafficRatio))
        : Math.max(1, safeDurationMin / safeBaseDurationMin);

    const clock = getLocalClock(now, timeZone);
    const weekendFactor = evaluateWeekendAdjustment(clock);
    const trafficFactor = evaluateTrafficFactor(derivedTrafficRatio);

    const fares = {};
    const breakdown = {};
    const supplySummary = {};
    const sharedFactorsMap = new Map();

    const carTimeBand = evaluateTimeBand(clock, RATE_CARDS.car);
    const carWeatherFactor = evaluateWeatherFactor(weather, RATE_CARDS.car);
    if (carTimeBand.lift > 0) {
        sharedFactorsMap.set(carTimeBand.code, {
            code: carTimeBand.code,
            label: carTimeBand.label,
            impact: Number(carTimeBand.lift.toFixed(2)),
        });
    }
    if (weekendFactor.lift > 0) {
        sharedFactorsMap.set(weekendFactor.code, {
            code: weekendFactor.code,
            label: weekendFactor.label,
            impact: Number(weekendFactor.lift.toFixed(2)),
        });
    }
    if (carWeatherFactor.lift > 0) {
        sharedFactorsMap.set(carWeatherFactor.code, {
            code: carWeatherFactor.code,
            label: carWeatherFactor.label,
            impact: Number(carWeatherFactor.lift.toFixed(2)),
        });
    }
    if (trafficFactor.lift > 0) {
        sharedFactorsMap.set(trafficFactor.code, {
            code: trafficFactor.code,
            label: trafficFactor.label,
            impact: Number(trafficFactor.lift.toFixed(2)),
        });
    }

    for (const vehicleType of VEHICLE_TYPES) {
        const config = RATE_CARDS[vehicleType];
        const timeBand = evaluateTimeBand(clock, config);
        const weatherFactor = evaluateWeatherFactor(weather, config);
        const sd = evaluateSupplyDemand(supplyDemand[vehicleType]);

        supplySummary[vehicleType] = {
            availableCaptains: sd.availableCaptains,
            pendingRequests: sd.pendingRequests,
            ratio: sd.ratio,
        };

        const factors = [];
        if (timeBand.lift > 0) {
            factors.push({
                code: timeBand.code,
                label: timeBand.label,
                impact: Number(timeBand.lift.toFixed(2)),
            });
        }
        if (weekendFactor.lift > 0) {
            factors.push({
                code: weekendFactor.code,
                label: weekendFactor.label,
                impact: Number(weekendFactor.lift.toFixed(2)),
            });
        }
        if (weatherFactor.lift > 0) {
            factors.push({
                code: weatherFactor.code,
                label: weatherFactor.label,
                impact: Number(weatherFactor.lift.toFixed(2)),
            });
        }
        if (trafficFactor.lift > 0) {
            factors.push({
                code: trafficFactor.code,
                label: trafficFactor.label,
                impact: Number(trafficFactor.lift.toFixed(2)),
            });
        }
        if (sd.lift > 0) {
            factors.push({
                code: sd.code,
                label: sd.label,
                impact: Number(sd.lift.toFixed(2)),
            });
            if (!sharedFactorsMap.has(sd.code)) {
                sharedFactorsMap.set(sd.code, {
                    code: sd.code,
                    label: sd.label,
                    impact: Number(sd.lift.toFixed(2)),
                });
            }
        }

        const rawLift = timeBand.lift + weekendFactor.lift + weatherFactor.lift + trafficFactor.lift + sd.lift;
        const surgeMultiplier = roundMultiplier(
            1 + rawLift * config.surgeElasticity,
            1,
            config.maxSurge
        );

        const distanceCharge = computeDistanceCharge(safeDistanceKm, config.slabs);
        const timeCharge = Number((safeDurationMin * config.perMinute).toFixed(2));
        const baseSubtotal = Number((config.baseFare + distanceCharge + timeCharge).toFixed(2));
        const roundedBaseSubtotal = Math.round(baseSubtotal);
        const surgeCharge = Math.max(0, Math.round(baseSubtotal * (surgeMultiplier - 1)));
        const preFloorSubtotal = roundedBaseSubtotal + surgeCharge;
        const minFareApplied = preFloorSubtotal < config.minFare;
        const rideSubtotal = minFareApplied ? config.minFare : preFloorSubtotal;
        const bookingFee = config.bookingFee;
        const tax = Math.round((rideSubtotal + bookingFee) * TAX_RATE);
        const total = Math.round(rideSubtotal + bookingFee + tax);

        fares[vehicleType] = total;
        breakdown[vehicleType] = {
            baseFare: config.baseFare,
            distanceCharge: Math.round(distanceCharge),
            timeCharge: Math.round(timeCharge),
            baseSubtotal: roundedBaseSubtotal,
            surgeMultiplier,
            surgeCharge,
            minFareApplied,
            minFare: config.minFare,
            rideSubtotal,
            bookingFee,
            taxRate: TAX_RATE,
            tax,
            total,
            factors,
        };
    }

    const quotedAtMs = clock.date.getTime();
    const meta = {
        currency: 'INR',
        distanceKm: Number(safeDistanceKm.toFixed(1)),
        durationMin: Math.round(safeDurationMin),
        baseDurationMin: Math.round(safeBaseDurationMin),
        trafficRatio: trafficFactor.ratio,
        trafficLevel: trafficFactor.level,
        timeBand: carTimeBand.code,
        isWeekend: clock.isWeekend,
        timezone: clock.timezone,
        quotedAt: new Date(quotedAtMs).toISOString(),
        quoteExpiresAt: new Date(quotedAtMs + QUOTE_TTL_MS).toISOString(),
        quoteVersion: QUOTE_VERSION,
        supplyDemand: supplySummary,
        weather: weather
            ? {
                condition: weather.condition,
                label: weather.label,
                severity: weather.severity,
                temperatureC: weather.temperatureC,
                precipitationMm: weather.precipitationMm,
                windSpeedKmh: weather.windSpeedKmh,
                observedAt: weather.observedAt,
                source: weather.source,
            }
            : null,
        factors: Array.from(sharedFactorsMap.values()),
    };

    return {
        ...fares,
        meta,
        breakdown,
    };
}

const PAYMENT_LABELS = {
    cash: 'Cash',
    upi: 'UPI',
    card: 'Card',
    wallet: 'Cabzy Wallet',
};

function buildReceiptBreakdown(ride, actorRole = 'user') {
    const vehicleType = normalizeRideVehicleType(ride?.vehicleType) || 'car';
    const config = RATE_CARDS[vehicleType];
    const totalFare = Math.max(0, Math.round(Number(ride?.fare) || 0));
    const estimatedTax = Math.round(totalFare - totalFare / (1 + TAX_RATE));
    const bookingFee = totalFare > config.bookingFee + estimatedTax ? config.bookingFee : 0;
    const rideCharge = Math.max(0, totalFare - bookingFee - estimatedTax);
    const paymentKey = String(ride?.paymentMethod || 'cash').toLowerCase();

    const receipt = {
        receiptId: `CBZ-${String(ride?._id || '').slice(-8).toUpperCase()}`,
        rideId: ride?._id,
        status: ride?.status,
        currency: 'INR',
        vehicleType,
        pickup: ride?.pickup || '',
        destination: ride?.destination || '',
        distanceKm: Number(ride?.distance) || 0,
        durationMin: Math.round(Number(ride?.duration) || 0),
        createdAt: ride?.createdAt || null,
        completedAt: ride?.completedAt || null,
        paymentMethod: PAYMENT_LABELS[paymentKey] || 'Cash',
        paymentStatus: ride?.paymentStatus || (ride?.status === 'completed' ? 'paid' : 'pending'),
        lineItems: {
            rideCharge,
            bookingFee,
            taxRate: TAX_RATE,
            tax: estimatedTax,
            totalFare,
        },
        note: 'Tax and booking fee are derived from the locked-in trip fare.',
    };

    if (actorRole === 'captain') {
        const netEarnings = Math.round(totalFare * (1 - PLATFORM_FEE_RATE));
        const platformFee = Math.max(0, totalFare - netEarnings);
        receipt.captainSettlement = {
            grossFare: totalFare,
            platformFeeRate: PLATFORM_FEE_RATE,
            platformFee,
            netEarnings,
        };
    }

    return receipt;
}

module.exports = {
    RATE_CARDS,
    TAX_RATE,
    PLATFORM_FEE_RATE,
    QUOTE_TTL_MS,
    VEHICLE_TYPES,
    normalizeRideVehicleType,
    normalizeCaptainVehicleType,
    computeDistanceCharge,
    calculateDynamicFares,
    buildReceiptBreakdown,
};
