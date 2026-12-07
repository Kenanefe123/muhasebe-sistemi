// src/models/integrationModel.js
const db = require('../config/db');
const crypto = require('crypto');

// Tabloları oluştur
db.exec(`
  CREATE TABLE IF NOT EXISTS api_keys (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    api_key TEXT UNIQUE NOT NULL,
    permissions TEXT DEFAULT 'read',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS webhooks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_type TEXT NOT NULL,
    target_url TEXT NOT NULL,
    is_active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

const integrationModel = {
  // --- API ANAHTARLARI ---
  getAllKeys: () => {
    return db.prepare('SELECT * FROM api_keys ORDER BY id DESC').all();
  },

  createKey: (name, permissions) => {
    // 32 byte uzunluğunda güvenli rastgele anahtar üret
    const newKey = 'sk_live_' + crypto.randomBytes(24).toString('hex');
    const stmt = db.prepare('INSERT INTO api_keys (name, api_key, permissions) VALUES (?, ?, ?)');
    const info = stmt.run(name, newKey, permissions);
    return db.prepare('SELECT * FROM api_keys WHERE id = ?').get(info.lastInsertRowid);
  },

  deleteKey: (id) => {
    const info = db.prepare('DELETE FROM api_keys WHERE id = ?').run(id);
    return info.changes > 0;
  },

  validateKey: (apiKey) => {
    return db.prepare('SELECT * FROM api_keys WHERE api_key = ?').get(apiKey);
  },

  // --- WEBHOOKLAR ---
  getAllWebhooks: () => {
    return db.prepare('SELECT * FROM webhooks ORDER BY id DESC').all();
  },

  createWebhook: (eventType, targetUrl) => {
    const stmt = db.prepare('INSERT INTO webhooks (event_type, target_url) VALUES (?, ?)');
    const info = stmt.run(eventType, targetUrl);
    return db.prepare('SELECT * FROM webhooks WHERE id = ?').get(info.lastInsertRowid);
  },

  deleteWebhook: (id) => {
    const info = db.prepare('DELETE FROM webhooks WHERE id = ?').run(id);
    return info.changes > 0;
  }
};

module.exports = integrationModel;