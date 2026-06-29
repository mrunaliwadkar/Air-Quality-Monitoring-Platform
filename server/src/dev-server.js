const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');
const http = require('http');
const path = require('path');

async function start() {
  console.log('Starting local in-memory MongoDB server on port 27017...');
  let mongoServer;
  try {
    mongoServer = await MongoMemoryServer.create({
      instance: {
        port: 27017,
        dbName: 'air-quality-monitoring'
      }
    });
    const uri = mongoServer.getUri();
    console.log(`In-memory MongoDB started successfully.`);
    process.env.MONGODB_URI = uri.endsWith('/') ? `${uri}air-quality-monitoring` : `${uri}/air-quality-monitoring`;
  } catch (err) {
    console.error('Could not start MongoMemoryServer on port 27017. If another process is using port 27017, we will connect to it instead.');
    // Fallback: will just let mongoose connect to whatever is on 27017
    process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/air-quality-monitoring';
  }

  // Load environment variables
  require('dotenv').config({ path: path.join(__dirname, '../.env') });
  
  const app = require('./app');
  const socket = require('./socket');

  // Connect database
  console.log(`Connecting mongoose to DB...`);
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to MongoDB database.');

  // Create HTTP server
  const server = http.createServer(app);
  socket.init(server);

  const PORT = process.env.PORT || 5000;
  const serverInstance = server.listen(PORT, () => {
    console.log(`=======================================================`);
    console.log(`  AIR QUALITY MONITORING PLATFORM DEV SERVER STARTED  `);
    console.log(`  Server Port : http://localhost:${PORT}             `);
    console.log(`  Database URI: ${process.env.MONGODB_URI}          `);
    console.log(`=======================================================`);
    console.log(`You can now run "npm run seed" to import telemetry data.`);
  });

  // Handle shutdown
  const shutdown = async () => {
    console.log('\nShutting down dev server...');
    serverInstance.close(async () => {
      await mongoose.disconnect();
      if (mongoServer) {
        await mongoServer.stop();
        console.log('In-memory MongoDB stopped.');
      }
      console.log('Server offline. Goodbye!');
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch(err => {
  console.error('Failed to start dev server:', err);
  process.exit(1);
});
