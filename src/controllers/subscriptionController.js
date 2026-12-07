// src/controllers/subscriptionController.js
const subscriptionModel = require('../models/subscriptionModel');

// Paketleri getir
const getAllPlans = (req, res) => {
  try {
    const plans = subscriptionModel.getAllPlans();
    res.status(200).json({ success: true, data: plans });
  } catch (error) { res.status(500).json({ success: false, message: 'Sunucu hatası.' }); }
};

// Yeni paket ekle
const createPlan = (req, res) => {
  try {
    const { name, price, max_users, max_storage_gb, duration_months } = req.body;
    if (!name || !price || !duration_months) {
      return res.status(400).json({ success: false, message: 'Zorunlu alanları doldurun.' });
    }
    subscriptionModel.createPlan({ name, price: parseFloat(price), max_users, max_storage_gb, duration_months });
    res.status(201).json({ success: true, message: 'Paket başarıyla oluşturuldu.' });
  } catch (error) { res.status(500).json({ success: false, message: 'Sunucu hatası.' }); }
};

// Abonelikleri getir
const getAllSubscriptions = (req, res) => {
  try {
    const subs = subscriptionModel.getAllSubscriptions();
    res.status(200).json({ success: true, data: subs });
  } catch (error) { res.status(500).json({ success: false, message: 'Sunucu hatası.' }); }
};

// Yeni abonelik tanımla
const createSubscription = (req, res) => {
  try {
    const { company_name, plan_id, start_date } = req.body;
    if (!company_name || !plan_id || !start_date) {
      return res.status(400).json({ success: false, message: 'Zorunlu alanları doldurun.' });
    }
    subscriptionModel.createSubscription({ company_name, plan_id, start_date });
    res.status(201).json({ success: true, message: 'Firma aboneliği başarıyla başlatıldı.' });
  } catch (error) { 
    res.status(500).json({ success: false, message: error.message || 'Sunucu hatası.' }); 
  }
};

module.exports = { getAllPlans, createPlan, getAllSubscriptions, createSubscription };