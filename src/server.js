// src/server.js
require('dotenv').config();

const app = require('./app');
const db = require('./config/db'); // bağlantıyı başlat

const PORT = process.env.PORT || 3000;

const server = app.listen(PORT, () => {
  console.log(`🚀 Sunucu çalışıyor: http://localhost:${PORT}`);
  console.log(`   Test endpoint : http://localhost:${PORT}/api/v1/ping`);
  console.log(`   Health check  : http://localhost:${PORT}/health`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n🛑 Sunucu kapatılıyor...');
  server.close(() => {
    db.close();
    process.exit(0);
  });
});