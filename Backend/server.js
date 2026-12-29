const http = require('http');
const app = require('./app');
const { initializeSocket } = require('./socket');

const port = process.env.PORT || 3000;
const server = http.createServer(app);

initializeSocket(server);

server.listen(port, () => {
    console.log(`Cabzy server running on port ${port}`);
});

function shutdown(signal) {
    console.log(`Received ${signal}. Closing server gracefully.`);
    server.close(() => {
        process.exit(0);
    });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
