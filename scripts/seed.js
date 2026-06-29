const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const dotenv = require('dotenv');

// Load env vars from server config
const serverEnvPath = path.join(__dirname, '../server/.env');
if (fs.existsSync(serverEnvPath)) {
  dotenv.config({ path: serverEnvPath });
} else {
  dotenv.config();
}

// Models
const User = require('../server/src/models/User');
const Device = require('../server/src/models/Device');
const Reading = require('../server/src/models/Reading');
const Alert = require('../server/src/models/Alert');
const alertService = require('../server/src/services/alert.service');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/air-quality-monitoring';

async function seed() {
  try {
    console.log('1. Executing Python sensor simulator to generate data...');
    // Run the python simulator
    const pythonCmd = process.platform === 'win32' ? 'python' : 'python3';
    execSync(`${pythonCmd} "${path.join(__dirname, 'sensor_simulator.py')}"`, { stdio: 'inherit' });
    
    const jsonPath = path.join(__dirname, '../data/sample_sensor_data.json');
    if (!fs.existsSync(jsonPath)) {
      throw new Error(`Data file not generated at expected path: ${jsonPath}`);
    }

    console.log('2. Reading simulated dataset...');
    const rawData = fs.readFileSync(jsonPath, 'utf8');
    const telemetry = JSON.parse(rawData);
    console.log(`Successfully read ${telemetry.length} telemetry records.`);

    console.log('3. Connecting to database...');
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB.');

    // Clear existing data
    console.log('4. Cleaning existing collections...');
    await User.deleteMany({});
    await Device.deleteMany({});
    await Reading.deleteMany({});
    await Alert.deleteMany({});
    console.log('Collections cleared.');

    // Create default user
    console.log('5. Creating default administrator user...');
    const user = await User.create({
      name: 'Admin User',
      email: 'admin@aeroguard.com',
      passwordHash: 'Password123', // hashed automatically by Mongoose pre-save
      role: 'admin'
    });
    console.log(`Default user created: ${user.email} (Password: Password123)`);

    // Create default device
    console.log('6. Registering default simulator device (SN-ENV-301X)...');
    const device = await Device.create({
      deviceId: 'SN-ENV-301X',
      name: 'Conference Room East',
      status: 'active',
      ownerId: user._id,
      secretKey: 'sec_tok_snenv301x', // Default secret token
      location: {
        type: 'Point',
        coordinates: [77.5946, 12.9716], // [longitude, latitude]
        roomOrArea: 'Floor 3, Meeting space B'
      },
      alertThresholds: {
        aqi: 100,
        pm25: 35.4,
        pm10: 150.0,
        co2: 1000.0,
        temperature: { min: 15.0, max: 35.0 },
        humidity: { min: 20.0, max: 80.0 }
      }
    });
    console.log(`Default device registered. Ingestion Key: ${device.secretKey}`);

    console.log('7. Importing telemetry readings...');
    // Map items to the schema
    const mappedReadings = telemetry.map(item => ({
      deviceId: device.deviceId,
      timestamp: new Date(item.timestamp),
      metrics: {
        aqi: item.aqi,
        pm25: item.pm2_5,
        pm10: item.pm10,
        co2: item.co2,
        temperature: item.temperature,
        humidity: item.humidity
      },
      location: device.location
    }));

    // Ingestion in chunks to prevent memory bloat or query timeout
    const chunkSize = 200;
    const insertedReadings = [];
    for (let i = 0; i < mappedReadings.length; i += chunkSize) {
      const chunk = mappedReadings.slice(i, i + chunkSize);
      const inserted = await Reading.insertMany(chunk);
      insertedReadings.push(...inserted);
    }
    console.log(`Imported ${insertedReadings.length} readings.`);

    console.log('8. Generating alert incidents based on thresholds...');
    // Sort readings by time to simulate chronology
    insertedReadings.sort((a, b) => a.timestamp - b.timestamp);

    let alertCount = 0;
    // Iterate and evaluate thresholds. Since it reads the DB for unresolved active alerts,
    // we do this sequentially to prevent duplicate unresolved alerts for the same metric.
    for (const reading of insertedReadings) {
      const createdAlerts = await alertService.evaluateThresholds(device, reading);
      alertCount += createdAlerts.length;
    }
    console.log(`Generated ${alertCount} alert incidents.`);

    // To make it look realistic, let's resolve older alerts and leave only the latest active alerts.
    console.log('9. Post-processing: Resolving older alert incidents for demonstration...');
    const allAlerts = await Alert.find({}).sort({ createdAt: 1 });
    
    // Keep only the last 3 alerts unresolved (e.g. active) and resolve everything else.
    if (allAlerts.length > 3) {
      const alertsToResolve = allAlerts.slice(0, allAlerts.length - 3);
      for (const alert of alertsToResolve) {
        alert.resolved = true;
        // Resolve at 1 hour after it was created
        alert.resolvedAt = new Date(alert.createdAt.getTime() + 60 * 60 * 1000);
        await alert.save();
      }
      console.log(`Resolved ${alertsToResolve.length} old alerts. Left 3 alerts active.`);
    }

    console.log('Database seeded successfully! 🎉');
  } catch (error) {
    console.error('Error seeding database:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from database.');
    process.exit(0);
  }
}

seed();
