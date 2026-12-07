// src/controllers/userController.js
const userModel = require('../models/userModel');
const bcrypt = require('bcryptjs');

// Tüm kullanıcıları getir (API)
const getAllUsers = (req, res) => {
  try {
    const users = userModel.getAll();
    res.status(200).json({ success: true, data: users });
  } catch (error) { 
    console.error(error);
    res.status(500).json({ success: false, message: 'Sunucu hatası.' }); 
  }
};

// Yeni kullanıcı ekle
const createUser = (req, res) => {
  try {
    const { username, password, role } = req.body;
    if (!username || !password || !role) {
      return res.status(400).json({ success: false, message: 'Kullanıcı adı, şifre ve rol zorunludur.' });
    }
    userModel.create({ username, password, role });
    res.status(201).json({ success: true, message: 'Kullanıcı başarıyla oluşturuldu.' });
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(400).json({ success: false, message: 'Bu kullanıcı adı zaten alınmış.' });
    }
    res.status(500).json({ success: false, message: 'Sunucu hatası.' });
  }
};

// Kullanıcı durumunu güncelle
const updateStatus = (req, res) => {
  try {
    const { status } = req.body;
    if (!['aktif', 'pasif'].includes(status)) return res.status(400).json({ success: false, message: 'Geçersiz durum.' });
    
    userModel.updateStatus(req.params.id, status);
    res.status(200).json({ success: true, message: 'Kullanıcı durumu güncellendi.' });
  } catch (error) { res.status(500).json({ success: false, message: 'Sunucu hatası.' }); }
};

// Giriş Yapma (Authentication)
const login = (req, res) => {
  try {
    const { username, password } = req.body;
    const user = userModel.getByUsername(username);

    if (!user || user.status === 'pasif') {
      return res.status(401).json({ success: false, message: 'Kullanıcı bulunamadı veya hesap pasif.' });
    }

    const isMatch = bcrypt.compareSync(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Hatalı şifre.' });
    }

    // Gerçek bir projede burada JWT (Token) üretilir ve Cookie/Session'a atılır.
    // Şimdilik sadece başarılı girişi simüle ediyoruz.
    res.status(200).json({ 
      success: true, 
      message: 'Giriş başarılı.', 
      user: { id: user.id, username: user.username, role: user.role } 
    });
  } catch (error) { res.status(500).json({ success: false, message: 'Sunucu hatası.' }); }
};

// Yetkilendirme Middleware (Authorization)
const requireRole = (allowedRoles) => {
  return (req, res, next) => {
    // ÖNEMLİ NOT: Gerçek bir projede kullanıcı rolü token/session'dan okunur (örn: req.user.role).
    // Bu örnekte test edilebilmesi için Header veya Query üzerinden rol okumayı simüle ediyoruz.
    // Örn istek atarken: headers: { 'x-user-role': 'muhasebeci' }
    const userRole = req.headers['x-user-role'] || req.query.role || 'satis';

    if (allowedRoles.includes(userRole)) {
      next(); // İzin ver
    } else {
      res.status(403).json({ success: false, message: 'Bu işlemi yapmaya yetkiniz yok (Yetkisiz Erişim).' });
    }
  };
};

module.exports = { getAllUsers, createUser, updateStatus, login, requireRole };