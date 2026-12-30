const dotenv = require('dotenv');
dotenv.config();

const cors = require('cors');
const express = require('express');
const cookieParser = require('cookie-parser');

const connectToDb = require('./db/db');
const { isDbConnected } = require('./db/db');
const {
    getAllowedOrigins,
    securityHeaders,
    sanitizeRequest,
    requireDbConnection,
    createRateLimiter,
    notFoundHandler,
    errorHandler,
} = require('./middlewares/security.middleware');

const userRoutes = require('./routes/user.routes');
const captainRoutes = require('./routes/captain.routes');
const mapsRoutes = require('./routes/maps.routes');
const rideRoutes = require('./routes/ride.routes');

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

if (process.env.NODE_ENV !== 'test') {
    const requiredEnv = ['JWT_SECRET', 'DB_CONNECT', 'HERE_MAPS_API_KEY'];
    const missingEnv = requiredEnv.filter((name) => !String(process.env[name] || '').trim());
    if (missingEnv.length > 0) {
        console.warn(`[Startup Warning] Missing environment variables: ${missingEnv.join(', ')}`);
    }
    connectToDb();
}

const allowedOrigins = getAllowedOrigins();

app.use(securityHeaders);
app.use(cors({
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }
        return callback(new Error('Origin not allowed by CORS'));
    },
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE'],
    credentials: true,
}));

app.use('/users/avatar', express.json({ limit: '2mb' }));
app.use('/captains/avatar', express.json({ limit: '2mb' }));
app.use('/captains/documents', express.json({ limit: '2mb' }));
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));
app.use(cookieParser());
app.use(sanitizeRequest);

const apiLimiter = createRateLimiter({
    windowMs: 60 * 1000,
    max: 120,
    keyPrefix: 'api',
    message: 'Too many requests. Please slow down and try again.',
});

app.get('/', (_req, res) => {
    res.status(200).json({ service: 'Cabzy API', status: 'running' });
});

app.get('/health', (_req, res) => {
    const dbReady = isDbConnected();
    res.status(dbReady ? 200 : 503).json({
        status: dbReady ? 'ok' : 'degraded',
        database: dbReady ? 'connected' : 'disconnected',
        timestamp: new Date().toISOString(),
    });
});

app.use('/maps', apiLimiter, requireDbConnection, mapsRoutes);
app.use('/users', apiLimiter, requireDbConnection, userRoutes);
app.use('/captains', apiLimiter, requireDbConnection, captainRoutes);
app.use('/rides', apiLimiter, requireDbConnection, rideRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
