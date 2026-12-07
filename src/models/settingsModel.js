// Dosya yolu: src/models/settingsModel.js
const db = require('../config/db');

db.exec(`
  CREATE TABLE IF NOT EXISTS settings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    company_name TEXT DEFAULT '',
    tax_office TEXT,
    tax_number TEXT,
    address TEXT,
    phone TEXT,
    email TEXT,
    package_type TEXT DEFAULT 'baslangic'
  );
`);

// Eksik sütunları ekle (eski db.js'in oluşturduğu companyName/taxNumber şemasından tek seferlik geçiş)
const cols = db.prepare('PRAGMA table_info(settings)').all().map((c) => c.name);
const legacy = cols.includes('companyName') && !cols.includes('company_name');
[['company_name', "TEXT DEFAULT ''"], ['tax_office', 'TEXT'], ['tax_number', 'TEXT'],
 ['address', 'TEXT'], ['phone', 'TEXT'], ['email', 'TEXT'], ['package_type', "TEXT DEFAULT 'baslangic'"]]
  .forEach(([name, def]) => {
    if (!cols.includes(name)) db.exec(`ALTER TABLE settings ADD COLUMN ${name} ${def}`);
  });
if (legacy) {
  db.exec(`UPDATE settings SET company_name = companyName, tax_number = taxNumber, package_type = 'kurumsal' WHERE id = 1`);
}

if (!db.prepare('SELECT 1 FROM settings').get()) {
  db.prepare(`INSERT INTO settings (company_name, tax_office, tax_number, address, phone, email, package_type)
              VALUES ('MuhasebeSaaS A.Ş.', 'Beşiktaş', '1234567890', 'Teknoloji Vadisi No: 1, İstanbul',
                      '0212 123 45 67', 'info@example.com', 'kurumsal')`).run();
}

module.exports = {
  get: () => db.prepare('SELECT * FROM settings WHERE id = 1').get(),

  update: (d) => db.prepare(`
    UPDATE settings
    SET company_name = ?, tax_office = ?, tax_number = ?, address = ?, phone = ?, email = ?, package_type = ?
    WHERE id = 1
  `).run(d.company_name, d.tax_office || null, d.tax_number || null, d.address || null,
         d.phone || null, d.email || null, d.package_type || 'baslangic').changes > 0
};