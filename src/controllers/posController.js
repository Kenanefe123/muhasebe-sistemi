// src/controllers/posController.js
const posModel = require('../models/posModel');

// Barkod ile ürün ara (API)
const searchProduct = (req, res) => {
  try {
    const { barcode } = req.query;
    if (!barcode) return res.status(400).json({ success: false, message: 'Barkod gerekli.' });

    const product = posModel.getProductByBarcode(barcode);
    
    if (!product) {
      return res.status(404).json({ success: false, message: 'Bu barkoda ait ürün bulunamadı.' });
    }
    if (product.stock_quantity <= 0) {
      return res.status(400).json({ success: false, message: 'Bu ürünün stoğu tükenmiş.' });
    }

    res.status(200).json({ success: true, data: product });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Sunucu hatası.' });
  }
};

// Satışı Tamamla (API)
const checkout = (req, res) => {
  try {
    const { items, payment_method } = req.body;

    if (!items || items.length === 0) {
      return res.status(400).json({ success: false, message: 'Sepet boş olamaz.' });
    }
    if (!['nakit', 'kredi_karti'].includes(payment_method)) {
      return res.status(400).json({ success: false, message: 'Geçersiz ödeme yöntemi.' });
    }

    const saleId = posModel.completeSale({ items, payment_method });
    res.status(201).json({ 
      success: true, 
      message: `Satış başarıyla tamamlandı. Fiş No: #${saleId}` 
    });
  } catch (error) {
    console.error('POS Satış Hatası:', error);
    res.status(500).json({ success: false, message: 'Satış tamamlanırken hata oluştu.' });
  }
};

module.exports = { searchProduct, checkout };