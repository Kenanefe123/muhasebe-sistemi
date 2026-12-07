// src/routes/expenseClaimRoutes.js
const express = require('express');
const router = express.Router();
const expenseClaimController = require('../controllers/expenseClaimController');

router.get('/', expenseClaimController.getAllClaims);
router.post('/', expenseClaimController.createClaim);
router.put('/:id/status', expenseClaimController.updateStatus);

module.exports = router;