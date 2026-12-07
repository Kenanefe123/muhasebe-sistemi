// Depo ve e-fatura SAYFALARI için okuma sorguları.
// Tablolar warehouseModel ve eInvoiceModel'de tanımlıdır (tek kaynak); burada tablo oluşturulmaz.
const db = require('../config/db');
require('./warehouseModel');
require('./eInvoiceModel');

module.exports = {
  getAllWarehouses: () => db.prepare('SELECT * FROM warehouses ORDER BY id ASC').all(),

  getRecentTransfers: () => db.prepare(`
    SELECT st.*, s.name AS product_name, w1.name AS from_name, w2.name AS to_name
    FROM stock_transfers st
    JOIN stocks s ON st.product_id = s.id
    JOIN warehouses w1 ON st.source_warehouse_id = w1.id
    JOIN warehouses w2 ON st.target_warehouse_id = w2.id
    ORDER BY st.id DESC LIMIT 10
  `).all(),

  // Henüz e-faturaya dönüştürülmemiş faturalar
  getPendingInvoices: () => db.prepare(`
    SELECT i.*, c.name AS cari_name
    FROM invoices i
    LEFT JOIN cariler c ON i.cari_id = c.id
    WHERE i.id NOT IN (SELECT invoice_id FROM e_invoices)
    ORDER BY i.id DESC
  `).all(),

  getEInvoices: () => db.prepare(`
    SELECT e.*, i.invoice_number, i.total_amount, c.name AS cari_name
    FROM e_invoices e
    JOIN invoices i ON e.invoice_id = i.id
    LEFT JOIN cariler c ON i.cari_id = c.id
    ORDER BY e.id DESC
  `).all()
};