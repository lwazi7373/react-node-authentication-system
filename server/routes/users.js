const express = require('express');
const router = express.Router();
const userController = require('../controllers/users');
const authenticateToken = require('../middleware/authMiddleware');
const verifyResetToken = require('../middleware/verifyResetToken');

router.route('/register').post(userController.register);
router.route('/login').post(userController.login);
router.route('/forgot-password').post(userController.sendOTP);
router.route('/verify-otp').post(userController.verifyOTP);
router.route('/reset-password').post(verifyResetToken, userController.resetPassword);
router.route('/me').get(authenticateToken, userController.me);
router.route('/logout').post(authenticateToken, userController.logout);

module.exports = router;
