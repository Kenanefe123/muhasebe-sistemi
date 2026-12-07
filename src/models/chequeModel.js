// src/models/chequeModel.js
const db = require('../config/db');

// Tabloyu oluştur
db.exec(`
  CREATE TABLE IF NOT EXISTS cheques (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    cari_id INTEGER,
    type TEXT NOT NULL CHECK(type IN ('customer', 'own')), -- customer: Müşteri Çeki, own: Kendi Çekimiz
    portfolio_status TEXT DEFAULT 'portfolio' CHECK(portfolio_status IN ('portfolio', 'collected', 'endorsed', 'paid')),
    amount REAL NOT NULL,
    due_date DATETIME NOT NULL,
    description TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (cari_id) REFERENCES cariler(id)
  );
`);

const chequeModel = {
  // Tüm çek/senetleri cari bilgileriyle listele
  getAll: () => {
    return db.prepare(`
      SELECT ch.*, c.name as cari_name 
      FROM cheques ch
      LEFT JOIN cariler c ON ch.cari_id = c.id
      ORDER BY ch.due_date ASC
    `).all();
  },

  // Yeni çek/senet ekle
  create: (data) => {
    const stmt = db.prepare(`
      INSERT INTO cheques (cari_id, type, portfolio_status, amount, due_date, description) 
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    
    const info = stmt.run(
      data.cari_id || null,
      data.type,
      'portfolio', // Varsayılan olarak portföye eklenir
      data.amount,
      data.due_date,
      data.description || null
    );
    
    return db.prepare('SELECT * FROM cheques WHERE id = ?').get(info.lastInsertRowid);
  },

  // Çek durumunu güncelle (Tahsil etme, ciro etme vb.)
  updateStatus: (id, newStatus) => {
    const updateTx = db.transaction((chequeId, status) => {
      const cheque = db.prepare('SELECT * FROM cheques WHERE id = ?').get(chequeId);
      if (!cheque) throw new Error('Çek bulunamadı.');
      if (cheque.portfolio_status === status) return true; // Zaten bu durumdaysa işlem yapma

      // 1. Çekin durumunu güncelle
      db.prepare('UPDATE cheques SET portfolio_status = ? WHERE id = ?').run(status, chequeId);

      // 2. Eğer "Tahsil Edildi" veya "Ödendi" olarak işaretlendiyse Kasa/Finans modülüne işle
      if (status === 'collected' || status === 'paid') {
        const isIncome = status === 'collected'; // Müşteri çeki tahsili = Gelir, Kendi çekimiz ödendi = Gider
        const txType = isIncome ? 'income' : 'expense';
        const description = `Çek/Senet ${isIncome ? 'Tahsilatı' : 'Ödemesi'} (Vade: ${new Date(cheque.due_date).toLocaleDateString('tr-TR')})`;

        db.prepare(`
          INSERT INTO transactions (cari_id, type, amount, payment_method, description, transaction_date) 
          VALUES (?, ?, ?, ?, ?, ?)
        `).run(
          cheque.cari_id,
          txType,
          cheque.amount,
          'Çek/Senet',
          description,
          new Date().toISOString()
        );
      }
      return true;
    });

    return updateTx(id, newStatus);
  }
};

module.exports = chequeModel;