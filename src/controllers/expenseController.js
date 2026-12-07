// src/controllers/expenseController.js
const expenseModel = require('../models/expenseModel');

// Tüm giderleri getir
const getAllExpenses = (req, res) => {
  try {
    const expenses = expenseModel.getAll();
    res.status(200).json({ success: true, data: expenses });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Sunucu hatası.' });
  }
};

// Yeni gider ekle
const createExpense = (req, res) => {
  try {
    const { title, category, amount, date, description, payment_method } = req.body;
    
    if (!title || !category || !amount || !date) {
      return res.status(400).json({ success: false, message: 'Başlık, kategori, tutar ve tarih zorunludur.' });
    }

    expenseModel.create({ title, category, amount, date, description, payment_method });

    res.status(201).json({ success: true, message: 'Gider başarıyla kaydedildi ve kasadan düşüldü.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Sunucu hatası.' });
  }
};

// Gider sil
const deleteExpense = (req, res) => {
  try {
    const isDeleted = expenseModel.delete(req.params.id);
    if (!isDeleted) {
      return res.status(404).json({ success: false, message: 'Gider bulunamadı.' });
    }
    res.status(200).json({ success: true, message: 'Gider silindi ve kasa bakiyesi iade edildi.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Sunucu hatası.' });
  }
};

module.exports = { getAllExpenses, createExpense, deleteExpense };