// Dosya yolu: src/routes/settingsRoutes.js
// API: PUT /api/v1/ayarlar  (sayfa rotası viewRoutes.js içinde)
const express = require('express');
const router = express.Router();
const settingsController = require('../controllers/settingsController');

router.put('/', settingsController.updateSettings);

module.exports = router;