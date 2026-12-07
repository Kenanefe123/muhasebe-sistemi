// src/models/userModel.js
const db = require('../config/db');
const bcrypt = require('bcryptjs');

// Tabloyu oluştur
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT DEFAULT 'satis' CHECK(role IN ('yonetici', 'muhasebeci', 'depo_sorumlusu', 'satis')),
    status TEXT DEFAULT 'aktif' CHECK(status IN ('aktif', 'pasif')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// İlk kurulumda varsayılan bir "Yönetici" hesabı oluştur (admin / 123456)
const checkUsers = db.prepare('SELECT COUNT(*) as count FROM users').get();
if (checkUsers.count === 0) {
  const hash = bcrypt.hashSync('123456', 10);
  db.prepare('INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)').run('admin', hash, 'yonetici');
  console.log('✅ Varsayılan yönetici hesabı oluşturuldu. (Kullanıcı: admin, Şifre: 123456)');
}

const userModel = {
  // Tüm kullanıcıları listele
  getAll: () => {
    return db.prepare('SELECT id, username, role, status, created_at FROM users ORDER BY id DESC').all();
  },

  // Kullanıcı adına göre bul (Login için)
  getByUsername: (username) => {
    return db.prepare('SELECT * FROM users WHERE username = ?').get(username);
  },

  // Yeni kullanıcı ekle
  create: (data) => {
    const hash = bcrypt.hashSync(data.password, 10);
    const stmt = db.prepare(`
      INSERT INTO users (username, password_hash, role, status) 
      VALUES (?, ?, ?, 'aktif')
    `);
    const info = stmt.run(data.username, hash, data.role);
    return info.lastInsertRowid;
  },

  // Kullanıcı durumunu güncelle (Aktif/Pasif)
  updateStatus: (id, status) => {
    const info = db.prepare('UPDATE users SET status = ? WHERE id = ?').run(status, id);
    return info.changes > 0;
  }
};

module.exports = userModel;