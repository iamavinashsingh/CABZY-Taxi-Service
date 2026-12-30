/* eslint-disable no-console */
/**
 * One-off, idempotent MongoDB seed script for Noida mock data.
 * Populates realistic Noida rides, notifications, a resolved SOS drill,
 * and complete Rider/Captain account settings for existing accounts.
 *
 * Run from repo root:
 *   node Backend/scripts/seedNoida.js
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
const sosAlertModel = require('../models/sosAlert.model');

const NOIDA_PLACES = {
    sector18: { label: 'Sector 18 Metro Station, Noida', lat: 28.5706, lng: 77.3260 },
    dlfMall: { label: 'DLF Mall of India, Sector 18, Noida', lat: 28.5672, lng: 77.3210 },
    botanical: { label: 'Botanical Garden Metro, Sector 37, Noida', lat: 28.5640, lng: 77.3340 },
    advant: { label: 'Advant Navis Business Park, Sector 142, Noida', lat: 28.5005, lng: 77.4103 },
    sector62: { label: 'Electronic City Metro, Sector 62, Noida', lat: 28.6279, lng: 77.3649 },
    gaurCity: { label: 'Gaur City Mall, Greater Noida West', lat: 28.6061, lng: 77.4295 },
    cityCentre: { label: 'Noida City Centre Metro, Sector 32, Noida', lat: 28.5747, lng: 77.3560 },
    logix: { label: 'Logix City Centre Mall, Sector 32, Noida', lat: 28.5746, lng: 77.3539 },
    amity: { label: 'Amity University, Sector 125, Noida', lat: 28.5440, lng: 77.3330 },
    sector137: { label: 'Sector 137 Metro Station, Noida', lat: 28.5063, lng: 77.4050 },
    sector74: { label: 'Supertech Capetown, Sector 74, Noida', lat: 28.5740, lng: 77.3860 },
    atta: { label: 'Atta Market, Sector 27, Noida', lat: 28.5718, lng: 77.3270 },
    okhla: { label: 'Okhla Bird Sanctuary, Sector 95, Noida', lat: 28.5708, lng: 77.3025 },
    pariChowk: { label: 'Pari Chowk, Greater Noida', lat: 28.4646, lng: 77.5030 },
    wishTown: { label: 'Jaypee Greens Wish Town, Sector 128, Noida', lat: 28.5262, lng: 77.3600 },
    kailash: { label: 'Kailash Hospital, Sector 27, Noida', lat: 28.5767, lng: 77.3282 },
};

function hoursAgo(hours) {
    return new Date(Date.now() - hours * 60 * 60 * 1000);
}

function daysAgo(days, hourOffset = 10) {
    const d = new Date();
    d.setDate(d.getDate() - days);
    d.setHours(hourOffset, 15, 0, 0);
    return d;
}

function makeOtp() {
    return String(crypto.randomInt(100000, 999999));
}

async function run() {
    if (!process.env.DB_CONNECT) {
        throw new Error('DB_CONNECT missing in Backend/.env');
    }

    await mongoose.connect(process.env.DB_CONNECT, { serverSelectionTimeoutMS: 8000 });
    console.log('Connected to MongoDB');

    const user = await userModel.findOne({ email: 'test@user.com' });
    const captain = await captainModel.findOne({ email: 'test@cap.com' });

    if (!user || !captain) {
        throw new Error('Expected test@user.com and test@cap.com accounts to exist in MongoDB.');
    }

    // 1. Enrich Rider account settings (preserving password/email/_id)
    await userModel.findByIdAndUpdate(
        user._id,
        {
            $set: {
                phone: '+91 98112 45678',
                gender: 'female',
                dob: '1997-08-14',
                emergencyContact: {
                    name: 'Anjali Sharma',
                    phone: '+91 98112 00112',
                    relation: 'Sister',
                },
                savedPlaces: [
                    {
                        label: 'Home',
                        address: NOIDA_PLACES.sector74.label,
                        type: 'home',
                        coords: { lat: NOIDA_PLACES.sector74.lat, lng: NOIDA_PLACES.sector74.lng },
                    },
                    {
                        label: 'Work',
                        address: NOIDA_PLACES.advant.label,
                        type: 'work',
                        coords: { lat: NOIDA_PLACES.advant.lat, lng: NOIDA_PLACES.advant.lng },
                    },
                    {
                        label: 'DLF Mall',
                        address: NOIDA_PLACES.dlfMall.label,
                        type: 'other',
                        coords: { lat: NOIDA_PLACES.dlfMall.lat, lng: NOIDA_PLACES.dlfMall.lng },
                    },
                    {
                        label: 'Botanical Garden',
                        address: NOIDA_PLACES.botanical.label,
                        type: 'other',
                        coords: { lat: NOIDA_PLACES.botanical.lat, lng: NOIDA_PLACES.botanical.lng },
                    },
                ],
                preferences: {
                    defaultPayment: 'upi',
                    upiId: 'riya.sharma@okicici',
                    language: 'en',
                    ridePinEnabled: true,
                    shareLiveLocation: true,
                    sosAutoAlert: true,
                    audioSafety: true,
                    notifyRideUpdates: true,
                    notifyReceipts: true,
                    notifySafety: true,
                    notifyPromos: false,
                    accessibilityNeed: 'none',
                    quietRide: true,
                    acPreference: 'cool',
                    communicationPref: 'chat_only',
                },
            },
        },
        { runValidators: true }
    );
    console.log(`Updated Rider settings for ${user.email}`);

    // 2. Enrich Captain account settings (preserving password/email/_id)
    await captainModel.findByIdAndUpdate(
        captain._id,
        {
            $set: {
                phone: '+91 98734 55210',
                city: 'Noida',
                gender: 'male',
                dob: '1993-04-22',
                'vehicle.model': 'Maruti Suzuki Dzire',
                'vehicle.color': 'White',
                'vehicle.plate': 'UP 78 HX 9875',
                'vehicle.capacity': 4,
                'vehicle.vehicleType': 'car',
                'vehicle.year': 2022,
                'vehicle.acAvailable': true,
                documents: {
                    drivingLicense: {
                        number: 'UP16 20200048219',
                        expiry: '2030-04-21',
                        imageData: '',
                        submittedAt: daysAgo(120),
                        reviewedAt: daysAgo(118),
                        reviewNote: 'Verified against UP Parivahan records',
                        status: 'verified',
                    },
                    rc: {
                        number: 'UP78HX9875',
                        expiry: '2037-05-10',
                        imageData: '',
                        submittedAt: daysAgo(120),
                        reviewedAt: daysAgo(118),
                        reviewNote: 'Active commercial registration',
                        status: 'verified',
                    },
                    insurance: {
                        number: 'POL-NOIDA-2026-88412',
                        expiry: '2027-08-31',
                        imageData: '',
                        submittedAt: daysAgo(90),
                        reviewedAt: daysAgo(88),
                        reviewNote: 'Comprehensive policy active',
                        status: 'verified',
                    },
                    puc: {
                        number: 'PUC-UP16-77312',
                        expiry: '2027-03-15',
                        imageData: '',
                        submittedAt: daysAgo(5),
                        reviewedAt: null,
                        reviewNote: 'Submitted for verification review',
                        status: 'pending',
                    },
                    permit: {
                        number: 'PRM-NCR-44901',
                        expiry: '2028-11-30',
                        imageData: '',
                        submittedAt: daysAgo(120),
                        reviewedAt: daysAgo(117),
                        reviewNote: 'NCR commercial permit active',
                        status: 'verified',
                    },
                },
                payout: {
                    method: 'upi',
                    upiId: 'atul.verma@okhdfcbank',
                    accountHolder: 'Atul Verma',
                    bankName: 'HDFC Bank',
                    accountNumberLast4: '4821',
                    ifsc: 'HDFC0001420',
                    instantPayoutEnabled: true,
                },
                emergencyContact: {
                    name: 'Suresh Verma',
                    phone: '+91 98734 00991',
                    relation: 'Brother',
                },
                preferences: {
                    language: 'en',
                    autoAcceptRides: false,
                    maxPickupKm: 6,
                    homeDestination: 'Sector 62, Noida',
                    navigationApp: 'google-maps',
                    soundAlerts: true,
                    vibrationAlerts: true,
                    nightShiftMode: false,
                    womenSafetyPriority: true,
                    sosAutoAlert: true,
                    shareLiveLocation: true,
                    acceptCash: true,
                    acceptUpi: true,
                    notifyRideRequests: true,
                    notifyEarnings: true,
                    notifyDocuments: true,
                    notifyPromos: false,
                },
                location: { lat: NOIDA_PLACES.sector18.lat, lng: NOIDA_PLACES.sector18.lng },
            },
        },
        { runValidators: true }
    );
    console.log(`Updated Captain settings for ${captain.email}`);

    // 3. Seed realistic Noida rides (idempotent by orderId)
    const riderPrefs = {
        quietRide: true,
        acPreference: 'cool',
        communicationPref: 'chat_only',
        accessibilityNeed: 'none',
        shareLiveLocation: true,
        audioSafety: true,
    };

    const rideSpecs = [
        // Today (2 completed for captain + rider)
        { orderId: 'SEED-NOIDA-001', from: 'sector74', to: 'advant', vehicleType: 'car', fare: 315, distance: 12.8, duration: 29, status: 'completed', paymentMethod: 'upi', assignCaptain: true, createdAt: hoursAgo(5), completedAt: hoursAgo(4.5) },
        { orderId: 'SEED-NOIDA-002', from: 'dlfMall', to: 'sector62', vehicleType: 'car', fare: 245, distance: 9.6, duration: 24, status: 'completed', paymentMethod: 'cash', assignCaptain: true, createdAt: hoursAgo(2), completedAt: hoursAgo(1.5) },
        // Past 7 days (great for 7-Day earnings chart!)
        { orderId: 'SEED-NOIDA-003', from: 'botanical', to: 'amity', vehicleType: 'car', fare: 145, distance: 4.5, duration: 13, status: 'completed', paymentMethod: 'upi', assignCaptain: true, createdAt: daysAgo(1, 9), completedAt: daysAgo(1, 9) },
        { orderId: 'SEED-NOIDA-004', from: 'sector62', to: 'logix', vehicleType: 'car', fare: 195, distance: 7.4, duration: 20, status: 'completed', paymentMethod: 'card', assignCaptain: true, createdAt: daysAgo(1, 18), completedAt: daysAgo(1, 18) },
        { orderId: 'SEED-NOIDA-005', from: 'sector18', to: 'pariChowk', vehicleType: 'car', fare: 540, distance: 26.4, duration: 42, status: 'completed', paymentMethod: 'upi', assignCaptain: true, createdAt: daysAgo(2, 11), completedAt: daysAgo(2, 12) },
        { orderId: 'SEED-NOIDA-006', from: 'advant', to: 'sector74', vehicleType: 'car', fare: 305, distance: 12.6, duration: 28, status: 'completed', paymentMethod: 'wallet', assignCaptain: true, createdAt: daysAgo(3, 19), completedAt: daysAgo(3, 20) },
        { orderId: 'SEED-NOIDA-007', from: 'cityCentre', to: 'gaurCity', vehicleType: 'car', fare: 265, distance: 10.2, duration: 25, status: 'completed', paymentMethod: 'cash', assignCaptain: true, createdAt: daysAgo(4, 14), completedAt: daysAgo(4, 15) },
        { orderId: 'SEED-NOIDA-008', from: 'sector137', to: 'dlfMall', vehicleType: 'car', fare: 335, distance: 14.1, duration: 31, status: 'completed', paymentMethod: 'upi', assignCaptain: true, createdAt: daysAgo(5, 16), completedAt: daysAgo(5, 17) },
        { orderId: 'SEED-NOIDA-009', from: 'wishTown', to: 'sector18', vehicleType: 'car', fare: 215, distance: 8.3, duration: 19, status: 'completed', paymentMethod: 'upi', assignCaptain: true, createdAt: daysAgo(6, 10), completedAt: daysAgo(6, 10) },
        // Past 30 days
        { orderId: 'SEED-NOIDA-010', from: 'okhla', to: 'sector62', vehicleType: 'car', fare: 285, distance: 11.4, duration: 27, status: 'completed', paymentMethod: 'cash', assignCaptain: true, createdAt: daysAgo(10, 12), completedAt: daysAgo(10, 13) },
        { orderId: 'SEED-NOIDA-011', from: 'kailash', to: 'sector74', vehicleType: 'car', fare: 185, distance: 6.9, duration: 18, status: 'completed', paymentMethod: 'upi', assignCaptain: true, createdAt: daysAgo(14, 17), completedAt: daysAgo(14, 17) },
        { orderId: 'SEED-NOIDA-012', from: 'amity', to: 'pariChowk', vehicleType: 'car', fare: 495, distance: 22.8, duration: 36, status: 'completed', paymentMethod: 'card', assignCaptain: true, createdAt: daysAgo(19, 15), completedAt: daysAgo(19, 16) },
        // Rider vehicle variety (auto & bike — unassigned to the car captain)
        { orderId: 'SEED-NOIDA-013', from: 'atta', to: 'botanical', vehicleType: 'auto', fare: 79, distance: 2.3, duration: 9, status: 'completed', paymentMethod: 'upi', assignCaptain: false, createdAt: daysAgo(2, 17), completedAt: daysAgo(2, 17) },
        { orderId: 'SEED-NOIDA-014', from: 'sector18', to: 'cityCentre', vehicleType: 'bike', fare: 55, distance: 3.4, duration: 10, status: 'completed', paymentMethod: 'wallet', assignCaptain: false, createdAt: daysAgo(4, 9), completedAt: daysAgo(4, 9) },
        // Cancelled rides for filter testing
        { orderId: 'SEED-NOIDA-015', from: 'sector62', to: 'dlfMall', vehicleType: 'car', fare: 240, distance: 9.4, duration: 23, status: 'cancelled', cancelledBy: 'user', paymentMethod: 'upi', assignCaptain: true, createdAt: daysAgo(3, 11) },
        { orderId: 'SEED-NOIDA-016', from: 'gaurCity', to: 'advant', vehicleType: 'car', fare: 380, distance: 16.5, duration: 34, status: 'cancelled', cancelledBy: 'captain', paymentMethod: 'cash', assignCaptain: true, createdAt: daysAgo(8, 20) },
    ];

    let ridesUpserted = 0;
    for (const spec of rideSpecs) {
        const pickup = NOIDA_PLACES[spec.from];
        const dest = NOIDA_PLACES[spec.to];
        const existing = await rideModel.findOne({ orderId: spec.orderId }).lean();
        if (existing) continue;

        await rideModel.create({
            user: user._id,
            captain: spec.assignCaptain ? captain._id : null,
            pickup: pickup.label,
            destination: dest.label,
            pickupCoords: { lat: pickup.lat, lng: pickup.lng },
            destinationCoords: { lat: dest.lat, lng: dest.lng },
            vehicleType: spec.vehicleType,
            fare: spec.fare,
            status: spec.status,
            cancelledBy: spec.cancelledBy || undefined,
            completedAt: spec.completedAt || undefined,
            duration: spec.duration,
            distance: spec.distance,
            orderId: spec.orderId,
            paymentID: spec.status === 'completed' ? `PAY-${spec.orderId}` : undefined,
            paymentMethod: spec.paymentMethod,
            paymentStatus: spec.status === 'completed' ? 'paid' : 'pending',
            otpRequired: true,
            riderPreferences: riderPrefs,
            shareToken: spec.status === 'completed' ? `noida-${spec.orderId.toLowerCase()}` : null,
            otp: makeOtp(),
            createdAt: spec.createdAt,
            updatedAt: spec.completedAt || spec.createdAt,
        });
        ridesUpserted += 1;
    }
    console.log(`Seeded ${ridesUpserted} Noida rides (skipped existing if already seeded).`);

    // 4. Seed realistic Notifications for Rider & Captain (idempotent by meta.seedKey)
    const notificationSpecs = [
        // Rider notifications
        { recipient: user._id, role: 'user', category: 'receipt', title: 'Trip Receipt Ready', body: 'Completed ride to DLF Mall → Sector 62. Total paid: ₹245 (CASH).', read: false, seedKey: 'n-u-1', createdAt: hoursAgo(1.4) },
        { recipient: user._id, role: 'user', category: 'ride', title: 'Captain Confirmed', body: 'Atul Verma is on the way (UP 78 HX 9875) to Supertech Capetown, Sector 74.', read: false, seedKey: 'n-u-2', createdAt: hoursAgo(4.9) },
        { recipient: user._id, role: 'user', category: 'safety', title: 'Trusted Contact Verified', body: 'Anjali Sharma (+91 98112 00112) is saved as your emergency contact.', read: true, seedKey: 'n-u-3', createdAt: daysAgo(2, 12) },
        { recipient: user._id, role: 'user', category: 'receipt', title: 'Trip Receipt Ready', body: 'Completed ride to Pari Chowk, Greater Noida. Total paid: ₹540 (UPI).', read: true, seedKey: 'n-u-4', createdAt: daysAgo(2, 12) },
        { recipient: user._id, role: 'user', category: 'safety', title: 'Ride PIN Active', body: '6-digit OTP verification is enabled for all your Noida bookings.', read: true, seedKey: 'n-u-5', createdAt: daysAgo(5, 10) },
        // Captain notifications
        { recipient: captain._id, role: 'captain', category: 'earnings', title: 'Earnings Credited', body: 'Trip complete! Net payout (75%): ₹184 from ₹245 fare (Sector 18 → Sector 62).', read: false, seedKey: 'n-c-1', createdAt: hoursAgo(1.4) },
        { recipient: captain._id, role: 'captain', category: 'document', title: 'PUC Certificate Under Review', body: 'PUC-UP16-77312 is pending review. All other KYC documents are verified.', read: false, seedKey: 'n-c-2', createdAt: daysAgo(1, 10) },
        { recipient: captain._id, role: 'captain', category: 'earnings', title: 'Daily Earnings Summary', body: 'You earned ₹420 net across 2 completed trips today in Noida.', read: true, seedKey: 'n-c-3', createdAt: hoursAgo(1.2) },
        { recipient: captain._id, role: 'captain', category: 'ride', title: 'Go-Home Corridor Matched', body: 'New trip destination matched your Sector 62, Noida Go-Home preference.', read: true, seedKey: 'n-c-4', createdAt: daysAgo(1, 18) },
        { recipient: captain._id, role: 'captain', category: 'document', title: 'Insurance Policy Verified', body: 'Your policy POL-NOIDA-2026-88412 is verified through 31 Aug 2027.', read: true, seedKey: 'n-c-5', createdAt: daysAgo(12, 11) },
    ];

    let notifCreated = 0;
    for (const n of notificationSpecs) {
        const exists = await notificationModel.findOne({ 'meta.seedKey': n.seedKey }).lean();
        if (exists) continue;
        await notificationModel.create({
            recipient: n.recipient,
            recipientRole: n.role,
            category: n.category,
            title: n.title,
            body: n.body,
            meta: { seedKey: n.seedKey },
            read: n.read,
            createdAt: n.createdAt,
            updatedAt: n.createdAt,
        });
        notifCreated += 1;
    }
    console.log(`Seeded ${notifCreated} notifications.`);

    // 5. Seed 1 resolved safety drill SOS record for Rider (idempotent)
    const drillExists = await sosAlertModel.findOne({
        reporter: user._id,
        message: 'Safety drill test from Sector 18 Metro, Noida (resolved)',
    }).lean();
    if (!drillExists) {
        await sosAlertModel.create({
            reporter: user._id,
            reporterRole: 'user',
            ride: null,
            location: { lat: NOIDA_PLACES.sector18.lat, lng: NOIDA_PLACES.sector18.lng },
            emergencyContact: {
                name: 'Anjali Sharma',
                phone: '+91 98112 00112',
                relation: 'Sister',
            },
            audioNoteAttached: false,
            message: 'Safety drill test from Sector 18 Metro, Noida (resolved)',
            status: 'resolved',
            createdAt: daysAgo(7, 20),
            resolvedAt: daysAgo(7, 20),
        });
        console.log('Seeded 1 resolved SOS drill record.');
    }

    const counts = {
        totalRides: await rideModel.countDocuments(),
        userRides: await rideModel.countDocuments({ user: user._id }),
        captainRides: await rideModel.countDocuments({ captain: captain._id }),
        userNotifications: await notificationModel.countDocuments({ recipient: user._id, recipientRole: 'user' }),
        captainNotifications: await notificationModel.countDocuments({ recipient: captain._id, recipientRole: 'captain' }),
        sosAlerts: await sosAlertModel.countDocuments(),
    };
    console.log('Final MongoDB counts:', JSON.stringify(counts, null, 2));

    await mongoose.disconnect();
}

run().catch(async (err) => {
    console.error('Seed error:', err.message);
    try {
        await mongoose.disconnect();
    } catch (_e) {
        // ignore
    }
    process.exit(1);
});
