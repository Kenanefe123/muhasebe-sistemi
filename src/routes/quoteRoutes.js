// src/routes/quoteRoutes.js
const express = require('express');
const router = express.Router();
const quoteController = require('../controllers/quoteController');

router.get('/', quoteController.getAllQuotes);
router.post('/', quoteController.createQuote);
router.post('/:id/convert', quoteController.convertToInvoice);

module.exports = router;