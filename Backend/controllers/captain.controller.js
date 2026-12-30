const captainModel = require('../models/captain.model');
const rideModel = require('../models/ride.model');
const captainService = require('../services/captain.service');
const { PLATFORM_FEE_RATE, normalizeCaptainVehicleType } = require('../services/pricing.service');
const blackListTokenModel = require('../models/blackListToken.model');
const { validationResult } = require('express-validator');
const { getCookieOptions } = require('../middlewares/security.middleware');
const { extractToken } = require('../middlewares/auth.middleware');
const { validateAvatarDataUrl } = require('../middlewares/avatar.middleware');
const { createAndEmitNotification } = require('../services/notification.service');
const { sendMessageToSocketId } = require('../socket');

function isDateExpired(isoDate) {
    if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return false;
    const today = new Date().toISOString().slice(0, 10);
    return isoDate < today;
}

const EARNING_SHARE = 1 - PLATFORM_FEE_RATE;
const ALLOWED_GENDERS = new Set(['', 'male', 'female', 'non-binary', 'prefer-not-to-say']);
const ALLOWED_LANGUAGES = new Set(['en', 'hi', 'ta', 'te', 'kn', 'mr', 'bn']);
const ALLOWED_NAV_APPS = new Set(['in-app', 'google-maps', 'apple-maps', 'waze']);
const ALLOWED_DOC_KEYS = ['drivingLicense', 'rc', 'insurance', 'puc', 'permit'];
const CAPTAIN_PREF_BOOLEAN_KEYS = [
    'autoAcceptRides',
    'soundAlerts',
    'vibrationAlerts',
    'nightShiftMode',
    'womenSafetyPriority',
    'sosAutoAlert',
    'shareLiveLocation',
    'acceptCash',
    'acceptUpi',
    'notifyRideRequests',
    'notifyEarnings',
    'notifyDocuments',
    'notifyPromos',
];

function getPeriodStartDate(period) {
    const now = new Date();
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);

    if (period === 'day') {
        return start;
    }
    if (period === 'month') {
        start.setDate(start.getDate() - 29);
        return start;
    }
    // Default: rolling 7-day week including today
    start.setDate(start.getDate() - 6);
    return start;
}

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
    const captain = req.captain;
    if (captain?.documents) {
        const expUpdates = {};
        for (const docKey of ALLOWED_DOC_KEYS) {
            const entry = captain.documents[docKey];
            if (entry?.expiry && entry.status !== 'expired' && isDateExpired(entry.expiry)) {
                expUpdates[`documents.${docKey}.status`] = 'expired';
            }
        }
        if (Object.keys(expUpdates).length > 0) {
            const refreshed = await captainModel.findByIdAndUpdate(
                captain._id,
                { $set: expUpdates },
                { new: true }
            );
            for (const key of Object.keys(expUpdates)) {
                const docKey = key.split('.')[1];
                createAndEmitNotification({
                    recipientId: captain._id,
                    role: 'captain',
                    category: 'document',
                    title: 'Document Expired',
                    body: `Your ${docKey} has expired. Upload a renewed copy in Account > Documents.`,
                    meta: { docKey, status: 'expired' },
                    preferences: refreshed?.preferences,
                    socketId: refreshed?.socketId,
                    sendMessageToSocketId,
                });
            }
            return res.status(200).json({ captain: refreshed });
        }
    }
    return res.status(200).json({ captain });
};

