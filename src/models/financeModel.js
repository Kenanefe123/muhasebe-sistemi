// src/models/financeModel.js
const db = require('../config/db');

// Tabloyu oluştur
db.exec(`
  CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    cari_id INTEGER,
    type TEXT NOT NULL CHECK(type IN ('income', 'expense')),
    amount REAL NOT NULL,
    payment_method TEXT DEFAULT 'Nakit',
    description TEXT,
    transaction_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (cari_id) REFERENCES cariler(id)
  );
`);

const financeModel = {
  // Tüm işlemleri cari bilgileriyle listele
  getAll: () => {
    return db.prepare(`
      SELECT t.*, c.name as cari_name 
      FROM transactions t
      LEFT JOIN cariler c ON t.cari_id = c.id
      ORDER BY t.id DESC
    `).all();
  },

  // Kasa hareketi ekle ve cari bakiyesini güncelle (Transaction)
  createTransaction: (data) => {
    const insertTx = db.transaction((txData) => {
      // 1. Kasa hareketini ekle
      const stmt = db.prepare(`
        INSERT INTO transactions (cari_id, type, amount, payment_method, description, transaction_date) 
        VALUES (?, ?, ?, ?, ?, ?)
      `);
      
      const info = stmt.run(
        txData.cari_id || null,
        txData.type,
        txData.amount,
        txData.payment_method || 'Nakit',
        txData.description || null,
        txData.transaction_date || new Date().toISOString()
      );

      // 2. Eğer cari seçilmişse bakiyeyi güncelle
      if (txData.cari_id) {
        // Gelir (Tahsilat) ise müşterinin borcu azalır (-)
        // Gider (Tediye) ise borcumuz azalır veya müşteri bize borçlanır (+)
        const balanceChange = txData.type === 'income' ? -txData.amount : txData.amount;
        
        db.prepare(`UPDATE cariler SET balance = balance + ? WHERE id = ?`)
          .run(balanceChange, txData.cari_id);
      }

      return info.lastInsertRowid;
    });

    return insertTx(data);
  },

  // İşlem sil (Stok ve Cari bakiye etkisini geri al)
  delete: (id) => {
    const deleteTx = db.transaction((txId) => {
      const tx = db.prepare('SELECT * FROM transactions WHERE id = ?').get(txId);
      if (!tx) return false;

      // Eğer cariye bağlıysa, silerken bakiyeyi geri iade et
      if (tx.cari_id) {
        const reverseBalance = tx.type === 'income' ? tx.amount : -tx.amount;
        db.prepare(`UPDATE cariler SET balance = balance + ? WHERE id = ?`)
          .run(reverseBalance, tx.cari_id);
      }

      db.prepare('DELETE FROM transactions WHERE id = ?').run(txId);
      return true;
    });

    return deleteTx(id);
  }
};

module.exports = financeModel;