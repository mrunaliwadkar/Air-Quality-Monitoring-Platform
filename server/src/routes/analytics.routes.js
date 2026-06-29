const express = require('express');
const analyticsController = require('../controllers/analytics.controller');
const analyticsValidation = require('../validations/analytics.validation');
const validate = require('../middlewares/validate.middleware');
const { protect } = require('../middlewares/auth.middleware');

const router = express.Router();

router.use(protect);

router.get(
  '/:deviceId/summary',
  validate(analyticsValidation.getSummary, 'query'),
  analyticsController.getDeviceSummary
);

router.get(
  '/:deviceId/trends',
  validate(analyticsValidation.getTrends, 'query'),
  analyticsController.getDeviceTrends
);

module.exports = router;
