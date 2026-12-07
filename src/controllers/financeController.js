// src/controllers/financeController.js
const financeModel = require('../models/financeModel');

// Tüm hareketleri getir
const getAllTransactions = (req, res) => {
  try {
    const transactions = financeModel.getAll();
    res.status(200).json({ success: true, data: transactions });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Sunucu hatası.' });
  }
};

// Yeni hareket ekle
const createTransaction = (req, res) => {
  try {
    const { cari_id, type, amount, payment_method, description, transaction_date } = req.body;

    if (!type || (type !== 'income' && type !== 'expense') || !amount || amount <= 0) {
      return res.status(400).json({ success: false, message: 'Geçersiz işlem tipi veya tutar.' });
    }

    financeModel.createTransaction({ cari_id, type, amount, payment_method, description, transaction_date });

    res.status(201).json({ success: true, message: 'İşlem başarıyla kaydedildi.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Sunucu hatası.' });
  }
};

// İşlem sil
const deleteTransaction = (req, res) => {
  try {
    const isDeleted = financeModel.delete(req.params.id);
    if (!isDeleted) {
      return res.status(404).json({ success: false, message: 'İşlem bulunamadı.' });
    }
    res.status(200).json({ success: true, message: 'İşlem silindi ve bakiyeler iade edildi.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Sunucu hatası.' });
  }
};

module.exports = { getAllTransactions, createTransaction, deleteTransaction };