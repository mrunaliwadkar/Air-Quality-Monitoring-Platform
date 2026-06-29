const Joi = require('joi');

const locationSchema = Joi.object({
  coordinates: Joi.array().items(Joi.number()).length(2).required().messages({
    'any.required': 'Location coordinates [longitude, latitude] are required',
    'array.length': 'Coordinates must contain exactly longitude and latitude',
  }),
  roomOrArea: Joi.string().trim().allow(''),
});

const alertThresholdsSchema = Joi.object({
  aqi: Joi.number().min(0),
  pm25: Joi.number().min(0),
  pm10: Joi.number().min(0),
  co2: Joi.number().min(0),
  temperature: Joi.object({
    min: Joi.number(),
    max: Joi.number().min(Joi.ref('min')),
  }),
  humidity: Joi.object({
    min: Joi.number().min(0).max(100),
    max: Joi.number().min(Joi.ref('min')).max(100),
  }),
});

const createDevice = Joi.object({
  deviceId: Joi.string().required().trim().messages({
    'any.required': 'Device ID is required',
  }),
  name: Joi.string().required().trim().messages({
    'any.required': 'Device name is required',
  }),
  location: locationSchema.required(),
  alertThresholds: alertThresholdsSchema,
});

const updateDevice = Joi.object({
  name: Joi.string().trim(),
  status: Joi.string().valid('active', 'inactive', 'maintenance'),
  location: Joi.object({
    coordinates: Joi.array().items(Joi.number()).length(2),
    roomOrArea: Joi.string().trim().allow(''),
  }),
  alertThresholds: alertThresholdsSchema,
});

module.exports = {
  createDevice,
  updateDevice,
};
