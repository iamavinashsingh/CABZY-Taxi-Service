const captainModel = require('../models/captain.model');

const VEHICLE_TYPE_MAP = {
    car: 'car',
    auto: 'auto',
    motorcycle: 'motorcycle',
    bike: 'motorcycle',
};

function enforceVehicleCapacity(vehicleType, requestedCapacity) {
    const normalizedType = VEHICLE_TYPE_MAP[vehicleType] || vehicleType;
    if (normalizedType === 'motorcycle') {
        return 1;
    }
    if (normalizedType === 'auto') {
        return 3;
    }
    if (normalizedType === 'car') {
        const cap = Number(requestedCapacity);
        if (cap !== 4 && cap !== 6) {
            const error = new Error('Car seating capacity must be either 4 or 6');
            error.statusCode = 400;
            throw error;
        }
        return cap;
    }
    return Number(requestedCapacity);
}

module.exports.enforceVehicleCapacity = enforceVehicleCapacity;

module.exports.createCaptain = async ({
    firstname,
    lastname,
    email,
    password,
    color,
    plate,
    capacity,
    vehicleType,
    model,
}) => {
    if (!firstname || !email || !password || !color || !plate || !vehicleType) {
        const error = new Error('All fields are required');
        error.statusCode = 400;
        throw error;
    }

    const normalizedType = VEHICLE_TYPE_MAP[vehicleType] || vehicleType;
    const enforcedCapacity = enforceVehicleCapacity(normalizedType, capacity);

    const captain = await captainModel.create({
        fullname: {
            firstname: firstname.trim(),
            lastname: lastname ? lastname.trim() : '',
        },
        email: email.trim().toLowerCase(),
        password,
        vehicle: {
            model: model ? model.trim() : '',
            color: color.trim(),
            plate: plate.trim().toUpperCase(),
            capacity: enforcedCapacity,
            vehicleType: normalizedType,
        },
    });

    return captain;
};
