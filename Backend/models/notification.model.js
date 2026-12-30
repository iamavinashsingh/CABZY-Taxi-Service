const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
    recipient: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        index: true,
    },
    recipientRole: {
        type: String,
        enum: ['user', 'captain'],
        required: true,
    },
    category: {
        type: String,
        enum: ['ride', 'receipt', 'safety', 'promo', 'earnings', 'document'],
        required: true,
    },
    title: {
        type: String,
        required: true,
        trim: true,
        maxlength: 120,
    },
    body: {
        type: String,
        required: true,
        trim: true,
        maxlength: 360,
    },
    meta: {
        type: mongoose.Schema.Types.Mixed,
        default: {},
    },
    read: {
        type: Boolean,
        default: false,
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

notificationSchema.index({ recipient: 1, recipientRole: 1, createdAt: -1 });
notificationSchema.index({ recipient: 1, recipientRole: 1, read: 1 });

module.exports = mongoose.model('notification', notificationSchema);
