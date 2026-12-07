const db = require('../config/db');

db.exec(`
  CREATE TABLE IF NOT EXISTS cariler (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    type TEXT DEFAULT 'customer', 
    email TEXT,
    phone TEXT,
    tax_office TEXT,
    tax_number TEXT,
    address TEXT,
    balance REAL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

const cariModel = {
  getAll: () => db.prepare('SELECT * FROM cariler ORDER BY id DESC').all(),
  getById: (id) => db.prepare('SELECT * FROM cariler WHERE id = ?').get(id),
  
  create: (data) => {
    const stmt = db.prepare(`
      INSERT INTO cariler (name, type, email, phone, tax_office, tax_number, address) 
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const info = stmt.run(
      data.name, 
      data.type || 'customer', 
      data.email || null, 
      data.phone || null,
      data.tax_office || null,
      data.tax_number || null,
      data.address || null
    );
    return db.prepare('SELECT * FROM cariler WHERE id = ?').get(info.lastInsertRowid);
  },

  // Silme Fonksiyonu
  delete: (id) => {
    const info = db.prepare('DELETE FROM cariler WHERE id = ?').run(id);
    return info.changes > 0;
  }
};

module.exports = cariModel;