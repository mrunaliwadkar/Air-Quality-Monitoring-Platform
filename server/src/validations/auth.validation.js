const Joi = require('joi');

const register = Joi.object({
  name: Joi.string().required().trim().messages({
    'any.required': 'Name is required',
  }),
  email: Joi.string().email().required().trim().lowercase().messages({
    'any.required': 'Email is required',
    'string.email': 'Please provide a valid email address',
  }),
  password: Joi.string().min(6).required().messages({
    'any.required': 'Password is required',
    'string.min': 'Password must be at least 6 characters long',
  }),
});

const login = Joi.object({
  email: Joi.string().email().required().trim().lowercase().messages({
    'any.required': 'Email is required',
    'string.email': 'Please provide a valid email address',
  }),
  password: Joi.string().required().messages({
    'any.required': 'Password is required',
  }),
});

module.exports = {
  register,
  login,
};
