// src/models/employeeModel.js
const db = require('../config/db');

// Tabloları oluştur
db.exec(`
  CREATE TABLE IF NOT EXISTS employees (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name TEXT NOT NULL,
    position TEXT NOT NULL,
    phone TEXT,
    salary REAL NOT NULL,
    start_date DATETIME NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS payrolls (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    employee_id INTEGER NOT NULL,
    amount REAL NOT NULL,
    payment_date DATETIME NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('salary', 'advance', 'bonus')), -- Maaş, Avans, Prim
    status TEXT NOT NULL CHECK(status IN ('paid', 'pending')), -- Ödendi, Bekliyor
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
  );
`);

const employeeModel = {
  // Tüm personelleri listele
  getAllEmployees: () => {
    return db.prepare('SELECT * FROM employees ORDER BY id DESC').all();
  },

  // Tüm ödemeleri (bordro hareketlerini) personel isimleriyle listele
  getAllPayrolls: () => {
    return db.prepare(`
      SELECT p.*, e.full_name as employee_name 
      FROM payrolls p
      JOIN employees e ON p.employee_id = e.id
      ORDER BY p.payment_date DESC, p.id DESC
    `).all();
  },

  // Yeni personel ekle
  createEmployee: (data) => {
    const stmt = db.prepare(`
      INSERT INTO employees (full_name, position, phone, salary, start_date) 
      VALUES (?, ?, ?, ?, ?)
    `);
    const info = stmt.run(
      data.full_name,
      data.position,
      data.phone || null,
      data.salary,
      data.start_date
    );
    return db.prepare('SELECT * FROM employees WHERE id = ?').get(info.lastInsertRowid);
  },

  // Yeni ödeme (Maaş/Avans/Prim) kaydet
  createPayroll: (data) => {
    const insertTx = db.transaction((payrollData) => {
      // 1. Bordro/Ödeme kaydını oluştur
      const info = db.prepare(`
        INSERT INTO payrolls (employee_id, amount, payment_date, type, status) 
        VALUES (?, ?, ?, ?, ?)
      `).run(
        payrollData.employee_id,
        payrollData.amount,
        payrollData.payment_date,
        payrollData.type,
        payrollData.status
      );

      // 2. Eğer ödeme durumu "Ödendi" ise Kasa/Finans tablosuna Gider olarak ekle
      if (payrollData.status === 'paid') {
        const employee = db.prepare('SELECT full_name FROM employees WHERE id = ?').get(payrollData.employee_id);
        let typeName = payrollData.type === 'salary' ? 'Maaş' : (payrollData.type === 'advance' ? 'Avans' : 'Prim');
        
        db.prepare(`
          INSERT INTO transactions (cari_id, type, amount, payment_method, description, transaction_date) 
          VALUES (?, ?, ?, ?, ?, ?)
        `).run(
          null, // Cari ile ilişkili değil
          'expense', // Gider
          payrollData.amount,
          'Banka/Havale', // Varsayılan ödeme yöntemi
          `Personel Ödemesi: ${employee.full_name} - ${typeName}`,
          payrollData.payment_date
        );
      }

      return info.lastInsertRowid;
    });

    return insertTx(data);
  },

  // Personel sil
  deleteEmployee: (id) => {
    const info = db.prepare('DELETE FROM employees WHERE id = ?').run(id);
    return info.changes > 0;
  }
};

module.exports = employeeModel;