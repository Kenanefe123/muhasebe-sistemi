// src/controllers/quoteController.js
const quoteModel = require('../models/quoteModel');
const invoiceModel = require('../models/invoiceModel');

// Tüm teklifleri listele (API)
const getAllQuotes = (req, res) => {
  try {
    const quotes = quoteModel.getAll();
    res.status(200).json({ success: true, data: quotes });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Sunucu hatası.' });
  }
};

// Yeni teklif oluştur (API)
const createQuote = (req, res) => {
  try {
    const { cari_id, quote_number, issue_date, items } = req.body;
    if (!cari_id || !quote_number || !items || items.length === 0) {
      return res.status(400).json({ success: false, message: 'Eksik bilgi gönderdiniz.' });
    }
    
    const newQuoteId = quoteModel.createQuote({ cari_id, quote_number, issue_date, items });
    res.status(201).json({ success: true, message: 'Teklif başarıyla oluşturuldu.', data: { id: newQuoteId } });
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(400).json({ success: false, message: 'Bu teklif numarası zaten kullanılıyor.' });
    }
    res.status(500).json({ success: false, message: 'Sunucu hatası.' });
  }
};

// Teklifi Faturaya Dönüştür (API)
const convertToInvoice = (req, res) => {
  try {
    const quoteId = req.params.id;
    const quote = quoteModel.getById(quoteId);

    if (!quote) {
      return res.status(404).json({ success: false, message: 'Teklif bulunamadı.' });
    }

    if (quote.status === 'invoiced') {
      return res.status(400).json({ success: false, message: 'Bu teklif zaten faturalandırılmış.' });
    }

    // Fatura için gerekli veriyi hazırla
    const invoiceData = {
      cari_id: quote.cari_id,
      type: 'sale', // Teklifler genelde satış içindir
      invoice_number: `FTR-${Date.now()}`, // Otomatik fatura no
      issue_date: new Date().toISOString(),
      items: quote.items.map(item => ({
        stock_id: item.stock_id,
        quantity: item.quantity,
        unit_price: item.unit_price
      }))
    };

    // InvoiceModel üzerinden faturayı oluştur (Stok ve cari bakiye otomatik güncellenir)
    const newInvoice = invoiceModel.createInvoice(invoiceData);

    // Teklifin durumunu 'invoiced' (Faturalandı) olarak güncelle
    quoteModel.updateStatus(quoteId, 'invoiced');

    res.status(200).json({ 
      success: true, 
      message: 'Teklif başarıyla faturaya dönüştürüldü.', 
      invoice_id: newInvoice.id 
    });
  } catch (error) {
    console.error('Dönüştürme hatası:', error);
    res.status(500).json({ success: false, message: 'Faturaya dönüştürülürken sunucu hatası oluştu.' });
  }
};

module.exports = { getAllQuotes, createQuote, convertToInvoice };