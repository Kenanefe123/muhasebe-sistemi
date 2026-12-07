// src/controllers/searchController.js
const db = require('../config/db');

exports.globalSearch = (req, res) => {
    try {
        const query = req.query.q;
        if (!query || query.trim() === '') {
            return res.json({ success: true, data: [] });
        }
        
        const searchTerm = `%${query}%`;
        let results = [];

        // 1. Cariler
        const cariler = db.prepare('SELECT id, name, type FROM cariler WHERE name LIKE ? LIMIT 5').all(searchTerm);
        cariler.forEach(c => results.push({ 
            type: 'Cari', 
            title: c.name, 
            subtitle: c.type === 'customer' ? 'Müşteri' : 'Tedarikçi', 
            url: `/cariler/${c.id}`, 
            icon: 'fa-users' 
        }));

        // 2. Stoklar
        const stoklar = db.prepare('SELECT id, name, code FROM stocks WHERE name LIKE ? OR code LIKE ? LIMIT 5').all(searchTerm, searchTerm);
        stoklar.forEach(s => results.push({ 
            type: 'Stok', 
            title: s.name, 
            subtitle: `Kod: ${s.code || '-'}`, 
            url: `/stoklar`, 
            icon: 'fa-boxes-stacked' 
        }));

        // 3. Faturalar
        const faturalar = db.prepare('SELECT id, invoice_number, total_amount FROM invoices WHERE invoice_number LIKE ? LIMIT 5').all(searchTerm);
        faturalar.forEach(f => results.push({ 
            type: 'Fatura', 
            title: f.invoice_number, 
            subtitle: `${f.total_amount.toLocaleString('tr-TR')} ₺`, 
            url: `/faturalar/${f.id}`, 
            icon: 'fa-file-invoice-dollar' 
        }));

        res.json({ success: true, data: results });
    } catch (error) {
        console.error('Arama hatası:', error);
        res.status(500).json({ success: false, message: 'Sunucu hatası' });
    }
};