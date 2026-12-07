// src/routes/supportRoutes.js
const express = require('express');
const router = express.Router();
const supportController = require('../controllers/supportController');

router.get('/', supportController.getAllTickets);
router.post('/', supportController.createTicket);
router.put('/:id/status', supportController.updateStatus);

module.exports = router;