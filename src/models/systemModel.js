const db = require('../config/db');
const fs = require('fs');
const path = require('path');

// Yedekleme klasörünü ayarla
const BACKUP_DIR = path.join(__dirname, '..', '..', 'backups');
if (!fs.existsSync(BACKUP_DIR)) {
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
}

// Tabloları oluştur
db.exec(`
  CREATE TABLE IF NOT EXISTS system_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    action TEXT NOT NULL,
    details TEXT,
    ip_address TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    message TEXT,
    type TEXT DEFAULT 'info' CHECK(type IN ('info', 'warning', 'success')),
    is_read INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

const systemModel = {
  // --- SİSTEM LOGLARI ---
  logAction: (userId, action, details, ipAddress) => {
    try {
      db.prepare(`
        INSERT INTO system_logs (user_id, action, details, ip_address) 
        VALUES (?, ?, ?, ?)
      `).run(userId || null, action, details, ipAddress || '127.0.0.1');
    } catch (error) {
      console.error('Log kaydedilemedi:', error);
    }
  },

  getLogs: () => {
    return db.prepare('SELECT * FROM system_logs ORDER BY id DESC LIMIT 100').all();
  },

  // --- BİLDİRİMLER ---
  createNotification: (title, message, type = 'info') => {
    try {
      db.prepare(`
        INSERT INTO notifications (title, message, type) 
        VALUES (?, ?, ?)
      `).run(title, message, type);
    } catch (error) {
      console.error('Bildirim kaydedilemedi:', error);
    }
  },

  getNotifications: () => {
    return db.prepare('SELECT * FROM notifications ORDER BY id DESC').all();
  },

  markNotificationRead: (id) => {
    const info = db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ?').run(id);
    return info.changes > 0;
  },

  // --- YEDEKLEME MEKANİZMASI ---
  createBackup: () => {
    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const backupFileName = `backup-${timestamp}.db`;
      const backupPath = path.join(BACKUP_DIR, backupFileName);

      // Tutarlı yedek: WAL modunda dosya kopyalamak yeni yazılanları kaçırabilir, VACUUM INTO bunu önler
      db.prepare('VACUUM INTO ?').run(backupPath);

      // Yedek alındığında sisteme log ve bildirim at
      systemModel.logAction(null, 'YEDEKLEME', `Veritabanı yedeği alındı: ${backupFileName}`, 'Sistem');
      systemModel.createNotification('Yedekleme Başarılı', `${backupFileName} adıyla veritabanı yedeği oluşturuldu.`, 'success');

      return backupFileName;
    } catch (error) {
      console.error('Yedekleme hatası:', error);
      throw new Error('Yedekleme sırasında bir hata oluştu.');
    }
  },

  getBackups: () => {
    try {
      const files = fs.readdirSync(BACKUP_DIR);
      return files.map(file => {
        const filePath = path.join(BACKUP_DIR, file);
        const stats = fs.statSync(filePath);
        return {
          name: file,
          size: (stats.size / 1024).toFixed(2) + ' KB',
          date: stats.mtime
        };
      }).sort((a, b) => b.date - a.date); // En yeniler en üstte
    } catch (error) {
      return [];
    }
  }
};

module.exports = systemModel;