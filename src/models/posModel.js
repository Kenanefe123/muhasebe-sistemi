// Dosya yolu: src/models/posModel.js

// src/models/posModel.js
const db = require('../config/db');

// POS Satış ve Kalem Tablolarını Oluştur
db.exec(`
  CREATE TABLE IF NOT EXISTS pos_sales (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    total_amount REAL NOT NULL,
    payment_method TEXT NOT NULL CHECK(payment_method IN ('nakit', 'kredi_karti')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS pos_sale_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sale_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    quantity REAL NOT NULL,
    price REAL NOT NULL,
    FOREIGN KEY (sale_id) REFERENCES pos_sales(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES stocks(id)
  );
`);

const posModel = {
  // Okutulan barkod = stok kodu (aynı ürün birden çok depoda varsa stoğu en yüksek olan satır)
  getProductByBarcode: (barcode) => {
    return db.prepare('SELECT * FROM stocks WHERE code = ? ORDER BY stock_quantity DESC LIMIT 1').get(barcode);
  },

  // Satışı Tamamla (Transaction)
  completeSale: (data) => {
    const checkoutTx = db.transaction((saleData) => {
      let totalAmount = 0;
      
      // 1. Toplam tutarı hesapla
      for (const item of saleData.items) {
        totalAmount += (item.quantity * item.price);
      }

      // 2. Satış kaydını oluştur
      const saleInfo = db.prepare(`
        INSERT INTO pos_sales (user_id, total_amount, payment_method) 
        VALUES (?, ?, ?)
      `).run(null, totalAmount, saleData.payment_method);
      
      const saleId = saleInfo.lastInsertRowid;

      // 3. Satış kalemlerini ekle ve stokları düş
      for (const item of saleData.items) {
        db.prepare(`
          INSERT INTO pos_sale_items (sale_id, product_id, quantity, price) 
          VALUES (?, ?, ?, ?)
        `).run(saleId, item.product_id, item.quantity, item.price);

        // Stok düşüşü
        db.prepare(`
          UPDATE stocks SET stock_quantity = stock_quantity - ? WHERE id = ?
        `).run(item.quantity, item.product_id);
      }

      // 4. Kasa/Finans tablosuna Gelir (Tahsilat) olarak ekle
      db.prepare(`
        INSERT INTO transactions (cari_id, type, amount, payment_method, description, transaction_date) 
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(
        null, 
        'income', 
        totalAmount, 
        saleData.payment_method === 'nakit' ? 'Nakit' : 'Kredi Kartı',
        `Hızlı Satış (POS) - Fiş No: #${saleId}`,
        new Date().toISOString()
      );

      return saleId;
    });

    return checkoutTx(data);
  }
};

module.exports = posModel;