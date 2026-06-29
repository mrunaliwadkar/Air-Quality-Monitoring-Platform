const Joi = require('joi');

const getSummary = Joi.object({
  range: Joi.string().valid('24h', '7d', '30d').default('24h'),
});

const getTrends = Joi.object({
  range: Joi.string().valid('24h', '7d', '30d').default('24h'),
  interval: Joi.string().valid('15m', '1h', '1d').optional(),
});

module.exports = {
  getSummary,
  getTrends,
};
