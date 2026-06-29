const Alert = require('../models/Alert');
const socket = require('../socket');

const evaluateThresholds = async (device, reading) => {
  const alerts = [];
  const thresholds = device.alertThresholds;
  const metrics = reading.metrics;

  const checkMax = (metricName, val, limit, unit = '') => {
    if (limit !== undefined && val > limit) {
      const severity = val > limit * 1.5 ? 'critical' : 'warning';
      alerts.push({
        deviceId: device.deviceId,
        readingId: reading._id,
        metric: metricName,
        value: val,
        thresholdLimit: limit,
        severity,
        message: `${metricName.toUpperCase()} value of ${val}${unit} exceeded threshold of ${limit}${unit}`,
      });
    }
  };

  const checkMinMax = (metricName, val, minLimit, maxLimit, unit = '') => {
    if (maxLimit !== undefined && val > maxLimit) {
      const severity = val > maxLimit * 1.2 ? 'critical' : 'warning';
      alerts.push({
        deviceId: device.deviceId,
        readingId: reading._id,
        metric: metricName,
        value: val,
        thresholdLimit: maxLimit,
        severity,
        message: `${metricName.charAt(0).toUpperCase() + metricName.slice(1)} of ${val}${unit} exceeded threshold of ${maxLimit}${unit}`,
      });
    } else if (minLimit !== undefined && val < minLimit) {
      const severity = val < minLimit * 0.8 ? 'critical' : 'warning';
      alerts.push({
        deviceId: device.deviceId,
        readingId: reading._id,
        metric: metricName,
        value: val,
        thresholdLimit: minLimit,
        severity,
        message: `${metricName.charAt(0).toUpperCase() + metricName.slice(1)} of ${val}${unit} fell below threshold of ${minLimit}${unit}`,
      });
    }
  };

  // Check metrics against thresholds
  if (thresholds) {
    checkMax('aqi', metrics.aqi, thresholds.aqi);
    checkMax('pm25', metrics.pm25, thresholds.pm25, ' ug/m³');
    checkMax('pm10', metrics.pm10, thresholds.pm10, ' ug/m³');
    checkMax('co2', metrics.co2, thresholds.co2, ' ppm');
    
    if (thresholds.temperature) {
      checkMinMax('temperature', metrics.temperature, thresholds.temperature.min, thresholds.temperature.max, '°C');
    }
    if (thresholds.humidity) {
      checkMinMax('humidity', metrics.humidity, thresholds.humidity.min, thresholds.humidity.max, '%');
    }
  }

  const createdAlerts = [];
  for (const alertData of alerts) {
    // Check if an unresolved alert for this device and metric already exists
    const activeAlert = await Alert.findOne({
      deviceId: device.deviceId,
      metric: alertData.metric,
      resolved: false,
    });

    if (!activeAlert) {
      const alert = await Alert.create(alertData);
      createdAlerts.push(alert);

      // Emit real-time socket notification to the device owner's personal room
      socket.emitToUser(device.ownerId, 'alert:triggered', alert);
      console.log(`[ALERT] Triggered for device ${device.deviceId} on ${alertData.metric}: ${alertData.message}`);
    }
  }

  return createdAlerts;
};

module.exports = {
  evaluateThresholds,
};
