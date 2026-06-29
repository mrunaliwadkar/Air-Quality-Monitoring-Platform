const Joi = require('joi');

const getMetrics = Joi.object({
  range: Joi.string().valid('24h', '7d', '30d').default('24h'),
});

module.exports = {
  getMetrics,
};
