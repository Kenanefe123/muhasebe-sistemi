// src/controllers/systemController.js
const systemModel = require('../models/systemModel');

// Sistem yönetimi sayfasını render et
const renderSystemPage = (req, res) => {
  try {
    const logs = systemModel.getLogs();
    const notifications = systemModel.getNotifications();
    const backups = systemModel.getBackups();

    res.render('system-management', { 
      title: 'Sistem Yönetimi', 
      activePage: 'sistem-yonetimi', 
      logs, 
      notifications,
      backups
    });
  } catch (error) {
    console.error(error);
    res.status(500).send('Sunucu Hatası');
  }
};

// Manuel yedek alma tetikleyicisi (API)
const triggerBackup = (req, res) => {
  try {
    const backupName = systemModel.createBackup();
    res.status(200).json({ 
      success: true, 
      message: `Yedek başarıyla alındı: ${backupName}` 
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: error.message || 'Yedekleme başarısız.' 
    });
  }
};

// Bildirimi okundu olarak işaretle (API)
const markRead = (req, res) => {
  try {
    const isUpdated = systemModel.markNotificationRead(req.params.id);
    if (isUpdated) res.status(200).json({ success: true });
    else res.status(404).json({ success: false, message: 'Bildirim bulunamadı.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Sunucu hatası.' });
  }
};

module.exports = { renderSystemPage, triggerBackup, markRead };