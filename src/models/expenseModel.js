// src/models/expenseModel.js
const db = require('../config/db');

// Tabloyu oluştur
db.exec(`
  CREATE TABLE IF NOT EXISTS expenses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    amount REAL NOT NULL,
    date DATETIME NOT NULL,
    description TEXT,
    payment_method TEXT DEFAULT 'Nakit',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

const expenseModel = {
  // Tüm giderleri listele
  getAll: () => {
    return db.prepare('SELECT * FROM expenses ORDER BY date DESC, id DESC').all();
  },

  // Yeni gider ekle (Kasa/Finans modülüne otomatik gider hareketi olarak yansır)
  create: (data) => {
    const insertTx = db.transaction((expenseData) => {
      // 1. Gideri expenses tablosuna ekle
      const stmt = db.prepare(`
        INSERT INTO expenses (title, category, amount, date, description, payment_method) 
        VALUES (?, ?, ?, ?, ?, ?)
      `);
      
      const info = stmt.run(
        expenseData.title,
        expenseData.category,
        expenseData.amount,
        expenseData.date,
        expenseData.description || null,
        expenseData.payment_method || 'Nakit'
      );

      // 2. Kasa/Finans (transactions) tablosuna Tediye (Gider) olarak ekle
      // cari_id null gönderiyoruz çünkü bu genel bir masraf (kira, fatura vs.)
      db.prepare(`
        INSERT INTO transactions (cari_id, type, amount, payment_method, description, transaction_date) 
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(
        null, // Cari ile ilişkili değil
        'expense', // Gider
        expenseData.amount,
        expenseData.payment_method || 'Nakit',
        `Gider: ${expenseData.title} - ${expenseData.category}`,
        expenseData.date
      );

      return info.lastInsertRowid;
    });

    return insertTx(data);
  },

  // Gider Sil (Kasadaki gider hareketini de geri al)
  delete: (id) => {
    const deleteTx = db.transaction((expenseId) => {
      const expense = db.prepare('SELECT * FROM expenses WHERE id = ?').get(expenseId);
      if (!expense) return false;

      // 1. Gideri sil
      db.prepare('DELETE FROM expenses WHERE id = ?').run(expenseId);

      // 2. Kasa/Finans tablosundan eşleşen gider hareketini sil
      db.prepare(`
        DELETE FROM transactions 
        WHERE type = 'expense' AND amount = ? AND transaction_date = ? AND description LIKE ?
      `).run(expense.amount, expense.date, `Gider: ${expense.title}%`);

      return true;
    });

    return deleteTx(id);
  }
};

module.exports = expenseModel;