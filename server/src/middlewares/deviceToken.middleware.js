const Device = require('../models/Device');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const validateDeviceToken = asyncHandler(async (req, res, next) => {
  const token = req.headers['x-device-token'];
  const { deviceId } = req.body;

  if (!token) {
    return next(new AppError('Unauthorized: Missing X-Device-Token header', 401));
  }

  if (!deviceId) {
    return next(new AppError('Bad Request: Missing deviceId in request body', 400));
  }

  // Find the device
  const device = await Device.findOne({ deviceId });
  if (!device) {
    return next(new AppError(`Device with ID ${deviceId} not found`, 404));
  }

  // Check if device is active
  if (device.status === 'inactive') {
    return next(new AppError('Unauthorized: Device is inactive', 403));
  }

  // Compare token with secretKey
  if (device.secretKey !== token) {
    return next(new AppError('Unauthorized: Invalid device token', 401));
  }

  // Attach device to the request object for use in controllers
  req.device = device;
  next();
});

module.exports = validateDeviceToken;
