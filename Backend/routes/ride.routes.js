const express = require('express');
const { body, query } = require('express-validator');
const router = express.Router();

const rideController = require('../controllers/ride.controller');
const authMiddleware = require('../middlewares/auth.middleware');
const { asyncHandler, createRateLimiter } = require('../middlewares/security.middleware');

const otpLimiter = createRateLimiter({
    windowMs: 10 * 60 * 1000,
    max: 15,
    keyPrefix: 'ride-otp',
    message: 'Too many OTP verification attempts. Please wait a few minutes.',
});

router.post(
    '/create',
    authMiddleware.authUser,
    [
        body('pickup').isString().trim().isLength({ min: 3 }).withMessage('Invalid pickup address'),
        body('destination').isString().trim().isLength({ min: 3 }).withMessage('Invalid destination address'),
        body('vehicleType').isString().isIn(['auto', 'car', 'bike']).withMessage('Invalid vehicle type'),
    ],
    asyncHandler(rideController.createRide)
);

router.get(
    '/get-fare',
    authMiddleware.authUser,
    [
        query('pickup').isString().trim().isLength({ min: 3 }).withMessage('Invalid pickup address'),
        query('destination').isString().trim().isLength({ min: 3 }).withMessage('Invalid destination address'),
    ],
    asyncHandler(rideController.getFare)
);

router.post(
    '/confirm',
    authMiddleware.authCaptain,
    [body('rideId').isMongoId().withMessage('Invalid ride id')],
    asyncHandler(rideController.confirmRide)
);

router.get(
    '/start-ride',
    otpLimiter,
    authMiddleware.authCaptain,
    [
        query('rideId').isMongoId().withMessage('Invalid ride id'),
        query('otp').isString().trim().matches(/^\d{6}$/).withMessage('OTP must be a 6-digit code'),
    ],
    asyncHandler(rideController.startRide)
);

router.post(
    '/end-ride',
    authMiddleware.authCaptain,
    [body('rideId').isMongoId().withMessage('Invalid ride id')],
    asyncHandler(rideController.endRide)
);

router.post(
    '/cancel',
    authMiddleware.authUser,
    [body('rideId').isMongoId().withMessage('Invalid ride id')],
    asyncHandler(rideController.cancelRide)
);

router.post(
    '/captain/cancel',
    authMiddleware.authCaptain,
    [body('rideId').isMongoId().withMessage('Invalid ride id')],
    asyncHandler(rideController.cancelRide)
);

router.get('/history', authMiddleware.authUser, asyncHandler(rideController.getUserRideHistory));
router.get('/captain/history', authMiddleware.authCaptain, asyncHandler(rideController.getCaptainRideHistory));
router.get('/active', authMiddleware.authUser, asyncHandler(rideController.getActiveUserRide));
router.get('/captain/active', authMiddleware.authCaptain, asyncHandler(rideController.getActiveCaptainRide));

module.exports = router;
