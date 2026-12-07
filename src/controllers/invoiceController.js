// src/controllers/invoiceController.js
const invoiceModel = require('../models/invoiceModel');
const auditModel = require('../models/auditModel'); // YENİ EKLENDİ

const getAllInvoices = (req, res) => {
  try {
    const invoices = invoiceModel.getAll();
    res.status(200).json({ success: true, count: invoices.length, data: invoices });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Sunucu hatası.' });
  }
};

const getInvoiceById = (req, res) => {
  try {
    const invoice = invoiceModel.getById(req.params.id);
    if (!invoice) return res.status(404).json({ success: false, message: 'Fatura bulunamadı.' });
    res.status(200).json({ success: true, data: invoice });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Sunucu hatası.' });
  }
};

const createInvoice = (req, res) => {
  try {
    const { cari_id, type, invoice_number, issue_date, items } = req.body;

    if (!cari_id || !type || !invoice_number || !items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: 'Eksik bilgi gönderdiniz.' });
    }

    if (type !== 'sale' && type !== 'purchase') {
      return res.status(400).json({ success: false, message: 'Geçersiz fatura tipi.' });
    }

    const newInvoice = invoiceModel.createInvoice({ cari_id, type, invoice_number, issue_date, items });

    // YENİ: İşlem başarılı olduğunda DENETİM LOGU AT
    auditModel.logAction(
      'Yönetici', 
      'OLUŞTURMA', 
      `${invoice_number} numaralı ${type === 'sale' ? 'Satış' : 'Alış'} faturası oluşturuldu. Tutar: ${newInvoice.total_amount} TL`, 
      req.ip
    );

    res.status(201).json({ success: true, message: 'Fatura başarıyla oluşturuldu.', data: newInvoice });
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') return res.status(400).json({ success: false, message: 'Bu fatura numarası zaten kullanılıyor.' });
    if (error.code === 'SQLITE_CONSTRAINT_FOREIGNKEY') return res.status(400).json({ success: false, message: 'Geçersiz cari veya stok ID.' });
    res.status(500).json({ success: false, message: 'Sunucu hatası.' });
  }
};

const deleteInvoice = (req, res) => {
  try {
    const isDeleted = invoiceModel.delete(req.params.id);
    if (!isDeleted) return res.status(404).json({ success: false, message: 'Silinecek fatura bulunamadı.' });
    
    // YENİ: Fatura silindiğinde de DENETİM LOGU AT
    auditModel.logAction(
      'Yönetici', 
      'SİLME', 
      `ID: ${req.params.id} olan fatura iptal edildi/silindi.`, 
      req.ip
    );
    
    res.status(200).json({ success: true, message: 'Fatura başarıyla iptal edildi ve silindi.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Sunucu hatası.' });
  }
};

module.exports = { getAllInvoices, getInvoiceById, createInvoice, deleteInvoice };