const mongoose = require('mongoose');

const sosAlertSchema = new mongoose.Schema({
    reporter: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        index: true,
    },
    reporterRole: {
        type: String,
        enum: ['user', 'captain'],
        required: true,
    },
    ride: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'ride',
        default: null,
    },
    location: {
        lat: { type: Number },
        lng: { type: Number },
    },
    emergencyContact: {
        name: { type: String, trim: true, default: '' },
        phone: { type: String, trim: true, default: '' },
        relation: { type: String, trim: true, default: '' },
    },
    audioNoteAttached: {
        type: Boolean,
        default: false,
    },
    message: {
        type: String,
        trim: true,
        default: 'Emergency SOS triggered from Cabzy app',
        maxlength: 300,
    },
    status: {
        type: String,
        enum: ['active', 'resolved'],
        default: 'active',
    },
    resolvedAt: {
        type: Date,
        default: null,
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

sosAlertSchema.index({ reporter: 1, reporterRole: 1, createdAt: -1 });
sosAlertSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('sosAlert', sosAlertSchema);
