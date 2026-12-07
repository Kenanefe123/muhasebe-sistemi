// src/controllers/qualityController.js
const qualityModel = require('../models/qualityModel');

// Tüm kontrolleri getir
const getAllChecks = (req, res) => {
  try {
    const checks = qualityModel.getAll();
    res.status(200).json({ success: true, data: checks });
  } catch (error) { 
    console.error(error);
    res.status(500).json({ success: false, message: 'Sunucu hatası.' }); 
  }
};

// Yeni kontrol ekle
const createCheck = (req, res) => {
  try {
    const { product_name, batch_number, inspector_name, result, notes } = req.body;
    
    if (!product_name) {
      return res.status(400).json({ success: false, message: 'Ürün adı zorunludur.' });
    }
    if (!['onaylandi', 'reddedildi', 'sartli_onay'].includes(result)) {
      return res.status(400).json({ success: false, message: 'Geçersiz sonuç değeri.' });
    }

    qualityModel.create({ product_name, batch_number, inspector_name, result, notes });
    res.status(201).json({ success: true, message: 'Kalite kontrol kaydı başarıyla eklendi.' });
  } catch (error) { 
    console.error(error);
    res.status(500).json({ success: false, message: 'Sunucu hatası.' }); 
  }
};

// İstatistikleri getir
const getStats = (req, res) => {
  try {
    const stats = qualityModel.getStats();
    res.status(200).json({ success: true, data: stats });
  } catch (error) { 
    console.error(error);
    res.status(500).json({ success: false, message: 'Sunucu hatası.' }); 
  }
};

module.exports = { getAllChecks, createCheck, getStats };