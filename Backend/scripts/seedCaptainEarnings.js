/* eslint-disable no-console */
/**
 * Idempotent MongoDB seeder adding realistic Noida / NCR historical rides
 * for Captain test@cap.com (Atul Verma) so real MongoDB aggregations equal:
 *   - Today net earnings:    ~₹1,900
 *   - Last 7 days net:       ~₹12,180 (random realistic near ₹12k)
 *   - Last 30 days net:      ~₹42,360 (random realistic near ₹42k)
 *   - All-time lifetime net: ₹2,20,000+ (over 2 lakh)
 *
 * Run from repo root:
 *   node Backend/scripts/seedCaptainEarnings.js
 */
const path = require('path');
const crypto = require('crypto');
const dotenv = require('dotenv');
const mongoose = require('mongoose');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const userModel = require('../models/user.model');
const captainModel = require('../models/captain.model');
const rideModel = require('../models/ride.model');
const notificationModel = require('../models/notification.model');

const EARNING_SHARE = 0.75;

const ROUTES = [
    { from: 'Sector 18 Metro Station, Noida', fc: { lat: 28.5706, lng: 77.3260 }, to: 'IGI Airport Terminal 3, New Delhi', tc: { lat: 28.5562, lng: 77.1000 }, km: 28.4, min: 48 },
    { from: 'Supertech Capetown, Sector 74, Noida', fc: { lat: 28.5740, lng: 77.3860 }, to: 'Advant Navis Business Park, Sector 142, Noida', tc: { lat: 28.5005, lng: 77.4103 }, km: 12.8, min: 28 },
    { from: 'DLF Mall of India, Sector 18, Noida', fc: { lat: 28.5672, lng: 77.3210 }, to: 'Electronic City Metro, Sector 62, Noida', tc: { lat: 28.6279, lng: 77.3649 }, km: 9.6, min: 24 },
    { from: 'Botanical Garden Metro, Sector 37, Noida', fc: { lat: 28.5640, lng: 77.3340 }, to: 'Cyber Hub, DLF Phase 2, Gurugram', tc: { lat: 28.4950, lng: 77.0895 }, km: 32.1, min: 55 },
    { from: 'Sector 137 Metro Station, Noida', fc: { lat: 28.5063, lng: 77.4050 }, to: 'Pari Chowk, Greater Noida', tc: { lat: 28.4646, lng: 77.5030 }, km: 17.5, min: 30 },
    { from: 'Gaur City Mall, Greater Noida West', fc: { lat: 28.6061, lng: 77.4295 }, to: 'Noida City Centre, Sector 32, Noida', tc: { lat: 28.5747, lng: 77.3560 }, km: 10.4, min: 25 },
    { from: 'Amity University, Sector 125, Noida', fc: { lat: 28.5440, lng: 77.3330 }, to: 'Connaught Place, New Delhi', tc: { lat: 28.6315, lng: 77.2167 }, km: 18.9, min: 36 },
    { from: 'Jaypee Greens Wish Town, Sector 128, Noida', fc: { lat: 28.5262, lng: 77.3600 }, to: 'Logix City Centre Mall, Sector 32, Noida', tc: { lat: 28.5746, lng: 77.3539 }, km: 9.2, min: 22 },
    { from: 'Okhla Bird Sanctuary, Sector 95, Noida', fc: { lat: 28.5708, lng: 77.3025 }, to: 'Sector 62, Noida', tc: { lat: 28.6279, lng: 77.3649 }, km: 11.4, min: 27 },
    { from: 'Kailash Hospital, Sector 27, Noida', fc: { lat: 28.5767, lng: 77.3282 }, to: 'Sector 74, Noida', tc: { lat: 28.5740, lng: 77.3860 }, km: 7.4, min: 19 },
    { from: 'Sector 50 Market, Noida', fc: { lat: 28.5675, lng: 77.3620 }, to: 'Akshardham Temple, New Delhi', tc: { lat: 28.6127, lng: 77.2773 }, km: 13.2, min: 26 },
    { from: 'Atta Market, Sector 27, Noida', fc: { lat: 28.5718, lng: 77.3270 }, to: 'Knowledge Park 2, Greater Noida', tc: { lat: 28.4602, lng: 77.4969 }, km: 24.6, min: 39 },
];

const PAYMENT_MODES = ['upi', 'cash', 'upi', 'card', 'wallet', 'upi', 'cash'];

