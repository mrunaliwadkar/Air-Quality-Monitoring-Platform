const mongoose = require('mongoose');

const readingSchema = new mongoose.Schema({
  deviceId: {
    type: String,
    required: [true, 'Device ID is required'],
    ref: 'Device',
    index: true,
  },
  timestamp: {
    type: Date,
    required: [true, 'Timestamp is required'],
    default: Date.now,
    index: true,
  },
  metrics: {
    aqi: { type: Number, required: true },
    pm25: { type: Number, required: true },
    pm10: { type: Number, required: true },
    co2: { type: Number, required: true },
    temperature: { type: Number, required: true },
    humidity: { type: Number, required: true },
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
  },
}, { timestamps: true });

// Compound index for historical range queries
readingSchema.index({ deviceId: 1, timestamp: -1 });
readingSchema.index({ location: '2dsphere' });

module.exports = mongoose.model('Reading', readingSchema);
