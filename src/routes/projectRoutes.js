// src/routes/projectRoutes.js
const express = require('express');
const router = express.Router();
const projectController = require('../controllers/projectController');

router.get('/', projectController.getAllProjects);
router.post('/', projectController.createProject);
router.post('/tasks', projectController.createTask);
router.put('/tasks/:id/status', projectController.updateTaskStatus);

module.exports = router;