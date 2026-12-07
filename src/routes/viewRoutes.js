// Dosya yolu: src/routes/viewRoutes.js
// Yalnızca HTML sayfa rotaları. Menüdeki her adres burada (veya alt router'larda) tanımlı olmalı.
const express = require('express');
const router = express.Router();

const model = (name) => require(`../models/${name}Model`);
const cari = model('cari'), stock = model('stock'), invoice = model('invoice'), finance = model('finance');
const settings = model('settings'), quote = model('quote'), waybill = model('waybill'), expense = model('expense');
const bank = model('bank'), cheque = model('cheque'), currency = model('currency'), crm = model('crm');
const employee = model('employee'), asset = model('asset'), log = model('log'), subscription = model('subscription');
const production = model('production'), quality = model('quality'), support = model('support');
const marketplace = model('marketplace'), audit = model('audit'), budget = model('budget');
const project = model('project'), expenseClaim = model('expenseClaim'), user = model('user');

const taskController = require('../controllers/taskController');
const systemController = require('../controllers/systemController');
const portalController = require('../controllers/portalController');
const integrationController = require('../controllers/integrationController');

const sum = (list, field) => list.reduce((t, x) => t + (x[field] || 0), 0);
const today = () => new Date().toISOString().split('T')[0];
const monthKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

// GET sayfası: url, view, başlık, menü anahtarı (activePage), opsiyonel veri fonksiyonu
const page = (url, view, title, key, data) =>
  router.get(url, (req, res) =>
    res.render(view, { title, activePage: key, ...(data && data(req)) }));

// Detay sayfası: /<url>/:id
const detail = (url, view, title, key, name, getById) =>
  router.get(`${url}/:id`, (req, res, next) => {
    const doc = getById(req.params.id);
    if (!doc) return next();
    res.render(view, {
      title, activePage: key, [name]: doc,
      cari: cari.getById(doc.cari_id), settings: settings.get()
    });
  });

// --- Dashboard ---
page('/', 'index', 'Dashboard', 'dashboard', () => {
  const invoices = invoice.getAll();
  const txs = finance.getAll();

  const months = {};
  for (let i = 5; i >= 0; i--) {
    const d = new Date();
    d.setDate(1); // ayın 29-31'inde ay kaymasını önler
    d.setMonth(d.getMonth() - i);
    months[monthKey(d)] = { label: d.toLocaleString('tr-TR', { month: 'short', year: '2-digit' }), income: 0, expense: 0 };
  }
  txs.forEach((tx) => {
    const m = months[monthKey(new Date(tx.transaction_date))];
    if (m) m[tx.type === 'income' ? 'income' : 'expense'] += tx.amount;
  });
  const list = Object.values(months);

  return {
    stats: {
      cariCount: cari.getAll().length,
      stockCount: stock.getAll().length,
      invoiceCount: invoices.length,
      totalAmount: sum(invoices, 'total_amount')
    },
    recentInvoices: invoices.slice(0, 5),
    recentTransactions: txs.slice(0, 5),
    chartLabels: list.map((m) => m.label),
    chartIncome: list.map((m) => m.income),
    chartExpense: list.map((m) => m.expense)
  };
});

// --- Ticaret ---
page('/hizli-satis', 'pos', 'Hızlı Satış (POS)', 'hizli-satis');
page('/cariler', 'caris', 'Cari Yönetimi', 'cariler', () => ({ cariler: cari.getAll() }));
page('/faturalar', 'invoices', 'Fatura Yönetimi', 'faturalar', () => ({
  faturalar: invoice.getAll(), cariler: cari.getAll(), stoklar: stock.getAll()
}));
page('/teklifler', 'quotes', 'Teklif Yönetimi', 'teklifler', () => ({
  quotes: quote.getAll(), cariler: cari.getAll(), stoklar: stock.getAll()
}));
page('/irsaliyeler', 'waybills', 'İrsaliye Yönetimi', 'irsaliyeler', () => ({
  waybills: waybill.getAll(), cariler: cari.getAll(), stoklar: stock.getAll()
}));