module.exports.updateCaptainProfile = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() });
    }

    const {
        fullname,
        phone,
        city,
        gender,
        dob,
        vehicle,
        documents,
        payout,
        emergencyContact,
        preferences,
    } = req.body;
    const updates = {};

    if (fullname && typeof fullname === 'object') {
        if (typeof fullname.firstname === 'string') {
            updates['fullname.firstname'] = fullname.firstname.trim();
        }
        if (typeof fullname.lastname === 'string') {
            updates['fullname.lastname'] = fullname.lastname.trim();
        }
    }

    if (typeof phone === 'string') {
        const cleaned = phone.trim();
        if (cleaned && !/^[+\d\s()-]{7,20}$/.test(cleaned)) {
            return res.status(400).json({ message: 'Please enter a valid phone number' });
        }
        updates.phone = cleaned;
    }

    if (typeof city === 'string') {
        updates.city = city.trim().slice(0, 60);
    }

    if (typeof gender === 'string' && ALLOWED_GENDERS.has(gender)) {
        updates.gender = gender;
    }

    if (typeof dob === 'string') {
        const cleanedDob = dob.trim();
        if (cleanedDob && !/^\d{4}-\d{2}-\d{2}$/.test(cleanedDob)) {
            return res.status(400).json({ message: 'Date of birth must be YYYY-MM-DD' });
        }
        updates.dob = cleanedDob;
    }

    if (vehicle && typeof vehicle === 'object') {
        const currentVehicle = req.captain.vehicle || {};
        const nextType = vehicle.vehicleType
            ? normalizeCaptainVehicleType(vehicle.vehicleType)
            : currentVehicle.vehicleType;

        if (!nextType) {
            return res.status(400).json({ message: 'Invalid vehicle type' });
        }

        if (vehicle.vehicleType && nextType !== currentVehicle.vehicleType) {
            const activeRide = await rideModel.exists({
                captain: req.captain._id,
                status: { $in: ['accepted', 'ongoing'] },
            });
            if (activeRide) {
                return res.status(409).json({
                    message: 'Cannot change vehicle type while you have an active ride.',
                });
            }
        }

        const requestedCapacity = vehicle.capacity !== undefined
            ? vehicle.capacity
            : currentVehicle.capacity;
        const enforcedCapacity = captainService.enforceVehicleCapacity(nextType, requestedCapacity);

        if (typeof vehicle.model === 'string') {
            updates['vehicle.model'] = vehicle.model.trim();
        }
        if (typeof vehicle.color === 'string') {
            updates['vehicle.color'] = vehicle.color.trim();
        }
        if (typeof vehicle.plate === 'string') {
            updates['vehicle.plate'] = vehicle.plate.trim().toUpperCase();
        }
        if (vehicle.year !== undefined && vehicle.year !== '' && vehicle.year !== null) {
            const yr = Number(vehicle.year);
            if (!Number.isInteger(yr) || yr < 1995 || yr > 2030) {
                return res.status(400).json({ message: 'Vehicle year must be between 1995 and 2030' });
            }
            updates['vehicle.year'] = yr;
        }
        if (typeof vehicle.acAvailable === 'boolean') {
            updates['vehicle.acAvailable'] = vehicle.acAvailable;
        }
        updates['vehicle.vehicleType'] = nextType;
        updates['vehicle.capacity'] = enforcedCapacity;
    }

    if (documents && typeof documents === 'object') {
        for (const docKey of ALLOWED_DOC_KEYS) {
            const entry = documents[docKey];
            if (!entry || typeof entry !== 'object') continue;
            const currentDoc = req.captain.documents?.[docKey] || {};
            const nextNum = typeof entry.number === 'string'
                ? entry.number.trim().toUpperCase().slice(0, 40)
                : currentDoc.number || '';
            const nextExpiry = typeof entry.expiry === 'string'
                ? entry.expiry.trim().slice(0, 20)
                : currentDoc.expiry || '';

            if (nextExpiry && !/^\d{4}-\d{2}-\d{2}$/.test(nextExpiry)) {
                return res.status(400).json({ message: `Expiry date for ${docKey} must be YYYY-MM-DD` });
            }

            updates[`documents.${docKey}.number`] = nextNum;
            updates[`documents.${docKey}.expiry`] = nextExpiry;

            const changed = nextNum !== (currentDoc.number || '') || nextExpiry !== (currentDoc.expiry || '');
            if (!nextNum) {
                updates[`documents.${docKey}.status`] = 'not_submitted';
            } else if (nextExpiry && isDateExpired(nextExpiry)) {
                updates[`documents.${docKey}.status`] = 'expired';
            } else if (changed) {
                // Never trust client-provided verification status
                updates[`documents.${docKey}.status`] = 'pending';
                updates[`documents.${docKey}.submittedAt`] = new Date();
            }
        }
    }

    if (payout && typeof payout === 'object') {
        if (payout.method === 'upi' || payout.method === 'bank') {
            updates['payout.method'] = payout.method;
        }
        if (typeof payout.upiId === 'string') {
            const upi = payout.upiId.trim();
            if (upi && !/^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9.-]{2,}$/.test(upi)) {
                return res.status(400).json({ message: 'Please enter a valid UPI ID (e.g. name@bank)' });
            }
            updates['payout.upiId'] = upi;
        }
        if (typeof payout.accountHolder === 'string') {
            updates['payout.accountHolder'] = payout.accountHolder.trim().slice(0, 80);
        }
        if (typeof payout.bankName === 'string') {
            updates['payout.bankName'] = payout.bankName.trim().slice(0, 80);
        }
        if (typeof payout.accountNumber === 'string' && payout.accountNumber.trim()) {
            const digits = payout.accountNumber.replace(/\D/g, '');
            if (digits.length < 4 || digits.length > 20) {
                return res.status(400).json({ message: 'Please enter a valid bank account number' });
            }
            updates['payout.accountNumberLast4'] = digits.slice(-4);
        }
        if (typeof payout.ifsc === 'string') {
            const ifsc = payout.ifsc.trim().toUpperCase();
            if (ifsc && !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc)) {
                return res.status(400).json({ message: 'IFSC must follow the 11-character format (e.g. HDFC0001234)' });
            }
            updates['payout.ifsc'] = ifsc;
        }
        if (typeof payout.instantPayoutEnabled === 'boolean') {
            updates['payout.instantPayoutEnabled'] = payout.instantPayoutEnabled;
        }
    }

    if (emergencyContact && typeof emergencyContact === 'object') {
        if (typeof emergencyContact.name === 'string') {
            updates['emergencyContact.name'] = emergencyContact.name.trim().slice(0, 80);
        }
        if (typeof emergencyContact.phone === 'string') {
            const ep = emergencyContact.phone.trim();
            if (ep && !/^[+\d\s()-]{7,20}$/.test(ep)) {
                return res.status(400).json({ message: 'Please enter a valid emergency phone number' });
            }
            updates['emergencyContact.phone'] = ep;
        }
        if (typeof emergencyContact.relation === 'string') {
            updates['emergencyContact.relation'] = emergencyContact.relation.trim().slice(0, 40);
        }
    }

    if (preferences && typeof preferences === 'object') {
        if (typeof preferences.language === 'string' && ALLOWED_LANGUAGES.has(preferences.language)) {
            updates['preferences.language'] = preferences.language;
        }
        if (typeof preferences.navigationApp === 'string' && ALLOWED_NAV_APPS.has(preferences.navigationApp)) {
            updates['preferences.navigationApp'] = preferences.navigationApp;
        }
        if (typeof preferences.homeDestination === 'string') {
            updates['preferences.homeDestination'] = preferences.homeDestination.trim().slice(0, 160);
        }
        if (preferences.maxPickupKm !== undefined) {
            const radius = Number(preferences.maxPickupKm);
            if (!Number.isFinite(radius) || radius < 1 || radius > 15) {
                return res.status(400).json({ message: 'Max pickup radius must be between 1 and 15 km' });
            }
            updates['preferences.maxPickupKm'] = Math.round(radius);
        }
        for (const key of CAPTAIN_PREF_BOOLEAN_KEYS) {
            if (typeof preferences[key] === 'boolean') {
                updates[`preferences.${key}`] = preferences[key];
            }
        }
    }

    if (Object.keys(updates).length === 0) {
        return res.status(400).json({ message: 'No profile fields provided to update' });
    }

    const captain = await captainModel.findByIdAndUpdate(
        req.captain._id,
        { $set: updates },
        { new: true, runValidators: true }
    );

    return res.status(200).json({ captain });
};

