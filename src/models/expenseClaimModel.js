// src/models/expenseClaimModel.js
const db = require('../config/db');

// Tabloyu oluştur
db.exec(`
  CREATE TABLE IF NOT EXISTS expense_claims (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    employee_name TEXT NOT NULL,
    category TEXT NOT NULL CHECK(category IN ('ulasim', 'yemek', 'konaklama', 'diger')),
    amount REAL NOT NULL,
    description TEXT,
    status TEXT DEFAULT 'bekliyor' CHECK(status IN ('bekliyor', 'onaylandi', 'reddedildi')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

const expenseClaimModel = {
  // Tüm masraf taleplerini listele
  getAll: () => {
    return db.prepare('SELECT * FROM expense_claims ORDER BY id DESC').all();
  },

  // Yeni masraf talebi ekle
  create: (data) => {
    const stmt = db.prepare(`
      INSERT INTO expense_claims (employee_name, category, amount, description, status) 
      VALUES (?, ?, ?, ?, 'bekliyor')
    `);
    const info = stmt.run(
      data.employee_name,
      data.category,
      data.amount,
      data.description || null
    );
    return db.prepare('SELECT * FROM expense_claims WHERE id = ?').get(info.lastInsertRowid);
  },

  // Talep durumunu güncelle (Onayla / Reddet)
  updateStatus: (id, newStatus) => {
    const updateTx = db.transaction((claimId, status) => {
      const claim = db.prepare('SELECT * FROM expense_claims WHERE id = ?').get(claimId);
      if (!claim) throw new Error('Masraf talebi bulunamadı.');
      if (claim.status !== 'bekliyor') throw new Error('Bu talep zaten sonuçlandırılmış.');

      // 1. Talep durumunu güncelle
      db.prepare('UPDATE expense_claims SET status = ? WHERE id = ?').run(status, claimId);

      // 2. Eğer ONAYLANDI ise Kasa/Finans tablosuna Gider olarak ekle
      if (status === 'onaylandi') {
        const categoryNames = { ulasim: 'Ulaşım', yemek: 'Yemek', konaklama: 'Konaklama', diger: 'Diğer' };
        
        db.prepare(`
          INSERT INTO transactions (cari_id, type, amount, payment_method, description, transaction_date) 
          VALUES (?, ?, ?, ?, ?, ?)
        `).run(
          null, // Cari ile ilişkili değil
          'expense', // Gider
          claim.amount,
          'Nakit', // Varsayılan
          `Personel Masrafı: ${claim.employee_name} - ${categoryNames[claim.category] || claim.category}`,
          new Date().toISOString()
        );
      }
      return true;
    });

    return updateTx(id, newStatus);
  },

  // Özet İstatistikler
  getStats: () => {
    const all = db.prepare('SELECT * FROM expense_claims').all();
    const total = all.length;
    const pending = all.filter(c => c.status === 'bekliyor').length;
    const approved = all.filter(c => c.status === 'onaylandi').length;
    const rejected = all.filter(c => c.status === 'reddedildi').length;
    const totalApprovedAmount = all.filter(c => c.status === 'onaylandi').reduce((sum, c) => sum + c.amount, 0);
    
    return { total, pending, approved, rejected, totalApprovedAmount };
  }
};

module.exports = expenseClaimModel;