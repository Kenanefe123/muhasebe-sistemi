// src/controllers/employeeController.js
const employeeModel = require('../models/employeeModel');

const getAllEmployees = (req, res) => {
  try {
    const employees = employeeModel.getAllEmployees();
    res.status(200).json({ success: true, data: employees });
  } catch (error) { res.status(500).json({ success: false, message: 'Sunucu hatası.' }); }
};

const createEmployee = (req, res) => {
  try {
    const { full_name, position, phone, salary, start_date } = req.body;
    if (!full_name || !position || !salary || !start_date) {
      return res.status(400).json({ success: false, message: 'Zorunlu alanları doldurun.' });
    }
    employeeModel.createEmployee({ full_name, position, phone, salary: parseFloat(salary), start_date });
    res.status(201).json({ success: true, message: 'Personel başarıyla eklendi.' });
  } catch (error) { res.status(500).json({ success: false, message: 'Sunucu hatası.' }); }
};

const createPayroll = (req, res) => {
  try {
    const { employee_id, amount, payment_date, type, status } = req.body;
    if (!employee_id || !amount || !payment_date || !type || !status) {
      return res.status(400).json({ success: false, message: 'Eksik bilgi gönderdiniz.' });
    }
    employeeModel.createPayroll({ 
      employee_id, 
      amount: parseFloat(amount), 
      payment_date, 
      type, 
      status 
    });
    res.status(201).json({ success: true, message: 'Ödeme kaydı başarıyla oluşturuldu.' });
  } catch (error) { res.status(500).json({ success: false, message: 'Sunucu hatası.' }); }
};

const deleteEmployee = (req, res) => {
  try {
    const isDeleted = employeeModel.deleteEmployee(req.params.id);
    if (!isDeleted) return res.status(404).json({ success: false, message: 'Personel bulunamadı.' });
    res.status(200).json({ success: true, message: 'Personel silindi.' });
  } catch (error) { res.status(500).json({ success: false, message: 'Sunucu hatası.' }); }
};

module.exports = { getAllEmployees, createEmployee, createPayroll, deleteEmployee };