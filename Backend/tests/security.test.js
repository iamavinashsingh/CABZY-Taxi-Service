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
