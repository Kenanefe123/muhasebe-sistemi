const express = require('express');
const path = require('path');
const companyLocals = require('./middlewares/company');
const checkPackage = require('./middlewares/checkPackage');
const apiRoutes = require('./routes');
const viewRoutes = require('./routes/viewRoutes');

const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

// EJS içinde <script>'e güvenle veri gömmek için: <%- json(veri) %>
app.locals.json = (v) => JSON.stringify(v).replace(/</g, '\\u003c');

app.get('/health', (req, res) => res.json({ ok: true }));

app.use(companyLocals);              // şirket + paket bilgisini tüm view'lara verir
app.use('/api/v1', apiRoutes);       // JSON API'ler (paket kontrolü dışı)

// Eski adresler
app.get('/dashboard', (req, res) => res.redirect('/'));
app.get('/pos', (req, res) => res.redirect('/hizli-satis'));

app.use(checkPackage);               // sadece sayfa (GET) rotalarını paketle sınırlar
app.use(viewRoutes);                 // HTML sayfaları

// 404
app.use((req, res) => {
  if (req.path.startsWith('/api')) return res.status(404).json({ success: false, message: 'Bulunamadı.' });
  res.status(404).send('Sayfa bulunamadı.');
});

// Hata yakalayıcı
app.use((err, req, res, next) => {
  console.error(err);
  const message = process.env.NODE_ENV === 'production' ? 'Sunucu hatası.' : err.message; // üretimde iç hata ayrıntısı sızdırılmaz
  if (req.path.startsWith('/api')) return res.status(500).json({ success: false, message });
  res.status(500).send(`Sunucu hatası: ${message}`);
});

module.exports = app;