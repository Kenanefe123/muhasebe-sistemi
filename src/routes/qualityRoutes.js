// src/routes/qualityRoutes.js
const express = require('express');
const router = express.Router();
const qualityController = require('../controllers/qualityController');

router.get('/', qualityController.getAllChecks);
router.post('/', qualityController.createCheck);
router.get('/stats', qualityController.getStats);

module.exports = router;