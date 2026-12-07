// Dosya yolu: src/models/warehouseModel.js
const db = require('../config/db');
require('./stockModel'); // stocks tablosu bu dosyadan önce oluşmalı

db.exec(`
  CREATE TABLE IF NOT EXISTS warehouses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    location TEXT,
    description TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS stock_transfers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER NOT NULL,
    source_warehouse_id INTEGER NOT NULL,
    target_warehouse_id INTEGER NOT NULL,
    quantity REAL NOT NULL,
    transfer_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES stocks(id),
    FOREIGN KEY (source_warehouse_id) REFERENCES warehouses(id),
    FOREIGN KEY (target_warehouse_id) REFERENCES warehouses(id)
  );
`);
if (!db.prepare('PRAGMA table_info(warehouses)').all().some((c) => c.name === 'description')) {
  db.exec('ALTER TABLE warehouses ADD COLUMN description TEXT');
}
if (!db.prepare('SELECT 1 FROM warehouses').get()) {
  db.prepare('INSERT INTO warehouses (name, location) VALUES (?, ?)').run('Merkez Depo', 'Ana Şube');
}

// Tabloyu yeni şemayla yeniden kurar (SQLite'ın resmi yöntemi).
// foreign_keys KAPALI olmalı: açıkken RENAME, başka tablolardaki REFERENCES stocks(...) tanımlarını
// "stocks_old"a çevirip bozuyordu (fatura/transfer kaydı "no such table: stocks_old" hatası veriyordu).
function rebuildTable(table, createSql, selectCols = '*') {
  const extras = db.prepare(
    `SELECT sql FROM sqlite_master WHERE tbl_name = ? AND type IN ('index', 'trigger') AND sql IS NOT NULL`
  ).all(table);

  db.pragma('foreign_keys = OFF');
  try {
    db.transaction(() => {
      db.exec(createSql.trim().replace(/^CREATE TABLE\s+(IF NOT EXISTS\s+)?["`]?\w+["`]?/i, `CREATE TABLE ${table}_new`));
      db.exec(`INSERT INTO ${table}_new SELECT ${selectCols} FROM ${table}`);
      db.exec(`DROP TABLE ${table}`);
      db.exec(`ALTER TABLE ${table}_new RENAME TO ${table}`);
      extras.forEach((e) => db.exec(e.sql));
    })();
  } finally {
    db.pragma('foreign_keys = ON');
  }
}

try {
  // 1. stocks'a warehouse_id ekle ve code UNIQUE kısıtını kaldır (aynı ürün farklı depolarda olabilir)
  if (!db.prepare('PRAGMA table_info(stocks)').all().some((c) => c.name === 'warehouse_id')) {
    rebuildTable('stocks', `
      CREATE TABLE stocks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        code TEXT,
        unit TEXT DEFAULT 'Adet',
        purchase_price REAL DEFAULT 0,
        sale_price REAL NOT NULL,
        stock_quantity REAL DEFAULT 0,
        vat_rate INTEGER DEFAULT 20,
        warehouse_id INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (warehouse_id) REFERENCES warehouses(id)
      )`,
      'id, name, code, unit, purchase_price, sale_price, stock_quantity, vat_rate, 1, created_at');
  }

  // 2. Eski göçün bozduğu "stocks_old" referanslarını onar (zaten sağlamsa hiçbir şey yapmaz)
  db.prepare(`SELECT name, sql FROM sqlite_master WHERE type = 'table' AND name != 'stocks_old' AND sql LIKE '%stocks_old%'`)
    .all()
    .forEach((t) => rebuildTable(t.name, t.sql.replace(/"?stocks_old"?/g, 'stocks')));

  // 3. Deposuz ürünler (stockModel.create warehouse_id yazmaz) ilk depoya atanır
  db.exec(`
    UPDATE stocks SET warehouse_id = (SELECT MIN(id) FROM warehouses) WHERE warehouse_id IS NULL;
    CREATE TRIGGER IF NOT EXISTS stocks_default_warehouse AFTER INSERT ON stocks WHEN NEW.warehouse_id IS NULL
    BEGIN
      UPDATE stocks SET warehouse_id = (SELECT MIN(id) FROM warehouses) WHERE id = NEW.id;
    END;
  `);
} catch (e) {
  console.error('Depo göçü başarısız:', e.message);
}

const warehouseModel = {
  // Tüm depoları listele (Toplam ürün ve değerleriyle)
  getAll: () => db.prepare(`
    SELECT w.*, COUNT(s.id) as total_items, SUM(s.stock_quantity * s.sale_price) as total_value
    FROM warehouses w
    LEFT JOIN stocks s ON w.id = s.warehouse_id
    GROUP BY w.id
    ORDER BY w.id ASC
  `).all(),

  create: (data) => {
    const info = db.prepare('INSERT INTO warehouses (name, location, description) VALUES (?, ?, ?)')
      .run(data.name, data.location || null, data.description || null);
    return db.prepare('SELECT * FROM warehouses WHERE id = ?').get(info.lastInsertRowid);
  },

  getProductsByWarehouse: (warehouseId) =>
    db.prepare('SELECT * FROM stocks WHERE warehouse_id = ? ORDER BY name ASC').all(warehouseId),

  // Depolar arası transfer (transaction)
  transfer: (data) => {
    const transferTx = db.transaction(({ product_id, source_warehouse_id, target_warehouse_id, quantity }) => {
      if (source_warehouse_id === target_warehouse_id) throw new Error('Kaynak ve hedef depo aynı olamaz.');

      const source = db.prepare('SELECT * FROM stocks WHERE id = ? AND warehouse_id = ?').get(product_id, source_warehouse_id);
      if (!source) throw new Error('Kaynak depoda bu ürün bulunamadı.');
      if (source.stock_quantity < quantity) throw new Error(`Yetersiz stok. Kaynak depoda sadece ${source.stock_quantity} adet var.`);

      db.prepare('UPDATE stocks SET stock_quantity = stock_quantity - ? WHERE id = ?').run(quantity, product_id);

      // Hedef depoda aynı kodlu ürün varsa artır, yoksa yeni kayıt aç
      const target = source.code
        ? db.prepare('SELECT id FROM stocks WHERE code = ? AND warehouse_id = ?').get(source.code, target_warehouse_id)
        : null;
      if (target) {
        db.prepare('UPDATE stocks SET stock_quantity = stock_quantity + ? WHERE id = ?').run(quantity, target.id);
      } else {
        db.prepare(`
          INSERT INTO stocks (name, code, unit, purchase_price, sale_price, stock_quantity, vat_rate, warehouse_id)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `).run(source.name, source.code, source.unit, source.purchase_price, source.sale_price, quantity, source.vat_rate, target_warehouse_id);
      }

      db.prepare('INSERT INTO stock_transfers (product_id, source_warehouse_id, target_warehouse_id, quantity) VALUES (?, ?, ?, ?)')
        .run(product_id, source_warehouse_id, target_warehouse_id, quantity);
      return true;
    });

    return transferTx(data);
  },

  getRecentTransfers: () => db.prepare(`
    SELECT st.*, s.name as product_name, w1.name as source_name, w2.name as target_name
    FROM stock_transfers st
    JOIN stocks s ON st.product_id = s.id
    JOIN warehouses w1 ON st.source_warehouse_id = w1.id
    JOIN warehouses w2 ON st.target_warehouse_id = w2.id
    ORDER BY st.id DESC LIMIT 10
  `).all()
};

module.exports = warehouseModel;