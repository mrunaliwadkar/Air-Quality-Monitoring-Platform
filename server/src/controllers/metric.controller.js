const Device = require('../models/Device');
const Reading = require('../models/Reading');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const getDeviceMetrics = asyncHandler(async (req, res, next) => {
  const { deviceId } = req.params;
  const { range } = req.query; // Default is '24h' (set by Joi middleware)

  // 1) Verify device ownership
  const device = await Device.findOne({ deviceId, ownerId: req.user._id });
  if (!device) {
    return next(new AppError('Device not found or access denied', 404));
  }

  // 2) Compute the date filter range
  let startDate;
  const now = new Date();
  if (range === '7d') {
    startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  } else if (range === '30d') {
    startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  } else {
    // 24h default
    startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  }

  // 3) Retrieve readings sorted in ascending order (suitable for chronological chart timelines)
  const readings = await Reading.find({
    deviceId,
    timestamp: { $gte: startDate },
  }).sort({ timestamp: 1 });

  res.status(200).json({
    status: 'success',
    results: readings.length,
    data: {
      readings,
    },
  });
});

module.exports = {
  getDeviceMetrics,
};
