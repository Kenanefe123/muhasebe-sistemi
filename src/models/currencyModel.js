// src/models/currencyModel.js
const db = require('../config/db');

// 1. Döviz Kurları Tablosunu Oluştur
db.exec(`
  CREATE TABLE IF NOT EXISTS exchange_rates (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    currency_code TEXT NOT NULL, -- USD, EUR, GBP vb.
    buying_rate REAL NOT NULL,
    selling_rate REAL NOT NULL,
    rate_date DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// Varsayılan Kurları Ekle (Eğer tablo boşsa)
const checkRates = db.prepare('SELECT COUNT(*) as count FROM exchange_rates').get();
if (checkRates.count === 0) {
  const insert = db.prepare('INSERT INTO exchange_rates (currency_code, buying_rate, selling_rate) VALUES (?, ?, ?)');
  insert.run('USD', 34.20, 34.35);
  insert.run('EUR', 37.15, 37.30);
  insert.run('GBP', 43.80, 44.00);
}

// 2. Güvenli Migration: Faturalar ve Kasa tablolarına döviz sütunları ekle
try {
  // Invoices tablosuna ekle
  const invoiceInfo = db.prepare("PRAGMA table_info(invoices)").all();
  if (!invoiceInfo.some(c => c.name === 'currency')) {
    db.exec(`ALTER TABLE invoices ADD COLUMN currency TEXT DEFAULT 'TRY';`);
    db.exec(`ALTER TABLE invoices ADD COLUMN exchange_rate REAL DEFAULT 1;`);
    console.log("✅ Invoices tablosuna döviz sütunları eklendi.");
  }

  // Transactions (Kasa) tablosuna ekle
  const txInfo = db.prepare("PRAGMA table_info(transactions)").all();
  if (!txInfo.some(c => c.name === 'currency')) {
    db.exec(`ALTER TABLE transactions ADD COLUMN currency TEXT DEFAULT 'TRY';`);
    db.exec(`ALTER TABLE transactions ADD COLUMN exchange_rate REAL DEFAULT 1;`);
    console.log("✅ Transactions tablosuna döviz sütunları eklendi.");
  }
} catch (e) {
  console.log("Migration atlandı veya zaten yapılmış:", e.message);
}

const currencyModel = {
  // Tüm kurları listele (En güncel tarihe göre)
  getAllRates: () => {
    return db.prepare('SELECT * FROM exchange_rates ORDER BY rate_date DESC, id DESC').all();
  },

  // Yeni kur ekle (TCMB'den veya API'den geldiğinde)
  addRate: (code, buying, selling) => {
    const stmt = db.prepare('INSERT INTO exchange_rates (currency_code, buying_rate, selling_rate) VALUES (?, ?, ?)');
    return stmt.run(code, buying, selling);
  },

  // Son kurları getir (Hesaplamalar için)
  getLatestRates: () => {
    // Her para birimi için en son eklenen kuru al
    return db.prepare(`
      SELECT er1.* 
      FROM exchange_rates er1
      INNER JOIN (
        SELECT currency_code, MAX(id) as max_id 
        FROM exchange_rates 
        GROUP BY currency_code
      ) er2 ON er1.id = er2.max_id
    `).all();
  },

  // Döviz tutarını TL'ye çevir
  convertToTRY: (amount, currencyCode) => {
    if (currencyCode === 'TRY' || !currencyCode) return amount;
    
    const rate = db.prepare(`
      SELECT selling_rate 
      FROM exchange_rates 
      WHERE currency_code = ? 
      ORDER BY id DESC LIMIT 1
    `).get(currencyCode);
    
    if (!rate) return amount; // Kur bulunamazsa aynen döndür
    return amount * rate.selling_rate;
  }
};

module.exports = currencyModel;