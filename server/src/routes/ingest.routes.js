const express = require('express');
const ingestController = require('../controllers/ingest.controller');
const ingestValidation = require('../validations/ingest.validation');
const validate = require('../middlewares/validate.middleware');
const validateDeviceToken = require('../middlewares/deviceToken.middleware');

const router = express.Router();

router.post(
  '/',
  validateDeviceToken,
  validate(ingestValidation.ingestReading, 'body'),
  ingestController.ingestReading
);

module.exports = router;
