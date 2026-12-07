// src/models/waybillModel.js
const db = require('../config/db');

// Tabloları oluştur
db.exec(`
  CREATE TABLE IF NOT EXISTS waybills (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    cari_id INTEGER NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('sale', 'purchase')), -- 'sale' veya 'purchase'
    waybill_number TEXT UNIQUE,
    total_amount REAL NOT NULL,
    status TEXT DEFAULT 'draft', -- 'draft' (bekliyor) veya 'invoiced' (faturalandı)
    issue_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (cari_id) REFERENCES cariler(id)
  );

  CREATE TABLE IF NOT EXISTS waybill_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    waybill_id INTEGER NOT NULL,
    stock_id INTEGER NOT NULL,
    quantity REAL NOT NULL,
    unit_price REAL NOT NULL,
    total_price REAL NOT NULL,
    FOREIGN KEY (waybill_id) REFERENCES waybills(id) ON DELETE CASCADE,
    FOREIGN KEY (stock_id) REFERENCES stocks(id)
  );
`);

const waybillModel = {
  // Tüm irsaliyeleri cari bilgileriyle listele
  getAll: () => {
    return db.prepare(`
      SELECT w.*, c.name as cari_name 
      FROM waybills w
      LEFT JOIN cariler c ON w.cari_id = c.id
      ORDER BY w.id DESC
    `).all();
  },

  // İrsaliye detayını ve kalemlerini getir
  getById: (id) => {
    const waybill = db.prepare(`
      SELECT w.*, c.name as cari_name 
      FROM waybills w
      LEFT JOIN cariler c ON w.cari_id = c.id
      WHERE w.id = ?
    `).get(id);

    if (!waybill) return null;

    const items = db.prepare(`
      SELECT wi.*, s.name as stock_name, s.unit
      FROM waybill_items wi
      LEFT JOIN stocks s ON wi.stock_id = s.id
      WHERE wi.waybill_id = ?
    `).all(id);

    return { ...waybill, items };
  },

  // Yeni İrsaliye Oluştur
  createWaybill: (data) => {
    const insertTx = db.transaction((waybillData) => {
      let total_amount = 0;
      for (const item of waybillData.items) {
        total_amount += (item.quantity * item.unit_price);
      }

      const info = db.prepare(`
        INSERT INTO waybills (cari_id, type, waybill_number, total_amount, issue_date) 
        VALUES (?, ?, ?, ?, ?)
      `).run(
        waybillData.cari_id,
        waybillData.type,
        waybillData.waybill_number,
        total_amount,
        waybillData.issue_date || new Date().toISOString()
      );
      
      const waybillId = info.lastInsertRowid;

      for (const item of waybillData.items) {
        const itemTotal = item.quantity * item.unit_price;
        db.prepare(`
          INSERT INTO waybill_items (waybill_id, stock_id, quantity, unit_price, total_price) 
          VALUES (?, ?, ?, ?, ?)
        `).run(waybillId, item.stock_id, item.quantity, item.unit_price, itemTotal);
      }

      return waybillId;
    });

    return insertTx(data);
  },

  // İrsaliye durumunu güncelle (Faturalandı olarak işaretlemek için)
  updateStatus: (id, status) => {
    const info = db.prepare('UPDATE waybills SET status = ? WHERE id = ?').run(status, id);
    return info.changes > 0;
  }
};

module.exports = waybillModel;