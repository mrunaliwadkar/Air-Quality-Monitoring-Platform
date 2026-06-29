// Uncaught exception handling (must be registered at the very top)
process.on('uncaughtException', (err) => {
  console.error('UNCAUGHT EXCEPTION! 💥 Shutting down...');
  console.error(err.name, err.message, err.stack);
  process.exit(1);
});

const path = require('path');
// Load environment variables
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const http = require('http');
const app = require('./app');
const connectDB = require('./config/database');
const socket = require('./socket');

// Connect to Database
connectDB();

// Create HTTP server
const server = http.createServer(app);

// Initialize WebSockets
socket.init(server);

// Start Server listening
const PORT = process.env.PORT || 5000;
const serverInstance = server.listen(PORT, () => {
  console.log(`Server running on port ${PORT} in ${process.env.NODE_ENV || 'development'} mode`);
});

// Unhandled Promise Rejection handling
process.on('unhandledRejection', (err) => {
  console.error('UNHANDLED REJECTION! 💥 Shutting down...');
  console.error(err.name, err.message, err.stack);
  serverInstance.close(() => {
    process.exit(1);
  });
});
