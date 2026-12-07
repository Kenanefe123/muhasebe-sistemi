// src/models/qualityModel.js
const db = require('../config/db');

// Tabloyu oluştur
db.exec(`
  CREATE TABLE IF NOT EXISTS quality_checks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_name TEXT NOT NULL,
    batch_number TEXT,
    inspector_name TEXT,
    result TEXT DEFAULT 'onaylandi' CHECK(result IN ('onaylandi', 'reddedildi', 'sartli_onay')),
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

const qualityModel = {
  // Tüm kalite kontrol kayıtlarını listele
  getAll: () => {
    return db.prepare('SELECT * FROM quality_checks ORDER BY id DESC').all();
  },

  // Yeni kalite kontrol kaydı ekle
  create: (data) => {
    const stmt = db.prepare(`
      INSERT INTO quality_checks (product_name, batch_number, inspector_name, result, notes) 
      VALUES (?, ?, ?, ?, ?)
    `);
    const info = stmt.run(
      data.product_name,
      data.batch_number || null,
      data.inspector_name || null,
      data.result || 'onaylandi',
      data.notes || null
    );
    return db.prepare('SELECT * FROM quality_checks WHERE id = ?').get(info.lastInsertRowid);
  },

  // İstatistikleri hesapla
  getStats: () => {
    const all = db.prepare('SELECT * FROM quality_checks').all();
    const total = all.length;
    const approved = all.filter(c => c.result === 'onaylandi').length;
    const rejected = all.filter(c => c.result === 'reddedildi').length;
    const conditional = all.filter(c => c.result === 'sartli_onay').length;
    const rejectionRate = total > 0 ? ((rejected / total) * 100).toFixed(1) : '0.0';
    const approvalRate = total > 0 ? (((approved + conditional) / total) * 100).toFixed(1) : '0.0';
    
    return { total, approved, rejected, conditional, rejectionRate, approvalRate };
  }
};

module.exports = qualityModel;