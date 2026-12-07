// src/routes/eInvoiceRoutes.js
const express = require('express');
const router = express.Router();
const eInvoiceController = require('../controllers/eInvoiceController');

router.get('/', eInvoiceController.getAllEInvoices);
router.post('/send', eInvoiceController.sendToGib);
router.put('/:id/check-status', eInvoiceController.checkGibStatus);
router.get('/:id/xml', eInvoiceController.downloadXml);

module.exports = router;