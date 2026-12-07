// src/routes/portalRoutes.js
const express = require('express');
const router = express.Router();
const portalController = require('../controllers/portalController');

// Onay Güncelleme API'si
router.put('/approve', portalController.updateApprovalStatus);

module.exports = router;