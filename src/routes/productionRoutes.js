// src/routes/productionRoutes.js
const express = require('express');
const router = express.Router();
const productionController = require('../controllers/productionController');

router.get('/', productionController.getAllData);
router.post('/recipes', productionController.createRecipe);
router.post('/work-orders', productionController.createWorkOrder);
router.put('/work-orders/:id/complete', productionController.completeWorkOrder);

module.exports = router;