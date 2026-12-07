// src/models/quoteModel.js
const db = require('../config/db');

// Tabloları oluştur
db.exec(`
  CREATE TABLE IF NOT EXISTS quotes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    cari_id INTEGER NOT NULL,
    quote_number TEXT UNIQUE,
    total_amount REAL NOT NULL,
    status TEXT DEFAULT 'draft', -- 'draft' (bekliyor) veya 'invoiced' (faturalandı)
    issue_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (cari_id) REFERENCES cariler(id)
  );

  CREATE TABLE IF NOT EXISTS quote_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    quote_id INTEGER NOT NULL,
    stock_id INTEGER NOT NULL,
    quantity REAL NOT NULL,
    unit_price REAL NOT NULL,
    total_price REAL NOT NULL,
    FOREIGN KEY (quote_id) REFERENCES quotes(id) ON DELETE CASCADE,
    FOREIGN KEY (stock_id) REFERENCES stocks(id)
  );
`);

const quoteModel = {
  // Tüm teklifleri cari bilgileriyle listele
  getAll: () => {
    return db.prepare(`
      SELECT q.*, c.name as cari_name 
      FROM quotes q
      LEFT JOIN cariler c ON q.cari_id = c.id
      ORDER BY q.id DESC
    `).all();
  },

  // Teklif detayını ve kalemlerini getir
  getById: (id) => {
    const quote = db.prepare(`
      SELECT q.*, c.name as cari_name 
      FROM quotes q
      LEFT JOIN cariler c ON q.cari_id = c.id
      WHERE q.id = ?
    `).get(id);

    if (!quote) return null;

    const items = db.prepare(`
      SELECT qi.*, s.name as stock_name, s.unit
      FROM quote_items qi
      LEFT JOIN stocks s ON qi.stock_id = s.id
      WHERE qi.quote_id = ?
    `).all(id);

    return { ...quote, items };
  },

  // Yeni Teklif Oluştur
  createQuote: (data) => {
    const insertTx = db.transaction((quoteData) => {
      let total_amount = 0;
      for (const item of quoteData.items) {
        total_amount += (item.quantity * item.unit_price);
      }

      const info = db.prepare(`
        INSERT INTO quotes (cari_id, quote_number, total_amount, issue_date) 
        VALUES (?, ?, ?, ?)
      `).run(
        quoteData.cari_id,
        quoteData.quote_number,
        total_amount,
        quoteData.issue_date || new Date().toISOString()
      );
      
      const quoteId = info.lastInsertRowid;

      for (const item of quoteData.items) {
        const itemTotal = item.quantity * item.unit_price;
        db.prepare(`
          INSERT INTO quote_items (quote_id, stock_id, quantity, unit_price, total_price) 
          VALUES (?, ?, ?, ?, ?)
        `).run(quoteId, item.stock_id, item.quantity, item.unit_price, itemTotal);
      }

      return quoteId;
    });

    return insertTx(data);
  },

  // Teklif durumunu güncelle (Faturalandı olarak işaretlemek için)
  updateStatus: (id, status) => {
    const info = db.prepare('UPDATE quotes SET status = ? WHERE id = ?').run(status, id);
    return info.changes > 0;
  }
};

module.exports = quoteModel;