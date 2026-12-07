// src/routes/chequeRoutes.js
const express = require('express');
const router = express.Router();
const chequeController = require('../controllers/chequeController');

router.get('/', chequeController.getAllCheques);
router.post('/', chequeController.createCheque);
router.put('/:id/status', chequeController.updateChequeStatus);

module.exports = router;