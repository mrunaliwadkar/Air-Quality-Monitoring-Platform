const Alert = require('../models/Alert');
const Device = require('../models/Device');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const getAlerts = asyncHandler(async (req, res, next) => {
  const { resolved, deviceId } = req.query;

  // 1) Find all devices owned by the authenticated user
  const devices = await Device.find({ ownerId: req.user._id });
  const deviceIds = devices.map((d) => d.deviceId);

  if (deviceIds.length === 0) {
    return res.status(200).json({
      status: 'success',
      results: 0,
      data: {
        alerts: [],
      },
    });
  }

  // 2) Formulate the query scoped to the user's devices
  const query = { deviceId: { $in: deviceIds } };

  // Apply filters if provided
  if (resolved !== undefined) {
    query.resolved = resolved;
  }
  if (deviceId) {
    // Ensure the requested deviceId actually belongs to the user
    if (!deviceIds.includes(deviceId)) {
      return next(new AppError('Access denied: Device not owned by user', 403));
    }
    query.deviceId = deviceId;
  }

  // 3) Find alerts sorted by newest first
  const alerts = await Alert.find(query).sort({ createdAt: -1 });

  res.status(200).json({
    status: 'success',
    results: alerts.length,
    data: {
      alerts,
    },
  });
});

const resolveAlert = asyncHandler(async (req, res, next) => {
  const { alertId } = req.params;

  // 1) Find the alert
  const alert = await Alert.findById(alertId);
  if (!alert) {
    return next(new AppError('Alert not found', 404));
  }

  // 2) Verify device ownership
  const device = await Device.findOne({ deviceId: alert.deviceId, ownerId: req.user._id });
  if (!device) {
    return next(new AppError('Access denied: You do not own the device associated with this alert', 403));
  }

  // 3) Update alert status
  alert.resolved = true;
  alert.resolvedAt = new Date();
  await alert.save();

  res.status(200).json({
    status: 'success',
    data: {
      alert,
    },
  });
});

module.exports = {
  getAlerts,
  resolveAlert,
};
