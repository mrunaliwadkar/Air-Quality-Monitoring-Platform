const Joi = require('joi');

const ingestReading = Joi.object({
  deviceId: Joi.string().required().trim().messages({
    'any.required': 'deviceId is required',
  }),
  timestamp: Joi.date().iso().raw().optional(),
  metrics: Joi.object({
    pm25: Joi.number().min(0),
    pm2_5: Joi.number().min(0),
    pm10: Joi.number().min(0).required().messages({
      'any.required': 'metrics.pm10 is required',
    }),
    co2: Joi.number().min(0).required().messages({
      'any.required': 'metrics.co2 is required',
    }),
    temperature: Joi.number().required().messages({
      'any.required': 'metrics.temperature is required',
    }),
    humidity: Joi.number().min(0).max(100).required().messages({
      'any.required': 'metrics.humidity is required',
    }),
    aqi: Joi.number().min(0).optional(),
  }).required().messages({
    'any.required': 'metrics object is required',
  }),
  location: Joi.object({
    coordinates: Joi.array().items(Joi.number()).length(2).required(),
  }).optional(),
});

module.exports = {
  ingestReading,
};
