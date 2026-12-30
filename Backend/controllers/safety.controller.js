const notificationModel = require('../models/notification.model');
const sosAlertModel = require('../models/sosAlert.model');
const rideModel = require('../models/ride.model');
const { sendMessageToSocketId } = require('../socket');
const { createAndEmitNotification } = require('../services/notification.service');

function resolveActor(req) {
    if (req.captain) {
        return { id: req.captain._id, role: 'captain', doc: req.captain };
    }
    return { id: req.user._id, role: 'user', doc: req.user };
}

module.exports.listNotifications = async (req, res) => {
    const actor = resolveActor(req);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 25));

    const [notifications, unreadCount] = await Promise.all([
        notificationModel
            .find({ recipient: actor.id, recipientRole: actor.role })
            .sort({ createdAt: -1 })
            .limit(limit)
            .lean(),
        notificationModel.countDocuments({
            recipient: actor.id,
            recipientRole: actor.role,
            read: false,
        }),
    ]);

    return res.status(200).json({ notifications, unreadCount });
};

module.exports.markNotificationRead = async (req, res) => {
    const actor = resolveActor(req);
    const updated = await notificationModel.findOneAndUpdate(
        {
            _id: req.params.id,
            recipient: actor.id,
            recipientRole: actor.role,
        },
        { $set: { read: true } },
        { new: true }
    );

    if (!updated) {
        return res.status(404).json({ message: 'Notification not found' });
    }

    return res.status(200).json({ notification: updated });
};

module.exports.markAllNotificationsRead = async (req, res) => {
    const actor = resolveActor(req);
    await notificationModel.updateMany(
        {
            recipient: actor.id,
            recipientRole: actor.role,
            read: false,
        },
        { $set: { read: true } }
    );

    return res.status(200).json({ message: 'All notifications marked as read' });
};

module.exports.triggerSos = async (req, res) => {
    const actor = resolveActor(req);
    const { rideId, location, message, audioNoteAttached } = req.body || {};

    let ride = null;
    if (rideId) {
        ride = await rideModel.findById(rideId)
            .populate('user', 'socketId fullname emergencyContact preferences')
            .populate('captain', 'socketId fullname emergencyContact preferences');

        if (!ride) {
            return res.status(404).json({ message: 'Ride not found' });
        }

        const authorized = actor.role === 'user'
            ? String(ride.user?._id) === String(actor.id)
            : String(ride.captain?._id) === String(actor.id);

        if (!authorized) {
            return res.status(403).json({ message: 'You are not assigned to this ride' });
        }

        ride.sosTriggered = true;
        if (audioNoteAttached) {
            ride.audioCheckInActive = true;
        }
        await ride.save();
    }

    const parsedLocation =
        location &&
        Number.isFinite(Number(location.lat)) &&
        Number.isFinite(Number(location.lng))
            ? { lat: Number(location.lat), lng: Number(location.lng) }
            : undefined;

    const emergencyContact = {
        name: actor.doc.emergencyContact?.name || '',
        phone: actor.doc.emergencyContact?.phone || '',
        relation: actor.doc.emergencyContact?.relation || '',
    };

    const alert = await sosAlertModel.create({
        reporter: actor.id,
        reporterRole: actor.role,
        ride: ride?._id || null,
        location: parsedLocation,
        emergencyContact,
        audioNoteAttached: Boolean(audioNoteAttached),
        message: typeof message === 'string' && message.trim()
            ? message.trim().slice(0, 300)
            : 'Emergency SOS triggered from Cabzy app',
    });

    const contactSummary = emergencyContact.phone
        ? `Trusted contact alert prepared for ${emergencyContact.name || 'your contact'} (${emergencyContact.phone}).`
        : 'Add a trusted contact in Safety settings to pre-fill emergency SMS alerts.';

    await createAndEmitNotification({
        recipientId: actor.id,
        role: actor.role,
        category: 'safety',
        title: 'SOS Alert Logged',
        body: `${contactSummary} Emergency helpline: 112.`,
        meta: {
            alertId: String(alert._id),
            rideId: ride ? String(ride._id) : null,
            shareToken: ride?.shareToken || null,
        },
        preferences: actor.doc.preferences,
        socketId: actor.doc.socketId,
        sendMessageToSocketId,
        force: true,
    });

    return res.status(201).json({
        alert,
        helpline: '112',
        shareToken: ride?.shareToken || null,
        smsHref: emergencyContact.phone
            ? `sms:${emergencyContact.phone}?body=${encodeURIComponent(
                `EMERGENCY: I triggered Cabzy SOS.${parsedLocation ? ` Location: https://maps.google.com/?q=${parsedLocation.lat},${parsedLocation.lng}` : ''}`
            )}`
            : null,
        note: 'SOS alert saved in database. External SMS/call gateway can be connected via SMS provider credentials.',
    });
};

module.exports.listSosAlerts = async (req, res) => {
    const actor = resolveActor(req);
    const alerts = await sosAlertModel
        .find({ reporter: actor.id, reporterRole: actor.role })
        .sort({ createdAt: -1 })
        .limit(20)
        .lean();

    return res.status(200).json({ alerts });
};

module.exports.resolveSosAlert = async (req, res) => {
    const actor = resolveActor(req);
    const alert = await sosAlertModel.findOneAndUpdate(
        {
            _id: req.params.id,
            reporter: actor.id,
            reporterRole: actor.role,
        },
        { $set: { status: 'resolved', resolvedAt: new Date() } },
        { new: true }
    );

    if (!alert) {
        return res.status(404).json({ message: 'SOS alert not found' });
    }

    return res.status(200).json({ alert });
};
