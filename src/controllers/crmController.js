// Dosya yolu: src/controllers/crmController.js
const crmModel = require('../models/crmModel');

const STATUSES = ['new', 'proposal', 'won', 'lost'];

// Hata yakalama + 500 yanıtı tek yerde
const safe = (fn) => (req, res) => {
  try {
    fn(req, res);
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Sunucu hatası.' });
  }
};

const parseLead = (b) => ({
  company_name: (b.company_name || '').trim(),
  contact_name: b.contact_name,
  phone: b.phone,
  email: b.email,
  notes: b.notes,
  amount: Math.max(0, Number(b.amount) || 0)
});

const notFound = (res) => res.status(404).json({ success: false, message: 'Fırsat bulunamadı.' });

const getAllLeads = safe((req, res) => {
  res.json({ success: true, data: crmModel.getAll() });
});

const createLead = safe((req, res) => {
  const data = parseLead(req.body);
  if (!data.company_name) {
    return res.status(400).json({ success: false, message: 'Firma/Şirket adı zorunludur.' });
  }
  crmModel.create(data);
  res.status(201).json({ success: true, message: 'Fırsat başarıyla eklendi.' });
});

const updateLead = safe((req, res) => {
  const data = parseLead(req.body);
  if (!data.company_name) {
    return res.status(400).json({ success: false, message: 'Firma/Şirket adı zorunludur.' });
  }
  if (!crmModel.update(req.params.id, data)) return notFound(res);
  res.json({ success: true, message: 'Fırsat güncellendi.' });
});

const updateLeadStatus = safe((req, res) => {
  const { status } = req.body;
  if (!STATUSES.includes(status)) {
    return res.status(400).json({ success: false, message: 'Geçersiz durum.' });
  }
  if (!crmModel.updateStatus(req.params.id, status)) return notFound(res);
  res.json({ success: true, message: 'Durum güncellendi.' });
});

const updateLeadNotes = safe((req, res) => {
  if (!crmModel.updateNotes(req.params.id, req.body.notes)) return notFound(res);
  res.json({ success: true, message: 'Notlar kaydedildi.' });
});

const deleteLead = safe((req, res) => {
  if (!crmModel.remove(req.params.id)) return notFound(res);
  res.json({ success: true, message: 'Fırsat silindi.' });
});

module.exports = { getAllLeads, createLead, updateLead, updateLeadStatus, updateLeadNotes, deleteLead };