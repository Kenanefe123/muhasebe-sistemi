// src/controllers/reportController.js
const financeModel = require('../models/financeModel');
const invoiceModel = require('../models/invoiceModel');
const bankModel = require('../models/bankModel');
const chequeModel = require('../models/chequeModel');

// Raporlama yardımcı fonksiyonu (Verileri aylık gruplar ve hesaplar)
const calculateMonthlyData = () => {
  const transactions = financeModel.getAll();
  const invoices = invoiceModel.getAll();
  const bankTransfers = bankModel.getAllTransfers();
  const cheques = chequeModel.getAll();

  const monthlyData = {};

  // Son 12 ayı başlat (boş ay verilerini de görmek için)
  for (let i = 11; i >= 0; i--) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    const monthStr = d.toLocaleString('tr-TR', { month: 'long', year: 'numeric' });
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    monthlyData[key] = { label: monthStr, income: 0, expense: 0, net: 0 };
  }

  // 1. Kasa/Finans Hareketleri
  transactions.forEach(tx => {
    const date = new Date(tx.transaction_date);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    if (monthlyData[key]) {
      if (tx.type === 'income') monthlyData[key].income += tx.amount;
      else monthlyData[key].expense += tx.amount;
    }
  });

  // 2. Faturalar (Satış = Gelir, Alış = Gider) - Tahakkuk Esası
  invoices.forEach(inv => {
    const date = new Date(inv.issue_date);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    if (monthlyData[key]) {
      if (inv.type === 'sale') monthlyData[key].income += inv.total_amount;
      else monthlyData[key].expense += inv.total_amount;
    }
  });

  // 3. Banka Transferleri (Dışarıdan gelen para gelir, dışarıya giden gider)
  bankTransfers.forEach(bt => {
    const date = new Date(bt.transaction_date);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    if (monthlyData[key]) {
      // from_account_id null ise dışarıdan gelmiş, to_account_id null ise dışarıya çıkmış demektir
      if (!bt.from_account_id && bt.to_account_id) monthlyData[key].income += bt.amount;
      if (bt.from_account_id && !bt.to_account_id) monthlyData[key].expense += bt.amount;
    }
  });

  // 4. Çekler (Tahsil edilen gelir, ödenen gider)
  cheques.forEach(ch => {
    if (ch.portfolio_status === 'collected' || ch.portfolio_status === 'paid') {
      const date = new Date(ch.due_date);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      if (monthlyData[key]) {
        if (ch.portfolio_status === 'collected') monthlyData[key].income += ch.amount;
        else monthlyData[key].expense += ch.amount;
      }
    }
  });

  // Net hesapla
  Object.keys(monthlyData).forEach(key => {
    monthlyData[key].net = monthlyData[key].income - monthlyData[key].expense;
  });

  return Object.values(monthlyData);
};

// Ana Raporlama Sayfası
const renderReportsPage = (req, res) => {
  try {
    const monthlyData = calculateMonthlyData();

    // Grafik verileri
    const chartLabels = monthlyData.map(d => d.label);
    const chartIncome = monthlyData.map(d => d.income);
    const chartExpense = monthlyData.map(d => d.expense);
    const chartNet = monthlyData.map(d => d.net);

    // Genel Toplamlar (Tüm zamanlar)
    const totalIncome = chartIncome.reduce((a, b) => a + b, 0);
    const totalExpense = chartExpense.reduce((a, b) => a + b, 0);
    const totalNet = totalIncome - totalExpense;

    // Tablo için ters sıralama (En son ay en üstte)
    const tableData = [...monthlyData].reverse();

    res.render('reports', { 
      title: 'Finansal Raporlar', 
      activePage: 'raporlar',
      monthlyData: tableData,
      chartLabels, chartIncome, chartExpense, chartNet,
      totalIncome, totalExpense, totalNet
    });
  } catch (error) {
    console.error('Rapor oluşturulurken hata:', error);
    res.status(500).send('Sunucu Hatası');
  }
};

// CSV Olarak Dışa Aktar (Excel)
const exportReportCSV = (req, res) => {
  try {
    const monthlyData = calculateMonthlyData();
    
    // Başlıklar
    const headers = ['Ay', 'Toplam Gelir (₺)', 'Toplam Gider (₺)', 'Net Nakit Akışı (₺)'];
    
    // Satırlar
    const rows = monthlyData.map(d => [
      d.label,
      d.income,
      d.expense,
      d.net
    ]);

    // CSV formatına çevir (\uFEFF Türkçe karakterler için BOM ekler)
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    ].join('\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="finansal_rapor.csv"');
    res.status(200).send('\uFEFF' + csvContent);
  } catch (error) {
    res.status(500).send('Dışa aktarma sırasında hata oluştu.');
  }
};

module.exports = { renderReportsPage, exportReportCSV };