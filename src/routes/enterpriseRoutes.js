// Dosya yolu: src/routes/enterpriseRoutes.js
const express = require('express');
const router = express.Router();
const enterpriseController = require('../controllers/enterpriseController');

// Sayfalar (depo ve e-fatura işlemleri /api/v1/depolar ve /api/v1/e-fatura üzerinden yapılır)
router.get('/depolar', enterpriseController.renderWarehouses);
router.get('/e-fatura', enterpriseController.renderEInvoices);

module.exports = router;