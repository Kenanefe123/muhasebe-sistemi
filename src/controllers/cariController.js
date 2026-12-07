// src/controllers/cariController.js
const cariModel = require('../models/cariModel');

const getAllCaris = (req, res) => {
  try {
    const cariler = cariModel.getAll();
    res.status(200).json({ success: true, count: cariler.length, data: cariler });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Sunucu hatası.' });
  }
};

const getCariById = (req, res) => {
  try {
    const cari = cariModel.getById(req.params.id);
    if (!cari) return res.status(404).json({ success: false, message: 'Cari bulunamadı.' });
    res.status(200).json({ success: true, data: cari });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Sunucu hatası.' });
  }
};

const createCari = (req, res) => {
  try {
    const { name, type, email, phone, tax_office, tax_number, address } = req.body;
    if (!name || name.trim() === '') {
      return res.status(400).json({ success: false, message: 'Cari adı zorunludur.' });
    }
    
    const yeniCari = cariModel.create({ name, type, email, phone, tax_office, tax_number, address });
    res.status(201).json({ success: true, message: 'Cari başarıyla eklendi.', data: yeniCari });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Sunucu hatası.' });
  }
};

const deleteCari = (req, res) => {
  try {
    const isDeleted = cariModel.delete(req.params.id);
    if (!isDeleted) return res.status(404).json({ success: false, message: 'Cari bulunamadı.' });
    res.status(200).json({ success: true, message: 'Cari silindi.' });
  } catch (error) {
    console.error(error);
    if (error.code === 'SQLITE_CONSTRAINT_FOREIGNKEY') {
      return res.status(400).json({ success: false, message: 'Bu cariye bağlı faturalar var. Silmek için önce faturaları silmelisiniz.' });
    }
    res.status(500).json({ success: false, message: 'Sunucu hatası.' });
  }
};

module.exports = { getAllCaris, getCariById, createCari, deleteCari };