// src/controllers/chequeController.js
const chequeModel = require('../models/chequeModel');

// Tüm çekleri listele
const getAllCheques = (req, res) => {
  try {
    const cheques = chequeModel.getAll();
    res.status(200).json({ success: true, data: cheques });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Sunucu hatası.' });
  }
};

// Yeni çek ekle
const createCheque = (req, res) => {
  try {
    const { cari_id, type, amount, due_date, description } = req.body;
    
    if (!type || !amount || !due_date) {
      return res.status(400).json({ success: false, message: 'Tip, tutar ve vade tarihi zorunludur.' });
    }

    chequeModel.create({ cari_id, type, amount, due_date, description });
    res.status(201).json({ success: true, message: 'Çek/Senet başarıyla portföye eklendi.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Sunucu hatası.' });
  }
};

// Çek durumunu güncelle
const updateChequeStatus = (req, res) => {
  try {
    const { status } = req.body;
    if (!['portfolio', 'collected', 'endorsed', 'paid'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Geçersiz durum bilgisi.' });
    }

    chequeModel.updateStatus(req.params.id, status);
    res.status(200).json({ success: true, message: 'Çek durumu başarıyla güncellendi.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message || 'Sunucu hatası.' });
  }
};

module.exports = { getAllCheques, createCheque, updateChequeStatus };