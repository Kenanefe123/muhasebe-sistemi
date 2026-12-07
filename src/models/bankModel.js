// src/models/bankModel.js
const db = require('../config/db');

// Tabloları oluştur
db.exec(`
  CREATE TABLE IF NOT EXISTS bank_accounts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    bank_name TEXT NOT NULL,
    branch TEXT,
    account_no TEXT,
    iban TEXT,
    balance REAL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS bank_transfers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    from_account_id INTEGER,
    to_account_id INTEGER,
    amount REAL NOT NULL,
    description TEXT,
    transaction_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (from_account_id) REFERENCES bank_accounts(id),
    FOREIGN KEY (to_account_id) REFERENCES bank_accounts(id)
  );
`);

const bankModel = {
  // Tüm banka hesaplarını listele
  getAllAccounts: () => {
    return db.prepare('SELECT * FROM bank_accounts ORDER BY id DESC').all();
  },

  // Yeni banka hesabı ekle
  createAccount: (data) => {
    const stmt = db.prepare(`
      INSERT INTO bank_accounts (bank_name, branch, account_no, iban, balance) 
      VALUES (?, ?, ?, ?, ?)
    `);
    const info = stmt.run(
      data.bank_name,
      data.branch || null,
      data.account_no || null,
      data.iban || null,
      data.balance || 0
    );
    return db.prepare('SELECT * FROM bank_accounts WHERE id = ?').get(info.lastInsertRowid);
  },

  // Tüm transfer hareketlerini listele (Hesapların isimleriyle birlikte)
  getAllTransfers: () => {
    return db.prepare(`
      SELECT t.*, 
             f.bank_name as from_bank_name, 
             to_acc.bank_name as to_bank_name
      FROM bank_transfers t
      LEFT JOIN bank_accounts f ON t.from_account_id = f.id
      LEFT JOIN bank_accounts to_acc ON t.to_account_id = to_acc.id
      ORDER BY t.id DESC
    `).all();
  },

  // Bankalar arası transfer yap
  createTransfer: (data) => {
    const transferTx = db.transaction((transferData) => {
      const { from_account_id, to_account_id, amount, description } = transferData;

      // 1. Gönderen hesaptan düş
      if (from_account_id) {
        const fromAcc = db.prepare('SELECT * FROM bank_accounts WHERE id = ?').get(from_account_id);
        if (!fromAcc || fromAcc.balance < amount) {
          throw new Error('Gönderen hesapta yeterli bakiye yok.');
        }
        db.prepare('UPDATE bank_accounts SET balance = balance - ? WHERE id = ?').run(amount, from_account_id);
      }

      // 2. Alıcı hesaba ekle
      if (to_account_id) {
        db.prepare('UPDATE bank_accounts SET balance = balance + ? WHERE id = ?').run(amount, to_account_id);
      }

      // 3. Transfer hareketini kaydet
      const info = db.prepare(`
        INSERT INTO bank_transfers (from_account_id, to_account_id, amount, description) 
        VALUES (?, ?, ?, ?)
      `).run(from_account_id || null, to_account_id || null, amount, description || null);

      return info.lastInsertRowid;
    });

    return transferTx(data);
  }
};

module.exports = bankModel;