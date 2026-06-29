const crypto = require('crypto');
const Device = require('../models/Device');
const Reading = require('../models/Reading');
const Alert = require('../models/Alert');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const generateSecretKey = () => {
  return crypto.randomBytes(24).toString('hex'); // 48 chars hex
};

const createDevice = asyncHandler(async (req, res, next) => {
  const { deviceId, name, location, alertThresholds } = req.body;

  // Check if deviceId is already registered
  const existingDevice = await Device.findOne({ deviceId });
  if (existingDevice) {
    return next(new AppError('Device ID is already registered', 400));
  }

  const secretKey = generateSecretKey();

  const device = await Device.create({
    deviceId,
    name,
    status: 'active',
    ownerId: req.user._id,
    secretKey,
    location: {
      type: 'Point',
      coordinates: location.coordinates,
      roomOrArea: location.roomOrArea,
    },
    alertThresholds,
  });

  res.status(201).json({
    status: 'success',
    data: {
      device,
    },
  });
});

const getAllDevices = asyncHandler(async (req, res, next) => {
  // Retrieve devices owned by the authenticated user
  const devices = await Device.find({ ownerId: req.user._id });

  res.status(200).json({
    status: 'success',
    results: devices.length,
    data: {
      devices,
    },
  });
});

const getDevice = asyncHandler(async (req, res, next) => {
  const { deviceId } = req.params;

  const device = await Device.findOne({ deviceId, ownerId: req.user._id });
  if (!device) {
    return next(new AppError('Device not found or access denied', 404));
  }

  res.status(200).json({
    status: 'success',
    data: {
      device,
    },
  });
});

const updateDevice = asyncHandler(async (req, res, next) => {
  const { deviceId } = req.params;
  const { name, status, alertThresholds, location } = req.body;

  const updates = {};
  if (name) updates.name = name;
  if (status) updates.status = status;
  if (alertThresholds) updates.alertThresholds = alertThresholds;
  if (location) {
    updates.location = {
      type: 'Point',
      coordinates: location.coordinates || undefined,
      roomOrArea: location.roomOrArea !== undefined ? location.roomOrArea : undefined,
    };
  }

  const device = await Device.findOneAndUpdate(
    { deviceId, ownerId: req.user._id },
    updates,
    { new: true, runValidators: true }
  );

  if (!device) {
    return next(new AppError('Device not found or access denied', 404));
  }

  res.status(200).json({
    status: 'success',
    data: {
      device,
    },
  });
});

const deleteDevice = asyncHandler(async (req, res, next) => {
  const { deviceId } = req.params;

  const device = await Device.findOneAndDelete({ deviceId, ownerId: req.user._id });
  if (!device) {
    return next(new AppError('Device not found or access denied', 404));
  }

  // Cascade delete associated readings and alerts
  await Reading.deleteMany({ deviceId });
  await Alert.deleteMany({ deviceId });

  res.status(200).json({
    status: 'success',
    message: 'Device and its associated data deleted successfully',
  });
});

module.exports = {
  createDevice,
  getAllDevices,
  getDevice,
  updateDevice,
  deleteDevice,
};
