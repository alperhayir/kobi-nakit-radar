import React, { useState, useEffect } from "react";
import { Outlet, NavLink, useLocation } from "react-router-dom";
import { signOut } from "firebase/auth";
import { auth } from "./firebase";
import { motion, AnimatePresence } from "framer-motion";
import {
  TrendingUp, TrendingDown, Wallet, Activity,
  ScanLine, Sparkles, RefreshCw, AlertTriangle,
  CheckCircle2, ArrowUpRight, ArrowDownRight,
  LayoutDashboard, BarChart2, Receipt, PlusCircle,
  User, Save, X, LogOut, PieChart, HelpCircle,
  BookOpen, UploadCloud, Filter, BarChart, FileText, Home
} from "lucide-react";
import BackgroundAnimation from "./BackgroundAnimation";
import logoSvg from "./assets/logo.svg";
import { subscribeToNakitOlaylari, getIsletmeBilgileri, saveIsletmeBilgileri, seedDemoDataIfNeeded } from "./services/firestore";

const fmt = (n) =>
  new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 0 }).format(n);

const container = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08, delayChildren: 0.1 } },
};
const item = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 320, damping: 26 } },
};

// ── KPI Card ───────────────────────────────────────────────────────
function KpiCard({ label, value, icon: Icon, color, trend, delay }) {
  const isPositive = trend >= 0;
  return (
    <motion.div
      variants={item}
      className="bg-[#0C1829]/80 backdrop-blur border border-white/8 rounded-3xl p-5 relative overflow-hidden"
    >
      <div className={`absolute -top-6 -right-6 w-24 h-24 ${color} rounded-full blur-2xl opacity-20`} />
      <div className="flex items-start justify-between mb-3">
        <div className={`p-2.5 rounded-2xl ${color} bg-opacity-15 border border-opacity-20 border-current`}>
          <Icon className={`w-5 h-5 ${color.replace("bg-", "text-")}`} />
        </div>
        {trend !== undefined && (
          <span className={`flex items-center gap-1 text-[10px] font-black px-2 py-1 rounded-full ${isPositive ? "bg-emerald-500/15 text-emerald-400" : "bg-red-500/15 text-red-400"}`}>
            {isPositive ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
            {Math.abs(trend)}%
          </span>
        )}
      </div>
      <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest mb-1">{label}</p>
      <motion.p
        className="text-white text-xl font-black tracking-tight"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: delay + 0.3 }}
      >
        {value}
      </motion.p>
    </motion.div>
  );
}

