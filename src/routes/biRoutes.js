// src/routes/biRoutes.js
const express = require('express');
const router = express.Router();
const biController = require('../controllers/biController');

// /is-zekasi ana sayfası
router.get('/', biController.renderBIPage);

module.exports = router;