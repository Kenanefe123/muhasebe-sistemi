// src/routes/warehouseRoutes.js
const express = require('express');
const router = express.Router();
const warehouseController = require('../controllers/warehouseController');

router.get('/', warehouseController.getAllWarehouses);
router.post('/', warehouseController.createWarehouse);
router.get('/:id/products', warehouseController.getWarehouseProducts);
router.post('/transfer', warehouseController.transferStock);

module.exports = router;