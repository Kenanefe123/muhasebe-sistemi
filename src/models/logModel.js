// src/models/logModel.js
const db = require('../config/db');

// Tabloyu oluştur
db.exec(`
  CREATE TABLE IF NOT EXISTS activity_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user TEXT DEFAULT 'Yönetici',
    action TEXT NOT NULL,
    description TEXT,
    ip_address TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

const logModel = {
  // Log kaydı at (Diğer controller'lardan çağrılacak)
  createLog: (user, action, description, ipAddress) => {
    try {
      const stmt = db.prepare(`
        INSERT INTO activity_logs (user, action, description, ip_address) 
        VALUES (?, ?, ?, ?)
      `);
      stmt.run(user || 'Yönetici', action, description, ipAddress || '127.0.0.1');
    } catch (error) {
      console.error('Log kaydedilirken hata oluştu:', error);
    }
  },

  // Tüm logları listele (En son yapılan işlemler en üstte)
  getAll: () => {
    return db.prepare('SELECT * FROM activity_logs ORDER BY id DESC').all();
  },

  // Eski logları temizle (İsteğe bağlı, örn: 30 günden eski)
  clearOldLogs: () => {
    const stmt = db.prepare(`DELETE FROM activity_logs WHERE created_at < date('now', '-30 days')`);
    return stmt.run().changes;
  }
};

module.exports = logModel;