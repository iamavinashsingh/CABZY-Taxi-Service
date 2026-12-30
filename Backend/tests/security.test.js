const test = require('node:test');
const assert = require('node:assert/strict');
const {
    safeCompareOtp,
    sanitizeRequest,
    createRateLimiter,
    getAllowedOrigins,
    errorHandler,
} = require('../middlewares/security.middleware');
const { parseCoordinateString } = require('../services/maps.service');
const { enforceVehicleCapacity } = require('../services/captain.service');
const { validateAvatarDataUrl, escapeRegex } = require('../middlewares/avatar.middleware');
const { isCategoryEnabled } = require('../services/notification.service');

test('enforceVehicleCapacity locks bike to 1, auto to 3, and car to 4 or 6', () => {
    assert.equal(enforceVehicleCapacity('motorcycle', 9), 1);
    assert.equal(enforceVehicleCapacity('bike', 4), 1);
    assert.equal(enforceVehicleCapacity('auto', 2), 3);
    assert.equal(enforceVehicleCapacity('car', 4), 4);
    assert.equal(enforceVehicleCapacity('car', 6), 6);
    assert.throws(() => enforceVehicleCapacity('car', 5));
    assert.throws(() => enforceVehicleCapacity('car', 2));
});

test('safeCompareOtp validates exact 6-digit codes securely', () => {
    assert.equal(safeCompareOtp('482910', '482910'), true);
    assert.equal(safeCompareOtp('482910', ' 482910 '), true);
    assert.equal(safeCompareOtp('482910', '482911'), false);
    assert.equal(safeCompareOtp('482910', '48291'), false);
    assert.equal(safeCompareOtp('482910', null), false);
});

test('sanitizeRequest strips MongoDB operator and dotted keys', () => {
    const req = {
        body: { email: 'a@b.com', $ne: '', nested: { 'a.b': 1, safe: true } },
        query: { $where: '1==1', pickup: '28.6,77.2' },
        params: { id: '123', $gt: '0' },
    };
    sanitizeRequest(req, {}, () => {});
    assert.deepEqual(req.body, { email: 'a@b.com', nested: { safe: true } });
    assert.deepEqual(req.query, { pickup: '28.6,77.2' });
    assert.deepEqual(req.params, { id: '123' });
});

test('createRateLimiter enforces max requests per window', () => {
    const limiter = createRateLimiter({ windowMs: 60000, max: 2, keyPrefix: 'test-rl' });
    const req = { ip: '127.0.0.1' };
    let statusCode = 200;
    const res = {
        setHeader() {},
        status(code) { statusCode = code; return this; },
        json() { return this; },
    };
    let nextCalls = 0;
    const next = () => { nextCalls += 1; };

    limiter(req, res, next);
    limiter(req, res, next);
    limiter(req, res, next);

    assert.equal(nextCalls, 2);
    assert.equal(statusCode, 429);
});

test('parseCoordinateString handles valid, zero, and invalid inputs', () => {
    assert.deepEqual(parseCoordinateString('28.6448,77.2167'), { lat: 28.6448, lng: 77.2167 });
    assert.deepEqual(parseCoordinateString('0, 0'), { lat: 0, lng: 0 });
    assert.equal(parseCoordinateString('999,77'), null);
    assert.equal(parseCoordinateString('invalid'), null);
    assert.equal(parseCoordinateString(null), null);
});

test('errorHandler sanitizes raw database timeout errors into 503', () => {
    let statusCode = 200;
    let payload = null;
    const res = {
        headersSent: false,
        status(code) { statusCode = code; return this; },
        json(body) { payload = body; return this; },
    };
    const rawErr = new Error('Operation `users.findOne()` buffering timed out after 10000ms');
    rawErr.name = 'MongooseError';

    errorHandler(rawErr, {}, res, () => {});
    assert.equal(statusCode, 503);
    assert.equal(payload.message, 'Service is temporarily unavailable. Please try again in a moment.');
    assert.equal(payload.message.includes('findOne'), false);
});

test('getAllowedOrigins includes production and local dev origins', () => {
    const origins = getAllowedOrigins();
    assert.ok(origins.includes('http://localhost:5173'));
    assert.ok(origins.includes('https://cabzy-taxi-service-frontend.onrender.com'));
});

test('validateAvatarDataUrl accepts valid PNG/JPEG and rejects SVG or fake headers', () => {
    // Minimal 12+ byte valid PNG header
    const pngBytes = Buffer.from([
        0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
        0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
    ]);
    const validPng = `data:image/png;base64,${pngBytes.toString('base64')}`;
    assert.equal(validateAvatarDataUrl(validPng).ok, true);

    // Reject SVG to prevent stored XSS
    const svg = `data:image/svg+xml;base64,${Buffer.from('<svg></svg>').toString('base64')}`;
    assert.equal(validateAvatarDataUrl(svg).ok, false);

    // Reject spoofed MIME with mismatched magic bytes
    const spoofed = `data:image/jpeg;base64,${Buffer.from('not-a-real-jpeg-image').toString('base64')}`;
    assert.equal(validateAvatarDataUrl(spoofed).ok, false);
});

test('escapeRegex escapes regex metacharacters cleanly', () => {
    assert.equal(escapeRegex('a+b(c)?[d].*'), 'a\\+b\\(c\\)\\?\\[d\\]\\.\\*');
});

test('isCategoryEnabled honors user and captain notification toggles', () => {
    assert.equal(isCategoryEnabled({ notifyRideUpdates: false }, 'user', 'ride'), false);
    assert.equal(isCategoryEnabled({ notifyRideUpdates: true }, 'user', 'ride'), true);
    assert.equal(isCategoryEnabled({}, 'user', 'promo'), false);
    assert.equal(isCategoryEnabled({ notifyPromos: true }, 'user', 'promo'), true);
    assert.equal(isCategoryEnabled({ notifyDocuments: false }, 'captain', 'document'), false);
    // Safety notices always deliver for captains
    assert.equal(isCategoryEnabled({}, 'captain', 'safety'), true);
});