// Detay sayfaları (view'lar vardı ama hiçbir rota render etmiyordu)
detail('/faturalar', 'invoice-detail', 'Fatura Detayı', 'faturalar', 'invoice', invoice.getById);
detail('/teklifler', 'quote-detail', 'Teklif Detayı', 'teklifler', 'quote', quote.getById);
detail('/irsaliyeler', 'waybill-detail', 'İrsaliye Detayı', 'irsaliyeler', 'waybill', waybill.getById);

router.get('/cariler/:id', (req, res, next) => {
  const c = cari.getById(req.params.id);
  if (!c) return next();

  // Ekstre: satış faturası/tediye → borç, alış faturası/tahsilat → alacak
  const rows = [
    ...invoice.getAll().filter((i) => i.cari_id === c.id).map((i) => ({
      date: i.issue_date, type: i.type === 'sale' ? 'Satış Faturası' : 'Alış Faturası',
      description: i.invoice_number, debit: i.type === 'sale' ? i.total_amount : 0, credit: i.type === 'sale' ? 0 : i.total_amount
    })),
    ...finance.getAll().filter((t) => t.cari_id === c.id).map((t) => ({
      date: t.transaction_date, type: t.type === 'income' ? 'Tahsilat' : 'Tediye',
      description: t.description || '-', debit: t.type === 'income' ? 0 : t.amount, credit: t.type === 'income' ? t.amount : 0
    }))
  ].sort((a, b) => new Date(a.date) - new Date(b.date));

  res.render('cari-detail', { title: c.name, activePage: 'cariler', cari: c, settings: settings.get(), statement: rows });
});

// --- Stok & Üretim ---
page('/stoklar', 'stocks', 'Stok Yönetimi', 'stoklar', () => ({ stoklar: stock.getAll() }));
page('/uretim', 'production', 'Üretim & İş Emirleri', 'uretim', () => ({
  recipes: production.getAllRecipes(), workOrders: production.getAllWorkOrders()
}));
page('/kalite-kontrol', 'quality', 'Kalite Kontrol', 'kalite-kontrol', () => ({
  checks: quality.getAll(), stats: quality.getStats()
}));

// --- Finans ---
page('/bankalar', 'banks', 'Banka Hesapları', 'bankalar', () => {
  const accounts = bank.getAllAccounts();
  return { accounts, transfers: bank.getAllTransfers(), totalBalance: sum(accounts, 'balance') };
});
page('/finans', 'finance', 'Kasa / Finans', 'finans', () => {
  const transactions = finance.getAll();
  const totalIncome = sum(transactions.filter((t) => t.type === 'income'), 'amount');
  const totalExpense = sum(transactions.filter((t) => t.type !== 'income'), 'amount');
  return { transactions, cariler: cari.getAll(), totalIncome, totalExpense, totalBalance: totalIncome - totalExpense };
});
page('/giderler', 'expenses', 'Gider Yönetimi', 'giderler', () => {
  const expenses = expense.getAll();
  const now = new Date();
  const thisMonth = expenses.filter((e) => monthKey(new Date(e.date)) === monthKey(now));
  return { expenses, totalExpense: sum(expenses, 'amount'), thisMonthExpense: sum(thisMonth, 'amount') };
});
page('/cekler', 'cheques', 'Çek / Senet Takibi', 'cekler', () => ({
  cheques: cheque.getAll(), cariler: cari.getAll(),
  portfolioTotal: 0, collectedTotal: 0, upcomingTotal: 0, todayStr: today()
}));
page('/doviz-kurlari', 'currencies', 'Döviz Kurları', 'doviz-kurlari', () => ({
  rates: currency.getAllRates(), latestRates: currency.getLatestRates()
}));
page('/masraf-yonetimi', 'expense-claims', 'Masraf ve Avans Yönetimi', 'masraf-yonetimi', () => ({
  claims: expenseClaim.getAll(), stats: expenseClaim.getStats()
}));
page('/butce-yonetimi', 'budgets', 'Bütçe ve Hedef Yönetimi', 'butce-yonetimi', () => ({ budgets: budget.getAll() }));

