// src/routes/financeRoutes.js
const express = require('express');
const router = express.Router();
const financeController = require('../controllers/financeController');

router.get('/', financeController.getAllTransactions);
router.post('/', financeController.createTransaction);
router.delete('/:id', financeController.deleteTransaction);

module.exports = router;