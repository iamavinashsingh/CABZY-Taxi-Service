const userModel = require('../models/user.model');
const rideModel = require('../models/ride.model');
const blackListTokenModel = require('../models/blackListToken.model');
const userService = require('../services/user.service');
const { validationResult } = require('express-validator');
const { getCookieOptions } = require('../middlewares/security.middleware');
const { extractToken } = require('../middlewares/auth.middleware');
const { validateAvatarDataUrl } = require('../middlewares/avatar.middleware');
const { createAndEmitNotification } = require('../services/notification.service');
const { sendMessageToSocketId } = require('../socket');

const ALLOWED_GENDERS = new Set(['', 'male', 'female', 'non-binary', 'prefer-not-to-say']);
const ALLOWED_PAYMENTS = new Set(['cash', 'upi', 'card', 'wallet']);
const ALLOWED_LANGUAGES = new Set(['en', 'hi', 'ta', 'te', 'kn', 'mr', 'bn']);
const ALLOWED_ACCESSIBILITY = new Set(['none', 'wheelchair', 'hearing', 'visual']);
const ALLOWED_AC = new Set(['auto', 'cool', 'off']);
const ALLOWED_COMM = new Set(['call_or_chat', 'chat_only', 'call_only']);
const ALLOWED_PLACE_TYPES = new Set(['home', 'work', 'other']);
const PREF_BOOLEAN_KEYS = [
    'ridePinEnabled',
    'shareLiveLocation',
    'sosAutoAlert',
    'audioSafety',
    'notifyRideUpdates',
    'notifyReceipts',
    'notifySafety',
    'notifyPromos',
    'quietRide',
];

module.exports.registerUser = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() });
    }

    const { fullname, email, password } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const isUserAlready = await userModel.findOne({ email: normalizedEmail }).lean();
    if (isUserAlready) {
        return res.status(409).json({ message: 'An account with this email already exists' });
    }

    const hashedPassword = await userModel.hashPassword(password);

    const user = await userService.createUser({
        firstname: fullname.firstname.trim(),
        lastname: fullname.lastname.trim(),
        email: normalizedEmail,
        password: hashedPassword,
    });

    const token = user.generateAuthToken();
    res.cookie('token', token, getCookieOptions());
    return res.status(201).json({ token, user });
};

module.exports.loginUser = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() });
    }

    const { email, password } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const user = await userModel.findOne({ email: normalizedEmail }).select('+password');
    if (!user) {
        return res.status(401).json({ message: 'Invalid email or password' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
        return res.status(401).json({ message: 'Invalid email or password' });
    }

    const token = user.generateAuthToken();
    res.cookie('token', token, getCookieOptions());
    return res.status(200).json({ token, user: user.toJSON() });
};

module.exports.getUserProfile = async (req, res) => {
    return res.status(200).json(req.user);
};

module.exports.updateUserProfile = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() });
    }

    const {
        fullname,
        phone,
        gender,
        dob,
        emergencyContact,
        savedPlaces,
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

    if (Array.isArray(savedPlaces)) {
        if (savedPlaces.length > 10) {
            return res.status(400).json({ message: 'You can save up to 10 places' });
        }
        const cleanedPlaces = [];
        for (const place of savedPlaces) {
            if (!place || typeof place !== 'object') continue;
            const label = String(place.label || '').trim().slice(0, 40);
            const address = String(place.address || '').trim().slice(0, 200);
            if (!label || !address) continue;
            const type = ALLOWED_PLACE_TYPES.has(place.type) ? place.type : 'other';
            const entry = { label, address, type };
            if (
                place.coords &&
                Number.isFinite(Number(place.coords.lat)) &&
                Number.isFinite(Number(place.coords.lng))
            ) {
                entry.coords = {
                    lat: Number(place.coords.lat),
                    lng: Number(place.coords.lng),
                };
            }
            cleanedPlaces.push(entry);
        }
        updates.savedPlaces = cleanedPlaces;
    }

    if (preferences && typeof preferences === 'object') {
        if (typeof preferences.defaultPayment === 'string' && ALLOWED_PAYMENTS.has(preferences.defaultPayment)) {
            updates['preferences.defaultPayment'] = preferences.defaultPayment;
        }
        if (typeof preferences.upiId === 'string') {
            const upi = preferences.upiId.trim();
            if (upi && !/^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9.-]{2,}$/.test(upi)) {
                return res.status(400).json({ message: 'Please enter a valid UPI ID (e.g. name@bank)' });
            }
            updates['preferences.upiId'] = upi;
        }
        if (typeof preferences.language === 'string' && ALLOWED_LANGUAGES.has(preferences.language)) {
            updates['preferences.language'] = preferences.language;
        }
        if (typeof preferences.accessibilityNeed === 'string' && ALLOWED_ACCESSIBILITY.has(preferences.accessibilityNeed)) {
            updates['preferences.accessibilityNeed'] = preferences.accessibilityNeed;
        }
        if (typeof preferences.acPreference === 'string' && ALLOWED_AC.has(preferences.acPreference)) {
            updates['preferences.acPreference'] = preferences.acPreference;
        }
        if (typeof preferences.communicationPref === 'string' && ALLOWED_COMM.has(preferences.communicationPref)) {
            updates['preferences.communicationPref'] = preferences.communicationPref;
        }
        for (const key of PREF_BOOLEAN_KEYS) {
            if (typeof preferences[key] === 'boolean') {
                updates[`preferences.${key}`] = preferences[key];
            }
        }
    }

    if (Object.keys(updates).length === 0) {
        return res.status(400).json({ message: 'No profile fields provided to update' });
    }

    const user = await userModel.findByIdAndUpdate(
        req.user._id,
        { $set: updates },
        { new: true, runValidators: true }
    );

    return res.status(200).json({ user });
};

