// src/routes/taskRoutes.js
const express = require('express');
const router = express.Router();
const taskController = require('../controllers/taskController');

// API Rotaları
router.post('/', taskController.createTask);
router.put('/:id/status', taskController.updateTaskStatus);

module.exports = router;