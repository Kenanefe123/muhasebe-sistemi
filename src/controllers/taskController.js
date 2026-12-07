// src/controllers/taskController.js
const db = require('../config/db');
const taskModel = require('../models/taskModel');
const userModel = require('../models/userModel');

// Tablonun varlığını ve sütunlarını garanti altına al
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

// Sayfayı Render Et
const renderTaskPage = (req, res) => {
  try {
    const tasks = taskModel.getAll();
    const users = userModel.getAll();
    
    // Eğer tablo boşsa ama JOIN hatası veriyorsa, users tablosundan isimleri manuel eşleştiriyoruz.
    const enrichedTasks = tasks.map(task => {
      const assignee = users.find(u => u.id == task.assigned_to);
      const assigner = users.find(u => u.id == task.assigned_by);
      return {
        ...task,
        assigned_to_name: assignee ? assignee.username : 'Bilinmiyor',
        assigned_by_name: assigner ? assigner.username : 'Yönetici'
      };
    });

    res.render('tasks', { 
      title: 'Görev Dağıtımı', 
      activePage: 'gorev-yonetimi', 
      tasks: enrichedTasks, 
      users 
    });
  } catch (error) {
    console.error('Görev Sayfası Hatası:', error);
    res.status(500).send('Sunucu Hatası: ' + error.message);
  }
};

// Yeni görev oluştur
const createTask = (req, res) => {
  try {
    const { title, description, assigned_to, assigned_by, priority, due_date } = req.body;
    
    if (!title || !assigned_to) {
      return res.status(400).json({ success: false, message: 'Görev başlığı ve atanan kişi zorunludur.' });
    }

    taskModel.create({ title, description, assigned_to, assigned_by, priority, due_date });
    res.status(201).json({ success: true, message: 'Görev başarıyla atandı.' });
  } catch (error) {
    console.error('Görev Ekleme Hatası:', error);
    res.status(500).json({ success: false, message: 'Sunucu hatası.' });
  }
};

// Durum güncelle
const updateTaskStatus = (req, res) => {
  try {
    const { status } = req.body;
    if (!['bekliyor', 'devamediyor', 'tamamlandi'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Geçersiz durum.' });
    }

    const isUpdated = taskModel.updateStatus(req.params.id, status);
    if (isUpdated) res.status(200).json({ success: true, message: 'Görev durumu güncellendi.' });
    else res.status(404).json({ success: false, message: 'Görev bulunamadı.' });
  } catch (error) {
    console.error('Görev Güncelleme Hatası:', error);
    res.status(500).json({ success: false, message: 'Sunucu hatası.' });
  }
};

module.exports = { renderTaskPage, createTask, updateTaskStatus };