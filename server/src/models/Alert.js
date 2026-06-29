const mongoose = require('mongoose');

const alertSchema = new mongoose.Schema({
  deviceId: {
    type: String,
    required: [true, 'Device ID is required'],
    ref: 'Device',
    index: true,
  },
  readingId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Reading',
    required: [true, 'Reading ID is required'],
  },
  metric: {
    type: String,
    required: [true, 'Metric is required'],
    enum: ['aqi', 'pm25', 'pm10', 'co2', 'temperature', 'humidity'],
  },
  value: {
    type: Number,
    required: [true, 'Value is required'],
  },
  thresholdLimit: {
    type: Number,
    required: [true, 'Threshold limit is required'],
  },
  severity: {
    type: String,
    required: [true, 'Severity is required'],
    enum: ['info', 'warning', 'critical'],
  },
  message: {
    type: String,
    required: true,
  },
  resolved: {
    type: Boolean,
    default: false,
    index: true,
  },
  resolvedAt: {
    type: Date,
  },
}, { timestamps: true });

alertSchema.index({ deviceId: 1, resolved: 1 });

module.exports = mongoose.model('Alert', alertSchema);
