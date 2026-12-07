// src/models/supportModel.js
const db = require('../config/db');

// Tabloyu oluştur
db.exec(`
  CREATE TABLE IF NOT EXISTS support_tickets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    company_name TEXT NOT NULL,
    subject TEXT NOT NULL,
    message TEXT NOT NULL,
    priority TEXT DEFAULT 'orta' CHECK(priority IN ('dusuk', 'orta', 'yuksek', 'acil')),
    status TEXT DEFAULT 'acik' CHECK(status IN ('acik', 'islemde', 'cozuldu')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

const supportModel = {
  // Tüm talepleri listele (En yeni en üstte)
  getAll: () => {
    return db.prepare('SELECT * FROM support_tickets ORDER BY id DESC').all();
  },

  // Yeni talep oluştur
  create: (data) => {
    const stmt = db.prepare(`
      INSERT INTO support_tickets (company_name, subject, message, priority, status) 
      VALUES (?, ?, ?, ?, 'acik')
    `);
    const info = stmt.run(
      data.company_name,
      data.subject,
      data.message,
      data.priority || 'orta'
    );
    return db.prepare('SELECT * FROM support_tickets WHERE id = ?').get(info.lastInsertRowid);
  },

  // Talep durumunu güncelle (Açık -> İşlemde -> Çözüldü)
  updateStatus: (id, newStatus) => {
    const stmt = db.prepare('UPDATE support_tickets SET status = ? WHERE id = ?');
    const info = stmt.run(newStatus, id);
    return info.changes > 0;
  }
};

module.exports = supportModel;