// --- Organizasyon ---
router.get('/gorev-yonetimi', taskController.renderTaskPage);
page('/personel', 'employees', 'Personel & Maaş', 'personel', () => {
  const employees = employee.getAllEmployees();
  const payrolls = employee.getAllPayrolls();
  return {
    employees, payrolls, todayStr: today(),
    totalSalaryLoad: sum(employees, 'salary'),
    totalPaid: sum(payrolls.filter((p) => p.status === 'paid'), 'amount')
  };
});
page('/demirbaslar', 'assets', 'Demirbaş Yönetimi', 'demirbaslar', () => {
  const assets = asset.getAll();
  return {
    assets, employees: employee.getAllEmployees(), todayStr: today(),
    totalValue: sum(assets, 'purchase_price'),
    activeCount: assets.filter((a) => a.status === 'faal').length,
    assignedCount: assets.filter((a) => a.assigned_to_employee_id !== null).length
  };
});
page('/crm', 'crm', 'CRM / Fırsatlar', 'crm', () => ({ leads: crm.getAll() }));
page('/projeler', 'projects', 'Proje Yönetimi', 'projeler', () => ({ projects: project.getAllProjects() }));
page('/destek-talepleri', 'support', 'Destek Talepleri', 'destek-talepleri', () => ({ tickets: support.getAll() }));
router.get('/musteri-portali', portalController.renderPortalPage);
page('/pazaryeri-siparisleri', 'marketplace', 'E-Ticaret / Pazaryeri', 'pazaryeri-siparisleri', () => ({
  orders: marketplace.getAll()
}));

// --- Raporlama (alt router'lar) ---
router.use('/raporlar', require('./reportRoutes'));
router.use('/is-zekasi/analiz', require('./analyticsRoutes'));
router.use('/is-zekasi', require('./biRoutes'));

// --- Depolar & E-Fatura sayfaları (kendi POST'larıyla birlikte) ---
router.use(require('./enterpriseRoutes'));

// --- Sistem ---
page('/abonelikler', 'subscriptions', 'SaaS Abonelik Yönetimi', 'abonelikler', () => {
  subscription.checkExpiredSubscriptions();
  const subscriptions = subscription.getAllSubscriptions();
  const active = subscriptions.filter((s) => s.status === 'active');
  return {
    plans: subscription.getAllPlans(), subscriptions,
    activeCount: active.length, totalMrr: sum(active, 'plan_price'), todayStr: today()
  };
});
router.get('/api-yonetimi', (req, res) => {
  const data = integrationController.getIntegrationsData();
  res.render('integrations', { title: 'API & Entegrasyonlar', activePage: 'api-yonetimi', keys: data.keys, webhooks: data.webhooks });
});
page('/loglar', 'logs', 'İşlem Geçmişi / Loglar', 'loglar', () => ({ logs: log.getAll() }));
page('/denetim-loglari', 'audit-logs', 'Denetim Günlükleri', 'denetim-loglari', (req) => {
  const currentFilter = req.query.action || 'ALL';
  return { logs: audit.getAll(currentFilter), currentFilter };
});
page('/kullanicilar', 'users', 'Kullanıcı Yönetimi', 'kullanicilar', () => ({ users: user.getAll() }));
router.get('/sistem-yonetimi', systemController.renderSystemPage);
page('/ayarlar', 'settings', 'Şirket Ayarları', 'ayarlar', (req) => ({
  settings: settings.get(), upgrade: req.query.upgrade === 'true'
}));

module.exports = router;