// src/controllers/projectController.js
const projectModel = require('../models/projectModel');

// Tüm projeleri getir
const getAllProjects = (req, res) => {
  try {
    const projects = projectModel.getAllProjects();
    res.status(200).json({ success: true, data: projects });
  } catch (error) { 
    console.error(error);
    res.status(500).json({ success: false, message: 'Sunucu hatası.' }); 
  }
};

// Yeni proje oluştur
const createProject = (req, res) => {
  try {
    const { project_name, client_name, budget, deadline } = req.body;
    if (!project_name) {
      return res.status(400).json({ success: false, message: 'Proje adı zorunludur.' });
    }
    projectModel.createProject({ project_name, client_name, budget: parseFloat(budget) || 0, deadline });
    res.status(201).json({ success: true, message: 'Proje başarıyla oluşturuldu.' });
  } catch (error) { 
    console.error(error);
    res.status(500).json({ success: false, message: 'Sunucu hatası.' }); 
  }
};

// Yeni görev ekle
const createTask = (req, res) => {
  try {
    const { project_id, task_name, assigned_to } = req.body;
    if (!project_id || !task_name) {
      return res.status(400).json({ success: false, message: 'Proje ID ve Görev Adı zorunludur.' });
    }
    projectModel.createTask({ project_id, task_name, assigned_to });
    res.status(201).json({ success: true, message: 'Görev başarıyla eklendi.' });
  } catch (error) { 
    console.error(error);
    res.status(500).json({ success: false, message: 'Sunucu hatası.' }); 
  }
};

// Görev durumunu güncelle
const updateTaskStatus = (req, res) => {
  try {
    const { status } = req.body;
    if (!['yapilacak', 'yapiliyor', 'bitti'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Geçersiz durum.' });
    }
    const isUpdated = projectModel.updateTaskStatus(req.params.id, status);
    if (isUpdated) res.status(200).json({ success: true, message: 'Görev durumu güncellendi.' });
    else res.status(404).json({ success: false, message: 'Görev bulunamadı.' });
  } catch (error) { 
    console.error(error);
    res.status(500).json({ success: false, message: 'Sunucu hatası.' }); 
  }
};

module.exports = { getAllProjects, createProject, createTask, updateTaskStatus };