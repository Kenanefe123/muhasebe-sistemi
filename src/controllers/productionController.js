// src/controllers/productionController.js
const productionModel = require('../models/productionModel');

const getAllData = (req, res) => {
  try {
    const recipes = productionModel.getAllRecipes();
    const workOrders = productionModel.getAllWorkOrders();
    res.status(200).json({ success: true, data: { recipes, workOrders } });
  } catch (error) { res.status(500).json({ success: false, message: 'Sunucu hatası.' }); }
};

const createRecipe = (req, res) => {
  try {
    const { product_name, description, items } = req.body;
    if (!product_name || !items || items.length === 0) {
      return res.status(400).json({ success: false, message: 'Ürün adı ve en az bir reçete kalemi zorunludur.' });
    }
    productionModel.createRecipe({ product_name, description, items });
    res.status(201).json({ success: true, message: 'Reçete başarıyla oluşturuldu.' });
  } catch (error) { res.status(500).json({ success: false, message: 'Sunucu hatası.' }); }
};

const createWorkOrder = (req, res) => {
  try {
    const { recipe_id, target_quantity } = req.body;
    if (!recipe_id || !target_quantity || target_quantity <= 0) {
      return res.status(400).json({ success: false, message: 'Geçerli bir reçete ve miktar giriniz.' });
    }
    productionModel.createWorkOrder({ recipe_id, target_quantity });
    res.status(201).json({ success: true, message: 'İş emri başarıyla başlatıldı.' });
  } catch (error) { res.status(500).json({ success: false, message: 'Sunucu hatası.' }); }
};

const completeWorkOrder = (req, res) => {
  try {
    productionModel.completeWorkOrder(req.params.id);
    res.status(200).json({ success: true, message: 'İş emri tamamlandı, stoklar güncellendi.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message || 'Sunucu hatası.' });
  }
};

module.exports = { getAllData, createRecipe, createWorkOrder, completeWorkOrder };