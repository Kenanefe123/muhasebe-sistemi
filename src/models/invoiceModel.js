// src/models/invoiceModel.js
const db = require('../config/db');

// Tabloları oluştur
db.exec(`
  CREATE TABLE IF NOT EXISTS invoices (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    cari_id INTEGER NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('sale', 'purchase')),
    invoice_number TEXT UNIQUE,
    total_amount REAL NOT NULL,
    issue_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (cari_id) REFERENCES cariler(id)
  );

  CREATE TABLE IF NOT EXISTS invoice_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    invoice_id INTEGER NOT NULL,
    stock_id INTEGER NOT NULL,
    quantity REAL NOT NULL,
    unit_price REAL NOT NULL,
    total_price REAL NOT NULL,
    FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE,
    FOREIGN KEY (stock_id) REFERENCES stocks(id)
  );
`);

// Eğer cariler tablosunda 'balance' sütunu yoksa otomatik ekle
try {
  db.exec(`ALTER TABLE cariler ADD COLUMN balance REAL DEFAULT 0;`);
} catch (e) {
  // Sütun zaten varsa hata fırlatır, görmezden geliyoruz
}

const invoiceModel = {
  // Tüm faturaları cari bilgileriyle listele
  getAll: () => {
    return db.prepare(`
      SELECT i.*, c.name as cari_name 
      FROM invoices i
      LEFT JOIN cariler c ON i.cari_id = c.id
      ORDER BY i.id DESC
    `).all();
  },

  // Fatura detayını ve kalemlerini getir
  getById: (id) => {
    const invoice = db.prepare(`
      SELECT i.*, c.name as cari_name 
      FROM invoices i
      LEFT JOIN cariler c ON i.cari_id = c.id
      WHERE i.id = ?
    `).get(id);

    if (!invoice) return null;

    const items = db.prepare(`
      SELECT ii.*, s.name as stock_name, s.unit
      FROM invoice_items ii
      LEFT JOIN stocks s ON ii.stock_id = s.id
      WHERE ii.invoice_id = ?
    `).all(id);

    return { ...invoice, items };
  },

  // Yeni Fatura Kes
  createInvoice: (data) => {
    const insertInvoiceTx = db.transaction((invoiceData) => {
      let total_amount = 0;
      for (const item of invoiceData.items) {
        total_amount += (item.quantity * item.unit_price);
      }

      const info = db.prepare(`
        INSERT INTO invoices (cari_id, type, invoice_number, total_amount, issue_date) 
        VALUES (?, ?, ?, ?, ?)
      `).run(
        invoiceData.cari_id,
        invoiceData.type,
        invoiceData.invoice_number,
        total_amount,
        invoiceData.issue_date || new Date().toISOString()
      );
      
      const invoiceId = info.lastInsertRowid;

      for (const item of invoiceData.items) {
        const itemTotal = item.quantity * item.unit_price;
        db.prepare(`
          INSERT INTO invoice_items (invoice_id, stock_id, quantity, unit_price, total_price) 
          VALUES (?, ?, ?, ?, ?)
        `).run(invoiceId, item.stock_id, item.quantity, item.unit_price, itemTotal);

        const stockChange = invoiceData.type === 'sale' ? -item.quantity : item.quantity;
        db.prepare(`UPDATE stocks SET stock_quantity = stock_quantity + ? WHERE id = ?`)
          .run(stockChange, item.stock_id);
      }

      const balanceChange = invoiceData.type === 'sale' ? total_amount : -total_amount;
      db.prepare(`UPDATE cariler SET balance = balance + ? WHERE id = ?`)
        .run(balanceChange, invoiceData.cari_id);

      return invoiceId;
    });

    const newInvoiceId = insertInvoiceTx(data);
    return invoiceModel.getById(newInvoiceId);
  },

  // Fatura Sil (Stokları ve Bakiyeyi Geri İade Et)
  delete: (id) => {
    const deleteTx = db.transaction((invoiceId) => {
      const invoice = db.prepare('SELECT * FROM invoices WHERE id = ?').get(invoiceId);
      if (!invoice) return false;

      const items = db.prepare('SELECT * FROM invoice_items WHERE invoice_id = ?').all(invoiceId);

      // 1. Stokları geri iade et
      for (const item of items) {
        const stockChange = invoice.type === 'sale' ? item.quantity : -item.quantity;
        db.prepare('UPDATE stocks SET stock_quantity = stock_quantity + ? WHERE id = ?')
          .run(stockChange, item.stock_id);
      }

      // 2. Cari bakiyesini geri iade et
      const balanceChange = invoice.type === 'sale' ? -invoice.total_amount : invoice.total_amount;
      db.prepare('UPDATE cariler SET balance = balance + ? WHERE id = ?')
        .run(balanceChange, invoice.cari_id);

      // 3. Faturayı ve kalemlerini sil
      db.prepare('DELETE FROM invoice_items WHERE invoice_id = ?').run(invoiceId);
      db.prepare('DELETE FROM invoices WHERE id = ?').run(invoiceId);

      return true;
    });

    return deleteTx(id);
  }
};

module.exports = invoiceModel;