// Dosya yolu: src/routes/crmRoutes.js
const express = require('express');
const router = express.Router();
const crmController = require('../controllers/crmController');

router.get('/', crmController.getAllLeads);
router.post('/', crmController.createLead);
router.put('/:id', crmController.updateLead);
router.delete('/:id', crmController.deleteLead);
router.put('/:id/status', crmController.updateLeadStatus);
router.put('/:id/notes', crmController.updateLeadNotes);

module.exports = router;