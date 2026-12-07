// Dosya yolu: src/middlewares/company.js
const settingsModel = require('../models/settingsModel');
const { canAccess } = require('../config/packageMatrix');

module.exports = (req, res, next) => {
  let s = {};
  try {
    s = settingsModel.get() || {};
  } catch (err) {
    console.error('Ayarlar okunamadı:', err.message);
  }

  const pkg = s.package_type || 'baslangic';
  res.locals.companyName = s.company_name || '';
  res.locals.taxNumber = s.tax_number || '';
  res.locals.company = { companyName: res.locals.companyName, taxNumber: res.locals.taxNumber };
  res.locals.userPackage = pkg;
  res.locals.plan = pkg;
  res.locals.canAccess = (href) => canAccess(pkg, href);
  next();
};