// src/routes/marketplaceRoutes.js
const express = require('express');
const router = express.Router();
const marketplaceController = require('../controllers/marketplaceController');

router.get('/', marketplaceController.getAllOrders);
router.post('/sync', marketplaceController.syncOrders);
router.put('/:id/status', marketplaceController.updateStatus);
router.post('/:id/invoice', marketplaceController.convertToInvoice);

module.exports = router;