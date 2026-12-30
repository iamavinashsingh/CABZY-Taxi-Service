const http = require('http');
const app = require('./app');
const { initializeSocket, sendMessageToSocketId } = require('./socket');
const { startPendingRideExpirySweep } = require('./services/ride.service');

const port = process.env.PORT || 3000;
const server = http.createServer(app);

initializeSocket(server);

const expiryTimer = startPendingRideExpirySweep({
    onExpired: (expiredRide) => {
        if (expiredRide?.user?.socketId) {
            sendMessageToSocketId(expiredRide.user.socketId, {
                event: 'ride-expired',
                data: {
                    rideId: expiredRide._id,
                    reason: 'No captains accepted within the timeout window.',
                },
            });
        }
    },
});

server.listen(port, () => {
    console.log(`Cabzy server running on port ${port}`);
});

function shutdown(signal) {
    console.log(`Received ${signal}. Closing server gracefully.`);
    if (expiryTimer) {
        clearInterval(expiryTimer);
    }
    server.close(() => {
        process.exit(0);
    });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
