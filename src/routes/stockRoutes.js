// src/routes/stockRoutes.js
const express = require('express');
const router = express.Router();
const stockController = require('../controllers/stockController');

router.get('/', stockController.getAllStocks);       // Tümünü listele
router.post('/', stockController.createStock);       // Yeni ekle
router.get('/:id', stockController.getStockById);    // Tek getir
router.put('/:id', stockController.updateStock);     // Güncelle
router.delete('/:id', stockController.deleteStock);  // Sil

module.exports = router;