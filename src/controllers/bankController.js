// src/controllers/bankController.js
const bankModel = require('../models/bankModel');

// Tüm hesapları getir
const getAllAccounts = (req, res) => {
  try {
    const accounts = bankModel.getAllAccounts();
    res.status(200).json({ success: true, data: accounts });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Sunucu hatası.' });
  }
};

// Yeni hesap ekle
const createAccount = (req, res) => {
  try {
    const { bank_name, branch, account_no, iban, balance } = req.body;
    if (!bank_name) {
      return res.status(400).json({ success: false, message: 'Banka adı zorunludur.' });
    }
    const newAccount = bankModel.createAccount({ bank_name, branch, account_no, iban, balance: parseFloat(balance) || 0 });
    res.status(201).json({ success: true, message: 'Banka hesabı eklendi.', data: newAccount });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Sunucu hatası.' });
  }
};

// Tüm transferleri getir
const getAllTransfers = (req, res) => {
  try {
    const transfers = bankModel.getAllTransfers();
    res.status(200).json({ success: true, data: transfers });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Sunucu hatası.' });
  }
};

// Yeni transfer yap
const createTransfer = (req, res) => {
  try {
    const { from_account_id, to_account_id, amount, description } = req.body;
    
    if (!amount || amount <= 0) {
      return res.status(400).json({ success: false, message: 'Geçerli bir tutar giriniz.' });
    }
    if (!from_account_id && !to_account_id) {
      return res.status(400).json({ success: false, message: 'En az bir hesap seçilmelidir.' });
    }

    bankModel.createTransfer({ 
      from_account_id: from_account_id || null, 
      to_account_id: to_account_id || null, 
      amount, 
      description 
    });

    res.status(201).json({ success: true, message: 'Transfer başarıyla gerçekleşti.' });
  } catch (error) {
    console.error('Transfer hatası:', error);
    res.status(400).json({ success: false, message: error.message || 'Transfer başarısız.' });
  }
};

module.exports = { getAllAccounts, createAccount, getAllTransfers, createTransfer };