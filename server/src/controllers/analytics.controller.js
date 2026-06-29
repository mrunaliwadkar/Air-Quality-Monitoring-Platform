const Device = require('../models/Device');
const Reading = require('../models/Reading');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const getDeviceSummary = asyncHandler(async (req, res, next) => {
  const { deviceId } = req.params;
  const { range } = req.query; // '24h', '7d', '30d'

  // 1) Verify device ownership
  const device = await Device.findOne({ deviceId, ownerId: req.user._id });
  if (!device) {
    return next(new AppError('Device not found or access denied', 404));
  }

  // 2) Calculate start date
  let startDate;
  const now = new Date();
  if (range === '7d') {
    startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  } else if (range === '30d') {
    startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  } else {
    startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  }

  // 3) Perform Aggregation
  const summary = await Reading.aggregate([
    {
      $match: {
        deviceId,
        timestamp: { $gte: startDate },
      },
    },
    {
      $group: {
        _id: null,
        avgAqi: { $avg: '$metrics.aqi' },
        maxAqi: { $max: '$metrics.aqi' },
        minAqi: { $min: '$metrics.aqi' },
        avgPm25: { $avg: '$metrics.pm25' },
        maxPm25: { $max: '$metrics.pm25' },
        minPm25: { $min: '$metrics.pm25' },
        avgPm10: { $avg: '$metrics.pm10' },
        maxPm10: { $max: '$metrics.pm10' },
        minPm10: { $min: '$metrics.pm10' },
        avgCo2: { $avg: '$metrics.co2' },
        maxCo2: { $max: '$metrics.co2' },
        minCo2: { $min: '$metrics.co2' },
        avgTemperature: { $avg: '$metrics.temperature' },
        maxTemperature: { $max: '$metrics.temperature' },
        minTemperature: { $min: '$metrics.temperature' },
        avgHumidity: { $avg: '$metrics.humidity' },
        maxHumidity: { $max: '$metrics.humidity' },
        minHumidity: { $min: '$metrics.humidity' },
      },
    },
  ]);

  const stats = summary[0] || {};

  // Formulate the formatted summary output
  const formattedSummary = {
    aqi: {
      avg: stats.avgAqi !== undefined ? Math.round(stats.avgAqi) : 0,
      max: stats.maxAqi !== undefined ? stats.maxAqi : 0,
      min: stats.minAqi !== undefined ? stats.minAqi : 0,
    },
    pm25: {
      avg: stats.avgPm25 !== undefined ? Number(stats.avgPm25.toFixed(1)) : 0,
      max: stats.maxPm25 !== undefined ? stats.maxPm25 : 0,
      min: stats.minPm25 !== undefined ? stats.minPm25 : 0,
    },
    pm10: {
      avg: stats.avgPm10 !== undefined ? Number(stats.avgPm10.toFixed(1)) : 0,
      max: stats.maxPm10 !== undefined ? stats.maxPm10 : 0,
      min: stats.minPm10 !== undefined ? stats.minPm10 : 0,
    },
    co2: {
      avg: stats.avgCo2 !== undefined ? Math.round(stats.avgCo2) : 0,
      max: stats.maxCo2 !== undefined ? stats.maxCo2 : 0,
      min: stats.minCo2 !== undefined ? stats.minCo2 : 0,
    },
    temperature: {
      avg: stats.avgTemperature !== undefined ? Number(stats.avgTemperature.toFixed(1)) : 0,
      max: stats.maxTemperature !== undefined ? stats.maxTemperature : 0,
      min: stats.minTemperature !== undefined ? stats.minTemperature : 0,
    },
    humidity: {
      avg: stats.avgHumidity !== undefined ? Number(stats.avgHumidity.toFixed(1)) : 0,
      max: stats.maxHumidity !== undefined ? stats.maxHumidity : 0,
      min: stats.minHumidity !== undefined ? stats.minHumidity : 0,
    },
  };

  res.status(200).json({
    status: 'success',
    data: {
      summary: formattedSummary,
    },
  });
});

const getDeviceTrends = asyncHandler(async (req, res, next) => {
  const { deviceId } = req.params;
  const { range } = req.query; // '24h', '7d', '30d'
  let { interval } = req.query; // '15m', '1h', '1d' (optional)

  // 1) Verify device ownership
  const device = await Device.findOne({ deviceId, ownerId: req.user._id });
  if (!device) {
    return next(new AppError('Device not found or access denied', 404));
  }

  // 2) Establish interval defaults based on range if not specified
  if (!interval) {
    if (range === '7d') interval = '1h';
    else if (range === '30d') interval = '1d';
    else interval = '15m'; // 24h default
  }

  // 3) Calculate start date
  let startDate;
  const now = new Date();
  if (range === '7d') {
    startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  } else if (range === '30d') {
    startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  } else {
    startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  }

  // 4) Map interval string to millisecond chunks for math grouping
  const intervalMsMap = {
    '15m': 15 * 60 * 1000,
    '1h': 60 * 60 * 1000,
    '1d': 24 * 60 * 60 * 1000,
  };
  const intervalMs = intervalMsMap[interval] || 15 * 60 * 1000;

  // 5) Perform downsampling aggregation using chronological rounding
  const trends = await Reading.aggregate([
    {
      $match: {
        deviceId,
        timestamp: { $gte: startDate },
      },
    },
    {
      $group: {
        _id: {
          $toDate: {
            $subtract: [
              { $toLong: '$timestamp' },
              { $mod: [{ $toLong: '$timestamp' }, intervalMs] },
            ],
          },
        },
        avgAqi: { $avg: '$metrics.aqi' },
        avgPm25: { $avg: '$metrics.pm25' },
        avgPm10: { $avg: '$metrics.pm10' },
        avgCo2: { $avg: '$metrics.co2' },
        avgTemperature: { $avg: '$metrics.temperature' },
        avgHumidity: { $avg: '$metrics.humidity' },
      },
    },
    {
      $sort: { _id: 1 },
    },
  ]);

  // Format the aggregation output
  const formattedTrends = trends.map((t) => ({
    bucket: t._id,
    avgAqi: Math.round(t.avgAqi || 0),
    avgPm25: Number((t.avgPm25 || 0).toFixed(1)),
    avgPm10: Number((t.avgPm10 || 0).toFixed(1)),
    avgCo2: Math.round(t.avgCo2 || 0),
    avgTemperature: Number((t.avgTemperature || 0).toFixed(1)),
    avgHumidity: Number((t.avgHumidity || 0).toFixed(1)),
  }));

  res.status(200).json({
    status: 'success',
    data: {
      trends: formattedTrends,
    },
  });
});

module.exports = {
  getDeviceSummary,
  getDeviceTrends,
};
