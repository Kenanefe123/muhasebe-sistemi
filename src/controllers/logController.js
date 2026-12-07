// src/controllers/logController.js
const logModel = require('../models/logModel');

// Tüm logları getir (API)
const getAllLogs = (req, res) => {
  try {
    const logs = logModel.getAll();
    res.status(200).json({ success: true, data: logs });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Sunucu hatası.' });
  }
};

// Eski logları temizle
const clearLogs = (req, res) => {
  try {
    const deletedCount = logModel.clearOldLogs();
    res.status(200).json({ success: true, message: `${deletedCount} adet eski log temizlendi.` });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Sunucu hatası.' });
  }
};

module.exports = { getAllLogs, clearLogs };