Bu proje, yazılım geliştirme alanına yeni adım attığım dönemde ortaya çıkardığım ve açık kaynak olarak paylaştığım ilk tam kapsamlı projemdir. Node.js, Express ve SQLite (better-sqlite3) altyapısıyla geliştirilen bu yerel muhasebe sistemi; cari, stok, teklif, irsaliye, fatura ve raporlama akışlarını sade bir yapıda bir araya getirir. Öğrenme ve üretim sürecimin ilk adımı olarak geliştirdiğim bu çalışmaya gelen her türlü geri bildirim, öneri ve katkıya açığım.

Node.js, Express, EJS, Tailwind CSS ve SQLite (better-sqlite3) ile geliştirilmiş, **çok modüllü bir ön muhasebe ve iş yönetimi uygulaması**. Cari, fatura, stok, depo, finans, personel, CRM, proje ve raporlama gibi modülleri tek bir koyu temalı panelde toplar.

> ⚠️ **Bu bir prototip / eğitim amaçlı demodur.** Gerçek muhasebe, vergi veya e-fatura işlemleri için **kullanılamaz**. Kimlik doğrulama yoktur; uygulamayı internete açmayın. Ayrıntılar için [Simülasyon Bileşenleri](#simülasyon--mock-bileşenler) ve [Bilinen Sınırlılıklar](#bilinen-sınırlılıklar) bölümlerine bakın.

## Modüller

| Grup | Modüller |
|---|---|
| **Ticaret** | Cari hesaplar (ekstre), faturalar (alış/satış), teklifler, irsaliyeler (faturaya dönüştürme), hızlı satış (POS), pazaryeri siparişleri |
| **Stok & Üretim** | Stok kartları, çoklu depo ve depolar arası transfer, üretim (reçete / iş emri), kalite kontrol |
| **Finans** | Banka hesapları ve virmanlar, kasa/finans hareketleri, giderler, çek & senet, döviz kurları, masraf & avans, bütçe & hedef |
| **Organizasyon** | Görev dağıtımı, personel & bordro, demirbaşlar, CRM (satış hunisi), projeler, destek talepleri, müşteri portalı |
| **Raporlama** | Raporlar (CSV dışa aktarım), iş zekası, nakit akışı analitiği (grafikler: Chart.js) |
| **Resmi İşlemler** | E-Fatura / E-Arşiv (**simülasyon**) |
| **Sistem** | SaaS abonelik planları, API anahtarları & webhook'lar, işlem/denetim logları, kullanıcılar ve roller, sistem yönetimi (yedekleme, bildirimler), şirket ayarları |

### Paket bazlı erişim (feature gating)

Şirket Ayarları sayfasından seçilen pakete göre sayfa erişimi kısıtlanır; kapalı modüller menüde kilit ikonuyla görünür.

| Paket | Erişim |
|---|---|
| **Başlangıç** | Dashboard, hızlı satış, görevler, cari, stok, fatura, finans, bankalar, abonelikler, ayarlar |
| **Profesyonel** | Başlangıç + depolar, irsaliye, teklif, e-fatura, giderler, masraf yönetimi, personel, demirbaş, çek/senet, destek talepleri |
| **Kurumsal** | Tüm modüller |

Yeni kurulumda varsayılan paket **Kurumsal**'dır. Kısıtlama yalnızca sayfa (GET) rotalarında uygulanır; API uçlarında uygulanmaz.

## Teknolojiler

- **Node.js** (>= 20) ve **Express 4** — sunucu ve REST API (`/api/v1`)
- **EJS** — sunucu taraflı şablonlar
- **Tailwind CSS** (CDN) — koyu tema arayüz; **Font Awesome** ve **Chart.js** (CDN)
- **SQLite** — **better-sqlite3** ile tek dosyalı veritabanı (WAL modu)
- **bcryptjs** — şifre hash'leme, **dotenv** — ortam değişkenleri

## Kurulum ve Çalıştırma

```bash
git clone <depo-adresi>
cd on-muhasebe

npm install
cp .env.example .env      # Windows (PowerShell): Copy-Item .env.example .env

npm start                 # veya geliştirme için: npm run dev
```

Tarayıcıdan **http://localhost:3000** adresini açın.

- Veritabanı ilk çalıştırmada otomatik oluşur (`data/app.db`); tablolar ve varsayılan kayıtlar kendiliğinden hazırlanır.
- Sağlık kontrolü: `GET /health` ve `GET /api/v1/ping`.
- Arayüz Tailwind, Font Awesome ve Chart.js için CDN kullanır; stillerin yüklenmesi için **internet bağlantısı gerekir**.

### Ortam değişkenleri (`.env`)

| Değişken | Varsayılan | Açıklama |
|---|---|---|
| `PORT` | `3000` | Sunucu portu |
| `DB_PATH` | `./data/app.db` | SQLite dosya yolu |
| `NODE_ENV` | `development` | `production` iken genel hata yakalayıcı iç hata mesajını istemciye göstermez |

### Varsayılan hesap

İlk kurulumda `admin` / `123456` (yönetici rolü) kullanıcısı oluşturulur. Arayüzde giriş ekranı **yoktur**; bu hesap yalnızca `POST /api/v1/kullanicilar/login` ucunda kullanılır. Kendi ortamınızın dışında kullanacaksanız şifreyi değiştirin.

## Proje Yapısı

```text
├── src/
│   ├── server.js            # Giriş noktası
│   ├── app.js               # Express yapılandırması
│   ├── config/              # db.js (SQLite), packageMatrix.js (paket → sayfa yetkileri)
│   ├── middlewares/         # company.js (şirket/paket bilgisi), checkPackage.js
│   ├── routes/              # index.js (API), viewRoutes.js (sayfalar), modül rotaları
│   ├── controllers/         # İstek işleyicileri
│   ├── models/              # Tablo tanımları ve SQL sorguları (better-sqlite3)
│   └── views/               # EJS şablonları (+ partials: header, sidebar, footer)
├── public/css/style.css     # Koyu tema form/rozet stilleri
├── data/                    # SQLite dosyası (otomatik oluşur, git'e girmez)
└── backups/                 # Yedekler (otomatik oluşur, git'e girmez)
```

## Simülasyon / Mock Bileşenler

Aşağıdaki özellikler **gerçek bir dış sisteme bağlanmaz**; arayüz akışını göstermek için örnek veri üretir. İlgili sayfalarda da "Simülasyon" uyarısı görünür.

| Özellik | Gerçekte ne yapar? |
|---|---|
| **E-Fatura / GİB** | GİB'e bağlanmaz. Gönderim yerel bir kayıt oluşturur, durum sorgusu rastgele onay (%90) / red (%10) verir, XML çıktısı örnek UBL-TR şablonudur. |
| **Döviz kurları (TCMB)** | TCMB'ye bağlanmaz. Sabit baz değerler etrafında rastgele ±%1 dalgalanma üretir. |
| **Pazaryeri siparişleri** | Trendyol/Hepsiburada vb. API'lere bağlanmaz. "Senkronize et" rastgele örnek sipariş üretir. |
| **API anahtarları ve webhook'lar** | Anahtarlar üretilir ve veritabanında düz metin saklanır ancak API isteklerinde doğrulanmaz. Webhook'lar kaydedilir ama hiçbir olayda tetiklenmez. |
| **Kimlik doğrulama ve roller** | Oturum/JWT yoktur. Rol kontrolü `x-user-role` başlığına güvenir (kolayca taklit edilebilir). Kullanıcılar sayfası bu başlığı otomatik olarak `yonetici` gönderir. |
| **Müşteri portalı** | Giriş yapılmaz; müşteri, açılır listeden seçilerek simüle edilir. |
| **Nakit akışı tahmini** | Gelecek 90 gün dağılımı gerçek vade tarihlerine değil, varsayımsal bir dağılıma dayanır. |

Gerçek olarak çalışan kısımlar: tüm kayıt/CRUD işlemleri, fatura–stok–cari bakiye ilişkileri, depo transferleri, çek/banka/finans hareketleri, raporlar ve CSV dışa aktarım, paket kısıtlaması ve veritabanı yedeği (`VACUUM INTO` ile tutarlı kopya).

## Bilinen Sınırlılıklar

- **Kimlik doğrulama / yetkilendirme yoktur.** Tüm sayfalar ve API uçları herkese açıktır. Yalnızca yerel ortamda deneme amaçlı çalıştırın.
- Paket kısıtlaması yalnızca sayfa rotalarındadır; API uçları korunmaz.
- Tek şirket / tek veritabanı dosyası; çok kullanıcılı eşzamanlı kullanım için tasarlanmamıştır.
- KDV, bordro ve muhasebe hesapları basitleştirilmiştir; mevzuata uygunluk iddiası yoktur.
- Çoklu depoda aynı ürün her depoda ayrı stok satırı olarak tutulur; fatura ürün listesinde birden fazla görünebilir.
- Hızlı satışta (POS) okutulan barkod, **stok kodu** ile eşleştirilir.
- Üst bardaki genel arama kutusu henüz arayüze bağlı değildir (`/api/v1/search` ucu hazırdır).
- Otomatik test yoktur.
- Tailwind CDN (Play CDN) geliştirme içindir; üretim için derlenmiş CSS önerilir.

## Lisans

`package.json` içinde ISC olarak tanımlıdır. Depoya bir `LICENSE` dosyası eklemeniz önerilir.

🇬🇧 English | 🇹🇷 [Türkçe](README.tr.md)

# Pre-Accounting & Business Management (Prototype)

A **multi-module pre-accounting and business management application** built with Node.js, Express, EJS, Tailwind CSS and SQLite (better-sqlite3). It brings customer accounts, invoicing, stock, warehouses, finance, payroll, CRM, projects and reporting together in a single dark-themed dashboard.

> ⚠️ **This is a prototype / educational demo.** It is **not suitable** for real accounting, tax or e-invoice work. There is no authentication; do not expose it to the internet. See [Simulated / Mock Components](#simulated--mock-components) and [Known Limitations](#known-limitations) for details.

## Modules

| Group | Modules |
|---|---|
| **Commerce** | Customer/supplier accounts (statements), invoices (sales/purchase), quotes, waybills (convert to invoice), quick sale (POS), marketplace orders |
| **Stock & Production** | Stock items, multi-warehouse with inter-warehouse transfers, production (recipes / work orders), quality control |
| **Finance** | Bank accounts and transfers, cash/finance transactions, expenses, cheques & notes, exchange rates, expense claims & advances, budgets & goals |
| **Organization** | Task assignment, employees & payroll, fixed assets, CRM (sales funnel), projects, support tickets, customer portal |
| **Reporting** | Reports (CSV export), business intelligence, cash-flow analytics (charts: Chart.js) |
| **Official** | E-Invoice / E-Archive (**simulation**) |
| **System** | SaaS subscription plans, API keys & webhooks, activity/audit logs, users and roles, system management (backup, notifications), company settings |

### Package-based access (feature gating)

Page access is restricted according to the package selected on the Company Settings page; locked modules appear with a lock icon in the menu.

| Package | Access |
|---|---|
| **Starter** (`baslangic`) | Dashboard, quick sale, tasks, customers, stock, invoices, finance, banks, subscriptions, settings |
| **Professional** (`profesyonel`) | Starter + warehouses, waybills, quotes, e-invoice, expenses, expense claims, employees, fixed assets, cheques, support tickets |
| **Enterprise** (`kurumsal`) | All modules |

A fresh installation defaults to the **Enterprise** package. Gating applies to page (GET) routes only, not to API endpoints.

## Tech Stack

- **Node.js** (>= 20) and **Express 4** — server and REST API (`/api/v1`)
- **EJS** — server-side templates
- **Tailwind CSS** (CDN) — dark-theme UI; **Font Awesome** and **Chart.js** (CDN)
- **SQLite** — single-file database via **better-sqlite3** (WAL mode)
- **bcryptjs** — password hashing, **dotenv** — environment variables

## Installation & Running

```bash
git clone <repository-url>
cd on-muhasebe

npm install
cp .env.example .env      # Windows (PowerShell): Copy-Item .env.example .env

npm start                 # or, for development: npm run dev
```

Open **http://localhost:3000** in your browser.

- The database is created automatically on first run (`data/app.db`); tables and default records are prepared on their own.
- Health checks: `GET /health` and `GET /api/v1/ping`.
- The UI loads Tailwind, Font Awesome and Chart.js from CDNs, so an **internet connection is required** for styling.

### Environment variables (`.env`)

| Variable | Default | Description |
|---|---|---|
| `PORT` | `3000` | Server port |
| `DB_PATH` | `./data/app.db` | SQLite file path |
| `NODE_ENV` | `development` | When `production`, the global error handler does not expose internal error messages to the client |

### Default account

On first run an `admin` / `123456` user (administrator role) is created. There is **no login screen** in the UI; this account is only used by the `POST /api/v1/kullanicilar/login` endpoint. Change the password if you use this anywhere other than your own machine.

## Project Structure

```text
├── src/
│   ├── server.js            # Entry point
│   ├── app.js               # Express configuration
│   ├── config/              # db.js (SQLite), packageMatrix.js (package → page permissions)
│   ├── middlewares/         # company.js (company/package info), checkPackage.js
│   ├── routes/              # index.js (API), viewRoutes.js (pages), per-module routes
│   ├── controllers/         # Request handlers
│   ├── models/              # Table definitions and SQL queries (better-sqlite3)
│   └── views/               # EJS templates (+ partials: header, sidebar, footer)
├── public/css/style.css     # Dark-theme form/badge styles
├── data/                    # SQLite file (created automatically, not tracked by git)
└── backups/                 # Backups (created automatically, not tracked by git)
```

## Simulated / Mock Components

The features below **do not connect to any real external system**; they generate sample data to demonstrate the UI flow. The related pages also show a "Simulation" notice.

| Feature | What it actually does |
|---|---|
| **E-Invoice / GİB (Turkish tax authority)** | Does not connect to GİB. Sending creates a local record, status check returns a random approval (90%) / rejection (10%), and the XML output is a sample UBL-TR template. |
| **Exchange rates (TCMB)** | Does not connect to the Central Bank of Turkey. Generates random ±1% fluctuations around fixed base values. |
| **Marketplace orders** | Does not connect to Trendyol/Hepsiburada etc. APIs. "Sync orders" generates random sample orders. |
| **API keys and webhooks** | Keys are generated and stored in plain text in the database but are not validated on API requests. Webhooks are saved but never triggered by any event. |
| **Authentication and roles** | No session/JWT. Role checks trust the `x-user-role` header (easily spoofed). The Users page sends this header automatically as `yonetici` (admin). |
| **Customer portal** | No login; the customer is simulated by choosing from a dropdown. |
| **Cash-flow forecast** | The 90-day outlook is based on an assumed distribution, not on real due dates. |

What really works: all record/CRUD operations, invoice–stock–customer-balance relations, warehouse transfers, cheque/bank/finance transactions, reports and CSV export, package gating, and database backup (consistent copy via `VACUUM INTO`).

## Known Limitations

- **No authentication / authorization.** All pages and API endpoints are open to everyone. Run it locally for demo purposes only.
- Package gating applies to page routes only; API endpoints are not protected.
- Single company / single database file; not designed for concurrent multi-user use.
- VAT, payroll and accounting calculations are simplified; no claim of regulatory compliance.
- In multi-warehouse mode the same product is stored as a separate stock row per warehouse; it may appear more than once in the invoice product list.
- In quick sale (POS), the scanned barcode is matched against the **stock code**.
- The global search box in the top bar is not wired up yet (the `/api/v1/search` endpoint is ready).
- There are no automated tests.
- The Tailwind CDN (Play CDN) is meant for development; compiled CSS is recommended for production.

## License

Defined as ISC in `package.json`. Adding a `LICENSE` file to the repository is recommended.