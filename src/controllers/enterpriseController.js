// Depo ve E-Fatura sayfaları. Yazma işlemleri /api/v1/depolar ve /api/v1/e-fatura altındadır.
const enterpriseModel = require('../models/enterpriseModel');
const stockModel = require('../models/stockModel');

const renderWarehouses = (req, res) => {
  try {
    res.render('warehouses', {
      title: 'Depo Yönetimi',
      activePage: 'depolar',
      warehouses: enterpriseModel.getAllWarehouses(),
      transfers: enterpriseModel.getRecentTransfers(),
      products: stockModel.getAll()
    });
  } catch (error) {
    console.error('Depo Yönetimi Hatası:', error);
    res.status(500).send('Sunucu hatası.');
  }
};

// E-Fatura sayfası (GİB bağlantısı simülasyondur)
const renderEInvoices = (req, res) => {
  try {
    res.render('e-invoice', {
      title: 'E-Fatura & E-Arşiv',
      activePage: 'e-fatura',
      eInvoices: enterpriseModel.getEInvoices(),
      pendingInvoices: enterpriseModel.getPendingInvoices()
    });
  } catch (error) {
    console.error('E-Fatura Hatası:', error);
    res.status(500).send('Sunucu hatası.');
  }
};

module.exports = { renderWarehouses, renderEInvoices };