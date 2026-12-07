// src/routes/systemRoutes.js
const express = require('express');
const router = express.Router();
const systemController = require('../controllers/systemController');

router.post('/backup', systemController.triggerBackup);
router.put('/notifications/:id/read', systemController.markRead);

module.exports = router;