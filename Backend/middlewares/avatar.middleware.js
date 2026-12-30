const ALLOWED_MIME_TYPES = new Set([
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
]);

const MAX_AVATAR_BYTES = 1024 * 1024; // 1 MB decoded

function hasValidMagicBytes(buffer, mime) {
    if (!buffer || buffer.length < 12) return false;
    if (mime === 'image/jpeg' || mime === 'image/jpg') {
        return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    }
    if (mime === 'image/png') {
        return (
            buffer[0] === 0x89 &&
            buffer[1] === 0x50 &&
            buffer[2] === 0x4e &&
            buffer[3] === 0x47
        );
    }
    if (mime === 'image/webp') {
        return (
            buffer.toString('ascii', 0, 4) === 'RIFF' &&
            buffer.toString('ascii', 8, 12) === 'WEBP'
        );
    }
    return false;
}

function validateAvatarDataUrl(raw) {
    if (typeof raw !== 'string') {
        return { ok: false, message: 'Please provide a valid image.' };
    }

    const trimmed = raw.trim();
    const match = trimmed.match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
    if (!match) {
        return {
            ok: false,
            message: 'Avatar must be a JPEG, PNG, or WebP image.',
        };
    }

    const mime = match[1].toLowerCase();
    if (!ALLOWED_MIME_TYPES.has(mime)) {
        return { ok: false, message: 'Unsupported image format.' };
    }

    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length === 0) {
        return { ok: false, message: 'Uploaded image is empty.' };
    }
    if (buffer.length > MAX_AVATAR_BYTES) {
        return { ok: false, message: 'Profile image must be 1 MB or smaller.' };
    }

    if (!hasValidMagicBytes(buffer, mime)) {
        return { ok: false, message: 'File content does not match a valid image.' };
    }

    const normalizedMime = mime === 'image/jpg' ? 'image/jpeg' : mime;
    return {
        ok: true,
        value: `data:${normalizedMime};base64,${match[2]}`,
    };
}

function escapeRegex(value) {
    return String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = {
    MAX_AVATAR_BYTES,
    validateAvatarDataUrl,
    escapeRegex,
};
