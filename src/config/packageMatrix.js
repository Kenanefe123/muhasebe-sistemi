// Dosya yolu: src/config/packageMatrix.js
// Paket → erişilebilen sayfa yolları (tek kaynak). '/ayarlar' her pakette açık kalmalı.
const BASE = [
  '/', '/hizli-satis', '/gorev-yonetimi', '/cariler', '/stoklar', '/faturalar',
  '/finans', '/bankalar', '/ayarlar', '/abonelikler'
];

const PACKAGE_MATRIX = {
  baslangic: BASE,
  profesyonel: [
    ...BASE, '/depolar', '/irsaliyeler', '/teklifler', '/e-fatura', '/giderler',
    '/masraf-yonetimi', '/personel', '/demirbaslar', '/cekler', '/destek-talepleri'
  ],
  kurumsal: 'ALL'
};

const PACKAGE_LABELS = {
  baslangic: 'Başlangıç Paketi',
  profesyonel: 'Profesyonel Paket',
  kurumsal: 'Kurumsal Paket'
};

const canAccess = (pkg, urlPath) => {
  const allowed = PACKAGE_MATRIX[pkg] || PACKAGE_MATRIX.baslangic;
  if (allowed === 'ALL') return true;
  return allowed.some((r) => r === urlPath || (r !== '/' && urlPath.startsWith(r + '/')));
};

module.exports = { PACKAGE_MATRIX, PACKAGE_LABELS, canAccess };