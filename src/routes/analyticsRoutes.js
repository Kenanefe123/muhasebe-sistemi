// src/routes/analyticsRoutes.js
const express = require('express');
const router = express.Router();
const analyticsController = require('../controllers/analyticsController');

router.get('/', analyticsController.renderAnalyticsPage);
router.get('/export/csv', analyticsController.exportAnalyticsCSV);

module.exports = router;