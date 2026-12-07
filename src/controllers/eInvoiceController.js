// src/controllers/eInvoiceController.js
const eInvoiceModel = require('../models/eInvoiceModel');
const invoiceModel = require('../models/invoiceModel');

// Tüm e-faturaları getir
const getAllEInvoices = (req, res) => {
  try {
    const eInvoices = eInvoiceModel.getAll();
    res.status(200).json({ success: true, data: eInvoices });
  } catch (error) { res.status(500).json({ success: false, message: 'Sunucu hatası.' }); }
};

// Yeni E-Fatura Gönder (Simülasyon)
const sendToGib = (req, res) => {
  try {
    const { invoice_id, profile } = req.body;
    if (!invoice_id) return res.status(400).json({ success: false, message: 'Fatura seçilmedi.' });

    const newEInv = eInvoiceModel.create({ invoice_id, profile });
    res.status(201).json({ 
      success: true, 
      message: 'E-Fatura başarıyla GİB sistemine gönderildi.', 
      data: newEInv 
    });
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(400).json({ success: false, message: 'Bu fatura zaten e-fatura olarak gönderilmiş.' });
    }
    res.status(500).json({ success: false, message: 'Sunucu hatası.' });
  }
};

// GİB Durum Sorgula (Simülasyon)
const checkGibStatus = (req, res) => {
  try {
    const status = eInvoiceModel.checkStatus(req.params.id);
    if (!status) return res.status(404).json({ success: false, message: 'E-Fatura bulunamadı.' });
    res.status(200).json({ success: true, message: `GİB Durumu: ${status === 'onaylandi' ? 'Onaylandı' : 'Reddedildi'}`, status });
  } catch (error) { res.status(500).json({ success: false, message: 'Sunucu hatası.' }); }
};

// XML İndir (Simülasyon)
const downloadXml = (req, res) => {
  try {
    const eInvoice = eInvoiceModel.getAll().find(e => e.id == req.params.id);
    if (!eInvoice) return res.status(404).send('E-Fatura bulunamadı.');

    const invoice = invoiceModel.getById(eInvoice.invoice_id);
    
    // Basit bir UBL-TR (E-Fatura) XML şablonu simülasyonu
    const xmlContent = `<?xml version="1.0" encoding="UTF-8"?>
<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2">
  <cbc:UBLVersionID>2.1</cbc:UBLVersionID>
  <cbc:CustomizationID>TR1.2</cbc:CustomizationID>
  <cbc:ProfileID>${eInvoice.profile}</cbc:ProfileID>
  <cbc:ID>${eInvoice.invoice_number}</cbc:ID>
  <cbc:UUID>${eInvoice.gib_uuid}</cbc:UUID>
  <cbc:IssueDate>${new Date(eInvoice.created_at).toISOString().split('T')[0]}</cbc:IssueDate>
  <cac:AccountingCustomerParty>
    <cac:Party>
      <cac:PartyName>
        <cbc:Name>${eInvoice.cari_name || 'Bilinmeyen Müşteri'}</cbc:Name>
      </cac:PartyName>
    </cac:Party>
  </cac:AccountingCustomerParty>
  <cac:LegalMonetaryTotal>
    <cbc:PayableAmount currencyID="TRY">${invoice ? invoice.total_amount : 0}</cbc:PayableAmount>
  </cac:LegalMonetaryTotal>
</Invoice>`;

    res.setHeader('Content-Type', 'application/xml');
    res.setHeader('Content-Disposition', `attachment; filename="e-fatura-${eInvoice.invoice_number}.xml"`);
    res.status(200).send(xmlContent);
  } catch (error) { 
    console.error(error);
    res.status(500).send('XML oluşturulurken hata oluştu.'); 
  }
};

module.exports = { getAllEInvoices, sendToGib, checkGibStatus, downloadXml };