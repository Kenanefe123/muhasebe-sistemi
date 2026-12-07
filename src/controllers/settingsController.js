// src/controllers/settingsController.js
const settingsModel = require('../models/settingsModel');

const updateSettings = (req, res) => {
  try {
    const { company_name, tax_office, tax_number, address, phone, email, package_type } = req.body;

    if (!company_name || company_name.trim() === '') {
      return res.status(400).json({ success: false, message: 'Şirket adı zorunludur.' });
    }

    const allowedPackages = ['baslangic', 'profesyonel', 'kurumsal'];
    const finalPackage = allowedPackages.includes(package_type) ? package_type : 'baslangic';

    const isUpdated = settingsModel.update({ 
      company_name, tax_office, tax_number, address, phone, email, 
      package_type: finalPackage 
    });

    if (isUpdated) {
      res.status(200).json({ success: true, message: 'Ayarlar güncellendi.' });
    } else {
      res.status(400).json({ success: false, message: 'Güncelleme yapılamadı.' });
    }
  } catch (error) {
    console.error('Ayarlar güncellenirken hata:', error);
    res.status(500).json({ success: false, message: 'Sunucu hatası.' });
  }
};

module.exports = { updateSettings };