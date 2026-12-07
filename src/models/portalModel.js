const db = require('../config/db');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

// Tabloları oluştur
db.exec(`
  CREATE TABLE IF NOT EXISTS client_portals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_id INTEGER NOT NULL,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    token TEXT,
    status TEXT DEFAULT 'aktif' CHECK(status IN ('aktif', 'pasif')),
    FOREIGN KEY (customer_id) REFERENCES cariler(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS portal_approvals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    client_id INTEGER NOT NULL,
    document_type TEXT NOT NULL CHECK(document_type IN ('teklif', 'fatura')),
    document_id INTEGER NOT NULL,
    approval_status TEXT DEFAULT 'bekliyor' CHECK(approval_status IN ('bekliyor', 'onaylandi', 'reddedildi')),
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (client_id) REFERENCES cariler(id) ON DELETE CASCADE
  );
`);

// Portal girişi simülasyondur (şifre sorulmaz); hesaplara rastgele, kullanılamaz bir şifre hash'i atanır.
// Portal hesabı olmayan her cari için hesap oluşturur (sunucuyu yeniden başlatmaya gerek kalmaz).
const ensurePortals = () => {
  const insert = db.prepare('INSERT OR IGNORE INTO client_portals (customer_id, username, password_hash) VALUES (?, ?, ?)');
  db.prepare('SELECT id, name FROM cariler WHERE id NOT IN (SELECT customer_id FROM client_portals)').all().forEach((c) => {
    const base = c.name.toLowerCase().replace(/[^a-z0-9]/g, '') || 'musteri';
    insert.run(c.id, base + c.id, bcrypt.hashSync(crypto.randomBytes(8).toString('hex'), 10));
  });
};
ensurePortals();

const portalModel = {
  // Tüm portal hesaplarını listele
  getAllPortals: () => {
    ensurePortals();
    return db.prepare(`
      SELECT p.*, c.name as customer_name 
      FROM client_portals p
      JOIN cariler c ON p.customer_id = c.id
      WHERE p.status = 'aktif'
    `).all();
  },

  // Müşterinin bekleyen tekliflerini portal_approvals tablosuna ekle (Senkronizasyon)
  syncPendingQuotes: (customerId) => {
    // Müşterinin 'draft' (onay bekleyen) tekliflerini bul
    const quotes = db.prepare(`
      SELECT id FROM quotes 
      WHERE cari_id = ? AND status = 'draft'
    `).all(customerId);

    const insert = db.prepare(`
      INSERT INTO portal_approvals (client_id, document_type, document_id, approval_status) 
      VALUES (?, 'teklif', ?, 'bekliyor')
    `);

    const checkExists = db.prepare(`
      SELECT id FROM portal_approvals 
      WHERE client_id = ? AND document_type = 'teklif' AND document_id = ?
    `);

    quotes.forEach(q => {
      const exists = checkExists.get(customerId, q.id);
      if (!exists) {
        insert.run(customerId, q.id);
      }
    });
  },

  // Müşterinin bekleyen onaylarını getir
  getPendingApprovals: (customerId) => {
    return db.prepare(`
      SELECT pa.*, 
             q.quote_number, q.total_amount as total_amount,
             c.name as customer_name
      FROM portal_approvals pa
      LEFT JOIN quotes q ON pa.document_id = q.id AND pa.document_type = 'teklif'
      LEFT JOIN cariler c ON pa.client_id = c.id
      WHERE pa.client_id = ? AND pa.approval_status = 'bekliyor'
      ORDER BY pa.id DESC
    `).all(customerId);
  },

  // Onay durumunu güncelle
  updateApproval: (id, status) => {
    const stmt = db.prepare('UPDATE portal_approvals SET approval_status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?');
    const info = stmt.run(status, id);
    return info.changes > 0;
  }
};

module.exports = portalModel;