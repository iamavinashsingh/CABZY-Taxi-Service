const mongoose = require('mongoose');

mongoose.set('bufferCommands', false);

let retryTimer = null;
let listenersAttached = false;

function scheduleReconnect() {
    if (retryTimer || process.env.NODE_ENV === 'test') {
        return;
    }
    retryTimer = setTimeout(() => {
        retryTimer = null;
        connectToDb();
    }, 5000);

    if (typeof retryTimer.unref === 'function') {
        retryTimer.unref();
    }
}

function attachConnectionListeners() {
    if (listenersAttached) return;
    listenersAttached = true;

    mongoose.connection.on('connected', () => {
        console.log('Connected to MongoDB');
    });

    mongoose.connection.on('disconnected', () => {
        console.warn('MongoDB disconnected. Retrying connection shortly...');
        scheduleReconnect();
    });

    mongoose.connection.on('error', (err) => {
        console.error('MongoDB connection error:', err.message);
    });
}

async function connectToDb() {
    if (!process.env.DB_CONNECT) {
        console.error('Error: DB_CONNECT environment variable is missing.');
        return;
    }

    attachConnectionListeners();

    if (mongoose.connection.readyState === 1 || mongoose.connection.readyState === 2) {
        return;
    }

    try {
        await mongoose.connect(process.env.DB_CONNECT, {
            serverSelectionTimeoutMS: 8000,
            socketTimeoutMS: 45000,
        });
    } catch (err) {
        console.error('Error connecting to MongoDB:', err.message);
        scheduleReconnect();
    }
}

function isDbConnected() {
    return mongoose.connection.readyState === 1;
}

module.exports = connectToDb;
module.exports.isDbConnected = isDbConnected;