module.exports.updateUserAvatar = async (req, res) => {
    const check = validateAvatarDataUrl(req.body?.avatar);
    if (!check.ok) {
        return res.status(400).json({ message: check.message });
    }

    const user = await userModel.findByIdAndUpdate(
        req.user._id,
        { $set: { avatar: check.value } },
        { new: true }
    );

    return res.status(200).json({ user, message: 'Profile photo updated' });
};

module.exports.deleteUserAvatar = async (req, res) => {
    const user = await userModel.findByIdAndUpdate(
        req.user._id,
        { $set: { avatar: '' } },
        { new: true }
    );

    return res.status(200).json({ user, message: 'Profile photo removed' });
};

module.exports.updateUserPassword = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() });
    }

    const { currentPassword, newPassword } = req.body;
    const user = await userModel.findById(req.user._id).select('+password');
    if (!user) {
        return res.status(404).json({ message: 'Account not found' });
    }

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
        return res.status(401).json({ message: 'Current password is incorrect' });
    }

    if (currentPassword === newPassword) {
        return res.status(400).json({ message: 'New password must be different from your current password' });
    }

    user.password = await userModel.hashPassword(newPassword);
    await user.save();

    createAndEmitNotification({
        recipientId: user._id,
        role: 'user',
        category: 'safety',
        title: 'Password Updated',
        body: 'Your Cabzy account password was just changed. Contact support if this was not you.',
        preferences: user.preferences,
        socketId: user.socketId,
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

    const newToken = user.generateAuthToken();
    res.cookie('token', newToken, getCookieOptions());

    return res.status(200).json({
        message: 'Password updated successfully',
        token: newToken,
        user: user.toJSON(),
    });
};

module.exports.deleteUserAccount = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() });
    }

    const activeRide = await rideModel.exists({
        user: req.user._id,
        status: { $in: ['pending', 'accepted', 'ongoing'] },
    });
    if (activeRide) {
        return res.status(409).json({
            message: 'Please complete or cancel your active ride before deleting your account.',
        });
    }

    const user = await userModel.findById(req.user._id).select('+password');
    if (!user) {
        return res.status(404).json({ message: 'Account not found' });
    }

    const isMatch = await user.comparePassword(req.body.password);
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

    await userModel.findByIdAndDelete(req.user._id);

    const cookieOpts = getCookieOptions();
    res.clearCookie('token', {
        httpOnly: cookieOpts.httpOnly,
        secure: cookieOpts.secure,
        sameSite: cookieOpts.sameSite,
    });

    return res.status(200).json({ message: 'Account deleted successfully' });
};

module.exports.logoutUser = async (req, res) => {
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

    return res.status(200).json({ message: 'Logged out' });
};
