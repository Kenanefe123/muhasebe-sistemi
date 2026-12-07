// src/controllers/warehouseController.js
const warehouseModel = require('../models/warehouseModel');

const getAllWarehouses = (req, res) => {
  try {
    const warehouses = warehouseModel.getAll();
    res.status(200).json({ success: true, data: warehouses });
  } catch (error) { res.status(500).json({ success: false, message: 'Sunucu hatası.' }); }
};

const createWarehouse = (req, res) => {
  try {
    const { name, location, description } = req.body;
    if (!name) return res.status(400).json({ success: false, message: 'Depo adı zorunludur.' });
    
    const newWarehouse = warehouseModel.create({ name, location, description });
    res.status(201).json({ success: true, message: 'Depo başarıyla eklendi.', data: newWarehouse });
  } catch (error) { res.status(500).json({ success: false, message: 'Sunucu hatası.' }); }
};

const getWarehouseProducts = (req, res) => {
  try {
    const products = warehouseModel.getProductsByWarehouse(req.params.id);
    res.status(200).json({ success: true, data: products });
  } catch (error) { res.status(500).json({ success: false, message: 'Sunucu hatası.' }); }
};

const transferStock = (req, res) => {
  try {
    const { product_id, source_warehouse_id, target_warehouse_id, quantity } = req.body;
    
    if (!product_id || !source_warehouse_id || !target_warehouse_id || !quantity || quantity <= 0) {
      return res.status(400).json({ success: false, message: 'Tüm alanlar doldurulmalı ve miktar 0\'dan büyük olmalıdır.' });
    }

    warehouseModel.transfer({ product_id, source_warehouse_id, target_warehouse_id, quantity });
    res.status(200).json({ success: true, message: 'Transfer başarıyla gerçekleştirildi.' });
  } catch (error) {
    console.error('Transfer hatası:', error);
    res.status(400).json({ success: false, message: error.message || 'Transfer başarısız.' });
  }
};

module.exports = { getAllWarehouses, createWarehouse, getWarehouseProducts, transferStock };