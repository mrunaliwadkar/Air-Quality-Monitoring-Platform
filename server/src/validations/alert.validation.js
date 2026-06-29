const Joi = require('joi');

const getAlerts = Joi.object({
  resolved: Joi.boolean().optional(),
  deviceId: Joi.string().trim().optional(),
});

module.exports = {
  getAlerts,
};
