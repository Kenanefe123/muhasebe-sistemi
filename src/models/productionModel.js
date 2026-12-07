// src/models/productionModel.js
const db = require('../config/db');

// Tabloları oluştur
db.exec(`
  CREATE TABLE IF NOT EXISTS recipes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_name TEXT NOT NULL,
    description TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS recipe_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    recipe_id INTEGER NOT NULL,
    material_name TEXT NOT NULL,
    quantity REAL NOT NULL,
    unit TEXT DEFAULT 'Adet',
    FOREIGN KEY (recipe_id) REFERENCES recipes(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS work_orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    recipe_id INTEGER NOT NULL,
    target_quantity REAL NOT NULL,
    status TEXT DEFAULT 'bekliyor' CHECK(status IN ('bekliyor', 'devam_ediyor', 'tamamlandi')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (recipe_id) REFERENCES recipes(id)
  );
`);

const productionModel = {
  // Tüm reçeteleri ve kalemlerini listele
  getAllRecipes: () => {
    const recipes = db.prepare('SELECT * FROM recipes ORDER BY id DESC').all();
    return recipes.map(r => {
      const items = db.prepare('SELECT * FROM recipe_items WHERE recipe_id = ?').all(r.id);
      return { ...r, items };
    });
  },

  // Tüm iş emirlerini reçete detaylarıyla listele
  getAllWorkOrders: () => {
    return db.prepare(`
      SELECT w.*, r.product_name 
      FROM work_orders w
      JOIN recipes r ON w.recipe_id = r.id
      ORDER BY w.id DESC
    `).all();
  },

  // Yeni reçete (BOM) oluştur
  createRecipe: (data) => {
    const insertTx = db.transaction((recipeData) => {
      const info = db.prepare('INSERT INTO recipes (product_name, description) VALUES (?, ?)')
        .run(recipeData.product_name, recipeData.description || null);
      const recipeId = info.lastInsertRowid;

      for (const item of recipeData.items) {
        db.prepare('INSERT INTO recipe_items (recipe_id, material_name, quantity, unit) VALUES (?, ?, ?, ?)')
          .run(recipeId, item.material_name, item.quantity, item.unit || 'Adet');
      }
      return recipeId;
    });

    return insertTx(data);
  },

  // Yeni iş emri başlat
  createWorkOrder: (data) => {
    const info = db.prepare('INSERT INTO work_orders (recipe_id, target_quantity, status) VALUES (?, ?, ?)')
      .run(data.recipe_id, data.target_quantity, 'bekliyor');
    return info.lastInsertRowid;
  },

  // İş emrini tamamla (Hammadde düş, mamul ekle)
  completeWorkOrder: (orderId) => {
    const completeTx = db.transaction((id) => {
      const order = db.prepare('SELECT * FROM work_orders WHERE id = ?').get(id);
      if (!order) throw new Error('İş emri bulunamadı.');
      if (order.status === 'tamamlandi') throw new Error('Bu iş emri zaten tamamlanmış.');

      const recipe = db.prepare('SELECT * FROM recipes WHERE id = ?').get(order.recipe_id);
      const items = db.prepare('SELECT * FROM recipe_items WHERE recipe_id = ?').all(order.recipe_id);

      // 1. Hammadde düşüşü
      for (const item of items) {
        const totalNeeded = item.quantity * order.target_quantity;
        // Hammadde stokta var mı? (İsim eşleşmesine göre)
        const stockItem = db.prepare('SELECT * FROM stocks WHERE name = ? LIMIT 1').get(item.material_name);
        
        if (stockItem) {
          db.prepare('UPDATE stocks SET stock_quantity = stock_quantity - ? WHERE id = ?')
            .run(totalNeeded, stockItem.id);
        }
        // Not: Eğer hammadde yoksa üretim yine de tamamlanır (veya burada hata fırlatılabilir).
      }

      // 2. Üretilen ürünü (Mamul) stoğa ekle
      const productStock = db.prepare('SELECT * FROM stocks WHERE name = ? LIMIT 1').get(recipe.product_name);
      
      if (productStock) {
        db.prepare('UPDATE stocks SET stock_quantity = stock_quantity + ? WHERE id = ?')
          .run(order.target_quantity, productStock.id);
      } else {
        // Ürün stokta yoksa yeni ürün olarak ekle
        db.prepare('INSERT INTO stocks (name, sale_price, stock_quantity) VALUES (?, 0, ?)')
          .run(recipe.product_name, order.target_quantity);
      }

      // 3. İş emrini tamamlandı olarak işaretle
      db.prepare('UPDATE work_orders SET status = ? WHERE id = ?').run('tamamlandi', id);
    });

    return completeTx(orderId);
  }
};

module.exports = productionModel;