module.exports.updateCaptainPassword = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() });
    }

    const { currentPassword, newPassword } = req.body;
    const captain = await captainModel.findById(req.captain._id).select('+password');
    if (!captain) {
        return res.status(404).json({ message: 'Captain account not found' });
    }

    const isMatch = await captain.comparePassword(currentPassword);
    if (!isMatch) {
        return res.status(401).json({ message: 'Current password is incorrect' });
    }

    if (currentPassword === newPassword) {
        return res.status(400).json({ message: 'New password must be different from your current password' });
    }

    captain.password = await captainModel.hashPassword(newPassword);
    await captain.save();

    createAndEmitNotification({
        recipientId: captain._id,
        role: 'captain',
        category: 'safety',
        title: 'Password Updated',
        body: 'Your Cabzy Captain password was just changed. Contact support if this was not you.',
        preferences: captain.preferences,
        socketId: captain.socketId,
        sendMessageToSocketId,
    });

    const oldToken = req.token || extractToken(req);
    if (oldToken) {
        await blackListTokenModel.findOneAndUpdate(
            { token: oldToken },
            { token: oldToken },
            { upsert: true, new: true }
        );
    }

    const newToken = captain.generateAuthToken();
    res.cookie('token', newToken, getCookieOptions());

    return res.status(200).json({
        message: 'Password updated successfully',
        token: newToken,
        captain: captain.toJSON(),
    });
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
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const [result] = await rideModel.aggregate([
        {
            $match: {
                captain: req.captain._id,
                status: 'completed',
            },
        },
        {
            $addFields: {
                effectiveDate: { $ifNull: ['$completedAt', '$updatedAt'] },
            },
        },
        {
            $facet: {
                overall: [
                    {
                        $group: {
                            _id: null,
                            totalRides: { $sum: 1 },
                            totalFare: { $sum: { $ifNull: ['$fare', 0] } },
                            totalDistance: { $sum: { $ifNull: ['$distance', 0] } },
                            totalMinutes: { $sum: { $ifNull: ['$duration', 0] } },
                        },
                    },
                ],
                today: [
                    { $match: { effectiveDate: { $gte: startOfDay } } },
                    {
                        $group: {
                            _id: null,
                            todayRides: { $sum: 1 },
                            todayFare: { $sum: { $ifNull: ['$fare', 0] } },
                        },
                    },
                ],
            },
        },
    ]);

    const overall = result?.overall?.[0] || {};
    const today = result?.today?.[0] || {};
    const totalFare = Number(overall.totalFare) || 0;
    const todayFare = Number(today.todayFare) || 0;
    const totalMinutes = Number(overall.totalMinutes) || 0;

    return res.status(200).json({
        totalRides: Number(overall.totalRides) || 0,
        totalEarned: Math.round(totalFare * EARNING_SHARE),
        totalDistance: Number((Number(overall.totalDistance) || 0).toFixed(1)),
        hoursOnline: Number((totalMinutes / 60).toFixed(1)),
        todayRides: Number(today.todayRides) || 0,
        todayEarned: Math.round(todayFare * EARNING_SHARE),
    });
};

