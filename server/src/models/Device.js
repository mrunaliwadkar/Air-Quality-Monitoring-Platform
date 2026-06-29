const mongoose = require('mongoose');

const deviceSchema = new mongoose.Schema({
  deviceId: {
    type: String,
    required: [true, 'Device ID is required'],
    unique: true,
    trim: true,
    index: true,
  },
  name: {
    type: String,
    required: [true, 'Device name is required'],
    trim: true,
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'maintenance'],
    default: 'active',
  },
  ownerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Owner ID is required'],
    index: true,
  },
  secretKey: {
    type: String,
    required: [true, 'Device secret key is required'],
  },
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point',
      required: true,
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      required: [true, 'Coordinates are required'],
    },
    roomOrArea: {
      type: String,
      trim: true,
    },
  },
  alertThresholds: {
    aqi: { type: Number, default: 100 },
    pm25: { type: Number, default: 35.4 },    // ug/m3
    pm10: { type: Number, default: 150.0 },   // ug/m3
    co2: { type: Number, default: 1000.0 },   // ppm
    temperature: {
      min: { type: Number, default: 15.0 },
      max: { type: Number, default: 35.0 },
    },
    humidity: {
      min: { type: Number, default: 20.0 },
      max: { type: Number, default: 80.0 },
    },
  },
  lastSeen: {
    type: Date,
    default: Date.now,
  },
}, { timestamps: true });

deviceSchema.index({ location: '2dsphere' });

module.exports = mongoose.model('Device', deviceSchema);
