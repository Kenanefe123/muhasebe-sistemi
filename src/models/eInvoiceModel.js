const db = require('../config/db');
const crypto = require('crypto'); // GİB UUID üretimi için

// Tabloyu oluştur
db.exec(`
  CREATE TABLE IF NOT EXISTS e_invoices (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    invoice_id INTEGER NOT NULL,
    gib_uuid TEXT UNIQUE NOT NULL,
    profile TEXT DEFAULT 'TICARI_FATURA' CHECK(profile IN ('TICARI_FATURA', 'TEMEL_FATURA')),
    status TEXT DEFAULT 'taslak' CHECK(status IN ('taslak', 'gib_gonderildi', 'onaylandi', 'reddedildi')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE
  );
`);

// Eski sürümde 'e_invoices' tablosu profile sütunu olmadan oluşturulmuş olabilir
if (!db.prepare('PRAGMA table_info(e_invoices)').all().some((c) => c.name === 'profile')) {
  db.exec("ALTER TABLE e_invoices ADD COLUMN profile TEXT DEFAULT 'TICARI_FATURA'");
}

// Bir fatura yalnızca bir kez e-faturaya dönüştürülebilir (mükerrer kayıt varsa indeks atlanır)
try {
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_e_invoices_invoice ON e_invoices(invoice_id)');
} catch (e) {
  console.error('e_invoices benzersiz indeksi oluşturulamadı (mükerrer kayıt var):', e.message);
}

const eInvoiceModel = {
  // Tüm e-faturaları, normal fatura bilgileriyle birleştirerek listele
  getAll: () => {
    return db.prepare(`
      SELECT e.*, i.invoice_number, i.total_amount, i.type as invoice_type, c.name as cari_name
      FROM e_invoices e
      JOIN invoices i ON e.invoice_id = i.id
      LEFT JOIN cariler c ON i.cari_id = c.id
      ORDER BY e.id DESC
    `).all();
  },

  // Henüz e-faturaya dönüştürülmemiş normal faturaları getir (Modal için)
  getPendingInvoices: () => {
    return db.prepare(`
      SELECT i.*, c.name as cari_name
      FROM invoices i
      LEFT JOIN cariler c ON i.cari_id = c.id
      WHERE i.id NOT IN (SELECT invoice_id FROM e_invoices)
      ORDER BY i.id DESC
    `).all();
  },

  // Yeni e-fatura oluştur (GİB'e gönderim SİMÜLASYONU)
  create: (data) => {
    const uuid = crypto.randomUUID(); // Gerçek GİB UUID formatında rastgele bir ID üretir
    
    const stmt = db.prepare(`
      INSERT INTO e_invoices (invoice_id, gib_uuid, profile, status) 
      VALUES (?, ?, ?, 'gib_gonderildi')
    `);
    const info = stmt.run(data.invoice_id, uuid, data.profile || 'TICARI_FATURA');
    return db.prepare('SELECT * FROM e_invoices WHERE id = ?').get(info.lastInsertRowid);
  },

  // GİB durumunu simüle et (Bazen onaylar, bazen reddeder)
  checkStatus: (id) => {
    const eInv = db.prepare('SELECT * FROM e_invoices WHERE id = ?').get(id);
    if (!eInv) return null;

    // Simülasyon: %90 onayla, %10 reddet
    const randomStatus = Math.random() > 0.1 ? 'onaylandi' : 'reddedildi';
    
    db.prepare('UPDATE e_invoices SET status = ? WHERE id = ?').run(randomStatus, id);
    return randomStatus;
  }
};

module.exports = eInvoiceModel;