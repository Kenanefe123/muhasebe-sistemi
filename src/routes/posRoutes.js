// src/routes/posRoutes.js
const express = require('express');
const router = express.Router();
const posController = require('../controllers/posController');

router.get('/search', posController.searchProduct);
router.post('/checkout', posController.checkout);

module.exports = router;