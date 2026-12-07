// src/models/auditModel.js
const db = require('../config/db');

// Tabloyu oluştur
db.exec(`
  CREATE TABLE IF NOT EXISTS audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_name TEXT DEFAULT 'Yönetici',
    action_type TEXT NOT NULL CHECK(action_type IN ('OLUŞTURMA', 'GÜNCELLEME', 'SİLME', 'GİRİŞ')),
    description TEXT NOT NULL,
    ip_address TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

const auditModel = {
  // Log kaydı at (Diğer controller'lardan çağrılacak)
  logAction: (user, actionType, description, ipAddress) => {
    try {
      const stmt = db.prepare(`
        INSERT INTO audit_logs (user_name, action_type, description, ip_address) 
        VALUES (?, ?, ?, ?)
      `);
      stmt.run(user || 'Yönetici', actionType, description, ipAddress || '127.0.0.1');
    } catch (error) {
      console.error('Audit log kaydedilirken hata oluştu:', error);
    }
  },

  // Logları listele (Filtreleme destekli)
  getAll: (actionFilter = 'ALL') => {
    if (actionFilter && actionFilter !== 'ALL') {
      return db.prepare('SELECT * FROM audit_logs WHERE action_type = ? ORDER BY id DESC').all(actionFilter);
    }
    return db.prepare('SELECT * FROM audit_logs ORDER BY id DESC').all();
  }
};

module.exports = auditModel;