// Dosya yolu: src/middlewares/checkPackage.js
const { canAccess } = require('../config/packageMatrix');

module.exports = (req, res, next) => {
  const skip = req.method !== 'GET' || req.path.startsWith('/api') || req.path.includes('.');
  if (skip || canAccess(res.locals.userPackage, req.path)) return next();
  res.redirect('/ayarlar?upgrade=true');
};