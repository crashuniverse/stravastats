const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

router.get('/strava', authController.login);
router.get('/strava/callback', authController.callback);
router.get('/logout', authController.logout);

module.exports = router;
