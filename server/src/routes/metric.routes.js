const express = require('express');
const metricController = require('../controllers/metric.controller');
const metricValidation = require('../validations/metric.validation');
const validate = require('../middlewares/validate.middleware');
const { protect } = require('../middlewares/auth.middleware');

const router = express.Router();

router.get(
  '/:deviceId',
  protect,
  validate(metricValidation.getMetrics, 'query'),
  metricController.getDeviceMetrics
);

module.exports = router;
