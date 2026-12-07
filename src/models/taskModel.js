// Dosya yolu: src/models/taskModel.js

// src/models/taskModel.js
const db = require('../config/db');

// Eski sürümde proje görevleri de "tasks" tablosundaydı (project_id sütunlu).
// Böyle bir tablo varsa projectModel'in kullandığı project_tasks adına taşı, görev tablosu aşağıda yeniden oluşur.
if (db.prepare('PRAGMA table_info(tasks)').all().some((c) => c.name === 'project_id')) {
  db.exec('ALTER TABLE tasks RENAME TO project_tasks');
}

// Tabloyu en baştan doğru sütunlarla oluştur
db.exec(`
  CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT,
    description TEXT,
    assigned_to TEXT,
    assigned_by TEXT,
    priority TEXT DEFAULT 'normal',
    status TEXT DEFAULT 'bekliyor',
    due_date TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

const taskModel = {
  // Tüm görevleri getir
  getAll: () => {
    return db.prepare('SELECT * FROM tasks ORDER BY id DESC').all();
  },

  // Yeni görev ekle
  create: (data) => {
    const stmt = db.prepare(`
      INSERT INTO tasks (title, description, assigned_to, assigned_by, priority, due_date) 
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    const info = stmt.run(
      data.title,
      data.description || null,
      data.assigned_to || null,
      data.assigned_by || null,
      data.priority || 'normal',
      data.due_date || null
    );
    return db.prepare('SELECT * FROM tasks WHERE id = ?').get(info.lastInsertRowid);
  },

  // Durum güncelle
  updateStatus: (id, status) => {
    const stmt = db.prepare('UPDATE tasks SET status = ? WHERE id = ?');
    const info = stmt.run(status, id);
    return info.changes > 0;
  }
};

module.exports = taskModel;