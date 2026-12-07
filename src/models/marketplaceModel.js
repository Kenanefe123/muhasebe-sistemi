// src/models/marketplaceModel.js
const db = require('../config/db');
const invoiceModel = require('./invoiceModel');

// Tabloyu oluştur
db.exec(`
  CREATE TABLE IF NOT EXISTS marketplace_orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    platform_name TEXT NOT NULL, -- Trendyol, Hepsiburada, N11 vb.
    order_code TEXT UNIQUE NOT NULL,
    customer_name TEXT NOT NULL,
    total_amount REAL NOT NULL,
    status TEXT DEFAULT 'yeni' CHECK(status IN ('yeni', 'hazirlaniyor', 'kargolandi', 'iptal', 'faturalandi')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

const marketplaceModel = {
  // Tüm siparişleri listele
  getAll: () => {
    return db.prepare('SELECT * FROM marketplace_orders ORDER BY id DESC').all();
  },

  // Simüle edilmiş API: Pazaryerlerinden yeni siparişler çek
  syncOrders: () => {
    const platforms = ['Trendyol', 'Hepsiburada', 'N11', 'Amazon'];
    const customers = ['Ahmet Yılmaz', 'Ayşe Kaya', 'Mehmet Demir', 'Fatma Çelik', 'Canan Şahin'];
    
    // Rastgele 1-3 arası sipariş oluştur
    const orderCount = Math.floor(Math.random() * 3) + 1;
    const insertStmt = db.prepare(`
      INSERT INTO marketplace_orders (platform_name, order_code, customer_name, total_amount) 
      VALUES (?, ?, ?, ?)
    `);

    let addedCount = 0;
    for (let i = 0; i < orderCount; i++) {
      const platform = platforms[Math.floor(Math.random() * platforms.length)];
      const customer = customers[Math.floor(Math.random() * customers.length)];
      const amount = (Math.random() * 5000 + 100).toFixed(2);
      const orderCode = `ORD-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      
      try {
        insertStmt.run(platform, orderCode, customer, amount);
        addedCount++;
      } catch (e) {
        // Benzersiz kod çakışması olursa atla
      }
    }
    return addedCount;
  },

  // Sipariş durumunu güncelle
  updateStatus: (id, status) => {
    const stmt = db.prepare('UPDATE marketplace_orders SET status = ? WHERE id = ?');
    const info = stmt.run(status, id);
    return info.changes > 0;
  },

  // Siparişi Faturaya Dönüştür (Stoktan düş ve Cari oluştur)
  convertToInvoice: (orderId) => {
    const convertTx = db.transaction((id) => {
      const order = db.prepare('SELECT * FROM marketplace_orders WHERE id = ?').get(id);
      if (!order) throw new Error('Sipariş bulunamadı.');
      if (order.status === 'faturalandi') throw new Error('Bu sipariş zaten faturalandırılmış.');

      // 1. Cari Hesap Bul veya Oluştur
      let cari = db.prepare('SELECT * FROM cariler WHERE name = ?').get(order.customer_name);
      if (!cari) {
        const cariInfo = db.prepare('INSERT INTO cariler (name, type) VALUES (?, ?)').run(order.customer_name, 'customer');
        cari = db.prepare('SELECT * FROM cariler WHERE id = ?').get(cariInfo.lastInsertRowid);
      }

      // 2. Stok Ürünü Bul (Pazaryeri siparişlerinde genelde tek bir kalem varsayımı veya ilk ürünü kullanıyoruz)
      let stock = db.prepare('SELECT * FROM stocks WHERE stock_quantity > 0 LIMIT 1').get();
      if (!stock) {
        // Eğer hiç stok yoksa sanal bir ürün oluştur
        const stockInfo = db.prepare('INSERT INTO stocks (name, code, sale_price, stock_quantity) VALUES (?, ?, ?, ?)').run('Pazaryeri Ürünü', 'PAZ-001', order.total_amount, 0);
        stock = db.prepare('SELECT * FROM stocks WHERE id = ?').get(stockInfo.lastInsertRowid);
      }

      // 3. Fatura Kes (invoiceModel üzerinden)
      const invoiceData = {
        cari_id: cari.id,
        type: 'sale', // Satış faturası
        invoice_number: `PAZ-${order.order_code}`,
        issue_date: new Date().toISOString(),
        items: [
          {
            stock_id: stock.id,
            quantity: 1,
            unit_price: order.total_amount
          }
        ]
      };

      invoiceModel.createInvoice(invoiceData);

      // 4. Sipariş Durumunu Güncelle
      db.prepare('UPDATE marketplace_orders SET status = ? WHERE id = ?').run('faturalandi', id);

      return true;
    });

    return convertTx(orderId);
  }
};

module.exports = marketplaceModel;