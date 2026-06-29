const express = require('express');
const authController = require('../controllers/auth.controller');
const authValidation = require('../validations/auth.validation');
const validate = require('../middlewares/validate.middleware');
const { protect } = require('../middlewares/auth.middleware');

const router = express.Router();

router.post('/register', validate(authValidation.register, 'body'), authController.register);
router.post('/login', validate(authValidation.login, 'body'), authController.login);
router.get('/me', protect, authController.me);

module.exports = router;
