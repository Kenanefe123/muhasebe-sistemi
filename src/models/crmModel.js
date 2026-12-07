// Dosya yolu: src/models/crmModel.js
const db = require('../config/db');

db.exec(`
  CREATE TABLE IF NOT EXISTS crm_leads (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    company_name TEXT NOT NULL,
    contact_name TEXT,
    phone TEXT,
    email TEXT,
    amount REAL DEFAULT 0,
    status TEXT DEFAULT 'new' CHECK(status IN ('new', 'proposal', 'won', 'lost')),
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// Eski tabloya tutar sütunu ekle (mevcut kayıtlar korunur)
if (!db.prepare('PRAGMA table_info(crm_leads)').all().some((c) => c.name === 'amount')) {
  db.exec('ALTER TABLE crm_leads ADD COLUMN amount REAL DEFAULT 0');
}

const run = (sql, ...params) => db.prepare(sql).run(...params).changes > 0;

module.exports = {
  getAll: () => db.prepare('SELECT * FROM crm_leads ORDER BY id DESC').all(),

  create: (d) => {
    const info = db.prepare(`
      INSERT INTO crm_leads (company_name, contact_name, phone, email, amount, status, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(d.company_name, d.contact_name || null, d.phone || null, d.email || null,
           d.amount || 0, d.status || 'new', d.notes || null);
    return db.prepare('SELECT * FROM crm_leads WHERE id = ?').get(info.lastInsertRowid);
  },

  update: (id, d) => run(
    `UPDATE crm_leads SET company_name = ?, contact_name = ?, phone = ?, email = ?, amount = ?, notes = ? WHERE id = ?`,
    d.company_name, d.contact_name || null, d.phone || null, d.email || null, d.amount || 0, d.notes || null, id
  ),

  updateStatus: (id, status) => run('UPDATE crm_leads SET status = ? WHERE id = ?', status, id),

  updateNotes: (id, notes) => run('UPDATE crm_leads SET notes = ? WHERE id = ?', notes, id),

  remove: (id) => run('DELETE FROM crm_leads WHERE id = ?', id)
};