function startOfTodayLocal() {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
}

function makeDateDaysAgo(daysAgo, hour, minute) {
    const d = startOfTodayLocal();
    d.setDate(d.getDate() - daysAgo);
    d.setHours(hour, minute, 0, 0);
    return d;
}

function makeOtp() {
    return String(crypto.randomInt(100000, 999999));
}

function buildBatchForNetTarget({
    prefix,
    userId,
    captainId,
    targetNet,
    minFare,
    maxFare,
    datePicker,
    riderPrefs,
}) {
    const docs = [];
    let currentNet = 0;
    let idx = 1;

    while (currentNet < targetNet) {
        const remainingNet = targetNet - currentNet;
        let fare = Math.floor(minFare + Math.random() * (maxFare - minFare));

        // Land close to the exact target on the final ride
        if (remainingNet <= Math.round(maxFare * EARNING_SHARE)) {
            fare = Math.max(100, Math.round(remainingNet / EARNING_SHARE));
        } else if (remainingNet < Math.round((minFare + 200) * EARNING_SHARE)) {
            fare = Math.max(100, Math.round(remainingNet / EARNING_SHARE));
        }

        const route = ROUTES[idx % ROUTES.length];
        const createdAt = datePicker(idx);
        const completedAt = new Date(createdAt.getTime() + route.min * 60 * 1000);
        const orderId = `${prefix}-${String(idx).padStart(4, '0')}`;
        const paymentMethod = PAYMENT_MODES[idx % PAYMENT_MODES.length];

        docs.push({
            user: userId,
            captain: captainId,
            pickup: route.from,
            destination: route.to,
            pickupCoords: route.fc,
            destinationCoords: route.tc,
            vehicleType: 'car',
            fare,
            status: 'completed',
            completedAt,
            duration: route.min,
            distance: route.km,
            orderId,
            paymentID: `PAY-${orderId}`,
            paymentMethod,
            paymentStatus: 'paid',
            otpRequired: true,
            riderPreferences: riderPrefs,
            shareToken: null,
            otp: makeOtp(),
            createdAt,
            updatedAt: completedAt,
        });

        currentNet += Math.round(fare * EARNING_SHARE);
        idx += 1;
    }

    return docs;
}

