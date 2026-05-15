import React, { useState, useEffect } from "react";
import { signOut } from "firebase/auth";
import { auth } from "./firebase";
import { motion, AnimatePresence } from "framer-motion";
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend
} from "recharts";
import {
  TrendingUp, TrendingDown, Wallet, Activity, LogOut,
  ScanLine, Sparkles, RefreshCw, AlertTriangle,
  CheckCircle2, ArrowUpRight, ArrowDownRight,
  LayoutDashboard, BarChart2, Receipt, PlusCircle, Trash2,
  User, Save, X
} from "lucide-react";
import data from "./data.json";
import BackgroundAnimation from "./BackgroundAnimation";

const STORAGE_KEY = "nakit_radar_entries";
const DEFAULT_DATA = data;

// ── helpers ────────────────────────────────────────────────────────
const fmt = (n) =>
  new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 0 }).format(n);

// Statik hesaplamalar kaldırıldı — artık component içinde dinamik olarak hesaplanıyor

// ── animation variants ─────────────────────────────────────────────
const container = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08, delayChildren: 0.1 } },
};
const item = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 320, damping: 26 } },
};

// ── Custom Tooltip ─────────────────────────────────────────────────
const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[#0C1829] border border-white/8 rounded-2xl p-3 text-xs shadow-2xl">
      <p className="text-slate-400 font-bold mb-2 uppercase tracking-widest">{label}</p>
      {payload.map((p) => (
        <p key={p.name} style={{ color: p.color }} className="font-bold">
          {p.name === "gelir" ? "Gelir" : p.name === "gider" ? "Gider" : "Net"}: {fmt(p.value)}
        </p>
      ))}
    </div>
  );
};