module.exports.getCaptainEarnings = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() });
    }

    const period = req.query.period || 'week';
    const startDate = getPeriodStartDate(period);

    const [result] = await rideModel.aggregate([
        {
            $match: {
                captain: req.captain._id,
                status: 'completed',
            },
        },
        {
            $addFields: {
                effectiveDate: { $ifNull: ['$completedAt', '$updatedAt'] },
            },
        },
        {
            $match: {
                effectiveDate: { $gte: startDate },
            },
        },
        {
            $facet: {
                summary: [
                    {
                        $group: {
                            _id: null,
                            totalRides: { $sum: 1 },
                            grossFare: { $sum: { $ifNull: ['$fare', 0] } },
                            totalDistance: { $sum: { $ifNull: ['$distance', 0] } },
                            totalMinutes: { $sum: { $ifNull: ['$duration', 0] } },
                        },
                    },
                ],
                daily: [
                    {
                        $group: {
                            _id: {
                                $dateToString: {
                                    format: '%Y-%m-%d',
                                    date: '$effectiveDate',
                                },
                            },
                            rides: { $sum: 1 },
                            grossFare: { $sum: { $ifNull: ['$fare', 0] } },
                            distanceKm: { $sum: { $ifNull: ['$distance', 0] } },
                        },
                    },
                    { $sort: { _id: 1 } },
                ],
            },
        },
    ]);

    const summary = result?.summary?.[0] || {};
    const grossFare = Math.round(Number(summary.grossFare) || 0);
    const netEarnings = Math.round(grossFare * EARNING_SHARE);
    const platformFee = Math.max(0, grossFare - netEarnings);
    const dailyBreakdown = (result?.daily || []).map((row) => {
        const dayGross = Math.round(Number(row.grossFare) || 0);
        return {
            date: row._id,
            rides: Number(row.rides) || 0,
            grossFare: dayGross,
            netEarnings: Math.round(dayGross * EARNING_SHARE),
            distanceKm: Number((Number(row.distanceKm) || 0).toFixed(1)),
        };
    });

    return res.status(200).json({
        period,
        currency: 'INR',
        startDate: startDate.toISOString(),
        platformFeeRate: PLATFORM_FEE_RATE,
        totalRides: Number(summary.totalRides) || 0,
        grossFare,
        platformFee,
        netEarnings,
        totalDistance: Number((Number(summary.totalDistance) || 0).toFixed(1)),
        hoursOnline: Number(((Number(summary.totalMinutes) || 0) / 60).toFixed(1)),
        dailyBreakdown,
    });
};

