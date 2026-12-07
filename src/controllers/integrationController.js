// src/controllers/integrationController.js
const integrationModel = require('../models/integrationModel');

// Yönetim sayfası için verileri getir
const getIntegrationsData = () => {
  const keys = integrationModel.getAllKeys();
  const webhooks = integrationModel.getAllWebhooks();
  return { keys, webhooks };
};

// Yeni API Anahtarı Oluştur
const generateApiKey = (req, res) => {
  try {
    const { name, permissions } = req.body;
    if (!name) return res.status(400).json({ success: false, message: 'Anahtar adı zorunludur.' });

    const newKey = integrationModel.createKey(name, permissions || 'read');
    res.status(201).json({ success: true, message: 'API Anahtarı oluşturuldu.', data: newKey });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Sunucu hatası.' });
  }
};

// API Anahtarı Sil
const deleteApiKey = (req, res) => {
  try {
    const isDeleted = integrationModel.deleteKey(req.params.id);
    if (isDeleted) res.status(200).json({ success: true, message: 'API Anahtarı silindi.' });
    else res.status(404).json({ success: false, message: 'Anahtar bulunamadı.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Sunucu hatası.' });
  }
};

// Yeni Webhook Ekle
const createWebhook = (req, res) => {
  try {
    const { event_type, target_url } = req.body;
    if (!event_type || !target_url) {
      return res.status(400).json({ success: false, message: 'Event tipi ve URL zorunludur.' });
    }
    integrationModel.createWebhook(event_type, target_url);
    res.status(201).json({ success: true, message: 'Webhook başarıyla eklendi.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Sunucu hatası.' });
  }
};

// Webhook Sil
const deleteWebhook = (req, res) => {
  try {
    const isDeleted = integrationModel.deleteWebhook(req.params.id);
    if (isDeleted) res.status(200).json({ success: true, message: 'Webhook silindi.' });
    else res.status(404).json({ success: false, message: 'Webhook bulunamadı.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Sunucu hatası.' });
  }
};

// API Token Doğrulama Middleware'i (Dış sistemler için)
const validateApiToken = (req, res, next) => {
  // Header'dan veya Query'den API anahtarını al (Genelde Header tercih edilir)
  const apiKey = req.headers['x-api-key'] || req.query.api_key;

  if (!apiKey) {
    return res.status(401).json({ success: false, message: 'API anahtarı (x-api-key) eksik.' });
  }

  const validKey = integrationModel.validateKey(apiKey);

  if (!validKey) {
    return res.status(403).json({ success: false, message: 'Geçersiz veya yetkisiz API anahtarı.' });
  }

  // İsteğe anahtar bilgilerini ekle
  req.apiClient = validKey;
  next();
};

// Örnek test endpoint'i (Token doğrulaması için)
const testApiEndpoint = (req, res) => {
  res.json({ 
    success: true, 
    message: 'API bağlantınız başarılı!', 
    client: req.apiClient.name,
    permissions: req.apiClient.permissions
  });
};

module.exports = { 
  getIntegrationsData, 
  generateApiKey, 
  deleteApiKey, 
  createWebhook, 
  deleteWebhook,
  validateApiToken,
  testApiEndpoint
};