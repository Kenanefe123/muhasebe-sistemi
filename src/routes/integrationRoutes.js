// src/routes/integrationRoutes.js
const express = require('express');
const router = express.Router();
const integrationController = require('../controllers/integrationController');

// API Anahtarı İşlemleri
router.post('/keys', integrationController.generateApiKey);
router.delete('/keys/:id', integrationController.deleteApiKey);

// Webhook İşlemleri
router.post('/webhooks', integrationController.createWebhook);
router.delete('/webhooks/:id', integrationController.deleteWebhook);

// Dış Sistemler İçin Test Endpoint'i (Token doğrulamalı)
router.get('/test', integrationController.validateApiToken, integrationController.testApiEndpoint);

module.exports = router;