// src/controllers/budgetController.js
const budgetModel = require('../models/budgetModel');

// Tüm bütçeleri getir
const getAllBudgets = (req, res) => {
  try {
    const budgets = budgetModel.getAll();
    res.status(200).json({ success: true, data: budgets });
  } catch (error) { 
    console.error(error);
    res.status(500).json({ success: false, message: 'Sunucu hatası.' }); 
  }
};

// Yeni bütçe oluştur
const createBudget = (req, res) => {
  try {
    const { category, period, target_amount, start_date, end_date } = req.body;
    
    if (!category || !period || !target_amount || !start_date || !end_date) {
      return res.status(400).json({ success: false, message: 'Lütfen tüm alanları doldurun.' });
    }

    budgetModel.create({ 
      category, 
      period, 
      target_amount: parseFloat(target_amount), 
      start_date, 
      end_date 
    });

    res.status(201).json({ success: true, message: 'Bütçe hedefi başarıyla oluşturuldu.' });
  } catch (error) { 
    console.error(error);
    res.status(500).json({ success: false, message: 'Sunucu hatası.' }); 
  }
};

module.exports = { getAllBudgets, createBudget };