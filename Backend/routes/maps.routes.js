const express = require('express');
const { query } = require('express-validator');
const router = express.Router();

const authMiddleware = require('../middlewares/auth.middleware');
const mapController = require('../controllers/maps.controller');
const { asyncHandler } = require('../middlewares/security.middleware');

router.get(
    '/get-coordinates',
    query('address').isString().trim().isLength({ min: 3 }).withMessage('Address must be at least 3 characters'),
    authMiddleware.authUser,
    asyncHandler(mapController.getCoordinates)
);

router.get(
    '/get-distance-time',
    query('origin').isString().trim().isLength({ min: 3 }).withMessage('Origin is required'),
    query('destination').isString().trim().isLength({ min: 3 }).withMessage('Destination is required'),
    authMiddleware.authUser,
    asyncHandler(mapController.getDistanceTime)
);

router.get(
    '/get-suggestions',
    query('input').isString().trim().isLength({ min: 3 }).withMessage('Enter at least 3 characters'),
    query('latitude').isFloat({ min: -90, max: 90 }).withMessage('Valid latitude is required'),
    query('longitude').isFloat({ min: -180, max: 180 }).withMessage('Valid longitude is required'),
    authMiddleware.authUser,
    asyncHandler(mapController.getAutoCompleteSuggestions)
);

module.exports = router;
