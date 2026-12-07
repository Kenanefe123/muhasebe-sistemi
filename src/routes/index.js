// Dosya yolu: src/routes/index.js
// Tüm JSON API'ler /api/v1 altında. [önek]: rota dosyası
const express = require('express');
const router = express.Router();

const apiRoutes = {
  abonelikler: 'subscription',
  'api-yonetimi': 'integration',
  ayarlar: 'settings',
  bankalar: 'bank',
  'butce-yonetimi': 'budget',
  cariler: 'cari',
  cekler: 'cheque',
  crm: 'crm',
  demirbaslar: 'asset',
  depolar: 'warehouse',
  'destek-talepleri': 'support',
  'doviz-kurlari': 'currency',
  'e-fatura': 'eInvoice',
  faturalar: 'invoice',
  finans: 'finance',
  giderler: 'expense',
  'gorev-yonetimi': 'task',
  irsaliyeler: 'waybill',
  'kalite-kontrol': 'quality',
  kullanicilar: 'user',
  loglar: 'log',
  'masraf-yonetimi': 'expenseClaim',
  'musteri-portali': 'portal',
  'pazaryeri-siparisleri': 'marketplace',
  personel: 'employee',
  pos: 'pos',
  projeler: 'project',
  stoklar: 'stock',
  'sistem-yonetimi': 'system',
  teklifler: 'quote',
  uretim: 'production'
};

Object.entries(apiRoutes).forEach(([prefix, file]) => {
  router.use(`/${prefix}`, require(`./${file}Routes`));
});

router.get('/ping', (req, res) => res.json({ ok: true, message: 'pong' }));
router.get('/search', require('../controllers/searchController').globalSearch);

module.exports = router;