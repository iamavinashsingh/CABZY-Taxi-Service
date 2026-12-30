const crypto = require('crypto');
const mongoose = require('mongoose');

const SERVICE_UNAVAILABLE_MESSAGE = 'Service is temporarily unavailable. Please try again in a moment.';

const DEFAULT_ORIGINS = [
    'https://cabzy-taxi-service-frontend.onrender.com',
    'http://localhost:5173',
    'http://localhost:4173',
    'http://127.0.0.1:5173',
];

function getAllowedOrigins() {
    const envOrigins = (process.env.CLIENT_URL || '')
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean);

    return Array.from(new Set([...DEFAULT_ORIGINS, ...envOrigins]));
}

function getCookieOptions() {
    const isProduction = process.env.NODE_ENV === 'production';
    return {
        httpOnly: true,
        secure: isProduction,
        sameSite: isProduction ? 'none' : 'lax',
        maxAge: 24 * 60 * 60 * 1000,
    };
}

function securityHeaders(_req, res, next) {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-XSS-Protection', '0');
    res.setHeader('Permissions-Policy', 'geolocation=(self), camera=(), microphone=()');
    if (process.env.NODE_ENV === 'production') {
        res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
}

function sanitizeObject(value) {
    if (!value || typeof value !== 'object') {
        return value;
    }

    if (Array.isArray(value)) {
        return value.map(sanitizeObject);
    }

    const sanitized = {};
    for (const key of Object.keys(value)) {
        if (key.startsWith('$') || key.includes('.')) {
            continue;
        }
        sanitized[key] = sanitizeObject(value[key]);
    }
    return sanitized;
}

function sanitizeRequest(req, _res, next) {
    if (req.body && typeof req.body === 'object') {
        req.body = sanitizeObject(req.body);
    }
    if (req.query && typeof req.query === 'object') {
        req.query = sanitizeObject(req.query);
    }
    if (req.params && typeof req.params === 'object') {
        req.params = sanitizeObject(req.params);
    }
    next();
}

function requireDbConnection(_req, res, next) {
    if (process.env.NODE_ENV === 'test') {
        return next();
    }
    if (mongoose.connection.readyState !== 1) {
        return res.status(503).json({ message: SERVICE_UNAVAILABLE_MESSAGE });
    }
    return next();
}

function isDatabaseError(err) {
    const name = String(err?.name || '');
    const msg = String(err?.message || '').toLowerCase();
    return (
        name.startsWith('Mongo') ||
        name === 'MongooseError' ||
        name === 'MongooseServerSelectionError' ||
        msg.includes('buffering timed out') ||
        msg.includes('client must be connected') ||
        msg.includes('econnrefused') ||
        msg.includes('topology is closed')
    );
}

function createRateLimiter({ windowMs, max, message, keyPrefix = 'global' }) {
    const hits = new Map();

    const cleanupTimer = setInterval(() => {
        const now = Date.now();
        for (const [key, entry] of hits.entries()) {
            if (now >= entry.resetAt) {
                hits.delete(key);
            }
        }
    }, Math.max(windowMs, 60_000));

    if (typeof cleanupTimer.unref === 'function') {
        cleanupTimer.unref();
    }

    return (req, res, next) => {
        const now = Date.now();
        const clientIp = req.ip || req.socket?.remoteAddress || 'unknown';
        const key = `${keyPrefix}:${clientIp}`;
        let entry = hits.get(key);

        if (!entry || now >= entry.resetAt) {
            entry = { count: 0, resetAt: now + windowMs };
            hits.set(key, entry);
        }

        entry.count += 1;
        const remaining = Math.max(0, max - entry.count);
        res.setHeader('X-RateLimit-Limit', String(max));
        res.setHeader('X-RateLimit-Remaining', String(remaining));

        if (entry.count > max) {
            const retryAfterSeconds = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
            res.setHeader('Retry-After', String(retryAfterSeconds));
            return res.status(429).json({
                message: message || 'Too many requests. Please try again shortly.',
            });
        }

        next();
    };
}

function safeCompareOtp(storedOtp, providedOtp) {
    if (typeof storedOtp !== 'string' || typeof providedOtp !== 'string') {
        return false;
    }
    const a = Buffer.from(storedOtp, 'utf8');
    const b = Buffer.from(providedOtp.trim(), 'utf8');
    if (a.length !== b.length) {
        return false;
    }
    return crypto.timingSafeEqual(a, b);
}

function asyncHandler(fn) {
    return (req, res, next) => {
        Promise.resolve(fn(req, res, next)).catch(next);
    };
}

function notFoundHandler(_req, res) {
    return res.status(404).json({ message: 'Route not found' });
}

function errorHandler(err, _req, res, _next) {
    if (res.headersSent) {
        return;
    }

    if (err?.name === 'ValidationError') {
        const details = Object.values(err.errors || {}).map((item) => item.message);
        return res.status(400).json({ message: details[0] || 'Validation failed', errors: details });
    }

    if (err?.name === 'CastError') {
        return res.status(400).json({ message: 'Invalid resource identifier' });
    }

    if (err?.code === 11000) {
        return res.status(409).json({ message: 'A record with this value already exists' });
    }

    if (isDatabaseError(err)) {
        console.error('[Database Error]', err?.message || err);
        return res.status(503).json({ message: SERVICE_UNAVAILABLE_MESSAGE });
    }

    const statusCode = err?.statusCode || err?.status || 500;

    if (statusCode >= 500) {
        console.error('[Server Error]', err?.message || err);
        return res.status(statusCode).json({
            message: 'Something went wrong on our end. Please try again shortly.',
        });
    }

    const payload = {
        message: err?.message || 'Request could not be completed',
    };
    if (err?.activeRideId) {
        payload.activeRideId = String(err.activeRideId);
    }
    return res.status(statusCode).json(payload);
}

module.exports = {
    getAllowedOrigins,
    getCookieOptions,
    securityHeaders,
    sanitizeRequest,
    requireDbConnection,
    createRateLimiter,
    safeCompareOtp,
    asyncHandler,
    notFoundHandler,
    errorHandler,
};
