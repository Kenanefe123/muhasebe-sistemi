// src/models/assetModel.js
const db = require('../config/db');

// Tabloyu oluştur
db.exec(`
  CREATE TABLE IF NOT EXISTS assets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    serial_no TEXT,
    purchase_date DATETIME NOT NULL,
    purchase_price REAL NOT NULL,
    assigned_to_employee_id INTEGER,
    status TEXT DEFAULT 'faal' CHECK(status IN ('faal', 'bakımda', 'hurda')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (assigned_to_employee_id) REFERENCES employees(id) ON DELETE SET NULL
  );
`);

const assetModel = {
  // Tüm demirbaşları, zimmetli personel isimleriyle birlikte listele
  getAll: () => {
    return db.prepare(`
      SELECT a.*, e.full_name as employee_name 
      FROM assets a
      LEFT JOIN employees e ON a.assigned_to_employee_id = e.id
      ORDER BY a.id DESC
    `).all();
  },

  // Yeni demirbaş ekle
  create: (data) => {
    const stmt = db.prepare(`
      INSERT INTO assets (name, serial_no, purchase_date, purchase_price, status) 
      VALUES (?, ?, ?, ?, ?)
    `);
    const info = stmt.run(
      data.name,
      data.serial_no || null,
      data.purchase_date,
      data.purchase_price,
      data.status || 'faal'
    );
    return db.prepare('SELECT * FROM assets WHERE id = ?').get(info.lastInsertRowid);
  },

  // Demirbaşı personele zimmetle (veya zimmeti kaldır)
  assign: (assetId, employeeId) => {
    const stmt = db.prepare('UPDATE assets SET assigned_to_employee_id = ? WHERE id = ?');
    const info = stmt.run(employeeId || null, assetId);
    return info.changes > 0;
  },

  // Demirbaş durumunu güncelle (Faal, Bakımda, Hurda)
  updateStatus: (assetId, status) => {
    const stmt = db.prepare('UPDATE assets SET status = ? WHERE id = ?');
    const info = stmt.run(status, assetId);
    return info.changes > 0;
  }
};

module.exports = assetModel;