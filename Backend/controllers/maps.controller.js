const mapService = require('../services/maps.service');
const { validationResult } = require('express-validator');

module.exports.getCoordinates = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() });
    }

    const { address } = req.query;
    const coordinates = await mapService.getAddressCoordinate(address.trim());
    return res.status(200).json(coordinates);
};

module.exports.getDistanceTime = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() });
    }

    const { origin, destination } = req.query;
    const distanceTime = await mapService.getDistanceTime(origin, destination);
    return res.status(200).json(distanceTime);
};

module.exports.getAutoCompleteSuggestions = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() });
    }

    const { input, latitude, longitude } = req.query;
    if (!input || latitude === undefined || longitude === undefined) {
        return res.status(400).json({ message: 'Input, latitude, and longitude are required' });
    }

    const suggestions = await mapService.getAutoCompleteSuggestions(input.trim(), latitude, longitude);
    return res.status(200).json(suggestions);
};