// ── KPI Card ───────────────────────────────────────────────────────
function KpiCard({ label, value, icon: Icon, color, trend, delay }) {
  const isPositive = trend >= 0;
  return (
    <motion.div
      variants={item}
      className={`bg-[#0C1829]/80 backdrop-blur border border-white/8 rounded-3xl p-5 relative overflow-hidden`}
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

// ── Risk Meter ─────────────────────────────────────────────────────
function RiskMeter({ score }) {
  const color = score < 60 ? "#10b981" : score < 85 ? "#f59e0b" : "#ef4444";
  const label = score < 60 ? "DÜŞÜK RİSK" : score < 85 ? "ORTA RİSK" : "YÜKSEK RİSK";
  return (
    <div className="space-y-2">
      <div className="flex justify-between items-center">
        <span className="text-slate-500 text-[10px] font-bold uppercase tracking-widest">Gider/Gelir Oranı</span>
        <span className="text-[10px] font-black" style={{ color }}>{label}</span>
      </div>
      <div className="h-2.5 bg-white/10 rounded-full overflow-hidden">
        <motion.div
          className="h-full rounded-full"
          style={{ backgroundColor: color }}
          initial={{ width: 0 }}
          animate={{ width: `${Math.min(score, 100)}%` }}
          transition={{ duration: 1.2, ease: "easeOut", delay: 0.5 }}
        />
      </div>
      <div className="flex justify-between text-[9px] text-slate-600 font-bold">
        <span>0%</span><span>50%</span><span>100%</span>
      </div>
    </div>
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

// ── Tab definitions ────────────────────────────────────────────────
const TABS = [
  { id: "ozet",     label: "Özet",         icon: LayoutDashboard },
  { id: "akis",     label: "Nakit Akışı",  icon: BarChart2       },
  { id: "islemler", label: "İşlemler",     icon: Receipt         },
  { id: "giris",    label: "Veri Girişi",  icon: PlusCircle      },
];

// ── Profil Paneli ──────────────────────────────────────────────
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
      {/* Overlay */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />
      {/* Panel */}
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

        {/* Avatar */}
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
          {/* İsim */}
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

          {/* E-posta (salt okunur) */}
          <div className="space-y-1.5">
            <label className="text-slate-500 text-[10px] font-black uppercase tracking-widest">E-posta</label>
            <input
              type="email"
              value={user.email || ""}
              disabled
              className="w-full bg-[#071020]/40 border border-[#1E3A5F]/50 p-3.5 rounded-2xl text-sm text-slate-500 cursor-not-allowed"
            />
          </div>

          {/* Kaydet */}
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

// ── Veri Girişi Formu ─────────────────────────────────────────────
function VeriGirisi({ entries, setEntries }) {
  const [form, setForm] = useState({ tarih: "", gelir: "", gider: "" });
  const [saved, setSaved] = useState(false);

  const handleAdd = () => {
    if (!form.tarih || !form.gelir || !form.gider) return;
    const gelir = parseFloat(form.gelir.replace(/[^0-9.]/g, ""));
    const gider = parseFloat(form.gider.replace(/[^0-9.]/g, ""));
    if (isNaN(gelir) || isNaN(gider) || gelir < 0 || gider < 0) return;
    const newEntry = { tarih: form.tarih, gelir, gider };
    const updated = [...entries, newEntry].sort((a, b) => a.tarih.localeCompare(b.tarih));
    setEntries(updated);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    setForm({ tarih: "", gelir: "", gider: "" });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleDelete = (idx) => {
    const updated = entries.filter((_, i) => i !== idx);
    setEntries(updated);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  };

  return (
    <motion.div
      key="giris"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.22 }}
      className="space-y-6"
    >
      {/* Form kartı */}
      <div className="bg-[#0C1829]/80 backdrop-blur border border-white/8 rounded-3xl p-6 space-y-5">
        <div>
          <h2 className="font-black text-base tracking-tight">Günlük Veri Girişi</h2>
          <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest">Tarih, gelir ve gider bilgilerini girin</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Tarih */}
          <div className="space-y-1.5">
            <label className="text-slate-500 text-[10px] font-black uppercase tracking-widest">Tarih</label>
            <input
              type="date"
              value={form.tarih}
              onChange={e => setForm(f => ({ ...f, tarih: e.target.value }))}
              className="w-full bg-[#071020]/60 border border-white/10 p-3.5 rounded-2xl outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500/50 transition-all text-sm text-white [color-scheme:dark]"
            />
          </div>
          {/* Gelir */}
          <div className="space-y-1.5">
            <label className="text-slate-500 text-[10px] font-black uppercase tracking-widest">Gelir (₺)</label>
            <input
              type="number"
              min="0"
              placeholder="0"
              value={form.gelir}
              onChange={e => setForm(f => ({ ...f, gelir: e.target.value }))}
              onKeyDown={e => e.key === "Enter" && handleAdd()}
              className="w-full bg-[#071020]/60 border border-white/10 p-3.5 rounded-2xl outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500/40 transition-all text-sm text-emerald-300 placeholder:text-slate-600"
            />
          </div>
          {/* Gider */}
          <div className="space-y-1.5">
            <label className="text-slate-500 text-[10px] font-black uppercase tracking-widest">Gider (₺)</label>
            <input
              type="number"
              min="0"
              placeholder="0"
              value={form.gider}
              onChange={e => setForm(f => ({ ...f, gider: e.target.value }))}
              onKeyDown={e => e.key === "Enter" && handleAdd()}
              className="w-full bg-[#071020]/60 border border-white/10 p-3.5 rounded-2xl outline-none focus:ring-2 focus:ring-red-500/30 focus:border-red-500/40 transition-all text-sm text-red-300 placeholder:text-slate-600"
            />
          </div>
        </div>

        <div className="flex items-center gap-4">
          <motion.button
            whileHover={{ scale: 1.02, boxShadow: "0 0 28px rgba(245,158,11,0.22)" }}
            whileTap={{ scale: 0.97 }}
            onClick={handleAdd}
            disabled={!form.tarih || !form.gelir || !form.gider}
            className="flex items-center gap-2 bg-amber-500 hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed text-[#06090F] font-black px-6 py-3 rounded-2xl text-sm transition-colors"
          >
            <PlusCircle className="w-4 h-4" /> Kaydet
          </motion.button>

          <AnimatePresence>
            {saved && (
              <motion.span
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0 }}
                className="flex items-center gap-1.5 text-emerald-400 text-xs font-bold"
              >
                <CheckCircle2 className="w-4 h-4" /> Kaydedildi!
              </motion.span>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Kayıtlı veriler */}
      {entries.length > 0 ? (
        <div className="bg-[#0C1829]/80 backdrop-blur border border-white/8 rounded-3xl p-6 space-y-4">
          <p className="text-slate-500 text-[10px] font-black uppercase tracking-widest">Kayıtlı Veriler ({entries.length} giriş)</p>
          <div className="space-y-2">
            {[...entries].reverse().map((d, i) => {
              const net = d.gelir - d.gider;
              const realIdx = entries.length - 1 - i;
              return (
                <motion.div
                  key={d.tarih + i}
                  initial={{ opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.04 }}
                  className="flex items-center justify-between bg-white/4 border border-white/6 rounded-2xl px-5 py-3"
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-2 h-2 rounded-full shrink-0 ${net >= 0 ? "bg-emerald-400" : "bg-red-400"}`} />
                    <span className="text-sm font-bold text-white">{d.tarih}</span>
                  </div>
                  <div className="flex items-center gap-6">
                    <span className="text-[11px] text-emerald-400 font-bold hidden sm:inline">{fmt(d.gelir)}</span>
                    <span className="text-[11px] text-red-400 font-bold hidden sm:inline">-{fmt(d.gider)}</span>
                    <span className={`text-[11px] font-black ${net >= 0 ? "text-amber-400" : "text-orange-400"}`}>
                      Net: {net >= 0 ? "+" : ""}{fmt(net)}
                    </span>
                    <motion.button
                      whileTap={{ scale: 0.88 }}
                      onClick={() => handleDelete(realIdx)}
                      className="text-slate-600 hover:text-red-400 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </motion.button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="bg-[#0C1829]/60 border border-dashed border-white/10 rounded-3xl p-10 text-center">
          <PlusCircle className="w-8 h-8 text-slate-700 mx-auto mb-3" />
          <p className="text-slate-600 text-sm font-bold">Henüz veri girilmedi</p>
          <p className="text-slate-700 text-[10px] mt-1">Yukarıdaki formu kullanarak günlük verilerinizi ekleyin</p>
        </div>
      )}
    </motion.div>
  );
}

// ── Dashboard ──────────────────────────────────────────────────────
export default function Dashboard({ user }) {
  const [activeChart, setActiveChart] = useState("area");
  const [activeTab,   setActiveTab]   = useState("ozet");
  const [profilAcik,  setProfilAcik]  = useState(false);
  const [entries, setEntries] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : DEFAULT_DATA;
    } catch { return DEFAULT_DATA; }
  });

  // Dinamik hesaplamalar
  const totalGelir = entries.reduce((s, d) => s + d.gelir, 0);
  const totalGider = entries.reduce((s, d) => s + d.gider, 0);
  const netBakiye  = totalGelir - totalGider;
  const riskScore  = totalGelir > 0 ? Math.round((totalGider / totalGelir) * 100) : 0;
  const chartData  = entries.map(d => ({ ...d, net: d.gelir - d.gider }));

  const avatarChar = (user.displayName || user.email || "?")[0].toUpperCase();

  return (
    <motion.div
      key="dashboard"
      className="min-h-screen bg-[#0A1628] text-white"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.3 }}
    >
      {/* 3D arka plan animasyonu */}
      <BackgroundAnimation />

      {/* Bg blobs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <motion.div className="absolute w-[600px] h-[600px] bg-amber-500/5 rounded-full blur-[150px]" animate={{ x: [0, 60, 0], y: [0, -40, 0] }} transition={{ duration: 22, repeat: Infinity }} style={{ top: "-10%", left: "-10%" }} />
        <motion.div className="absolute w-[500px] h-[500px] bg-blue-400/6 rounded-full blur-[130px]" animate={{ x: [0, -50, 0], y: [0, 50, 0] }} transition={{ duration: 28, repeat: Infinity }} style={{ bottom: "-5%", right: "-5%" }} />
      </div>

      {/* Profil Paneli */}
      <AnimatePresence>
        {profilAcik && <ProfilPaneli user={user} onClose={() => setProfilAcik(false)} />}
      </AnimatePresence>

      {/* ── Header ── */}
      <header className="relative border-b border-white/8 backdrop-blur-xl bg-[#0A1628]/80 sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-6">
          <div className="flex items-center justify-between py-3">
            {/* Sol: Logo + Tabs */}
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-3 shrink-0">
                <motion.div animate={{ rotate: [0, 360] }} transition={{ duration: 10, repeat: Infinity, ease: "linear" }}>
                  <ScanLine className="w-6 h-6 text-amber-400" />
                </motion.div>
                <div>
                  <span className="font-black text-sm tracking-tighter">NAKİT RADAR</span>
                  <span className="text-blue-300/50 text-[10px] font-bold uppercase tracking-widest block -mt-0.5">KOBİ AI</span>
                </div>
              </div>

              {/* Tabs — logo yanında */}
              <nav className="hidden sm:flex items-end gap-0 h-full">
                {TABS.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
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
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Sağ: Profil butonu + Çıkış */}
            <div className="flex items-center gap-2">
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
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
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
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <main className="relative max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <AnimatePresence mode="wait">

          {/* ── ÖZET ── */}
          {activeTab === "ozet" && (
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
          )}

          {/* ── NAKİT AKIŞI ── */}
          {activeTab === "akis" && (
            <motion.div
              key="akis"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.22 }}
              className="bg-[#0C1829]/80 backdrop-blur border border-white/8 rounded-3xl p-6 space-y-5"
            >
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div>
                  <h2 className="font-black text-base tracking-tight">Nakit Akış Analizi</h2>
                  <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest">Mayıs 2026</p>
                </div>
                <div className="flex bg-[#071020]/60 border border-white/8 p-1 rounded-2xl gap-1">
                  {["area", "bar"].map((t) => (
                    <motion.button
                      key={t}
                      onClick={() => setActiveChart(t)}
                      className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-colors ${activeChart === t ? "bg-amber-500 text-[#06090F]" : "text-blue-200/50 hover:text-blue-100"}`}
                    >
                      {t === "area" ? "Alan" : "Sütun"}
                    </motion.button>
                  ))}
                </div>
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={activeChart}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.25 }}
                  className="h-80"
                >
                  <ResponsiveContainer width="100%" height="100%">
                    {activeChart === "area" ? (
                      <AreaChart data={chartData} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                        <defs>
                          <linearGradient id="gelirGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
                            <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                          </linearGradient>
                          <linearGradient id="giderGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#ef4444" stopOpacity={0.25} />
                            <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                        <XAxis dataKey="tarih" tick={{ fill: "#64748b", fontSize: 11, fontWeight: 700 }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fill: "#64748b", fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(v) => `₺${v / 1000}k`} />
                        <Tooltip content={<CustomTooltip />} />
                        <Legend formatter={(v) => <span style={{ color: "#94a3b8", fontSize: 11, fontWeight: 700 }}>{v === "gelir" ? "Gelir" : "Gider"}</span>} />
                        <Area type="monotone" dataKey="gelir" stroke="#10b981" strokeWidth={2.5} fill="url(#gelirGrad)" dot={{ fill: "#10b981", r: 4 }} activeDot={{ r: 6 }} />
                        <Area type="monotone" dataKey="gider" stroke="#ef4444" strokeWidth={2.5} fill="url(#giderGrad)" dot={{ fill: "#ef4444", r: 4 }} activeDot={{ r: 6 }} />
                      </AreaChart>
                    ) : (
                      <BarChart data={chartData} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} barGap={4}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                        <XAxis dataKey="tarih" tick={{ fill: "#64748b", fontSize: 11, fontWeight: 700 }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fill: "#64748b", fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(v) => `₺${v / 1000}k`} />
                        <Tooltip content={<CustomTooltip />} />
                        <Legend formatter={(v) => <span style={{ color: "#94a3b8", fontSize: 11, fontWeight: 700 }}>{v === "gelir" ? "Gelir" : v === "gider" ? "Gider" : "Net"}</span>} />
                        <Bar dataKey="gelir" fill="#10b981" radius={[6, 6, 0, 0]} />
                        <Bar dataKey="gider" fill="#ef4444" radius={[6, 6, 0, 0]} />
                        <Bar dataKey="net"   fill="#f59e0b" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    )}
                  </ResponsiveContainer>
                </motion.div>
              </AnimatePresence>
            </motion.div>
          )}

          {/* ── İŞLEMLER ── */}
          {activeTab === "islemler" && (
            <motion.div
              key="islemler"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.22 }}
              className="space-y-6"
            >
              {/* Risk Meter */}
              <motion.div
                variants={item} initial="hidden" animate="visible"
                className="bg-[#0C1829]/80 backdrop-blur border border-white/8 rounded-3xl p-6"
              >
                <RiskMeter score={riskScore} />
              </motion.div>

              {/* Tüm İşlemler */}
              <motion.div
                variants={item} initial="hidden" animate="visible"
                className="bg-[#0C1829]/80 backdrop-blur border border-white/8 rounded-3xl p-6 space-y-4"
              >
                <div>
                  <h2 className="font-black text-base tracking-tight">Tüm İşlemler</h2>
                  <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest">Mayıs 2026</p>
                </div>
                <div className="space-y-2">
                  {[...data].reverse().map((d, i) => {
                    const net = d.gelir - d.gider;
                    const isPositive = net >= 0;
                    return (
                      <motion.div
                        key={d.tarih}
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.06 }}
                        className="flex items-center justify-between bg-white/4 border border-white/6 rounded-2xl px-5 py-3.5"
                      >
                        <div className="flex items-center gap-3">
                          <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${isPositive ? "bg-emerald-400" : "bg-red-400"}`} />
                          <div>
                            <p className="text-sm font-bold text-white">{d.tarih}</p>
                            <p className={`text-[10px] font-black ${isPositive ? "text-emerald-400" : "text-red-400"}`}>
                              Net: {isPositive ? "+" : ""}{fmt(net)}
                            </p>
                          </div>
                        </div>
                        <div className="text-right space-y-0.5">
                          <p className="text-[11px] text-emerald-400 font-bold flex items-center gap-1 justify-end">
                            <ArrowUpRight className="w-3 h-3" />{fmt(d.gelir)}
                          </p>
                          <p className="text-[11px] text-red-400 font-bold flex items-center gap-1 justify-end">
                            <ArrowDownRight className="w-3 h-3" />-{fmt(d.gider)}
                          </p>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </motion.div>
            </motion.div>
          )}

          {/* ── VERİ GİRİŞİ ── */}
          {activeTab === "giris" && (
            <VeriGirisi entries={entries} setEntries={setEntries} />
          )}

        </AnimatePresence>
      </main>
    </motion.div>
  );
}
