// src/controllers/assetController.js
const assetModel = require('../models/assetModel');

const getAllAssets = (req, res) => {
  try {
    const assets = assetModel.getAll();
    res.status(200).json({ success: true, data: assets });
  } catch (error) { res.status(500).json({ success: false, message: 'Sunucu hatası.' }); }
};

const createAsset = (req, res) => {
  try {
    const { name, serial_no, purchase_date, purchase_price } = req.body;
    if (!name || !purchase_date || purchase_price === undefined) {
      return res.status(400).json({ success: false, message: 'Zorunlu alanları doldurun.' });
    }
    assetModel.create({ name, serial_no, purchase_date, purchase_price: parseFloat(purchase_price) });
    res.status(201).json({ success: true, message: 'Demirbaş başarıyla eklendi.' });
  } catch (error) { res.status(500).json({ success: false, message: 'Sunucu hatası.' }); }
};

const assignAsset = (req, res) => {
  try {
    const { employee_id } = req.body;
    const isUpdated = assetModel.assign(req.params.id, employee_id);
    if (isUpdated) res.status(200).json({ success: true, message: 'Zimmet işlemi güncellendi.' });
    else res.status(404).json({ success: false, message: 'Demirbaş bulunamadı.' });
  } catch (error) { res.status(500).json({ success: false, message: 'Sunucu hatası.' }); }
};

const updateAssetStatus = (req, res) => {
  try {
    const { status } = req.body;
    if (!['faal', 'bakımda', 'hurda'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Geçersiz durum.' });
    }
    const isUpdated = assetModel.updateStatus(req.params.id, status);
    if (isUpdated) res.status(200).json({ success: true, message: 'Demirbaş durumu güncellendi.' });
    else res.status(404).json({ success: false, message: 'Demirbaş bulunamadı.' });
  } catch (error) { res.status(500).json({ success: false, message: 'Sunucu hatası.' }); }
};

module.exports = { getAllAssets, createAsset, assignAsset, updateAssetStatus };