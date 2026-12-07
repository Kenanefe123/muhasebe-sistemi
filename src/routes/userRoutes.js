// src/routes/userRoutes.js
const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');

// Giriş rotası
router.post('/login', userController.login);

// Sadece 'yonetici' rolünün erişebileceği kullanıcı yönetimi rotaları
router.get('/', userController.requireRole(['yonetici']), userController.getAllUsers);
router.post('/', userController.requireRole(['yonetici']), userController.createUser);
router.put('/:id/status', userController.requireRole(['yonetici']), userController.updateStatus);

module.exports = router;