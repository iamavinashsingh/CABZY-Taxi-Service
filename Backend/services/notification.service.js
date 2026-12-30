const notificationModel = require('../models/notification.model');
const userModel = require('../models/user.model');
const captainModel = require('../models/captain.model');

const USER_PREF_MAP = {
    ride: 'notifyRideUpdates',
    receipt: 'notifyReceipts',
    safety: 'notifySafety',
    promo: 'notifyPromos',
};

const CAPTAIN_PREF_MAP = {
    ride: 'notifyRideRequests',
    earnings: 'notifyEarnings',
    document: 'notifyDocuments',
    safety: null, // Safety & SOS notices always deliver to captains
    promo: 'notifyPromos',
    receipt: 'notifyEarnings',
};

function isCategoryEnabled(preferences = {}, role, category) {
    const map = role === 'captain' ? CAPTAIN_PREF_MAP : USER_PREF_MAP;
    const prefKey = map[category];
    if (!prefKey) return true;
    // Respect explicit false; default true for transactional categories, false for promos
    if (typeof preferences?.[prefKey] === 'boolean') {
        return preferences[prefKey];
    }
    return category !== 'promo';
}

async function createAndEmitNotification({
    recipientId,
    role,
    category,
    title,
    body,
    meta = {},
    socketId = null,
    preferences = null,
    sendMessageToSocketId = null,
    force = false,
}) {
    if (!recipientId || !['user', 'captain'].includes(role)) {
        return null;
    }

    try {
        let resolvedPrefs = preferences;
        let resolvedSocketId = socketId;

        if (resolvedPrefs === null || resolvedSocketId === null) {
            const Model = role === 'captain' ? captainModel : userModel;
            const doc = await Model.findById(recipientId)
                .select('preferences socketId')
                .lean();
            if (!doc) return null;
            if (resolvedPrefs === null) resolvedPrefs = doc.preferences || {};
            if (resolvedSocketId === null) resolvedSocketId = doc.socketId || null;
        }

        if (!force && !isCategoryEnabled(resolvedPrefs, role, category)) {
            return null;
        }

        const notif = await notificationModel.create({
            recipient: recipientId,
            recipientRole: role,
            category,
            title: String(title || '').slice(0, 120),
            body: String(body || '').slice(0, 360),
            meta: meta || {},
        });

        if (resolvedSocketId && typeof sendMessageToSocketId === 'function') {
            sendMessageToSocketId(resolvedSocketId, {
                event: 'notification',
                data: notif.toJSON(),
            });
        }

        return notif;
    } catch (_err) {
        return null;
    }
}

module.exports = {
    isCategoryEnabled,
    createAndEmitNotification,
};
