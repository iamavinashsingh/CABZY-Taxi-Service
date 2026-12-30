const mongoose = require('mongoose');

const rideSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'user',
        required: true,
    },
    captain: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'captain',
    },
    pickup: {
        type: String,
        required: true,
        trim: true,
    },
    destination: {
        type: String,
        required: true,
        trim: true,
    },
    pickupCoords: {
        lat: { type: Number },
        lng: { type: Number },
    },
    destinationCoords: {
        lat: { type: Number },
        lng: { type: Number },
    },
    vehicleType: {
        type: String,
        enum: ['auto', 'car', 'bike'],
    },
    fare: {
        type: Number,
        required: true,
    },
    status: {
        type: String,
        enum: ['pending', 'accepted', 'ongoing', 'completed', 'cancelled'],
        default: 'pending',
    },
    cancelledBy: {
        type: String,
        enum: ['user', 'captain'],
    },
    completedAt: {
        type: Date,
    },
    duration: {
        type: Number,
    },
    distance: {
        type: Number,
    },
    paymentID: {
        type: String,
    },
    orderId: {
        type: String,
    },
    signature: {
        type: String,
    },
    paymentMethod: {
        type: String,
        enum: ['cash', 'upi', 'card', 'wallet'],
        default: 'cash',
    },
    paymentStatus: {
        type: String,
        enum: ['pending', 'paid'],
        default: 'pending',
    },
    otpRequired: {
        type: Boolean,
        default: true,
    },
    riderPreferences: {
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
        accessibilityNeed: {
            type: String,
            enum: ['none', 'wheelchair', 'hearing', 'visual'],
            default: 'none',
        },
        shareLiveLocation: { type: Boolean, default: true },
        audioSafety: { type: Boolean, default: false },
    },
    shareToken: {
        type: String,
        default: null,
        sparse: true,
        index: true,
    },
    audioCheckInActive: {
        type: Boolean,
        default: false,
    },
    sosTriggered: {
        type: Boolean,
        default: false,
    },
    otp: {
        type: String,
        select: false,
        required: true,
    },
}, {
    timestamps: true,
    toJSON: {
        transform(_doc, ret) {
            delete ret.__v;
            return ret;
        },
    },
});

rideSchema.index({ user: 1, createdAt: -1 });
rideSchema.index({ captain: 1, createdAt: -1 });
rideSchema.index({ status: 1 });

module.exports = mongoose.model('ride', rideSchema);
