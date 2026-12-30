const express = require('express');
const { body } = require('express-validator');
const router = express.Router();

const userController = require('../controllers/user.controller');
const safetyController = require('../controllers/safety.controller');
const authMiddleware = require('../middlewares/auth.middleware');
const { asyncHandler, createRateLimiter } = require('../middlewares/security.middleware');

const authLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 30,
    keyPrefix: 'user-auth',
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
            .trim()
            .isLength({ min: 3 })
            .withMessage('Last name must be at least 3 characters long'),
        body('password')
            .isLength({ min: 8 })
            .withMessage('Password must be at least 8 characters long'),
    ],
    asyncHandler(userController.registerUser)
);

router.post(
    '/login',
    authLimiter,
    [
        body('email').trim().isEmail().withMessage('Please enter a valid email address'),
        body('password')
            .isLength({ min: 8 })
            .withMessage('Password must be at least 8 characters long'),
    ],
    asyncHandler(userController.loginUser)
);

router.get('/profile', authMiddleware.authUser, asyncHandler(userController.getUserProfile));
router.patch(
    '/profile',
    authMiddleware.authUser,
    [
        body('fullname.firstname')
            .optional()
            .trim()
            .isLength({ min: 3 })
            .withMessage('First name must be at least 3 characters long'),
        body('fullname.lastname')
            .optional()
            .trim()
            .isLength({ min: 3 })
            .withMessage('Last name must be at least 3 characters long'),
    ],
    asyncHandler(userController.updateUserProfile)
);
router.patch(
    '/avatar',
    authMiddleware.authUser,
    asyncHandler(userController.updateUserAvatar)
);
router.delete(
    '/avatar',
    authMiddleware.authUser,
    asyncHandler(userController.deleteUserAvatar)
);
router.patch(
    '/password',
    authLimiter,
    authMiddleware.authUser,
    [
        body('currentPassword')
            .isLength({ min: 8 })
            .withMessage('Current password must be at least 8 characters long'),
        body('newPassword')
            .isLength({ min: 8 })
            .withMessage('New password must be at least 8 characters long'),
    ],
    asyncHandler(userController.updateUserPassword)
);
router.delete(
    '/account',
    authLimiter,
    authMiddleware.authUser,
    [
        body('password')
            .isLength({ min: 1 })
            .withMessage('Password is required to delete your account'),
    ],
    asyncHandler(userController.deleteUserAccount)
);
router.get('/notifications', authMiddleware.authUser, asyncHandler(safetyController.listNotifications));
router.patch('/notifications/read-all', authMiddleware.authUser, asyncHandler(safetyController.markAllNotificationsRead));
router.patch('/notifications/:id/read', authMiddleware.authUser, asyncHandler(safetyController.markNotificationRead));
router.post('/sos', authMiddleware.authUser, asyncHandler(safetyController.triggerSos));
router.get('/sos', authMiddleware.authUser, asyncHandler(safetyController.listSosAlerts));
router.patch('/sos/:id/resolve', authMiddleware.authUser, asyncHandler(safetyController.resolveSosAlert));

router.get('/logout', authMiddleware.authUser, asyncHandler(userController.logoutUser));

module.exports = router;
