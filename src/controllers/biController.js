// src/controllers/biController.js
const db = require('../config/db');

const renderBIPage = (req, res) => {
  try {
    // 1. Özet KPI'lar
    const totalIncome = db.prepare("SELECT SUM(amount) as total FROM transactions WHERE type = 'income'").get().total || 0;
    const totalExpense = db.prepare("SELECT SUM(amount) as total FROM transactions WHERE type = 'expense'").get().total || 0;
    const netProfit = totalIncome - totalExpense;

    // 2. Aylık Gelir ve Gider Dağılımı (Son 6 Ay)
    const monthlyData = {};
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const monthStr = d.toLocaleString('tr-TR', { month: 'short', year: '2-digit' });
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      monthlyData[key] = { label: monthStr, income: 0, expense: 0 };
    }

    // Faturalar (Satış = Gelir, Alış = Gider)
    const invoices = db.prepare("SELECT strftime('%Y-%m', issue_date) as month, type, SUM(total_amount) as total FROM invoices GROUP BY month, type").all();
    invoices.forEach(inv => {
      if (monthlyData[inv.month]) {
        if (inv.type === 'sale') monthlyData[inv.month].income += inv.total;
        else monthlyData[inv.month].expense += inv.total;
      }
    });

    // Giderler tablosundan giderler
    const expenses = db.prepare("SELECT strftime('%Y-%m', date) as month, SUM(amount) as total FROM expenses GROUP BY month").all();
    expenses.forEach(exp => {
      if (monthlyData[exp.month]) monthlyData[exp.month].expense += exp.total;
    });

    const chartLabels = Object.values(monthlyData).map(d => d.label);
    const chartIncome = Object.values(monthlyData).map(d => d.income);
    const chartExpense = Object.values(monthlyData).map(d => d.expense);

    // 3. Gider Kategori Dağılımı (Pasta Grafiği)
    const expenseCategories = db.prepare("SELECT category, SUM(amount) as total FROM expenses GROUP BY category").all();
    const pieLabels = expenseCategories.map(e => e.category);
    const pieData = expenseCategories.map(e => e.total);

    // 4. En Çok Satan İlk 5 Ürün
    // Fatura kalemleri veya POS satışlarından çekebiliriz. Fatura kalemleri üzerinden gidiyoruz.
    const topProducts = db.prepare(`
      SELECT s.name, SUM(ii.quantity) as total_qty, SUM(ii.total_price) as total_revenue
      FROM invoice_items ii
      JOIN stocks s ON ii.stock_id = s.id
      GROUP BY s.id
      ORDER BY total_qty DESC
      LIMIT 5
    `).all();

    res.render('business-intelligence', { 
      title: 'İş Zekası & Raporlar', 
      activePage: 'is-zekasi',
      totalIncome,
      totalExpense,
      netProfit,
      chartLabels,
      chartIncome,
      chartExpense,
      pieLabels,
      pieData,
      topProducts
    });
  } catch (error) {
    console.error('BI Rapor Hatası:', error);
    res.status(500).send('Sunucu Hatası');
  }
};

module.exports = { renderBIPage };