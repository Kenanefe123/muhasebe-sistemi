// src/routes/subscriptionRoutes.js
const express = require('express');
const router = express.Router();
const subController = require('../controllers/subscriptionController');

router.get('/plans', subController.getAllPlans);
router.post('/plans', subController.createPlan);
router.get('/tenants', subController.getAllSubscriptions);
router.post('/tenants', subController.createSubscription);

module.exports = router;