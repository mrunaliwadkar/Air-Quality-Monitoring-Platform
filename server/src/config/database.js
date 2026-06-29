const mongoose = require('mongoose');

const connectDB = async () => {
  const connStr = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/air-quality-monitoring';
  
  try {
    console.log(`Connecting to MongoDB at: ${connStr}...`);
    const conn = await mongoose.connect(connStr, {
      serverSelectionTimeoutMS: 3000 // 3 seconds timeout for dev fallback check
    });
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    if (process.env.NODE_ENV === 'development' && connStr.includes('127.0.0.1:27017')) {
      console.warn(`\n⚠️  MongoDB connection refused at ${connStr}.`);
      console.warn(`Spinning up a local in-memory MongoDB server for development...\n`);
      try {
        const { MongoMemoryServer } = require('mongodb-memory-server');
        const mongoServer = await MongoMemoryServer.create({
          instance: {
            port: 27017,
            dbName: 'air-quality-monitoring'
          },
          binary: {
            version: '6.0.8'
          }
        });
        const inMemoryUri = mongoServer.getUri().endsWith('/') 
          ? `${mongoServer.getUri()}air-quality-monitoring` 
          : `${mongoServer.getUri()}/air-quality-monitoring`;
          
        console.log(`In-memory MongoDB started at: ${inMemoryUri}`);
        const conn = await mongoose.connect(inMemoryUri);
        console.log(`MongoDB Connected (In-Memory): ${conn.connection.host}`);
        
        global.__MONGO_MEMORY_SERVER__ = mongoServer;
      } catch (memError) {
        console.error(`Failed to start in-memory MongoDB: ${memError.message}`);
        process.exit(1);
      }
    } else {
      console.error(`Error connecting to MongoDB: ${error.message}`);
      process.exit(1);
    }
  }
};

module.exports = connectDB;
