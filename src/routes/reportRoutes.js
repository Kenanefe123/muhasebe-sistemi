// src/routes/reportRoutes.js
const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');

// Ana rapor sayfası
router.get('/', reportController.renderReportsPage);

// CSV (Excel) dışa aktarma rotası
router.get('/export/csv', reportController.exportReportCSV);

module.exports = router;