module.exports.updateCaptainAvatar = async (req, res) => {
    const check = validateAvatarDataUrl(req.body?.avatar);
    if (!check.ok) {
        return res.status(400).json({ message: check.message });
    }

    const captain = await captainModel.findByIdAndUpdate(
        req.captain._id,
        { $set: { avatar: check.value } },
        { new: true }
    );

    return res.status(200).json({ captain, message: 'Profile photo updated' });
};

module.exports.deleteCaptainAvatar = async (req, res) => {
    const captain = await captainModel.findByIdAndUpdate(
        req.captain._id,
        { $set: { avatar: '' } },
        { new: true }
    );

    return res.status(200).json({ captain, message: 'Profile photo removed' });
};

module.exports.deleteCaptainAccount = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() });
    }

    const activeRide = await rideModel.exists({
        captain: req.captain._id,
        status: { $in: ['accepted', 'ongoing'] },
    });
    if (activeRide) {
        return res.status(409).json({
            message: 'Please complete or cancel your active ride before deleting your account.',
        });
    }

    const captain = await captainModel.findById(req.captain._id).select('+password');
    if (!captain) {
        return res.status(404).json({ message: 'Captain account not found' });
    }

    const isMatch = await captain.comparePassword(req.body.password);
    if (!isMatch) {
        return res.status(401).json({ message: 'Incorrect password' });
    }

    const token = req.token || extractToken(req);
    if (token) {
        await blackListTokenModel.findOneAndUpdate(
            { token },
            { token },
            { upsert: true, new: true }
        );
    }

    await captainModel.findByIdAndDelete(req.captain._id);

    const cookieOpts = getCookieOptions();
    res.clearCookie('token', {
        httpOnly: cookieOpts.httpOnly,
        secure: cookieOpts.secure,
        sameSite: cookieOpts.sameSite,
    });

    return res.status(200).json({ message: 'Captain account deleted successfully' });
};

