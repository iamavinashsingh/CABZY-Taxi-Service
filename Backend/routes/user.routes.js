const express = require('express');
const { body } = require('express-validator');
const router = express.Router();

const userController = require('../controllers/user.controller');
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
router.get('/logout', authMiddleware.authUser, asyncHandler(userController.logoutUser));

module.exports = router;
