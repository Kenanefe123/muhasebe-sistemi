// src/routes/currencyRoutes.js
const express = require('express');
const router = express.Router();
const currencyController = require('../controllers/currencyController');

router.get('/', currencyController.getAllRates);
router.post('/update', currencyController.updateRates);

module.exports = router;