<div align="center">

# 💼 KOBİ Nakit Radar AI

### *CodeABI Finans Platformu*

**KOBİ'ler için yapay zeka destekli, gerçek zamanlı nakit akışı takip ve analiz platformu.**  
Google Gemini 3.1 Flash Lite ile güçlendirilmiş finansal içgörüler, otomatik risk skorlaması ve doğal dil ile işlem kaydı.

[![Firebase](https://img.shields.io/badge/Firebase-Hosting-FF6F00?logo=firebase&logoColor=white)](https://kobi-nakit-radar-ai.web.app)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![Gemini](https://img.shields.io/badge/Google_Gemini-3.1_Flash_Lite-4285F4?logo=google&logoColor=white)](https://ai.google.dev)
[![Tailwind](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![License](https://img.shields.io/badge/Lisans-MIT-green)](LICENSE)

🔗 **Canlı Demo:** [https://kobi-nakit-radar-ai.web.app](https://kobi-nakit-radar-ai.web.app)

</div>

---

## 📖 İçindekiler

- [Proje Hakkında](#-proje-hakkında)
- [Özellikler](#-özellikler)
- [Teknoloji Yığını](#-teknoloji-yığını)
- [Mimari](#-mimari)
- [Proje Yapısı](#-proje-yapısı)
- [Firestore Veri Modeli](#-firestore-veri-modeli)
- [API Endpointleri](#-api-endpointleri)
- [Kurulum](#-kurulum)
- [Ortam Değişkenleri](#-ortam-değişkenleri)
- [Deploy](#-deploy)
- [Güvenlik](#-güvenlik)
- [Lisans](#-lisans)

---

## 🎯 Proje Hakkında

KOBİ Nakit Radar AI, küçük ve orta ölçekli işletmelerin günlük nakit akışını takip etmelerine, finansal risklerini önceden görmelerine ve yapay zeka ile daha bilinçli kararlar almalarına yardımcı olan tam yığın (full-stack) bir web uygulamasıdır.

**Temel felsefe:** Karmaşık muhasebe yazılımlarının aksine, bu platform nakit akışı odaklıdır — işletmenizin bugün elinde ne kadar para olduğunu, önümüzdeki 30 günde ne olacağını ve potansiyel riskleri sade ve anlaşılır bir arayüzde sunar.

**Gemini API yapılandırılmamışsa** uygulama tamamen çalışmaya devam eder; yerel JavaScript motorları (yerelSohbet, yerelDonemselAnaliz, yerelGenelDurumAnaliz, yerelIpucu) otomatik olarak devreye girer.

---

## ✨ Özellikler

### 🏠 Ana Sayfa
- Kişiselleştirilmiş hoş geldin bandı: kullanıcı adı, işletme adı, Türkçe tarih
- **Bugünün Özeti:** Günlük gelir, gider ve net nakit kartları; anlık işlem sayacı
- **Son 5 İşlem:** Kronolojik sırayla hızlı önizleme
- **AI Dönemsel Analiz:** Günlük / Haftalık / Aylık dönem seçimi; manuel tetikleme ile gelir/gider özeti, risk skoru, bulgular ve aksiyon önerileri
- Yeni kullanıcılar için onboarding rehberi

### 📊 Özet (Dashboard)
- 4 canlı KPI kartı: Toplam Gelir, Toplam Gider, Net Bakiye, Risk Skoru
- **Risk Skoru algoritması:** `(Toplam Gider / Toplam Gelir) × 100`
  - 🟢 `< %60` → Sağlıklı
  - 🟡 `%60–85` → Dikkat
  - 🔴 `> %85` → Kritik
- **AI İpucu:** Gemini aktifse bulut analizi, değilse yerel motor
- **30 Günlük Projeksiyon:** Tekrarlayan işlemler ve bekleyen tahsilatlar dahil hesaplanır
- Genel nakit durum analizi ve ödeme takvimi

### 🧾 İşlemler
- Kronolojik işlem listesi; sayfa başına 10 kayıt, tam sayfalama
- **Tarih aralığı filtresi:** Başlangıç–bitiş tarih seçimi
- Gelir/Gider görsel denge barı: SAĞLIKLI / DİKKAT / KRİTİK etiketi
- Durum renk kodlaması:
  - 🟢 **Kesin** — gerçekleşmiş işlem
  - 🟡 **Beklenen** — planlı işlem
  - 🔴 **Gecikmiş** — vadesi geçmiş tahsilat/ödeme
- Yeşil/kırmızı nokta ile gelir/gider ayrımı

### 📈 Analiz & Raporlama
- **Pasta Grafik:** Kategori bazlı gelir veya gider dağılımı; dilime tıklayarak vurgulama
- **Nakit Akışı Grafiği:** Aylık bazda Alan (AreaChart) veya Sütun (BarChart) görünümü
- **Karşılaştırma Grafiği:** Kategori başına gelir vs. gider yan yana sütun grafiği
- Gelirler / Giderler / Tüm İşlemler sekme filtresi
- **Excel Dışa Aktarma:** 3 sekmeli çalışma kitabı (Özet, Gelirler, Giderler)
- **PDF Dışa Aktarma:** Türkçe karakter tam desteği; kapak bilgileri + işlem tablosu + kategori özeti

### 📥 Veri Girişi
| Alan | Seçenekler |
|---|---|
| İşlem Tipi | Giriş (Gelir) / Çıkış (Gider) |
| Durum | Kesin / Beklenen / Gecikmiş |
| Tekrarlama | Yok / Haftalık / Aylık |
| Güven Seviyesi | Yüksek / Orta / Düşük |

- **CSV yükleme:** PapaParse ile sürükle-bırak veya dosya seç
- **Excel yükleme:** xlsx kütüphanesi ile `.xlsx` / `.xls` desteği
- Beklenen CSV sütunları: `başlık, tutar, tip, kategori, tarih, durum, tekrarlama`
- İşletme profili: şirket adı, kasa bakiyesi, günlük ortalama satış
- Tablo içi arama, kategori ve tip filtreleri
- Satır içi düzenleme ve silme

### 🤖 AI Finans Asistanı
Ekranın sağ alt köşesindeki turuncu ✦ butonuyla açılır; 3 güçlü araç sunar:

#### 💬 Sohbet Sekmesi
- Her mesajda kullanıcının **anlık finansal bağlamı otomatik eklenir:** toplam gelir, gider, net bakiye, risk skoru, 30 günlük projeksiyon
- Kullanım örnekleri:
  - *"Bu ay en fazla harcadığım kategori hangisi?"*
  - *"Nakit açığımı kapatmak için ne yapmalıyım?"*
  - *"Önümüzdeki ay riskli miyim?"*
- Sohbet geçmişi Firestore'da aylık arşivlenir
- Gemini yoksa → `yerelSohbet.js` motoru finansal bağlamı analiz ederek yanıt üretir

#### 📊 Senaryo Sekmesi
- Varsayımsal nakit akışı analizi: *"Bu ay 30.000 TL ekstra gider çıkarsa ne olur?"*
- Mevcut işlemler + senaryo değişkeni birleştirilerek 30 günlük etki hesaplanır
- Risk noktaları, kritik günler ve önerilen önlemler listelenir
- En kötü / en iyi durum karşılaştırması

#### ✍️ Metin → Olay Sekmesi
- Doğal dil → yapılandırılmış işlem kaydı dönüşümü
- Örnek girişler:
  - *"Bugün tedarikçiye 8.500 TL ödedim"*
  - *"Geçen hafta müşteriden 15.000 TL tahsilat yaptım"*
  - *"3 ay boyunca aylık 2.000 TL kira çıkışı var"*
- Çıktı: başlık, tutar, tip, kategori, tarih, tekrarlama
- Önizleme + düzenleme sonrası tek tıkla Firestore'a kaydet
- Toplu giriş desteği: birden fazla işlem tek mesajda

### 🔐 Kimlik Doğrulama & Hesap Yönetimi
- **Google OAuth popup** ile tek tıkla giriş
- **E-posta + Şifre** kaydı ve girişi
- **OTP ile şifre sıfırlama:** EmailJS üzerinden 6 haneli kod; 5 dakika geçerlilik
- Google hesabına e-posta/şifre bağlama
- Ad soyad güncelleme (Firebase Auth profili)
- Güvenli şifre değiştirme (mevcut şifre doğrulaması)

---

## 🛠️ Teknoloji Yığını

### Frontend
| Teknoloji | Versiyon | Rol |
|---|---|---|
| **React** | 19 | UI framework |
| **Vite** | 8 | Build tool & dev server |
| **Tailwind CSS** | 4 | Utility-first stil sistemi |
| **Framer Motion** | 12 | Akıcı animasyonlar ve geçişler |
| **Recharts** | 3 | Grafik kütüphanesi (AreaChart, BarChart, PieChart) |
| **React Router DOM** | 7 | Client-side yönlendirme |
| **Lucide React** | latest | SVG ikon seti |
| **Firebase JS SDK** | 12 | Authentication + Firestore gerçek zamanlı DB |
| **xlsx** | 0.18 | Excel okuma ve yazma |
| **jsPDF + autotable** | 4 / 5 | PDF oluşturma ve tablo render |
| **PapaParse** | 5 | CSV parse |

### Backend
| Teknoloji | Versiyon | Rol |
|---|---|---|
| **Express.js** | 4 | REST API sunucusu |
| **@google/generative-ai** | 0.21 | Gemini API SDK |
| **Firebase Admin SDK** | 12 | Server-side token doğrulama |
| **dotenv** | 16 | Ortam değişkeni yönetimi |
| **cors** | 2 | CORS politikası |

### Platform & Altyapı
| Servis | Kullanım |
|---|---|
| **Firebase Hosting** | Frontend static dosya barındırma |
| **Firebase Firestore** | Gerçek zamanlı NoSQL veritabanı |
| **Firebase Auth** | Kullanıcı yönetimi |
| **Google Gemini 3.1 Flash Lite** | AI analiz motoru |
| **EmailJS** | OTP e-posta gönderimi |

---

## 🏗️ Mimari

```
┌─────────────────────────────────────────────────────────────┐
│                    KULLANICI TARAYICISI                     │
│  React 19 + Vite 8 + Tailwind CSS 4 + Framer Motion        │
│                                                             │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────┐  │
│  │ AnaSayfa │ │  Özet    │ │ İşlemler │ │KategoriAnaliz│  │
│  └──────────┘ └──────────┘ └──────────┘ └──────────────┘  │
│  ┌──────────┐ ┌──────────────────────────────────────────┐  │
│  │VeriGirişi│ │     AI Asistan (Sohbet/Senaryo/NL)      │  │
│  └──────────┘ └──────────────────────────────────────────┘  │
└─────────┬─────────────────────────────────┬────────────────┘
          │ Firebase JS SDK (Auth+Firestore) │ fetch() → /api
          ▼                                 ▼
┌─────────────────────┐   ┌────────────────────────────────────┐
│  FIREBASE SERVICES  │   │      EXPRESS BACKEND (Node.js)     │
│                     │   │                                    │
│  ┌───────────────┐  │   │  ┌──────────────────────────────┐ │
│  │ Firebase Auth │  │   │  │ POST /api/gemini/chat         │ │
│  └───────────────┘  │   │  │ POST /api/gemini/senaryo      │ │
│  ┌───────────────┐  │   │  │ POST /api/gemini/dogal-dil    │ │
│  │   Firestore   │  │   │  │ POST /api/gemini/donemsel     │ │
│  │  users/{uid}  │  │   │  │ POST /api/gemini/genel-durum  │ │
│  │  nakitOlaylari│  │   │  │ POST /api/gemini/insight      │ │
│  │  chatGecmisi  │  │   │  │ POST /api/otp/send            │ │
│  └───────────────┘  │   │  │ POST /api/otp/verify          │ │
│                     │   │  └──────────────────────────────┘ │
└─────────────────────┘   │  ┌──────────────────────────────┐ │
                          │  │   Firebase Admin (JWT verify) │ │
                          │  └──────────────────────────────┘ │
                          │  ┌──────────────────────────────┐ │
                          │  │  Google Gemini 3.1 Flash Lite  │ │
                          │  └──────────────────────────────┘ │
                          └────────────────────────────────────┘
```

**Fallback Akışı:** Gemini API yapılandırılmamışsa veya rate limit aşılırsa frontend servisleri (`yerelSohbet.js`, `yerelDonemselAnaliz.js`, `yerelGenelDurumAnaliz.js`, `yerelIpucu.js`) otomatik olarak devreye girer. Uygulama hiçbir zaman blank ekran göstermez.

---

## 📁 Proje Yapısı

```
kobi_nakit_radar_ai/
│
├── 📄 index.html
├── 📄 vite.config.js          # COOP headers, React + Tailwind plugin
├── 📄 firebase.json           # Hosting + Firestore rules config
├── 📄 firestore.rules         # Kullanıcı bazlı okuma/yazma kuralları
├── 📄 package.json
│
├── 📂 public/
│   └── fonts/                 # Yerel fontlar
│
├── 📂 src/
│   ├── 📄 firebase.js         # Firebase init (Auth + Firestore)
│   ├── 📄 index.css           # Global stiller
│   │
│   ├── 📂 pages/
│   │   ├── main.jsx           # React root, BrowserRouter
│   │   ├── App.jsx            # Auth akışı: giriş / kayıt / OTP / şifre sıfırlama
│   │   ├── Dashboard.jsx      # Ana layout (Navbar + Outlet) + Özet sayfası
│   │   ├── AnaSayfa.jsx       # Ana sayfa: bugün özeti, son işlemler, AI dönemsel analiz
│   │   ├── Islemler.jsx       # İşlem listesi, tarih filtresi, sayfalama
│   │   ├── KategoriAnaliz.jsx # Grafikler (pasta, alan, sütun) + Excel/PDF export
│   │   ├── VeriGirisi.jsx     # İşletme bilgileri, CSV/Excel import, CRUD işlemleri
│   │   ├── FloatingFinansAsistani.jsx  # AI Asistan paneli (Sohbet / Senaryo / Metin→Olay)
│   │   ├── BackgroundAnimation.jsx    # Arka plan animasyonu
│   │   └── YardimPaneli.jsx           # Kullanım kılavuzu modal
│   │
│   ├── 📂 services/
│   │   ├── firestore.js       # Tüm Firestore CRUD operasyonları
│   │   ├── gemini.js          # Backend API çağrıları (Gemini proxy)
│   │   ├── nakitTahmin.js     # 30 günlük projeksiyon motoru (saf JS, bağımlılıksız)
│   │   ├── yerelSohbet.js     # Yerel AI sohbet motoru (Gemini fallback)
│   │   ├── yerelDonemselAnaliz.js   # Yerel dönemsel analiz (Gemini fallback)
│   │   ├── yerelGenelDurumAnaliz.js # Yerel genel durum analizi (Gemini fallback)
│   │   └── yerelIpucu.js      # Yerel AI ipucu üreteci (Gemini fallback)
│   │
│   └── 📂 utils/
│       ├── csvImport.js       # CSV dosyası parse ve doğrulama
│       └── excelImport.js     # Excel dosyası parse ve doğrulama
│
└── 📂 backend/
    ├── 📄 package.json
    │
    └── 📂 src/
        ├── index.js           # Express sunucu, CORS, route kayıtları
        ├── firebaseAdmin.js   # Firebase Admin SDK lazy init
        │
        ├── 📂 middleware/
        │   └── auth.js        # JWT Bearer token doğrulama middleware
        │
        ├── 📂 routes/
        │   ├── gemini.js      # /api/gemini/* — tüm AI endpoint'leri
        │   └── otp.js         # /api/otp/send ve /api/otp/verify
        │
        └── 📂 prompts/        # Gemini için prompt şablonları
            ├── index.js       # Tüm builder'ları re-export
            ├── chat.js        # Sohbet prompt builder
            ├── senaryo.js     # Senaryo analizi prompt builder
            ├── dogalDilOlay.js # Metin → Olay prompt builder
            ├── donemselAnaliz.js # Dönemsel analiz prompt builder
            ├── genelDurumAnaliz.js # Genel durum prompt builder
            ├── nakitInsight.js # KPI ipucu prompt builder
            └── tahsilat.js    # Tahsilat analizi prompt builder
```

---

## 🗄️ Firestore Veri Modeli

```
users/
└── {uid}/                          ← Firebase Auth UID
    │   isletmeAdi: string
    │   mevcutKasa: number          ← Güncel kasa bakiyesi (TL)
    │   gunlukSatis: number         ← Ortalama günlük satış (projeksiyon için)
    │   updatedAt: Timestamp
    │
    ├── nakitOlaylari/
    │   └── {olayId}/
    │       ├── baslik: string
    │       ├── tutar: number
    │       ├── tip: "giriş" | "çıkış"
    │       ├── kategori: string
    │       ├── tarih: string       ← "YYYY-MM-DD"
    │       ├── durum: "Kesin" | "Beklenen" | "Gecikmiş"
    │       ├── tekrarlama: "Yok" | "Haftalık" | "Aylık"
    │       ├── guvenSeviyesi: "Yüksek" | "Orta" | "Düşük"
    │       └── createdAt: Timestamp
    │
    └── chatGecmisi/
        └── {docId}/
            ├── role: "user" | "assistant"
            ├── content: string
            └── timestamp: Timestamp
```

**Güvenlik Kuralları:** Her kullanıcı yalnızca kendi `users/{uid}` belgesi ve alt koleksiyonlarına erişebilir. Kimlik doğrulaması olmayan istekler reddedilir.

---

## 🔌 API Endpointleri

Tüm `POST /api/gemini/*` endpoint'leri `Authorization: Bearer <Firebase ID Token>` başlığı gerektirir.

### Kimlik Doğrulama
| Method | Endpoint | Açıklama |
|---|---|---|
| `POST` | `/api/otp/send` | E-postaya 6 haneli OTP gönderir (EmailJS) |
| `POST` | `/api/otp/verify` | OTP kodunu doğrular |

### Gemini AI
| Method | Endpoint | Açıklama |
|---|---|---|
| `POST` | `/api/gemini/insight` | Nakit akışı AI ipucu üretir |
| `POST` | `/api/gemini/chat` | Finansal bağlamla sohbet yanıtı üretir |
| `POST` | `/api/gemini/senaryo` | Varsayımsal senaryo analizi yapar |
| `POST` | `/api/gemini/dogal-dil-olay` | Doğal dil → yapılandırılmış işlem dönüşümü |
| `POST` | `/api/gemini/donemsel-analiz` | Dönemsel (günlük/haftalık/aylık) analiz |
| `POST` | `/api/gemini/genel-durum` | 30 günlük genel durum raporu |
| `POST` | `/api/gemini/tahsilat` | Gecikmiş tahsilat analizi |

### Sağlık Kontrolü
| Method | Endpoint | Açıklama |
|---|---|---|
| `GET` | `/api/health` | Sunucu durumu ve timestamp döner |

---

## ⚙️ Kurulum

### Gereksinimler
- **Node.js** 18 veya üzeri
- **Firebase projesi:** Authentication (Email/Password + Google) ve Firestore etkin
- **Google Gemini API anahtarı** *(isteğe bağlı — olmadan da çalışır)*
- **EmailJS hesabı** *(OTP şifre sıfırlama için)*

### 1. Repoyu klonla

```bash
git clone https://github.com/batuhnduzgun/kobi_nakit_radar_ai.git
cd kobi_nakit_radar_ai
```

### 2. Frontend bağımlılıklarını yükle

```bash
npm install
```

### 3. Backend bağımlılıklarını yükle

```bash
cd backend && npm install
```

### 4. Ortam değişkenlerini ayarla

`backend/.env` dosyasını oluştur (aşağıdaki [Ortam Değişkenleri](#-ortam-değişkenleri) bölümüne bak).

### 5. Uygulamayı başlat

**Terminal 1 — Frontend:**
```bash
# Proje kök dizininde
npm run dev
# → http://localhost:5173
```

**Terminal 2 — Backend:**
```bash
cd backend
npm run dev
# → http://localhost:3001
```

---

## 🔑 Ortam Değişkenleri

`backend/.env` dosyası oluştur ve şu değerleri doldur:

```env
# ── Sunucu ──────────────────────────────────────────────────────────
PORT=3001

# Virgülle ayrılmış izinli origin'ler
CORS_ORIGIN=http://localhost:5173,https://kobi-nakit-radar-ai.web.app

# ── Google Gemini ────────────────────────────────────────────────────
# https://aistudio.google.com adresinden alabilirsin
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-3.1-flash-lite

# Oran limiti aşılırsa sırayla denenir (virgülle ayrılmış)
GEMINI_FALLBACK_MODELS=gemini-1.5-flash,gemini-1.5-pro

# ── Firebase Admin SDK ───────────────────────────────────────────────
# Firebase Console → Proje Ayarları → Hizmet Hesapları → Yeni Özel Anahtar Oluştur
# JSON içeriğini tek satır hale getirerek buraya yapıştır
FIREBASE_SERVICE_ACCOUNT={"type":"service_account","project_id":"..."}

# ── EmailJS (OTP şifre sıfırlama) ───────────────────────────────────
# https://www.emailjs.com → Email Services + Templates
EMAILJS_SERVICE_ID=service_xxxxxxx
EMAILJS_TEMPLATE_ID=template_xxxxxxx
EMAILJS_PUBLIC_KEY=your_public_key
EMAILJS_PRIVATE_KEY=your_private_key
```

> ⚠️ `.env` dosyasını asla `git commit` etme. `.gitignore`'da zaten hariç tutulmuştur.

---

## 🚀 Deploy

### Frontend — Firebase Hosting

```bash
# Production build
npm run build

# Firebase CLI ile deploy (ilk seferde: npm install -g firebase-tools && firebase login)
firebase deploy --only hosting
```

### Backend — Render / Railway / Cloud Run

1. Backend klasörünü ayrı bir repo veya monorepo olarak deploy et
2. Platform ortam değişkenlerini `backend/.env` içeriğiyle doldur
3. `CORS_ORIGIN`'e production frontend URL'ini ekle:
   ```
   CORS_ORIGIN=https://kobi-nakit-radar-ai.web.app
   ```
4. `src/firebase.js` içindeki `authDomain` değerini kendi Firebase projen ile güncelle

---

## 🔒 Güvenlik

| Katman | Uygulama |
|---|---|
| **API Anahtarı Koruması** | Gemini API anahtarı yalnızca backend'de tutulur; frontend'e hiçbir zaman gönderilmez |
| **JWT Doğrulama** | Her Gemini API isteği Firebase Admin SDK ile sunucu tarafında doğrulanır |
| **Firestore Kuralları** | Kullanıcı yalnızca kendi `users/{uid}` verisine erişebilir; çapraz erişim reddedilir |
| **CORS Whitelist** | Backend yalnızca `.env`'de tanımlı origin'lere cevap verir |
| **OTP Güvenliği** | Kodlar sunucu belleğinde 5 dakika saklanır; doğrulama sonrası silinir |
| **Veri Doğrulama** | OTP endpoint'inde e-posta format kontrolü; tüm isteklerde body validasyonu |
| **HTTPS** | Firebase Hosting ve modern deploy platformları otomatik TLS sağlar |

---

## 📄 Lisans

Bu proje **MIT Lisansı** altında dağıtılmaktadır.

---

<div align="center">

## 👥 Ekip

| | İsim |
|---|---|
| 👨‍💻 | **Batuhan Düzgün** |
| 👨‍💻 | **Alper Hayır** |
| 👨‍💻 | **İlyas Meral** |

---

**CodeABI Finans Platformu**  
Sorularınız için: [codeabii2026@gmail.com](mailto:codeabii2026@gmail.com)

</div>
