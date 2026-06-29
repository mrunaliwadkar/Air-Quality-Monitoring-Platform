const express = require('express');
const alertController = require('../controllers/alert.controller');
const alertValidation = require('../validations/alert.validation');
const validate = require('../middlewares/validate.middleware');
const { protect } = require('../middlewares/auth.middleware');

const router = express.Router();

router.use(protect);

router.get(
  '/',
  validate(alertValidation.getAlerts, 'query'),
  alertController.getAlerts
);

router.patch(
  '/:alertId/resolve',
  alertController.resolveAlert
);

module.exports = router;
