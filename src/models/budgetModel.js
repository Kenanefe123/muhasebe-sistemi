// src/models/budgetModel.js
const db = require('../config/db');

// Tabloyu oluştur
db.exec(`
  CREATE TABLE IF NOT EXISTS budgets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    category TEXT NOT NULL,
    period TEXT NOT NULL CHECK(period IN ('aylik', 'yillik')),
    target_amount REAL NOT NULL,
    start_date DATETIME NOT NULL,
    end_date DATETIME NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

const budgetModel = {
  // Tüm bütçeleri listele ve gerçekleşen harcamayı dinamik hesapla
  getAll: () => {
    const budgets = db.prepare('SELECT * FROM budgets ORDER BY id DESC').all();
    
    return budgets.map(b => {
      let actualAmount = 0;
      
      // Bütçe kategorisine ve tarih aralığına göre expenses (Giderler) tablosundan harcamaları topla
      const expenseSum = db.prepare(`
        SELECT SUM(amount) as total 
        FROM expenses 
        WHERE category = ? AND date >= ? AND date <= ?
      `).get(b.category, b.start_date, b.end_date);
      
      actualAmount = expenseSum.total || 0;

      // Sapma (Deviation) yüzdesi hesapla
      // Formül: (Gerçekleşen - Hedef) / Hedef * 100
      let deviation = 0;
      if (b.target_amount > 0) {
        deviation = ((actualAmount - b.target_amount) / b.target_amount) * 100;
      }

      return {
        ...b,
        actual_amount: actualAmount,
        deviation: deviation
      };
    });
  },

  // Yeni bütçe hedefi oluştur
  create: (data) => {
    const stmt = db.prepare(`
      INSERT INTO budgets (category, period, target_amount, start_date, end_date) 
      VALUES (?, ?, ?, ?, ?)
    `);
    const info = stmt.run(data.category, data.period, data.target_amount, data.start_date, data.end_date);
    return db.prepare('SELECT * FROM budgets WHERE id = ?').get(info.lastInsertRowid);
  }
};

module.exports = budgetModel;