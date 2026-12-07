// src/controllers/portalController.js
const portalModel = require('../models/portalModel');

// Portal sayfası (Simülasyon)
const renderPortalPage = (req, res) => {
  try {
    const clientId = req.query.client_id;
    const portals = portalModel.getAllPortals();
    
    let currentClient = null;
    let pendingApprovals = [];

    if (clientId) {
      currentClient = portals.find(p => p.customer_id == clientId);
      if (currentClient) {
        // Sayfa yüklendiğinde müşterinin yeni tekliflerini kontrol et
        portalModel.syncPendingQuotes(clientId);
        pendingApprovals = portalModel.getPendingApprovals(clientId);
      }
    }

    res.render('client-portal', { 
      title: 'Müşteri Portalı', 
      activePage: 'musteri-portali', 
      portals, 
      currentClient, 
      pendingApprovals 
    });
  } catch (error) {
    console.error(error);
    res.status(500).send('Sunucu Hatası');
  }
};

// Onay / Red İşlemi (API)
const updateApprovalStatus = (req, res) => {
  try {
    const { approval_id, status } = req.body;
    if (!['onaylandi', 'reddedildi'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Geçersiz onay durumu.' });
    }

    const isUpdated = portalModel.updateApproval(approval_id, status);
    
    if (isUpdated) {
      res.status(200).json({ success: true, message: `Belge başarıyla ${status === 'onaylandi' ? 'onaylandı' : 'reddedildi'}.` });
    } else {
      res.status(404).json({ success: false, message: 'Onay kaydı bulunamadı.' });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Sunucu hatası.' });
  }
};

module.exports = { renderPortalPage, updateApprovalStatus };