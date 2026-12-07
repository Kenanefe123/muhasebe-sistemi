// src/controllers/stockController.js
const stockModel = require('../models/stockModel');

const getAllStocks = (req, res) => {
  try {
    const stocks = stockModel.getAll();
    res.status(200).json({ success: true, count: stocks.length, data: stocks });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Sunucu hatası.' });
  }
};

const getStockById = (req, res) => {
  try {
    const stock = stockModel.getById(req.params.id);
    if (!stock) return res.status(404).json({ success: false, message: 'Stok bulunamadı.' });
    res.status(200).json({ success: true, data: stock });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Sunucu hatası.' });
  }
};

const createStock = (req, res) => {
  try {
    const { name, code, unit, purchase_price, sale_price, stock_quantity, vat_rate } = req.body;
    if (!name || sale_price === undefined) {
      return res.status(400).json({ success: false, message: 'Ürün adı ve satış fiyatı zorunludur.' });
    }
    
    const newStock = stockModel.create({ name, code, unit, purchase_price, sale_price, stock_quantity, vat_rate });
    res.status(201).json({ success: true, message: 'Stok başarıyla eklendi.', data: newStock });
  } catch (error) {
    console.error('Stok ekleme hatası:', error);
    // Benzersiz kod hatası kontrolü
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(400).json({ success: false, message: 'Bu stok kodu (SKU) zaten kullanılıyor. Lütfen farklı bir kod girin.' });
    }
    res.status(500).json({ success: false, message: 'Sunucu hatası, stok eklenemedi.' });
  }
};

const updateStock = (req, res) => {
  try {
    const updatedStock = stockModel.update(req.params.id, req.body);
    if (!updatedStock) return res.status(404).json({ success: false, message: 'Stok bulunamadı.' });
    res.status(200).json({ success: true, message: 'Stok güncellendi.', data: updatedStock });
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(400).json({ success: false, message: 'Bu stok kodu zaten kullanılıyor.' });
    }
    res.status(500).json({ success: false, message: 'Sunucu hatası.' });
  }
};

const deleteStock = (req, res) => {
  try {
    const isDeleted = stockModel.delete(req.params.id);
    if (!isDeleted) return res.status(404).json({ success: false, message: 'Stok bulunamadı.' });
    res.status(200).json({ success: true, message: 'Stok silindi.' });
  } catch (error) {
    console.error(error);
    if (error.code === 'SQLITE_CONSTRAINT_FOREIGNKEY') {
      return res.status(400).json({ success: false, message: 'Bu stoğa bağlı faturalar var. Silmek için önce faturaları silmelisiniz.' });
    }
    res.status(500).json({ success: false, message: 'Sunucu hatası.' });
  }
};

module.exports = { getAllStocks, getStockById, createStock, updateStock, deleteStock };