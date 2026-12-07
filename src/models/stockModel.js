const db = require('../config/db');

db.exec(`
  CREATE TABLE IF NOT EXISTS stocks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    code TEXT UNIQUE,
    unit TEXT DEFAULT 'Adet',
    purchase_price REAL DEFAULT 0,
    sale_price REAL NOT NULL,
    stock_quantity REAL DEFAULT 0,
    vat_rate INTEGER DEFAULT 20,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

const stockModel = {
  getAll: () => db.prepare('SELECT * FROM stocks ORDER BY id DESC').all(),
  getById: (id) => db.prepare('SELECT * FROM stocks WHERE id = ?').get(id),
  
  create: (data) => {
    const stmt = db.prepare(`
      INSERT INTO stocks (name, code, unit, purchase_price, sale_price, stock_quantity, vat_rate) 
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const info = stmt.run(
      data.name, data.code || null, data.unit || 'Adet',
      data.purchase_price || 0, data.sale_price, 
      data.stock_quantity || 0, data.vat_rate || 20
    );
    return db.prepare('SELECT * FROM stocks WHERE id = ?').get(info.lastInsertRowid);
  },

  update: (id, data) => {
    const stmt = db.prepare(`
      UPDATE stocks SET name=?, code=?, unit=?, purchase_price=?, sale_price=?, stock_quantity=?, vat_rate=? WHERE id=?
    `);
    const info = stmt.run(
      data.name, data.code || null, data.unit || 'Adet',
      data.purchase_price || 0, data.sale_price, 
      data.stock_quantity || 0, data.vat_rate || 20, id
    );
    if (info.changes === 0) return null;
    return db.prepare('SELECT * FROM stocks WHERE id = ?').get(id);
  },

  // Silme Fonksiyonu
  delete: (id) => {
    const info = db.prepare('DELETE FROM stocks WHERE id = ?').run(id);
    return info.changes > 0;
  }
};

module.exports = stockModel;