// src/controllers/marketplaceController.js
const marketplaceModel = require('../models/marketplaceModel');

const getAllOrders = (req, res) => {
  try {
    const orders = marketplaceModel.getAll();
    res.status(200).json({ success: true, data: orders });
  } catch (error) { res.status(500).json({ success: false, message: 'Sunucu hatası.' }); }
};

const syncOrders = (req, res) => {
  try {
    const added = marketplaceModel.syncOrders();
    res.status(200).json({ success: true, message: `${added} adet yeni sipariş başarıyla senkronize edildi.` });
  } catch (error) { res.status(500).json({ success: false, message: 'Sunucu hatası.' }); }
};

const updateStatus = (req, res) => {
  try {
    const { status } = req.body;
    if (!['yeni', 'hazirlaniyor', 'kargolandi', 'iptal'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Geçersiz durum.' });
    }
    const isUpdated = marketplaceModel.updateStatus(req.params.id, status);
    if (isUpdated) res.status(200).json({ success: true, message: 'Durum güncellendi.' });
    else res.status(404).json({ success: false, message: 'Sipariş bulunamadı.' });
  } catch (error) { res.status(500).json({ success: false, message: 'Sunucu hatası.' }); }
};

const convertToInvoice = (req, res) => {
  try {
    marketplaceModel.convertToInvoice(req.params.id);
    res.status(200).json({ success: true, message: 'Sipariş başarıyla faturaya dönüştürüldü ve stoktan düşüldü.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message || 'Sunucu hatası.' });
  }
};

module.exports = { getAllOrders, syncOrders, updateStatus, convertToInvoice };