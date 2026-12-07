// src/routes/cariRoutes.js
const express = require('express');
const router = express.Router();
const cariController = require('../controllers/cariController');

router.get('/', cariController.getAllCaris);
router.post('/', cariController.createCari);
router.get('/:id', cariController.getCariById);
router.delete('/:id', cariController.deleteCari); // Yeni eklendi

module.exports = router;