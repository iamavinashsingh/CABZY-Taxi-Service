const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const savedPlaceSchema = new mongoose.Schema({
    label: {
        type: String,
        required: true,
        trim: true,
        maxlength: 40,
    },
    address: {
        type: String,
        required: true,
        trim: true,
        maxlength: 200,
    },
    type: {
        type: String,
        enum: ['home', 'work', 'other'],
        default: 'other',
    },
    coords: {
        lat: { type: Number },
        lng: { type: Number },
    },
}, { _id: true });

const userSchema = new mongoose.Schema({
    fullname: {
        firstname: {
            type: String,
            required: [true, 'Firstname is required'],
            trim: true,
            minlength: [3, 'Firstname should be at least 3 characters long'],
        },
        lastname: {
            type: String,
            required: [true, 'Lastname is required'],
            trim: true,
            minlength: [3, 'Lastname should be at least 3 characters long'],
        },
    },
    email: {
        type: String,
        required: [true, 'Email is required'],
        unique: true,
        lowercase: true,
        trim: true,
        minlength: [5, 'Email should be at least 5 characters long'],
        match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
    },
    password: {
        type: String,
        select: false,
        required: [true, 'Password is required'],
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
    emergencyContact: {
        name: { type: String, trim: true, default: '', maxlength: 80 },
        phone: { type: String, trim: true, default: '', maxlength: 20 },
        relation: { type: String, trim: true, default: '', maxlength: 40 },
    },
    savedPlaces: {
        type: [savedPlaceSchema],
        default: [],
        validate: {
            validator(arr) {
                return !Array.isArray(arr) || arr.length <= 10;
            },
            message: 'You can save up to 10 places',
        },
    },
    preferences: {
        defaultPayment: {
            type: String,
            enum: ['cash', 'upi', 'card', 'wallet'],
            default: 'cash',
        },
        upiId: { type: String, trim: true, default: '', maxlength: 80 },
        language: {
            type: String,
            enum: ['en', 'hi', 'ta', 'te', 'kn', 'mr', 'bn'],
            default: 'en',
        },
        ridePinEnabled: { type: Boolean, default: true },
        shareLiveLocation: { type: Boolean, default: true },
        sosAutoAlert: { type: Boolean, default: false },
        audioSafety: { type: Boolean, default: false },
        notifyRideUpdates: { type: Boolean, default: true },
        notifyReceipts: { type: Boolean, default: true },
        notifySafety: { type: Boolean, default: true },
        notifyPromos: { type: Boolean, default: false },
        accessibilityNeed: {
            type: String,
            enum: ['none', 'wheelchair', 'hearing', 'visual'],
            default: 'none',
        },
        quietRide: { type: Boolean, default: false },
        acPreference: {
            type: String,
            enum: ['auto', 'cool', 'off'],
            default: 'auto',
        },
        communicationPref: {
            type: String,
            enum: ['call_or_chat', 'chat_only', 'call_only'],
            default: 'call_or_chat',
        },
    },
    socketId: {
        type: String,
        default: null,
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

userSchema.methods.generateAuthToken = function () {
    return jwt.sign(
        { _id: this._id, role: 'user' },
        process.env.JWT_SECRET,
        { expiresIn: '24h' }
    );
};

userSchema.statics.hashPassword = async function (password) {
    return bcrypt.hash(password, 12);
};

userSchema.methods.comparePassword = async function (password) {
    return bcrypt.compare(password, this.password);
};

const userModel = mongoose.model('user', userSchema);

module.exports = userModel;
