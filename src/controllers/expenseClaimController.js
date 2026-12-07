// src/controllers/expenseClaimController.js
const expenseClaimModel = require('../models/expenseClaimModel');

const getAllClaims = (req, res) => {
  try {
    const claims = expenseClaimModel.getAll();
    res.status(200).json({ success: true, data: claims });
  } catch (error) { 
    console.error(error);
    res.status(500).json({ success: false, message: 'Sunucu hatası.' }); 
  }
};

const createClaim = (req, res) => {
  try {
    const { employee_name, category, amount, description } = req.body;
    
    if (!employee_name || !category || !amount) {
      return res.status(400).json({ success: false, message: 'Personel adı, kategori ve tutar zorunludur.' });
    }

    expenseClaimModel.create({ employee_name, category, amount: parseFloat(amount), description });
    res.status(201).json({ success: true, message: 'Masraf talebi başarıyla oluşturuldu.' });
  } catch (error) { 
    console.error(error);
    res.status(500).json({ success: false, message: 'Sunucu hatası.' }); 
  }
};

const updateStatus = (req, res) => {
  try {
    const { status } = req.body;
    if (!['onaylandi', 'reddedildi'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Geçersiz durum.' });
    }

    expenseClaimModel.updateStatus(req.params.id, status);
    res.status(200).json({ 
      success: true, 
      message: `Masraf talebi ${status === 'onaylandi' ? 'onaylandı ve kasadan düşüldü' : 'reddedildi'}.` 
    });
  } catch (error) { 
    console.error(error);
    res.status(500).json({ success: false, message: error.message || 'Sunucu hatası.' }); 
  }
};

module.exports = { getAllClaims, createClaim, updateStatus };