// ── AI Insight ─────────────────────────────────────────────────────
function AiInsight({ riskScore }) {
  const [loading, setLoading] = useState(false);
  const [insight, setInsight] = useState(null);

  const insights = [
    { icon: AlertTriangle, color: "text-amber-400", text: "10 Mayıs ve 20 Mayıs tarihlerinde giderler geliri aşmış. Bu tarihlere dikkat edin." },
    { icon: CheckCircle2, color: "text-emerald-400", text: "1 Mayıs ve 25 Mayıs güçlü nakit akışı gösteriyor. Bu dönemlerde yatırım fırsatı değerlendirilebilir." },
    { icon: TrendingDown, color: "text-red-400", text: `Toplam gider/gelir oranınız %${riskScore}. Gider kontrolü için bütçe limiti tanımlamanız önerilir.` },
  ];

  const loadInsight = () => {
    setLoading(true);
    setInsight(null);
    setTimeout(() => {
      const random = insights[Math.floor(Math.random() * insights.length)];
      setInsight(random);
      setLoading(false);
    }, 1400);
  };

  useEffect(() => { loadInsight(); }, []);

  return (
    <div className="bg-gradient-to-br from-amber-500/8 to-yellow-600/4 border border-amber-500/20 rounded-3xl p-5 space-y-3 bg-[#0C1829]">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-400" />
          <span className="text-[10px] font-black text-amber-400 uppercase tracking-widest">AI Nakit Analizi</span>
        </div>
        <motion.button
          whileTap={{ scale: 0.88 }}
          onClick={loadInsight}
          disabled={loading}
          className="text-slate-500 hover:text-amber-400 transition-colors disabled:opacity-40"
        >
          <motion.div animate={loading ? { rotate: 360 } : { rotate: 0 }} transition={loading ? { duration: 1, repeat: Infinity, ease: "linear" } : {}}>
            <RefreshCw className="w-3.5 h-3.5" />
          </motion.div>
        </motion.button>
      </div>

      <AnimatePresence mode="wait">
        {loading ? (
          <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex gap-1.5 py-2">
            {[0, 1, 2, 3].map((i) => (
              <motion.div
                key={i}
                className="h-2 bg-amber-500/25 rounded-full"
                style={{ width: `${[60, 90, 45, 75][i]}%` }}
                animate={{ opacity: [0.3, 0.8, 0.3] }}
                transition={{ duration: 1, repeat: Infinity, delay: i * 0.15 }}
              />
            ))}
          </motion.div>
        ) : insight ? (
          <motion.div
            key="insight"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="flex gap-3"
          >
            <insight.icon className={`w-4 h-4 mt-0.5 shrink-0 ${insight.color}`} />
            <p className="text-slate-300 text-xs leading-relaxed">{insight.text}</p>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

// ── Profil Paneli ──────────────────────────────────────────────────
function ProfilPaneli({ user, onClose }) {
  const [displayName, setDisplayName] = useState(user.displayName || "");
  const [saved, setSaved] = useState(false);

  const handleSave = async () => {
    try {
      const { updateProfile } = await import("firebase/auth");
      await updateProfile(auth.currentUser, { displayName });
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />
      <motion.div
        initial={{ scale: 0.93, opacity: 0, y: 24 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.93, opacity: 0, y: 24 }}
        transition={{ type: "spring", stiffness: 360, damping: 30 }}
        className="relative bg-[#0C1829] border border-[#1E3A5F] rounded-3xl p-7 w-full max-w-md shadow-2xl z-10"
      >
        <button onClick={onClose} className="absolute top-5 right-5 text-slate-500 hover:text-white transition-colors">
          <X className="w-5 h-5" />
        </button>

        <div className="flex flex-col items-center gap-3 mb-7">
          <div className="w-16 h-16 rounded-full bg-amber-500/15 border-2 border-amber-500/30 flex items-center justify-center text-2xl font-black text-amber-300">
            {(displayName || user.email || "?")[0].toUpperCase()}
          </div>
          <div className="text-center">
            <p className="font-black text-white text-lg">{displayName || "Kullanıcı"}</p>
            <p className="text-slate-500 text-xs">{user.email}</p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-slate-500 text-[10px] font-black uppercase tracking-widest">Ad Soyad</label>
            <input
              type="text"
              value={displayName}
              onChange={e => setDisplayName(e.target.value)}
              placeholder="Adınızı girin"
              className="w-full bg-[#071020]/80 border border-[#1E3A5F] p-3.5 rounded-2xl outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500/50 transition-all text-sm text-white placeholder:text-slate-600"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-slate-500 text-[10px] font-black uppercase tracking-widest">E-posta</label>
            <input
              type="email"
              value={user.email || ""}
              disabled
              className="w-full bg-[#071020]/40 border border-[#1E3A5F]/50 p-3.5 rounded-2xl text-sm text-slate-500 cursor-not-allowed"
            />
          </div>

          <div className="flex gap-3 pt-1">
            <motion.button
              whileHover={{ scale: 1.02, boxShadow: "0 0 24px rgba(245,158,11,0.2)" }}
              whileTap={{ scale: 0.97 }}
              onClick={handleSave}
              className="flex-1 flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-400 text-[#06090F] font-black py-3 rounded-2xl text-sm transition-colors"
            >
              <Save className="w-4 h-4" /> Kaydet
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => { signOut(auth); onClose(); }}
              className="flex items-center gap-2 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 font-black px-4 py-3 rounded-2xl text-sm transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </motion.button>
          </div>

          <AnimatePresence>
            {saved && (
              <motion.p
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex items-center gap-1.5 text-emerald-400 text-xs font-bold justify-center"
              >
                <CheckCircle2 className="w-4 h-4" /> Değişiklikler kaydedildi!
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ── Yardım Paneli ─────────────────────────────────────────────────
const YARDIM_BOLUMLER = [
  {
    id: "ozet",
    icon: Home,
    baslik: "Özet",
    renk: "text-amber-400",
    bg: "bg-amber-500/10 border-amber-500/20",
    aciklama: "Ana kontrol paneliniz. Toplam gelir, gider, net bakiye ve risk skorunuzu anlık olarak takip edebilirsiniz.",
    adimlar: [
      "Toplam Gelir: Sisteme girilen tüm nakit girişlerinin toplamı.",
      "Toplam Gider: Sisteme girilen tüm nakit çıkışlarının toplamı.",
      "Net Bakiye: Gelir eksi gider farkı. Pozitif değer sağlıklı nakit akışını gösterir.",
      "Risk Skoru: Gider/Gelir oranı. %60 altı yeşil, %85 üstü kritik seviyeyi ifade eder.",
      "AI Analizi: Verilerinize göre otomatik üretilen nakit akış tespitleri.",
    ],
  },
  {
    id: "islemler",
    icon: FileText,
    baslik: "İşlemler",
    renk: "text-blue-400",
    bg: "bg-blue-500/10 border-blue-500/20",
    aciklama: "Tüm nakit olaylarınızın liste görünümü. Gelir-gider dengesi çubuğu ile finansal durumunuzu hızlı değerlendirin.",
    adimlar: [
      "Gelir/Gider Dengesi: Ortada sıfır noktasına göre yeşil (gelir) ve kırmızı (gider) taraflı çubuk gösterir.",
      "İşlem Listesi: Tarihe göre sıralı tüm nakit olayları görüntülenir.",
      "Sayfalama: 10 işlem görünür, daha fazlası için önceki/sonraki butonlarını kullanın.",
    ],
  },
  {
    id: "analiz",
    icon: BarChart,
    baslik: "Analiz",
    renk: "text-purple-400",
    bg: "bg-purple-500/10 border-purple-500/20",
    aciklama: "Kategoriye göre derin finansal analiz ve nakit akış grafikleri. Excel ve PDF export imkânı sunar.",
    adimlar: [
      "Gelirler / Giderler / Tüm İşlemler: Sekme seçerek pasta grafik ve kategori dağılımını filtreleyin.",
      "Nakit Akışı: Alan (AreaChart) veya Sütun (BarChart) görünümü arasında geçiş yapın.",
      "Karşılaştırma: Kategori bazlı gelir-gider yan yana bar grafiği.",
      "İndir butonu: Excel (3 sayfalı) veya PDF (klasik, Türkçe destekli) formatında rapor alın.",
    ],
  },
  {
    id: "veriGirisi",
    icon: BookOpen,
    baslik: "Veri Girişi",
    renk: "text-emerald-400",
    bg: "bg-emerald-500/10 border-emerald-500/20",
    aciklama: "İşletme bilgilerinizi güncelleyin, nakit olayları ekleyip düzenleyin ve CSV ile toplu veri yükleyin.",
    adimlar: [
      "İşletme Bilgileri: Şirket adı, mevcut kasa bakiyesi ve günlük ortalama satışı kaydedin.",
      "CSV Yükleme: Hazırladığınız CSV dosyasını sürükleyip bırakın veya tıklayarak seçin.",
      "Yeni Olay Ekle: Başlık, tutar, giriş/çıkış tipi, kategori, tarih ve tekrarlama bilgisi girin.",
      "Filtreler: Kategori, tip veya tarih aralığına göre kayıtları süzün.",
      "Düzenle / Sil: Tablodaki kalem ve çöp kutusu ikonlarıyla işlemleri yönetin.",
    ],
  },
];

function YardimPaneli({ onClose }) {
  const [aktif, setAktif] = useState(YARDIM_BOLUMLER[0].id);
  const bolum = YARDIM_BOLUMLER.find(b => b.id === aktif);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />
      <motion.div
        initial={{ scale: 0.93, opacity: 0, y: 24 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.93, opacity: 0, y: 24 }}
        transition={{ type: "spring", stiffness: 360, damping: 30 }}
        className="relative bg-[#0C1829] border border-[#1E3A5F] rounded-3xl w-full max-w-2xl shadow-2xl z-10 max-h-[88vh] flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-7 pt-6 pb-4 border-b border-white/8">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-2xl bg-amber-500/10 border border-amber-500/20">
              <HelpCircle className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h2 className="font-black text-base tracking-tight">Kullanım Kılavuzu</h2>
              <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest">CodeABI Finans Platformu</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-500 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-1 overflow-hidden">
          {/* Sol menü */}
          <div className="w-44 shrink-0 border-r border-white/8 p-3 space-y-1">
            {YARDIM_BOLUMLER.map(b => {
              const Icon = b.icon;
              const isAktif = aktif === b.id;
              return (
                <button
                  key={b.id}
                  onClick={() => setAktif(b.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-2xl text-[11px] font-black uppercase tracking-widest transition-all text-left ${
                    isAktif
                      ? "bg-amber-500/10 border border-amber-500/20 text-amber-400"
                      : "text-slate-500 hover:text-slate-300 hover:bg-white/5"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  {b.baslik}
                </button>
              );
            })}
          </div>

          {/* Sağ içerik */}
          <AnimatePresence mode="wait">
            <motion.div
              key={aktif}
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.18 }}
              className="flex-1 overflow-y-auto p-6 space-y-5"
            >
              {bolum && (
                <>
                  <div className={`flex items-center gap-3 p-4 rounded-2xl border ${bolum.bg}`}>
                    <bolum.icon className={`w-6 h-6 shrink-0 ${bolum.renk}`} />
                    <p className="text-slate-300 text-sm leading-relaxed">{bolum.aciklama}</p>
                  </div>

                  <div className="space-y-2">
                    <p className="text-slate-500 text-[10px] font-black uppercase tracking-widest">Nasıl Kullanılır</p>
                    {bolum.adimlar.map((adim, i) => (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.06 }}
                        className="flex gap-3 bg-white/3 border border-white/6 rounded-2xl p-3.5"
                      >
                        <span className={`shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black ${bolum.bg} ${bolum.renk} border`}>
                          {i + 1}
                        </span>
                        <p className="text-slate-300 text-xs leading-relaxed">{adim}</p>
                      </motion.div>
                    ))}
                  </div>
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Footer */}
        <div className="px-7 py-4 border-t border-white/8">
          <p className="text-slate-600 text-[10px] font-bold text-center">
            Sorunuz mu var? <span className="text-amber-400/60">destek@codeabi.com</span> adresine ulaşabilirsiniz.
          </p>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ── Tab definitions ────────────────────────────────────────────────
const TABS = [
  { id: "ozet",     label: "Özet",          icon: LayoutDashboard, path: "/"              },
  { id: "islemler", label: "İşlemler",      icon: Receipt,         path: "/islemler"     },
  { id: "analiz",   label: "Analiz",        icon: PieChart,        path: "/analiz"       },
  { id: "giris",    label: "Veri Girişi",   icon: PlusCircle,      path: "/veri-girisi"  },
];

// ── Özet Sayfası ───────────────────────────────────────────────────
export function OzetSayfasi() {
  const { totalGelir, totalGider, netBakiye, riskScore } = React.useContext(DashboardContext);

  return (
    <motion.div
      key="ozet"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.22 }}
      className="space-y-8"
    >
      <motion.div variants={container} initial="hidden" animate="visible" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Toplam Gelir" value={fmt(totalGelir)} icon={TrendingUp}  color="bg-emerald-500" trend={12} delay={0} />
        <KpiCard label="Toplam Gider" value={fmt(totalGider)} icon={TrendingDown} color="bg-red-500"     trend={-8} delay={0.08} />
        <KpiCard label="Net Bakiye"   value={fmt(netBakiye)}  icon={Wallet}       color={netBakiye >= 0 ? "bg-amber-500" : "bg-orange-500"} trend={netBakiye >= 0 ? 5 : -5} delay={0.16} />
        <KpiCard label="Risk Skoru"   value={`%${riskScore}`} icon={Activity}     color={riskScore < 60 ? "bg-emerald-500" : riskScore < 85 ? "bg-amber-500" : "bg-red-500"} delay={0.24} />
      </motion.div>

      <motion.div variants={item} initial="hidden" animate="visible">
        <AiInsight riskScore={riskScore} />
      </motion.div>
    </motion.div>
  );
}

// ── Dashboard Context ──────────────────────────────────────────────
export const DashboardContext = React.createContext(null);

// ── Dashboard Layout ───────────────────────────────────────────────
export default function Dashboard({ user }) {
  const location = useLocation();
  const [profilAcik, setProfilAcik] = useState(false);
  const [yardimAcik, setYardimAcik] = useState(false);
  const [olaylar, setOlaylar] = useState([]);
  const [isletme, setIsletme] = useState({ isletmeAdi: "", mevcutKasa: 0, gunlukSatis: 0 });
  const [yukleniyor, setYukleniyor] = useState(true);

  useEffect(() => {
    let unsubscribe;

    const init = async () => {
      await seedDemoDataIfNeeded(user.uid);

      const bilgiler = await getIsletmeBilgileri(user.uid);
      if (bilgiler) {
        setIsletme({
          isletmeAdi: bilgiler.isletmeAdi || "",
          mevcutKasa: bilgiler.mevcutKasa || 0,
          gunlukSatis: bilgiler.gunlukSatis || 0,
        });
      }

      unsubscribe = subscribeToNakitOlaylari(user.uid, (data) => {
        setOlaylar(data);
        setYukleniyor(false);
      });
    };

    init();
    return () => unsubscribe?.();
  }, [user.uid]);

  const gelirOlaylari = olaylar.filter(o => o.tip === "giris");
  const giderOlaylari = olaylar.filter(o => o.tip === "cikis");
  const totalGelir = gelirOlaylari.reduce((s, o) => s + (o.tutar || 0), 0);
  const totalGider = giderOlaylari.reduce((s, o) => s + (o.tutar || 0), 0);
  const netBakiye  = totalGelir - totalGider;
  const riskScore  = totalGelir > 0 ? Math.round((totalGider / totalGelir) * 100) : 0;

  const chartData = olaylar.reduce((acc, o) => {
    const existing = acc.find(d => d.tarih === o.tarih);
    if (existing) {
      if (o.tip === "giris") existing.gelir += o.tutar || 0;
      else existing.gider += o.tutar || 0;
    } else {
      acc.push({
        tarih: o.tarih,
        gelir: o.tip === "giris" ? (o.tutar || 0) : 0,
        gider: o.tip === "cikis" ? (o.tutar || 0) : 0,
      });
    }
    return acc;
  }, []).map(d => ({ ...d, net: d.gelir - d.gider }));

  const avatarChar = (user.displayName || user.email || "?")[0].toUpperCase();
  const activeTabId = TABS.find(t => t.path === location.pathname)?.id || "ozet";

  const handleSaveIsletme = async (data) => {
    setIsletme(data);
    await saveIsletmeBilgileri(user.uid, data);
  };

  return (
    <DashboardContext.Provider value={{ totalGelir, totalGider, netBakiye, riskScore, chartData, olaylar, isletme, handleSaveIsletme, yukleniyor, uid: user.uid }}>
      <motion.div
        key="dashboard"
        className="min-h-screen bg-[#0A1628] text-white"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0, scale: 0.97 }}
        transition={{ duration: 0.3 }}
      >
        <BackgroundAnimation />

        <div className="fixed inset-0 pointer-events-none overflow-hidden">
          <motion.div className="absolute w-[600px] h-[600px] bg-amber-500/5 rounded-full blur-[150px]" animate={{ x: [0, 60, 0], y: [0, -40, 0] }} transition={{ duration: 22, repeat: Infinity }} style={{ top: "-10%", left: "-10%" }} />
          <motion.div className="absolute w-[500px] h-[500px] bg-blue-400/6 rounded-full blur-[130px]" animate={{ x: [0, -50, 0], y: [0, 50, 0] }} transition={{ duration: 28, repeat: Infinity }} style={{ bottom: "-5%", right: "-5%" }} />
        </div>

        <AnimatePresence>
          {profilAcik && <ProfilPaneli user={user} onClose={() => setProfilAcik(false)} />}
        </AnimatePresence>
        <AnimatePresence>
          {yardimAcik && <YardimPaneli onClose={() => setYardimAcik(false)} />}
        </AnimatePresence>

        {/* ── Header ── */}
        <header className="relative border-b border-white/8 backdrop-blur-xl bg-[#0A1628]/80 sticky top-0 z-20">
          <div className="max-w-6xl mx-auto px-6">
            <div className="flex items-center justify-between py-3">
              <div className="flex items-center gap-6">
                <div className="flex items-center gap-3 shrink-0">
                  <img src={logoSvg} alt="CodeABI" className="w-9 h-9" />
                  <div>
                    <span className="font-black text-sm tracking-tighter">CodeABI</span>
                    <span className="text-blue-300/50 text-[10px] font-bold uppercase tracking-widest block -mt-0.5">FİNANS PLATFORMU</span>
                  </div>
                </div>

                <nav className="hidden sm:flex items-end gap-0 h-full">
                  {TABS.map((tab) => {
                    const Icon = tab.icon;
                    const isActive = activeTabId === tab.id;
                    return (
                      <NavLink
                        key={tab.id}
                        to={tab.path}
                        className={`relative flex items-center gap-1.5 px-4 py-3.5 text-[11px] font-black uppercase tracking-widest transition-colors ${
                          isActive ? "text-amber-400" : "text-blue-200/40 hover:text-blue-100"
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        {tab.label}
                        {isActive && (
                          <motion.div
                            layoutId="tabIndicator"
                            className="absolute bottom-0 left-0 right-0 h-0.5 bg-amber-400 rounded-full"
                            transition={{ type: "spring", stiffness: 500, damping: 40 }}
                          />
                        )}
                      </NavLink>
                    );
                  })}
                </nav>
              </div>

              <div className="flex items-center gap-2">
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setYardimAcik(true)}
                  className="flex items-center gap-1.5 text-slate-500 hover:text-amber-400 bg-white/5 hover:bg-amber-500/10 border border-white/10 hover:border-amber-500/20 px-3 py-2 rounded-2xl transition-all"
                  title="Yardım"
                >
                  <HelpCircle className="w-4 h-4" />
                  <span className="hidden sm:block text-[10px] font-black uppercase tracking-widest">Yardım</span>
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setProfilAcik(true)}
                  className="flex items-center gap-2.5 bg-white/5 hover:bg-white/10 border border-white/10 px-3 py-2 rounded-2xl transition-colors"
                >
                  <div className="w-7 h-7 rounded-full bg-amber-500/15 border border-amber-500/30 flex items-center justify-center font-black text-amber-300 text-xs">
                    {avatarChar}
                  </div>
                  <div className="hidden sm:block text-left">
                    <p className="text-xs font-bold text-white leading-tight">{user.displayName || "Kullanıcı"}</p>
                    <p className="text-[10px] text-blue-200/50 leading-tight">{user.email}</p>
                  </div>
                  <User className="w-3.5 h-3.5 text-slate-500 hidden sm:block" />
                </motion.button>
              </div>
            </div>

            {/* Mobil tabs */}
            <div className="flex sm:hidden gap-0 overflow-x-auto pb-0">
              {TABS.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTabId === tab.id;
                return (
                  <NavLink
                    key={tab.id}
                    to={tab.path}
                    className={`relative flex items-center gap-1.5 px-3 py-3 text-[10px] font-black uppercase tracking-widest whitespace-nowrap transition-colors ${
                      isActive ? "text-amber-400" : "text-blue-200/40"
                    }`}
                  >
                    <Icon className="w-3 h-3" />
                    {tab.label}
                    {isActive && (
                      <motion.div
                        layoutId="tabIndicatorMobile"
                        className="absolute bottom-0 left-0 right-0 h-0.5 bg-amber-400 rounded-full"
                        transition={{ type: "spring", stiffness: 500, damping: 40 }}
                      />
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        </header>

        <main className="relative max-w-6xl mx-auto px-4 sm:px-6 py-8">
          <AnimatePresence mode="wait">
            <Outlet context={{ totalGelir, totalGider, netBakiye, riskScore, chartData, olaylar, isletme, handleSaveIsletme, yukleniyor, uid: user.uid }} />
          </AnimatePresence>
        </main>
      </motion.div>
    </DashboardContext.Provider>
  );
}
