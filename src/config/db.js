const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');

// DB_PATH (.env) verilmişse onu, yoksa ./data/app.db dosyasını kullanır
const dbPath = path.resolve(process.env.DB_PATH || path.join(__dirname, '..', '..', 'data', 'app.db'));
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const db = new Database(dbPath);
db.pragma('journal_mode = WAL');

module.exports = db;