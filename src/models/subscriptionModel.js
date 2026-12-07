// src/models/subscriptionModel.js
const db = require('../config/db');

// 1. Paketler (Plans) Tablosu
db.exec(`
  CREATE TABLE IF NOT EXISTS subscription_plans (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    price REAL NOT NULL,
    max_users INTEGER,
    max_storage_gb INTEGER,
    duration_months INTEGER NOT NULL DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// 2. Firma Abonelikleri Tablosu
db.exec(`
  CREATE TABLE IF NOT EXISTS tenant_subscriptions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    company_name TEXT NOT NULL,
    plan_id INTEGER NOT NULL,
    start_date DATETIME NOT NULL,
    end_date DATETIME NOT NULL,
    status TEXT DEFAULT 'active' CHECK(status IN ('active', 'expired', 'cancelled')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (plan_id) REFERENCES subscription_plans(id)
  );
`);

// Varsayılan Paketleri Ekle (Eğer tablo boşsa)
const checkPlans = db.prepare('SELECT COUNT(*) as count FROM subscription_plans').get();
if (checkPlans.count === 0) {
  const insert = db.prepare('INSERT INTO subscription_plans (name, price, max_users, max_storage_gb, duration_months) VALUES (?, ?, ?, ?, ?)');
  insert.run('Başlangıç Paketi', 499.00, 2, 5, 1);
  insert.run('Profesyonel Paket', 999.00, 10, 50, 1);
  insert.run('Kurumsal Paket', 2499.00, 999, 500, 12);
}

const subscriptionModel = {
  // Tüm paketleri listele
  getAllPlans: () => {
    return db.prepare('SELECT * FROM subscription_plans ORDER BY price ASC').all();
  },

  // Yeni paket ekle
  createPlan: (data) => {
    const stmt = db.prepare(`
      INSERT INTO subscription_plans (name, price, max_users, max_storage_gb, duration_months) 
      VALUES (?, ?, ?, ?, ?)
    `);
    const info = stmt.run(data.name, data.price, data.max_users, data.max_storage_gb, data.duration_months);
    return db.prepare('SELECT * FROM subscription_plans WHERE id = ?').get(info.lastInsertRowid);
  },

  // Tüm abonelikleri firma ve paket detaylarıyla listele
  getAllSubscriptions: () => {
    return db.prepare(`
      SELECT s.*, p.name as plan_name, p.price as plan_price 
      FROM tenant_subscriptions s
      JOIN subscription_plans p ON s.plan_id = p.id
      ORDER BY s.id DESC
    `).all();
  },

  // Yeni firma aboneliği tanımla (Bitiş tarihini otomatik hesapla)
  createSubscription: (data) => {
    const plan = db.prepare('SELECT * FROM subscription_plans WHERE id = ?').get(data.plan_id);
    if (!plan) throw new Error('Seçilen paket bulunamadı.');

    // Bitiş tarihini hesapla (Başlangıç tarihine paket süresini ekle)
    const start = new Date(data.start_date);
    const end = new Date(start);
    end.setMonth(end.getMonth() + plan.duration_months);

    const stmt = db.prepare(`
      INSERT INTO tenant_subscriptions (company_name, plan_id, start_date, end_date, status) 
      VALUES (?, ?, ?, ?, 'active')
    `);
    const info = stmt.run(data.company_name, data.plan_id, start.toISOString(), end.toISOString());
    return info.lastInsertRowid;
  },

  // Süresi dolan abonelikleri otomatik 'expired' yap
  checkExpiredSubscriptions: () => {
    const today = new Date().toISOString();
    const stmt = db.prepare(`
      UPDATE tenant_subscriptions 
      SET status = 'expired' 
      WHERE status = 'active' AND end_date < ?
    `);
    return stmt.run(today).changes;
  }
};

module.exports = subscriptionModel;