const express = require('express');
const { body, query } = require('express-validator');
const router = express.Router();

const captainController = require('../controllers/captain.controller');
const safetyController = require('../controllers/safety.controller');
const authMiddleware = require('../middlewares/auth.middleware');
const { asyncHandler, createRateLimiter } = require('../middlewares/security.middleware');

const authLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 30,
    keyPrefix: 'captain-auth',
    message: 'Too many authentication attempts. Please try again in a few minutes.',
});

router.post(
    '/register',
    authLimiter,
    [
        body('email').trim().isEmail().withMessage('Please enter a valid email address'),
        body('fullname.firstname')
            .trim()
            .isLength({ min: 3 })
            .withMessage('First name must be at least 3 characters long'),
        body('fullname.lastname')
            .optional({ checkFalsy: true })
            .trim()
            .isLength({ min: 3 })
            .withMessage('Last name must be at least 3 characters long'),
        body('password')
            .isLength({ min: 6 })
            .withMessage('Password must be at least 6 characters long'),
        body('vehicle.model')
            .trim()
            .isLength({ min: 3 })
            .withMessage('Vehicle model must be at least 3 characters long'),
        body('vehicle.color')
            .trim()
            .isLength({ min: 3 })
            .withMessage('Color must be at least 3 characters long'),
        body('vehicle.plate')
            .trim()
            .isLength({ min: 3 })
            .withMessage('Plate must be at least 3 characters long'),
        body('vehicle.vehicleType')
            .isIn(['car', 'motorcycle', 'auto', 'bike'])
            .withMessage('Invalid vehicle type'),
        body('vehicle.capacity')
            .custom((value, { req }) => {
                const rawType = req.body?.vehicle?.vehicleType;
                const cap = Number(value);
                if (rawType === 'motorcycle' || rawType === 'bike') {
                    return cap === 1;
                }
                if (rawType === 'auto') {
                    return cap === 3;
                }
                if (rawType === 'car') {
                    return cap === 4 || cap === 6;
                }
                return false;
            })
            .withMessage('Bike must have 1 seat, Auto must have 3 seats, and Car must have 4 or 6 seats'),
    ],
    asyncHandler(captainController.registerCaptain)
);

router.post(
    '/login',
    authLimiter,
    [
        body('email').trim().isEmail().withMessage('Please enter a valid email address'),
        body('password')
            .isLength({ min: 6 })
            .withMessage('Password must be at least 6 characters long'),
    ],
    asyncHandler(captainController.loginCaptain)
);

router.get('/profile', authMiddleware.authCaptain, asyncHandler(captainController.getCaptainProfile));
router.patch(
    '/profile',
    authMiddleware.authCaptain,
    [
        body('fullname.firstname')
            .optional()
            .trim()
            .isLength({ min: 3 })
            .withMessage('First name must be at least 3 characters long'),
        body('fullname.lastname')
            .optional({ checkFalsy: true })
            .trim()
            .isLength({ min: 3 })
            .withMessage('Last name must be at least 3 characters long'),
        body('vehicle.model')
            .optional()
            .trim()
            .isLength({ min: 3 })
            .withMessage('Vehicle model must be at least 3 characters long'),
        body('vehicle.color')
            .optional()
            .trim()
            .isLength({ min: 3 })
            .withMessage('Color must be at least 3 characters long'),
        body('vehicle.plate')
            .optional()
            .trim()
            .isLength({ min: 3 })
            .withMessage('Plate must be at least 3 characters long'),
        body('vehicle.vehicleType')
            .optional()
            .isIn(['car', 'motorcycle', 'auto', 'bike'])
            .withMessage('Invalid vehicle type'),
        body('vehicle.capacity')
            .optional()
            .isInt({ min: 1, max: 6 })
            .withMessage('Invalid vehicle seating capacity'),
    ],
    asyncHandler(captainController.updateCaptainProfile)
);
router.patch(
    '/avatar',
    authMiddleware.authCaptain,
    asyncHandler(captainController.updateCaptainAvatar)
);
router.delete(
    '/avatar',
    authMiddleware.authCaptain,
    asyncHandler(captainController.deleteCaptainAvatar)
);
router.patch(
    '/password',
    authLimiter,
    authMiddleware.authCaptain,
    [
        body('currentPassword')
            .isLength({ min: 6 })
            .withMessage('Current password must be at least 6 characters long'),
        body('newPassword')
            .isLength({ min: 8 })
            .withMessage('New password must be at least 8 characters long'),
    ],
    asyncHandler(captainController.updateCaptainPassword)
);
router.delete(
    '/account',
    authLimiter,
    authMiddleware.authCaptain,
    [
        body('password')
            .isLength({ min: 1 })
            .withMessage('Password is required to delete your account'),
    ],
    asyncHandler(captainController.deleteCaptainAccount)
);
router.get('/stats', authMiddleware.authCaptain, asyncHandler(captainController.getCaptainStats));
router.get(
    '/earnings',
    authMiddleware.authCaptain,
    [
        query('period')
            .optional()
            .isIn(['day', 'week', 'month'])
            .withMessage('Period must be day, week, or month'),
    ],
    asyncHandler(captainController.getCaptainEarnings)
);
router.patch(
    '/status',
    authMiddleware.authCaptain,
    [body('status').isIn(['active', 'inactive']).withMessage('Status must be active or inactive')],
    asyncHandler(captainController.updateCaptainStatus)
);
router.post(
    '/documents/:docKey/upload',
    authMiddleware.authCaptain,
    asyncHandler(captainController.uploadCaptainDocument)
);
router.delete(
    '/documents/:docKey/image',
    authMiddleware.authCaptain,
    asyncHandler(captainController.deleteCaptainDocumentImage)
);
router.patch(
    '/admin/:captainId/documents/:docKey/review',
    asyncHandler(captainController.reviewCaptainDocument)
);
router.get('/notifications', authMiddleware.authCaptain, asyncHandler(safetyController.listNotifications));
router.patch('/notifications/read-all', authMiddleware.authCaptain, asyncHandler(safetyController.markAllNotificationsRead));
router.patch('/notifications/:id/read', authMiddleware.authCaptain, asyncHandler(safetyController.markNotificationRead));
router.post('/sos', authMiddleware.authCaptain, asyncHandler(safetyController.triggerSos));
router.get('/sos', authMiddleware.authCaptain, asyncHandler(safetyController.listSosAlerts));
router.patch('/sos/:id/resolve', authMiddleware.authCaptain, asyncHandler(safetyController.resolveSosAlert));
router.get('/logout', authMiddleware.authCaptain, asyncHandler(captainController.logoutCaptain));

module.exports = router;
