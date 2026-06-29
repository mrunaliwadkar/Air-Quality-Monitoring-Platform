const express = require('express');
const deviceController = require('../controllers/device.controller');
const deviceValidation = require('../validations/device.validation');
const validate = require('../middlewares/validate.middleware');
const { protect } = require('../middlewares/auth.middleware');

const router = express.Router();

// Apply JWT authentication protection to all device routes
router.use(protect);

router
  .route('/')
  .post(validate(deviceValidation.createDevice, 'body'), deviceController.createDevice)
  .get(deviceController.getAllDevices);

router
  .route('/:deviceId')
  .get(deviceController.getDevice)
  .put(validate(deviceValidation.updateDevice, 'body'), deviceController.updateDevice)
  .delete(deviceController.deleteDevice);

module.exports = router;