module.exports.uploadCaptainDocument = async (req, res) => {
    const docKey = String(req.params.docKey || '');
    if (!ALLOWED_DOC_KEYS.includes(docKey)) {
        return res.status(400).json({ message: 'Invalid document key' });
    }

    const { image, number, expiry } = req.body || {};
    const updates = {};

    if (image !== undefined) {
        const check = validateAvatarDataUrl(image);
        if (!check.ok) {
            return res.status(400).json({ message: check.message });
        }
        updates[`documents.${docKey}.imageData`] = check.value;
    }

    const currentDoc = req.captain.documents?.[docKey] || {};
    const nextNum = typeof number === 'string'
        ? number.trim().toUpperCase().slice(0, 40)
        : currentDoc.number || '';
    const nextExpiry = typeof expiry === 'string'
        ? expiry.trim().slice(0, 20)
        : currentDoc.expiry || '';

    if (nextExpiry && !/^\d{4}-\d{2}-\d{2}$/.test(nextExpiry)) {
        return res.status(400).json({ message: 'Expiry date must be YYYY-MM-DD' });
    }

    updates[`documents.${docKey}.number`] = nextNum;
    updates[`documents.${docKey}.expiry`] = nextExpiry;
    updates[`documents.${docKey}.submittedAt`] = new Date();

    const expired = Boolean(nextExpiry && isDateExpired(nextExpiry));
    const nextStatus = expired ? 'expired' : 'pending';
    updates[`documents.${docKey}.status`] = nextStatus;

    const captain = await captainModel.findByIdAndUpdate(
        req.captain._id,
        { $set: updates },
        { new: true, runValidators: true }
    );

    createAndEmitNotification({
        recipientId: captain._id,
        role: 'captain',
        category: 'document',
        title: expired ? 'Document Expired' : 'Document Submitted',
        body: expired
            ? `${docKey} has an expiry date in the past. Upload a renewed document to stay eligible.`
            : `${docKey} uploaded successfully and is pending verification review.`,
        meta: { docKey, status: nextStatus },
        preferences: captain.preferences,
        socketId: captain.socketId,
        sendMessageToSocketId,
    });

    return res.status(200).json({ captain, message: expired ? 'Saved, marked expired' : 'Document uploaded for review' });
};

module.exports.deleteCaptainDocumentImage = async (req, res) => {
    const docKey = String(req.params.docKey || '');
    if (!ALLOWED_DOC_KEYS.includes(docKey)) {
        return res.status(400).json({ message: 'Invalid document key' });
    }

    const captain = await captainModel.findByIdAndUpdate(
        req.captain._id,
        { $set: { [`documents.${docKey}.imageData`]: '' } },
        { new: true }
    );

    return res.status(200).json({ captain, message: 'Document image removed' });
};

module.exports.reviewCaptainDocument = async (req, res) => {
    const configuredKey = String(process.env.ADMIN_KEY || '').trim();
    if (!configuredKey) {
        return res.status(503).json({ message: 'Admin review endpoint is not configured (set ADMIN_KEY env var).' });
    }
    const providedKey = String(req.headers['x-admin-key'] || '').trim();
    if (!providedKey || providedKey !== configuredKey) {
        return res.status(403).json({ message: 'Invalid admin key' });
    }

    const { captainId, docKey } = req.params;
    const { status, note } = req.body || {};
    if (!ALLOWED_DOC_KEYS.includes(docKey)) {
        return res.status(400).json({ message: 'Invalid document key' });
    }
    if (!['verified', 'pending', 'expired'].includes(status)) {
        return res.status(400).json({ message: 'Status must be verified, pending, or expired' });
    }

    const captain = await captainModel.findByIdAndUpdate(
        captainId,
        {
            $set: {
                [`documents.${docKey}.status`]: status,
                [`documents.${docKey}.reviewedAt`]: new Date(),
                [`documents.${docKey}.reviewNote`]: String(note || '').trim().slice(0, 240),
            },
        },
        { new: true }
    );

    if (!captain) {
        return res.status(404).json({ message: 'Captain not found' });
    }

    createAndEmitNotification({
        recipientId: captain._id,
        role: 'captain',
        category: 'document',
        title: `Document ${status === 'verified' ? 'Verified' : 'Update'}`,
        body: `Your ${docKey} status is now "${status}".${note ? ` Note: ${note}` : ''}`,
        meta: { docKey, status },
        preferences: captain.preferences,
        socketId: captain.socketId,
        sendMessageToSocketId,
    });

    return res.status(200).json({ captain });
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
