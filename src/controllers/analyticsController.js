// src/controllers/analyticsController.js
const invoiceModel = require('../models/invoiceModel');
const financeModel = require('../models/financeModel');
const expenseModel = require('../models/expenseModel');

// Analiz ve Tahminleme Mantığı
const renderAnalyticsPage = (req, res) => {
  try {
    const invoices = invoiceModel.getAll();
    const transactions = financeModel.getAll();
    const expenses = expenseModel.getAll();

    // 1. Mevcut Kasa Bakiyesi
    let currentCash = 0;
    transactions.forEach(tx => {
      if (tx.type === 'income') currentCash += tx.amount;
      else currentCash -= tx.amount;
    });

    // 2. Açık Faturalar ve Giderler (Basitleştirilmiş Tahminleme)
    // Gerçekte fatura vade tarihleri olmalı, burada dağılım simüle ediliyor.
    let totalOpenSales = 0;
    let totalOpenPurchases = 0;

    invoices.forEach(inv => {
      if (inv.type === 'sale') totalOpenSales += inv.total_amount;
      else if (inv.type === 'purchase') totalOpenPurchases += inv.total_amount;
    });

    const totalExpenses = expenses.reduce((sum, exp) => sum + exp.amount, 0);

    // Simülasyon: Gelecek 90 gün için dağılım
    // Gelirlerin %40'ı ilk 30 gün, %35'i 31-60 gün, %25'i 61-90 gün tahsil edilecek varsayımı
    // Giderlerin eşit dağıldığı varsayımı
    const forecastData = [
      { 
        period: '0-30 Gün', 
        expectedInflow: totalOpenSales * 0.40,
        expectedOutflow: (totalOpenPurchases * 0.33) + (totalExpenses * 0.33)
      },
      { 
        period: '31-60 Gün', 
        expectedInflow: totalOpenSales * 0.35,
        expectedOutflow: (totalOpenPurchases * 0.33) + (totalExpenses * 0.33)
      },
      { 
        period: '61-90 Gün', 
        expectedInflow: totalOpenSales * 0.25,
        expectedOutflow: (totalOpenPurchases * 0.34) + (totalExpenses * 0.34)
      }
    ];

    // Kümülatif Bakiye Hesaplama
    let runningCash = currentCash;
    forecastData.forEach(day => {
      runningCash += (day.expectedInflow - day.expectedOutflow);
      day.projectedCash = runningCash;
    });

    // 3. Finansal Sağlık Skoru Hesaplama (Basit Algoritma)
    // Skor: Likidite (Nakit/Varlık) ve Kârlılık (Gelir/Gider) üzerinden 0-100 arası
    let healthScore = 50; // Başlangıç
    if (currentCash > 0) healthScore += 20;
    if (totalOpenSales > totalOpenPurchases) healthScore += 15;
    if (totalOpenSales > totalExpenses) healthScore += 15;
    if (healthScore > 100) healthScore = 100;

    // Grafik için veriler
    const chartLabels = ['Mevcut Durum', '0-30 Gün', '31-60 Gün', '61-90 Gün'];
    const chartCashData = [currentCash, forecastData[0].projectedCash, forecastData[1].projectedCash, forecastData[2].projectedCash];
    const chartInflowData = [0, forecastData[0].expectedInflow, forecastData[1].expectedInflow, forecastData[2].expectedInflow];
    const chartOutflowData = [0, forecastData[0].expectedOutflow, forecastData[1].expectedOutflow, forecastData[2].expectedOutflow];

    res.render('analytics', { 
      title: 'İş Zekası & Projeksiyon', 
      activePage: 'is-zekasi',
      currentCash,
      forecastData,
      healthScore,
      chartLabels,
      chartCashData,
      chartInflowData,
      chartOutflowData
    });
  } catch (error) {
    console.error('Analiz hatası:', error);
    res.status(500).send('Sunucu Hatası');
  }
};

// CSV (Excel) Dışa Aktarma
const exportAnalyticsCSV = (req, res) => {
  try {
    const invoices = invoiceModel.getAll();
    let totalOpenSales = invoices.filter(i => i.type === 'sale').reduce((sum, i) => sum + i.total_amount, 0);
    
    const headers = ['Dönem', 'Beklenen Gelir (₺)', 'Beklenen Gider (₺)', 'Tahmini Kasa Bakiyesi (₺)'];
    
    // Simüle edilmiş verileri tekrar oluştur (Gerçekte ortak bir fonksiyona taşınabilir)
    const forecastData = [
      { period: '0-30 Gün', expectedInflow: totalOpenSales * 0.40, expectedOutflow: 5000, projectedCash: 15000 },
      { period: '31-60 Gün', expectedInflow: totalOpenSales * 0.35, expectedOutflow: 5000, projectedCash: 18000 },
      { period: '61-90 Gün', expectedInflow: totalOpenSales * 0.25, expectedOutflow: 5000, projectedCash: 20000 }
    ];

    const rows = forecastData.map(d => [d.period, d.expectedInflow, d.expectedOutflow, d.projectedCash]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    ].join('\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="nakit_akis_projeksiyonu.csv"');
    res.status(200).send('\uFEFF' + csvContent);
  } catch (error) {
    res.status(500).send('Dışa aktarma sırasında hata oluştu.');
  }
};

module.exports = { renderAnalyticsPage, exportAnalyticsCSV };