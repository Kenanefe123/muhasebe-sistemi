// src/controllers/currencyController.js
const currencyModel = require('../models/currencyModel');

// Tüm kurları getir
const getAllRates = (req, res) => {
  try {
    const rates = currencyModel.getAllRates();
    res.status(200).json({ success: true, data: rates });
  } catch (error) { res.status(500).json({ success: false, message: 'Sunucu hatası.' }); }
};

// Kurları Güncelle (TCMB API Simülasyonu)
const updateRates = (req, res) => {
  try {
    // Gerçek senaryoda: axios veya fetch ile TCMB API'sinden veri çekilir.
    // Burada simüle ediyoruz (Rastgele küçük dalgalanmalar)
    const currencies = ['USD', 'EUR', 'GBP'];
    const baseRates = { USD: 34.20, EUR: 37.15, GBP: 43.80 };
    
    currencies.forEach(code => {
      // +/- %1 rastgele dalgalanma
      const variation = (Math.random() - 0.5) * 0.02; 
      const newBuying = baseRates[code] * (1 + variation);
      const newSelling = newBuying + (newBuying * 0.005); // %0.5 makas

      currencyModel.addRate(code, newBuying, newSelling);
    });

    res.status(200).json({ success: true, message: 'Kurlar başarıyla güncellendi.' });
  } catch (error) { 
    console.error(error);
    res.status(500).json({ success: false, message: 'Kurlar güncellenirken hata oluştu.' }); 
  }
};

module.exports = { getAllRates, updateRates };