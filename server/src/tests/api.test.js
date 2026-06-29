const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../app');
const User = require('../models/User');
const Device = require('../models/Device');
const Reading = require('../models/Reading');
const Alert = require('../models/Alert');

const { MongoMemoryServer } = require('mongodb-memory-server');

let mongoServer;

beforeAll(async () => {
  // Disconnect from the default DB connection if any
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  // Start in-memory MongoDB
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  // Connect to test database
  await mongoose.connect(uri);
});

afterAll(async () => {
  // Clean up database collections
  try {
    await User.deleteMany({});
    await Device.deleteMany({});
    await Reading.deleteMany({});
    await Alert.deleteMany({});
  } catch (err) {
    console.error('Error during cleanup:', err);
  }
  // Close database connection
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

describe('Air Quality Monitoring Platform API Integration Tests', () => {
  let authToken;
  let testUser;
  let deviceSecretKey;
  const testDeviceId = 'TEST-DEVICE-999';

  describe('Auth Endpoints', () => {
    it('should register a new user successfully', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          name: 'Jane Doe',
          email: 'jane.doe@example.com',
          password: 'password123',
        });

      expect(res.statusCode).toBe(201);
      expect(res.body.status).toBe('success');
      expect(res.body).toHaveProperty('token');
      expect(res.body.data.user).toHaveProperty('id');
      expect(res.body.data.user.email).toBe('jane.doe@example.com');
      
      authToken = res.body.token;
      testUser = res.body.data.user;
    });

    it('should login an existing user successfully', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'jane.doe@example.com',
          password: 'password123',
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.status).toBe('success');
      expect(res.body).toHaveProperty('token');
    });

    it('should return 401 login on invalid password', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'jane.doe@example.com',
          password: 'wrongpassword',
        });

      expect(res.statusCode).toBe(401);
    });

    it('should fetch the profile of currently logged in user', async () => {
      const res = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.status).toBe('success');
      expect(res.body.data.user.email).toBe('jane.doe@example.com');
    });
  });

  describe('Device Endpoints', () => {
    it('should create a device with secret key auto-generation', async () => {
      const res = await request(app)
        .post('/api/v1/devices')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          deviceId: testDeviceId,
          name: 'Living Room Monitor',
          location: {
            coordinates: [-122.4194, 37.7749],
            roomOrArea: 'Main Living Room',
          },
          alertThresholds: {
            aqi: 100,
            pm25: 35.4,
            co2: 1000,
          },
        });

      expect(res.statusCode).toBe(201);
      expect(res.body.status).toBe('success');
      expect(res.body.data.device.deviceId).toBe(testDeviceId);
      expect(res.body.data.device).toHaveProperty('secretKey');
      expect(res.body.data.device.ownerId).toBe(testUser.id);

      deviceSecretKey = res.body.data.device.secretKey;
    });

    it('should get all devices for the authenticated user', async () => {
      const res = await request(app)
        .get('/api/v1/devices')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.results).toBe(1);
      expect(res.body.data.devices[0].deviceId).toBe(testDeviceId);
    });

    it('should get a single device details', async () => {
      const res = await request(app)
        .get(`/api/v1/devices/${testDeviceId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.data.device.deviceId).toBe(testDeviceId);
    });

    it('should update device settings', async () => {
      const res = await request(app)
        .put(`/api/v1/devices/${testDeviceId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Upgraded Living Room Monitor',
          alertThresholds: {
            aqi: 150, // modified threshold
          },
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.data.device.name).toBe('Upgraded Living Room Monitor');
      expect(res.body.data.device.alertThresholds.aqi).toBe(150);
    });
  });

  describe('Ingestion & Alert Generation', () => {
    it('should return 401 if device secret key header is missing', async () => {
      const res = await request(app)
        .post('/api/v1/ingest')
        .send({
          deviceId: testDeviceId,
          metrics: {
            pm25: 12.0,
            pm10: 15.0,
            co2: 450,
            temperature: 22.5,
            humidity: 45.0,
          },
        });

      expect(res.statusCode).toBe(401);
    });

    it('should ingest telemetry and save reading correctly when valid', async () => {
      const res = await request(app)
        .post('/api/v1/ingest')
        .set('X-Device-Token', deviceSecretKey)
        .send({
          deviceId: testDeviceId,
          metrics: {
            pm25: 12.0,
            pm10: 18.0,
            co2: 450,
            temperature: 22.5,
            humidity: 45.0,
          },
        });

      expect(res.statusCode).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.reading.deviceId).toBe(testDeviceId);
      expect(res.body.data.reading.metrics.pm25).toBe(12.0);
      // Verify AQI calculation was run automatically
      expect(res.body.data.reading.metrics.aqi).toBeDefined();
    });

    it('should trigger an alert when a threshold is breached during ingestion', async () => {
      // Ingest critical value: CO2 = 2500 ppm, threshold is 1000 ppm
      const res = await request(app)
        .post('/api/v1/ingest')
        .set('X-Device-Token', deviceSecretKey)
        .send({
          deviceId: testDeviceId,
          metrics: {
            pm25: 15.0,
            pm10: 20.0,
            co2: 2500, // Breaches threshold of 1000
            temperature: 24.0,
            humidity: 50.0,
          },
        });

      expect(res.statusCode).toBe(201);
      expect(res.body.data.alertsTriggered).toBeGreaterThan(0);

      // Verify the alert is stored in the database
      const alerts = await Alert.find({ deviceId: testDeviceId, resolved: false });
      expect(alerts.length).toBe(1);
      expect(alerts[0].metric).toBe('co2');
      expect(alerts[0].severity).toBe('critical'); // 2500 > 1000 * 1.5
    });

    it('should retrieve list of alerts for the user devices', async () => {
      const res = await request(app)
        .get('/api/v1/alerts')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.results).toBeGreaterThan(0);
      expect(res.body.data.alerts[0].deviceId).toBe(testDeviceId);
    });

    it('should resolve an active alert', async () => {
      const activeAlerts = await Alert.find({ deviceId: testDeviceId, resolved: false });
      const alertId = activeAlerts[0]._id;

      const res = await request(app)
        .patch(`/api/v1/alerts/${alertId}/resolve`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.data.alert.resolved).toBe(true);
      expect(res.body.data.alert.resolvedAt).toBeDefined();
    });
  });

  describe('Metrics & Analytics Endpoints', () => {
    it('should return historical readings', async () => {
      const res = await request(app)
        .get(`/api/v1/metrics/${testDeviceId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .query({ range: '24h' });

      expect(res.statusCode).toBe(200);
      expect(res.body.results).toBe(2); // Ingested 2 readings so far
    });

    it('should return analytical summaries', async () => {
      const res = await request(app)
        .get(`/api/v1/analytics/${testDeviceId}/summary`)
        .set('Authorization', `Bearer ${authToken}`)
        .query({ range: '24h' });

      expect(res.statusCode).toBe(200);
      expect(res.body.data.summary.co2).toBeDefined();
      expect(res.body.data.summary.co2.max).toBe(2500);
      expect(res.body.data.summary.co2.min).toBe(450);
      expect(res.body.data.summary.co2.avg).toBe(1475); // (450 + 2500) / 2
    });

    it('should return analytical trend buckets', async () => {
      const res = await request(app)
        .get(`/api/v1/analytics/${testDeviceId}/trends`)
        .set('Authorization', `Bearer ${authToken}`)
        .query({ range: '24h', interval: '15m' });

      expect(res.statusCode).toBe(200);
      expect(res.body.data.trends).toBeDefined();
      expect(res.body.data.trends.length).toBeGreaterThan(0);
    });
  });
});
