const Reading = require('../models/Reading');
const aqiService = require('../services/aqi.service');
const alertService = require('../services/alert.service');
const socket = require('../socket');
const asyncHandler = require('../utils/asyncHandler');

const ingestReading = asyncHandler(async (req, res, next) => {
  const { deviceId, timestamp, metrics, location } = req.body;
  const device = req.device; // attached by validateDeviceToken middleware

  // 1) Normalize the metrics (e.g. convert pm2_5 to pm25)
  const pm25Value = metrics.pm25 !== undefined ? metrics.pm25 : metrics.pm2_5;
  
  // 2) Compute AQI if not provided
  const computedAqi = aqiService.calculateOverallAqi(pm25Value, metrics.pm10);
  const aqiValue = metrics.aqi !== undefined ? metrics.aqi : computedAqi;

  const normalizedMetrics = {
    aqi: aqiValue,
    pm25: pm25Value,
    pm10: metrics.pm10,
    co2: metrics.co2,
    temperature: metrics.temperature,
    humidity: metrics.humidity,
  };

  // 3) Determine coordinates (fallback to device's registered location if not provided)
  const finalLocation = {
    type: 'Point',
    coordinates: (location && location.coordinates) ? location.coordinates : device.location.coordinates,
  };

  // 4) Create reading entry
  const reading = await Reading.create({
    deviceId,
    timestamp: timestamp || new Date(),
    metrics: normalizedMetrics,
    location: finalLocation,
  });

  // 5) Update lastSeen on Device
  device.lastSeen = reading.timestamp;
  await device.save();

  // 6) Evaluate Thresholds & Trigger Alerts
  const triggeredAlerts = await alertService.evaluateThresholds(device, reading);

  // 7) Emit live telemetry update to Socket.io device room
  socket.emitToDevice(deviceId, 'reading:latest', reading);

  res.status(201).json({
    success: true,
    data: {
      reading,
      alertsTriggered: triggeredAlerts.length,
    },
  });
});

module.exports = {
  ingestReading,
};
