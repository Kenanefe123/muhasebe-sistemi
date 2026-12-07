// Dosya yolu: src/models/projectModel.js

// src/models/projectModel.js
const db = require('../config/db');
require('./taskModel'); // 'tasks' ad çakışması göçü önce taskModel'de çalışmalı

// Tabloları oluştur
db.exec(`
  CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_name TEXT NOT NULL,
    client_name TEXT,
    budget REAL DEFAULT 0,
    status TEXT DEFAULT 'devam_ediyor' CHECK(status IN ('devam_ediyor', 'tamamlandi', 'iptal')),
    deadline DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS project_tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER NOT NULL,
    task_name TEXT NOT NULL,
    assigned_to TEXT,
    status TEXT DEFAULT 'yapilacak' CHECK(status IN ('yapilacak', 'yapiliyor', 'bitti')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
  );
`);

const projectModel = {
  // Tüm projeleri ve görevlerini listele, ilerleme yüzdesini hesapla
  getAllProjects: () => {
    const projects = db.prepare('SELECT * FROM projects ORDER BY id DESC').all();
    
    return projects.map(p => {
      const tasks = db.prepare('SELECT * FROM project_tasks WHERE project_id = ? ORDER BY id ASC').all(p.id);
      const totalTasks = tasks.length;
      const completedTasks = tasks.filter(t => t.status === 'bitti').length;
      const progress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
      
      return { ...p, tasks, progress, completedTasks, totalTasks };
    });
  },

  // Yeni proje oluştur
  createProject: (data) => {
    const stmt = db.prepare(`
      INSERT INTO projects (project_name, client_name, budget, status, deadline) 
      VALUES (?, ?, ?, 'devam_ediyor', ?)
    `);
    const info = stmt.run(data.project_name, data.client_name || null, data.budget || 0, data.deadline || null);
    return db.prepare('SELECT * FROM projects WHERE id = ?').get(info.lastInsertRowid);
  },

  // Projeye yeni görev ekle
  createTask: (data) => {
    const stmt = db.prepare(`
      INSERT INTO project_tasks (project_id, task_name, assigned_to, status) 
      VALUES (?, ?, ?, 'yapilacak')
    `);
    const info = stmt.run(data.project_id, data.task_name, data.assigned_to || null);
    return db.prepare('SELECT * FROM project_tasks WHERE id = ?').get(info.lastInsertRowid);
  },

  // Görev durumunu güncelle (Yapılacak / Yapılıyor / Bitti)
  updateTaskStatus: (taskId, status) => {
    const stmt = db.prepare('UPDATE project_tasks SET status = ? WHERE id = ?');
    const info = stmt.run(status, taskId);
    return info.changes > 0;
  }
};

module.exports = projectModel;