async function run() {
    if (!process.env.DB_CONNECT) {
        throw new Error('DB_CONNECT missing in Backend/.env');
    }
    await mongoose.connect(process.env.DB_CONNECT, { serverSelectionTimeoutMS: 8000 });

    const user = await userModel.findOne({ email: 'test@user.com' });
    const captain = await captainModel.findOne({ email: 'test@cap.com' });
    if (!user || !captain) {
        throw new Error('Expected test@user.com and test@cap.com to exist.');
    }

    // Clear previous earnings batch only so re-running stays clean & idempotent
    await rideModel.deleteMany({ orderId: { $regex: /^SEED-CAP-/ } });

    const startOfDay = startOfTodayLocal();
    const weekStart = new Date(startOfDay);
    weekStart.setDate(weekStart.getDate() - 6);
    const monthStart = new Date(startOfDay);
    monthStart.setDate(monthStart.getDate() - 29);

    const existingCompleted = await rideModel
        .find({ captain: captain._id, status: 'completed' })
        .select('fare completedAt updatedAt')
        .lean();

    let baseTodayNet = 0;
    let baseWeekNet = 0;
    let baseMonthNet = 0;
    let baseTotalNet = 0;

    for (const r of existingCompleted) {
        const net = Math.round((Number(r.fare) || 0) * EARNING_SHARE);
        const dt = new Date(r.completedAt || r.updatedAt);
        baseTotalNet += net;
        if (dt >= monthStart) baseMonthNet += net;
        if (dt >= weekStart) baseWeekNet += net;
        if (dt >= startOfDay) baseTodayNet += net;
    }

    const targetTodayNet = 1900;
    const targetWeekNet = 12186;      // realistic near ₹12k
    const targetMonthNet = 42374;     // realistic near ₹42k
    const targetLifetimeNet = 224850; // over ₹2 lakh

    const needToday = Math.max(0, targetTodayNet - baseTodayNet);
    const needWeekOther = Math.max(0, targetWeekNet - (baseWeekNet + needToday));
    const needMonthOther = Math.max(0, targetMonthNet - (baseMonthNet + needToday + needWeekOther));
    const needOlder = Math.max(0, targetLifetimeNet - (baseTotalNet + needToday + needWeekOther + needMonthOther));

    const riderPrefs = {
        quietRide: true,
        acPreference: 'cool',
        communicationPref: 'chat_only',
        accessibilityNeed: 'none',
        shareLiveLocation: true,
        audioSafety: true,
    };

    const nowMs = Date.now();
    const todayStartMs = startOfDay.getTime() + 60_000;
    const todaySpanMs = Math.max(60_000, nowMs - todayStartMs - 55 * 60_000);

    const todayDocs = needToday > 0
        ? buildBatchForNetTarget({
            prefix: 'SEED-CAP-TODAY',
            userId: user._id,
            captainId: captain._id,
            targetNet: needToday,
            minFare: 280,
            maxFare: 520,
            riderPrefs,
            datePicker: (i) => new Date(todayStartMs + ((i * 37) % 100) * (todaySpanMs / 100)),
        })
        : [];

    const weekDocs = needWeekOther > 0
        ? buildBatchForNetTarget({
            prefix: 'SEED-CAP-WEEK',
            userId: user._id,
            captainId: captain._id,
            targetNet: needWeekOther,
            minFare: 300,
            maxFare: 680,
            riderPrefs,
            datePicker: (i) => makeDateDaysAgo(1 + (i % 6), 8 + (i % 12), (i * 13) % 55),
        })
        : [];

    const monthDocs = needMonthOther > 0
        ? buildBatchForNetTarget({
            prefix: 'SEED-CAP-MONTH',
            userId: user._id,
            captainId: captain._id,
            targetNet: needMonthOther,
            minFare: 320,
            maxFare: 760,
            riderPrefs,
            datePicker: (i) => makeDateDaysAgo(7 + (i % 23), 7 + (i % 14), (i * 17) % 55),
        })
        : [];

    const olderDocs = needOlder > 0
        ? buildBatchForNetTarget({
            prefix: 'SEED-CAP-LIFE',
            userId: user._id,
            captainId: captain._id,
            targetNet: needOlder,
            minFare: 420,
            maxFare: 960,
            riderPrefs,
            datePicker: (i) => makeDateDaysAgo(30 + (i % 320), 6 + (i % 15), (i * 19) % 55),
        })
        : [];

    const allDocs = [...todayDocs, ...weekDocs, ...monthDocs, ...olderDocs];
    if (allDocs.length > 0) {
        await rideModel.insertMany(allDocs, { ordered: false });
    }

    // Recompute exact totals straight from MongoDB matching captain.controller.js
    const calcSum = async (fromDate = null) => {
        const match = { captain: captain._id, status: 'completed' };
        const pipeline = [
            { $match: match },
            { $addFields: { effectiveDate: { $ifNull: ['$completedAt', '$updatedAt'] } } },
        ];
        if (fromDate) {
            pipeline.push({ $match: { effectiveDate: { $gte: fromDate } } });
        }
        pipeline.push({
            $group: {
                _id: null,
                rides: { $sum: 1 },
                grossFare: { $sum: { $ifNull: ['$fare', 0] } },
            },
        });
        const [row] = await rideModel.aggregate(pipeline);
        const gross = Math.round(Number(row?.grossFare) || 0);
        return {
            rides: Number(row?.rides) || 0,
            grossFare: gross,
            netEarnings: Math.round(gross * EARNING_SHARE),
        };
    };

    const today = await calcSum(startOfDay);
    const week = await calcSum(weekStart);
    const month = await calcSum(monthStart);
    const lifetime = await calcSum(null);

    // Keep captain's daily earnings notification consistent with live MongoDB total
    await notificationModel.updateOne(
        { recipient: captain._id, recipientRole: 'captain', 'meta.seedKey': 'n-c-3' },
        {
            $set: {
                body: `You earned ₹${today.netEarnings.toLocaleString('en-IN')} net across ${today.rides} completed trips today in Noida.`,
            },
        }
    );

    console.log('Inserted', allDocs.length, 'new Noida/NCR rides.');
    console.log('Live MongoDB captain earnings:', JSON.stringify({ today, week, month, lifetime }, null, 2));

    await mongoose.disconnect();
}

run().catch(async (err) => {
    console.error('Seed error:', err.message);
    try { await mongoose.disconnect(); } catch (_e) { /* ignore */ }
    process.exit(1);
});
