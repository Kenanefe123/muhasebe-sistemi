// src/controllers/supportController.js
const supportModel = require('../models/supportModel');

// Tüm talepleri getir
const getAllTickets = (req, res) => {
  try {
    const tickets = supportModel.getAll();
    res.status(200).json({ success: true, data: tickets });
  } catch (error) { res.status(500).json({ success: false, message: 'Sunucu hatası.' }); }
};

// Yeni destek talebi oluştur
const createTicket = (req, res) => {
  try {
    const { company_name, subject, message, priority } = req.body;
    
    if (!company_name || !subject || !message) {
      return res.status(400).json({ success: false, message: 'Zorunlu alanları doldurun.' });
    }

    supportModel.create({ company_name, subject, message, priority });
    res.status(201).json({ success: true, message: 'Destek talebiniz başarıyla oluşturuldu.' });
  } catch (error) { res.status(500).json({ success: false, message: 'Sunucu hatası.' }); }
};

// Talep durumunu güncelle
const updateStatus = (req, res) => {
  try {
    const { status } = req.body;
    if (!['acik', 'islemde', 'cozuldu'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Geçersiz durum.' });
    }

    const isUpdated = supportModel.updateStatus(req.params.id, status);
    if (isUpdated) res.status(200).json({ success: true, message: 'Talep durumu güncellendi.' });
    else res.status(404).json({ success: false, message: 'Talep bulunamadı.' });
  } catch (error) { res.status(500).json({ success: false, message: 'Sunucu hatası.' }); }
};

module.exports = { getAllTickets, createTicket, updateStatus };