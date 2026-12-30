const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const documentEntrySchema = new mongoose.Schema({
    number: { type: String, trim: true, uppercase: true, default: '', maxlength: 40 },
    expiry: { type: String, trim: true, default: '', maxlength: 20 },
    imageData: { type: String, default: '' },
    submittedAt: { type: Date, default: null },
    reviewedAt: { type: Date, default: null },
    reviewNote: { type: String, trim: true, default: '', maxlength: 240 },
    status: {
        type: String,
        enum: ['not_submitted', 'pending', 'verified', 'expired'],
        default: 'not_submitted',
    },
}, { _id: false });

const captainSchema = new mongoose.Schema({
    fullname: {
        firstname: {
            type: String,
            required: true,
            trim: true,
            minlength: [3, 'Firstname must be at least 3 characters long'],
        },
        lastname: {
            type: String,
            trim: true,
            minlength: [3, 'Lastname must be at least 3 characters long'],
        },
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
        match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
    },
    password: {
        type: String,
        required: true,
        select: false,
    },
    avatar: {
        type: String,
        default: '',
    },
    phone: {
        type: String,
        trim: true,
        default: '',
        maxlength: 20,
    },
    city: {
        type: String,
        trim: true,
        default: '',
        maxlength: 60,
    },
    gender: {
        type: String,
        enum: ['', 'male', 'female', 'non-binary', 'prefer-not-to-say'],
        default: '',
    },
    dob: {
        type: String,
        trim: true,
        default: '',
        maxlength: 20,
    },
    socketId: {
        type: String,
        default: null,
    },
    status: {
        type: String,
        enum: ['active', 'inactive'],
        default: 'inactive',
    },
    vehicle: {
        model: {
            type: String,
            trim: true,
            default: '',
        },
        color: {
            type: String,
            required: true,
            trim: true,
            minlength: [3, 'Color must be at least 3 characters long'],
        },
        plate: {
            type: String,
            required: true,
            trim: true,
            uppercase: true,
            minlength: [3, 'Plate must be at least 3 characters long'],
        },
        capacity: {
            type: Number,
            required: true,
            min: [1, 'Capacity must be at least 1'],
        },
        vehicleType: {
            type: String,
            required: true,
            enum: ['car', 'motorcycle', 'auto'],
        },
        year: {
            type: Number,
            min: 1995,
            max: 2030,
        },
        acAvailable: {
            type: Boolean,
            default: true,
        },
    },
    documents: {
        drivingLicense: { type: documentEntrySchema, default: () => ({}) },
        rc: { type: documentEntrySchema, default: () => ({}) },
        insurance: { type: documentEntrySchema, default: () => ({}) },
        puc: { type: documentEntrySchema, default: () => ({}) },
        permit: { type: documentEntrySchema, default: () => ({}) },
    },
    payout: {
        method: {
            type: String,
            enum: ['upi', 'bank'],
            default: 'upi',
        },
        upiId: { type: String, trim: true, default: '', maxlength: 80 },
        accountHolder: { type: String, trim: true, default: '', maxlength: 80 },
        bankName: { type: String, trim: true, default: '', maxlength: 80 },
        accountNumberLast4: { type: String, trim: true, default: '', maxlength: 4 },
        ifsc: { type: String, trim: true, uppercase: true, default: '', maxlength: 15 },
        instantPayoutEnabled: { type: Boolean, default: false },
    },
    emergencyContact: {
        name: { type: String, trim: true, default: '', maxlength: 80 },
        phone: { type: String, trim: true, default: '', maxlength: 20 },
        relation: { type: String, trim: true, default: '', maxlength: 40 },
    },
    preferences: {
        language: {
            type: String,
            enum: ['en', 'hi', 'ta', 'te', 'kn', 'mr', 'bn'],
            default: 'en',
        },
        autoAcceptRides: { type: Boolean, default: false },
        maxPickupKm: { type: Number, min: 1, max: 15, default: 5 },
        homeDestination: { type: String, trim: true, default: '', maxlength: 160 },
        navigationApp: {
            type: String,
            enum: ['in-app', 'google-maps', 'apple-maps', 'waze'],
            default: 'in-app',
        },
        soundAlerts: { type: Boolean, default: true },
        vibrationAlerts: { type: Boolean, default: true },
        nightShiftMode: { type: Boolean, default: false },
        womenSafetyPriority: { type: Boolean, default: false },
        sosAutoAlert: { type: Boolean, default: false },
        shareLiveLocation: { type: Boolean, default: true },
        acceptCash: { type: Boolean, default: true },
        acceptUpi: { type: Boolean, default: true },
        notifyRideRequests: { type: Boolean, default: true },
        notifyEarnings: { type: Boolean, default: true },
        notifyDocuments: { type: Boolean, default: true },
        notifyPromos: { type: Boolean, default: false },
    },
    location: {
        lat: {
            type: Number,
        },
        lng: {
            type: Number,
        },
    },
}, {
    timestamps: true,
    toJSON: {
        transform(_doc, ret) {
            delete ret.password;
            delete ret.__v;
            return ret;
        },
    },
});

captainSchema.index({ 'location.lat': 1, 'location.lng': 1 });

captainSchema.methods.generateAuthToken = function () {
    return jwt.sign(
        { _id: this._id, role: 'captain' },
        process.env.JWT_SECRET,
        { expiresIn: '24h' }
    );
};

captainSchema.methods.comparePassword = async function (password) {
    return bcrypt.compare(password, this.password);
};

captainSchema.statics.hashPassword = async function (password) {
    return bcrypt.hash(password, 12);
};

const captainModel = mongoose.model('captain', captainSchema);

module.exports = captainModel;
