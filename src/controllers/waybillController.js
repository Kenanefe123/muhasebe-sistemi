// src/controllers/waybillController.js
const waybillModel = require('../models/waybillModel');
const invoiceModel = require('../models/invoiceModel');

// Tüm irsaliyeleri listele (API)
const getAllWaybills = (req, res) => {
  try {
    const waybills = waybillModel.getAll();
    res.status(200).json({ success: true, data: waybills });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Sunucu hatası.' });
  }
};

// Yeni irsaliye oluştur (API)
const createWaybill = (req, res) => {
  try {
    const { cari_id, type, waybill_number, issue_date, items } = req.body;
    if (!cari_id || !type || !waybill_number || !items || items.length === 0) {
      return res.status(400).json({ success: false, message: 'Eksik bilgi gönderdiniz.' });
    }
    
    const newWaybillId = waybillModel.createWaybill({ cari_id, type, waybill_number, issue_date, items });
    res.status(201).json({ success: true, message: 'İrsaliye başarıyla oluşturuldu.', data: { id: newWaybillId } });
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(400).json({ success: false, message: 'Bu irsaliye numarası zaten kullanılıyor.' });
    }
    res.status(500).json({ success: false, message: 'Sunucu hatası.' });
  }
};

// İrsaliyeyi Faturaya Dönüştür (API)
const convertToInvoice = (req, res) => {
  try {
    const waybillId = req.params.id;
    const waybill = waybillModel.getById(waybillId);

    if (!waybill) {
      return res.status(404).json({ success: false, message: 'İrsaliye bulunamadı.' });
    }

    if (waybill.status === 'invoiced') {
      return res.status(400).json({ success: false, message: 'Bu irsaliye zaten faturalandırılmış.' });
    }

    // Fatura için gerekli veriyi hazırla
    const invoiceData = {
      cari_id: waybill.cari_id,
      type: waybill.type, // İrsaliye tipi neyse fatura tipi de o olacak (sale/purchase)
      invoice_number: `FTR-${Date.now()}`, // Otomatik fatura no
      issue_date: new Date().toISOString(),
      items: waybill.items.map(item => ({
        stock_id: item.stock_id,
        quantity: item.quantity,
        unit_price: item.unit_price
      }))
    };

    // InvoiceModel üzerinden faturayı oluştur (Stok ve cari bakiye otomatik güncellenir)
    const newInvoice = invoiceModel.createInvoice(invoiceData);

    // İrsaliyenin durumunu 'invoiced' (Faturalandı) olarak güncelle
    waybillModel.updateStatus(waybillId, 'invoiced');

    res.status(200).json({ 
      success: true, 
      message: 'İrsaliye başarıyla faturaya dönüştürüldü.', 
      invoice_id: newInvoice.id 
    });
  } catch (error) {
    console.error('Dönüştürme hatası:', error);
    res.status(500).json({ success: false, message: 'Faturaya dönüştürülürken sunucu hatası oluştu.' });
  }
};

module.exports = { getAllWaybills, createWaybill, convertToInvoice };