// src/routes/bankRoutes.js
const express = require('express');
const router = express.Router();
const bankController = require('../controllers/bankController');

router.get('/accounts', bankController.getAllAccounts);
router.post('/accounts', bankController.createAccount);
router.get('/transfers', bankController.getAllTransfers);
router.post('/transfers', bankController.createTransfer);

module.exports = router;