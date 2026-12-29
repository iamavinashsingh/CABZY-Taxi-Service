const userModel = require('../models/user.model');
const blackListTokenModel = require('../models/blackListToken.model');
const userService = require('../services/user.service');
const { validationResult } = require('express-validator');
const { getCookieOptions } = require('../middlewares/security.middleware');
const { extractToken } = require('../middlewares/auth.middleware');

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
