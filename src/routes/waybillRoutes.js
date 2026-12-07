// src/routes/waybillRoutes.js
const express = require('express');
const router = express.Router();
const waybillController = require('../controllers/waybillController');

router.get('/', waybillController.getAllWaybills);
router.post('/', waybillController.createWaybill);
router.post('/:id/convert', waybillController.convertToInvoice);

module.exports = router;