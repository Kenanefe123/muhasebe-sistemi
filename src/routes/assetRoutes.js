// src/routes/assetRoutes.js
const express = require('express');
const router = express.Router();
const assetController = require('../controllers/assetController');

router.get('/', assetController.getAllAssets);
router.post('/', assetController.createAsset);
router.put('/:id/assign', assetController.assignAsset);
router.put('/:id/status', assetController.updateAssetStatus);

module.exports = router;