const express = require('express');
const router = express.Router();
const homeController = require('../controllers/homeController');
const syncController = require('../controllers/syncController');
const requireAuth = require('../middleware/auth');

router.get('/', homeController.getHome);

router.get('/sync',  requireAuth, syncController.getSyncPage);
router.post('/sync', requireAuth, syncController.postSync);

module.exports = router;
