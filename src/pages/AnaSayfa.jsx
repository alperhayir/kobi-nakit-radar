import React, { useState, useEffect } from "react";
import { useNavigate, useOutletContext, NavLink } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  TrendingUp, TrendingDown, Wallet,
  ArrowUpRight, ArrowDownRight, ArrowRight,
  LayoutDashboard, Receipt, PieChart, PlusCircle,
  Building2, AlertTriangle, Sparkles, RefreshCw, CheckCircle2,
  Clock, Calendar, BarChart3, Lightbulb, Info,
} from "lucide-react";
import { getNakitInsight, getDonemselAnaliz, isGeminiConfigured } from "../services/gemini";
import { hesaplaYerelIpucu } from "../services/yerelIpucu";
import { hesaplaYerelDonemselAnaliz } from "../services/yerelDonemselAnaliz";
import { hesaplaProjeksiyon, hesaplaFinansBaglami } from "../services/nakitTahmin";

const fmt = (n) =>
  new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 0 }).format(n);

const container = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08, delayChildren: 0.05 } },
};
const item = {
  hidden: { opacity: 0, y: 22 },
  visible: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 320, damping: 26 } },
};

const todayISO = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

const selamlama = () => {
  const h = new Date().getHours();
  if (h < 6) return "İyi geceler";
  if (h < 12) return "Günaydın";
  if (h < 18) return "İyi günler";
  return "İyi akşamlar";
};

const tarihMetni = () =>
  new Intl.DateTimeFormat("tr-TR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

// ── Hoş Geldin Bandı ───────────────────────────────────────────────
function HosGeldinBandi({ user, isletme }) {
  const isim =
    user?.displayName?.trim() ||
    (user?.email ? user.email.split("@")[0] : "Kullanıcı");

  return (
    <motion.div
      variants={item}
      className="relative overflow-hidden bg-gradient-to-br from-amber-500/10 via-[#0C1829] to-blue-900/10 border border-amber-500/20 rounded-3xl p-6 sm:p-8"
    >
      <div className="absolute -top-16 -right-16 w-56 h-56 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-20 -left-10 w-64 h-64 bg-blue-500/8 rounded-full blur-3xl pointer-events-none" />

      <div className="relative flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div className="space-y-2">
          <p className="text-amber-400/80 text-[10px] font-black uppercase tracking-[0.25em]">
            {tarihMetni()}
          </p>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
            {selamlama()}, <span className="text-amber-400">{isim}</span>
          </h1>
          <p className="text-slate-400 text-sm">
            CodeABI nakit radarınıza hoş geldiniz. Bugünkü finansal tablonuzu aşağıda bulabilirsiniz.
          </p>
        </div>

        {isletme?.isletmeAdi && (
          <div className="flex items-center gap-2.5 bg-white/5 border border-white/10 rounded-2xl px-3.5 py-2.5 self-start sm:self-auto">
            <div className="p-1.5 rounded-xl bg-amber-500/15 border border-amber-500/25">
              <Building2 className="w-3.5 h-3.5 text-amber-400" />
            </div>
            <div>
              <p className="text-[9px] font-black uppercase tracking-widest text-slate-500">İşletme</p>
              <p className="text-sm font-bold text-white leading-tight">{isletme.isletmeAdi}</p>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}

// ── Bugünün Özeti ──────────────────────────────────────────────────
function BugunMiniKart({ label, value, icon: Icon, color, trend }) {
  const isPositive = trend >= 0;
  return (
    <div className="bg-[#0C1829]/80 backdrop-blur border border-white/8 rounded-3xl p-5 relative overflow-hidden">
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
      <p className="text-white text-xl font-black tracking-tight">{value}</p>
    </div>
  );
}

function BugununOzeti({ olaylar }) {
  const t = todayISO();
  const bugunOlaylari = olaylar.filter((o) => o.tarih === t);
  const bugunGelir = bugunOlaylari.filter((o) => o.tip === "giris").reduce((s, o) => s + (o.tutar || 0), 0);
  const bugunGider = bugunOlaylari.filter((o) => o.tip === "cikis").reduce((s, o) => s + (o.tutar || 0), 0);
  const bugunNet = bugunGelir - bugunGider;

  if (bugunOlaylari.length === 0) {
    return (
      <motion.div
        variants={item}
        className="bg-[#0C1829]/80 backdrop-blur border border-white/8 rounded-3xl p-6 text-center"
      >
        <p className="text-slate-500 text-[10px] font-black uppercase tracking-widest mb-2">Bugün</p>
        <p className="text-slate-400 text-sm font-bold">Bugün henüz işlem yok.</p>
        <p className="text-slate-600 text-[11px] mt-1">Yeni bir nakit olayı eklediğinizde burada görünecek.</p>
      </motion.div>
    );
  }

  return (
    <motion.div variants={item}>
      <div className="flex items-center justify-between mb-3 px-1">
        <p className="text-slate-500 text-[10px] font-black uppercase tracking-widest">Bugünün Özeti</p>
        <p className="text-slate-600 text-[10px] font-bold">{bugunOlaylari.length} işlem</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <BugunMiniKart
          label="Bugünkü Gelir"
          value={fmt(bugunGelir)}
          icon={TrendingUp}
          color="bg-emerald-500"
        />
        <BugunMiniKart
          label="Bugünkü Gider"
          value={fmt(bugunGider)}
          icon={TrendingDown}
          color="bg-red-500"
        />
        <BugunMiniKart
          label="Bugünkü Net"
          value={`${bugunNet >= 0 ? "+" : ""}${fmt(bugunNet)}`}
          icon={Wallet}
          color={bugunNet >= 0 ? "bg-amber-500" : "bg-orange-500"}
        />
      </div>
    </motion.div>
  );
}

// ── Onboarding Uyarıları ───────────────────────────────────────────
function OnboardingUyarisi({ isletme, olaylar }) {
  const navigate = useNavigate();
  const isletmeEksik = !isletme?.isletmeAdi;
  const veriYok = (olaylar?.length || 0) === 0;

  if (!isletmeEksik && !veriYok) return null;

  const uyarilar = [];
  if (isletmeEksik) {
    uyarilar.push({
      baslik: "İşletme bilgilerinizi tamamlayın",
      mesaj: "Şirket adı, kasa bakiyesi ve günlük satışınızı girerek analizleri kişiselleştirin.",
      cta: "Veri Girişi'ne git",
    });
  }
  if (veriYok) {
    uyarilar.push({
      baslik: "İlk verinizi ekleyin",
      mesaj: "Yeni nakit olayı ekleyin veya CSV dosyanızı yükleyerek hızlıca başlayın.",
      cta: "Veri Yükle",
    });
  }

  return (
    <motion.div variants={item} className="space-y-3">
      {uyarilar.map((u, i) => (
        <motion.button
          key={i}
          whileHover={{ scale: 1.005 }}
          whileTap={{ scale: 0.99 }}
          onClick={() => navigate("/veri-girisi")}
          className="w-full flex items-center gap-4 bg-amber-500/8 hover:bg-amber-500/12 border border-amber-500/25 rounded-2xl px-5 py-4 text-left transition-colors"
        >
          <div className="p-2.5 rounded-2xl bg-amber-500/15 border border-amber-500/25 shrink-0">
            <AlertTriangle className="w-4 h-4 text-amber-400" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-black text-white">{u.baslik}</p>
            <p className="text-slate-400 text-xs mt-0.5">{u.mesaj}</p>
          </div>
          <div className="flex items-center gap-1.5 text-amber-400 text-[10px] font-black uppercase tracking-widest shrink-0">
            <span className="hidden sm:inline">{u.cta}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </div>
        </motion.button>
      ))}
    </motion.div>
  );
}

// ── Modül Kapıları ─────────────────────────────────────────────────
const MODUL_KAPILARI = [
  {
    path: "/ozet",
    icon: LayoutDashboard,
    baslik: "Özet",
    aciklama: "Gelir, gider, net bakiye ve risk skorunuzu tek bakışta görün.",
    accent: "text-amber-400",
    bg: "bg-amber-500/10 border-amber-500/20 hover:border-amber-500/40",
    shadow: "hover:shadow-[0_0_30px_rgba(245,158,11,0.15)]",
  },
  {
    path: "/islemler",
    icon: Receipt,
    baslik: "İşlemler",
    aciklama: "Tüm nakit hareketlerinizi listeleyin, dengeyi takip edin.",
    accent: "text-blue-400",
    bg: "bg-blue-500/10 border-blue-500/20 hover:border-blue-500/40",
    shadow: "hover:shadow-[0_0_30px_rgba(59,130,246,0.15)]",
  },
  {
    path: "/analiz",
    icon: PieChart,
    baslik: "Analiz",
    aciklama: "Kategori bazlı pasta, sütun ve nakit akışı grafikleriyle derinleşin.",
    accent: "text-purple-400",
    bg: "bg-purple-500/10 border-purple-500/20 hover:border-purple-500/40",
    shadow: "hover:shadow-[0_0_30px_rgba(168,85,247,0.15)]",
  },
  {
    path: "/veri-girisi",
    icon: PlusCircle,
    baslik: "Veri Girişi",
    aciklama: "Yeni olay ekleyin, CSV yükleyin ve işletme bilgilerinizi yönetin.",
    accent: "text-emerald-400",
    bg: "bg-emerald-500/10 border-emerald-500/20 hover:border-emerald-500/40",
    shadow: "hover:shadow-[0_0_30px_rgba(16,185,129,0.15)]",
  },
];

function ModulKapilari() {
  return (
    <motion.div variants={item} className="space-y-3">
      <div className="flex items-center justify-between px-1">
        <p className="text-slate-500 text-[10px] font-black uppercase tracking-widest">Modüller</p>
        <p className="text-slate-600 text-[10px] font-bold">Tek tıkla erişim</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {MODUL_KAPILARI.map((m) => {
          const Icon = m.icon;
          return (
            <NavLink
              key={m.path}
              to={m.path}
              className={`group relative overflow-hidden bg-[#0C1829]/80 backdrop-blur border rounded-3xl p-5 transition-all ${m.bg} ${m.shadow}`}
            >
              <div className="flex items-start gap-4">
                <div className={`p-2.5 rounded-2xl border border-current ${m.accent} bg-current/10 shrink-0`}>
                  <Icon className={`w-5 h-5 ${m.accent}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-black tracking-tight text-white">{m.baslik}</h3>
                    <ArrowRight className={`w-4 h-4 ${m.accent} opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all`} />
                  </div>
                  <p className="text-slate-400 text-xs mt-1 leading-relaxed">{m.aciklama}</p>
                </div>
              </div>
            </NavLink>
          );
        })}
      </div>
    </motion.div>
  );
}

// ── Son İşlemler Akışı ─────────────────────────────────────────────
function SonIslemler({ olaylar }) {
  const navigate = useNavigate();
  const son = [...olaylar]
    .sort((a, b) => (b.tarih || "").localeCompare(a.tarih || ""))
    .slice(0, 5);

  return (
    <motion.div
      variants={item}
      className="bg-[#0C1829]/80 backdrop-blur border border-white/8 rounded-3xl p-6 space-y-4"
    >
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-black text-base tracking-tight">Son İşlemler</h2>
          <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest">En güncel 5 hareket</p>
        </div>
        <button
          onClick={() => navigate("/islemler")}
          className="flex items-center gap-1.5 text-blue-400/80 hover:text-blue-300 text-[10px] font-black uppercase tracking-widest transition-colors"
        >
          Tümünü Gör <ArrowRight className="w-3 h-3" />
        </button>
      </div>

      {son.length === 0 ? (
        <div className="text-center py-10 border border-dashed border-white/10 rounded-2xl">
          <p className="text-slate-500 text-sm font-bold">Henüz işlem yok</p>
          <p className="text-slate-600 text-[11px] mt-1">Veri Girişi sayfasından ilk olayınızı ekleyin.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {son.map((o, i) => {
            const isGiris = o.tip === "giris";
            return (
              <motion.div
                key={o.id}
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                className="flex items-center justify-between bg-white/4 border border-white/6 rounded-2xl px-5 py-3.5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${isGiris ? "bg-emerald-400" : "bg-red-400"}`} />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">{o.baslik}</p>
                    <p className="text-[10px] text-slate-500 font-bold">
                      {o.tarih} · {o.kategori}
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className={`text-sm font-black flex items-center gap-1 justify-end ${isGiris ? "text-emerald-400" : "text-red-400"}`}>
                    {isGiris ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                    {isGiris ? "+" : "-"}{fmt(o.tutar)}
                  </p>
                  {o.durum && (
                    <p className={`text-[10px] font-black ${o.durum === "Kesin" ? "text-emerald-400/60" : o.durum === "Gecikmiş" ? "text-red-400/60" : "text-amber-400/60"}`}>
                      {o.durum}
                    </p>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}

// ── AI Günün İpucu (self-contained) ────────────────────────────────
function seviyeStyle(seviye) {
  if (seviye === "iyi")    return { icon: CheckCircle2,  color: "text-emerald-400" };
  if (seviye === "kritik") return { icon: TrendingDown,  color: "text-red-400"     };
  return                          { icon: AlertTriangle, color: "text-amber-400"   };
}

function AiIpucu({ riskScore = 0, totalGelir = 0, totalGider = 0, netBakiye = 0, olaylar = [], isletme = {} }) {
  const [loading, setLoading] = useState(false);
  const [insight, setInsight] = useState(null);
  const [baslik, setBaslik] = useState(null);
  const [aiAktif, setAiAktif] = useState(false);

  const yerelIpucuGoster = () => {
    const yerel = hesaplaYerelIpucu({
      olaylar,
      mevcutKasa: isletme?.mevcutKasa || 0,
      gunlukSatis: isletme?.gunlukSatis || 0,
      riskScore,
    });
    const style = seviyeStyle(yerel.seviye);
    setBaslik(yerel.baslik);
    setInsight({ icon: style.icon, color: style.color, text: yerel.text });
    setAiAktif(false);
  };

  const loadInsight = async () => {
    setLoading(true);
    setInsight(null);
    setBaslik(null);

    if (!isGeminiConfigured()) {
      yerelIpucuGoster();
      setLoading(false);
      return;
    }

    try {
      const r = await getNakitInsight({ totalGelir, totalGider, netBakiye, riskScore, olaylar });
      const style = seviyeStyle(r.seviye);
      setInsight({ icon: style.icon, color: style.color, text: r.mesaj });
      setBaslik(r.baslik);
      setAiAktif(true);
    } catch (e) {
      console.warn("Gemini insight basarisiz, fallback gosteriliyor:", e?.code || e?.message || e);
      setAiAktif(false);
      yerelIpucuGoster();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { yerelIpucuGoster(); }, [olaylar, isletme, riskScore]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <motion.div variants={item} className="space-y-3">
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-1.5">
          <Sparkles className="w-3 h-3 text-amber-400" />
          <p className="text-slate-500 text-[10px] font-black uppercase tracking-widest">Günün İpucu</p>
        </div>
      </div>

      <div className="bg-gradient-to-br from-amber-500/8 to-yellow-600/4 border border-amber-500/20 rounded-3xl p-5 space-y-3 bg-[#0C1829]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="text-[10px] font-black text-amber-400 uppercase tracking-widest truncate">
              {baslik || "AI Nakit Analizi"}
            </span>
            {aiAktif && (
              <span className="text-[9px] font-black text-emerald-400/80 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded-full uppercase tracking-widest">
                Gemini
              </span>
            )}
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
    </motion.div>
  );
}

// ── Dönemsel AI Analizi (Günlük / Haftalık / Aylık) ────────────────

const DONEMLER = [
  { id: "gunluk", label: "Günlük", icon: Clock },
  { id: "haftalik", label: "Haftalık", icon: Calendar },
  { id: "aylik", label: "Aylık", icon: BarChart3 },
];

function seviyeRozeti(seviye) {
  if (seviye === "iyi") {
    return { renk: "text-emerald-400", bg: "bg-emerald-500/10 border-emerald-500/30", etiket: "İYİ" };
  }
  if (seviye === "kritik") {
    return { renk: "text-red-400", bg: "bg-red-500/10 border-red-500/30", etiket: "KRİTİK" };
  }
  return { renk: "text-amber-400", bg: "bg-amber-500/10 border-amber-500/30", etiket: "UYARI" };
}

function DonemselAiAnaliz({ olaylar = [], isletme = {} }) {
  const [donem, setDonem] = React.useState("aylik");
  const [loading, setLoading] = React.useState(false);
  const [aiAktif, setAiAktif] = React.useState(false);
  const [hata, setHata] = React.useState("");
  const [sonuclar, setSonuclar] = React.useState({}); // { gunluk, haftalik, aylik }

  const finansBaglami = React.useMemo(
    () => hesaplaFinansBaglami({ olaylar, isletme }),
    [olaylar, isletme]
  );
  const projeksiyon = React.useMemo(
    () => hesaplaProjeksiyon(olaylar, isletme?.mevcutKasa || 0, isletme?.gunlukSatis || 0),
    [olaylar, isletme]
  );

  const yerelGoster = React.useCallback(
    (hedef = donem) => {
      const yerel = hesaplaYerelDonemselAnaliz({
        donem: hedef,
        olaylar,
        finansBaglami,
        projeksiyon,
      });
      setSonuclar((p) => ({ ...p, [hedef]: yerel }));
      setAiAktif(false);
    },
    [donem, olaylar, finansBaglami, projeksiyon]
  );

  const yukle = async (hedef = donem) => {
    setLoading(true);
    setHata("");
    if (!isGeminiConfigured()) {
      yerelGoster(hedef);
      setLoading(false);
      return;
    }
    try {
      const r = await getDonemselAnaliz({
        donem: hedef,
        finansBaglami,
        projeksiyonOzet: projeksiyon?.ozet,
      });
      setSonuclar((p) => ({ ...p, [hedef]: r }));
      setAiAktif(true);
    } catch (e) {
      console.warn("Dönemsel analiz başarısız, yerel motor kullanılacak:", e?.message || e);
      setHata(
        e?.message?.includes("limit") || e?.code === "HTTP_429"
          ? "API limiti aşıldı; yerel motorla devam edildi."
          : ""
      );
      yerelGoster(hedef);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    if (!sonuclar[donem]) yerelGoster(donem);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [donem]);

  React.useEffect(() => {
    setSonuclar({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [olaylar, isletme]);

  const veri = sonuclar[donem];
  const stil = veri ? seviyeRozeti(veri.seviye) : seviyeRozeti("uyari");

  return (
    <motion.div variants={item} className="space-y-3">
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-1.5">
          <Sparkles className="w-3 h-3 text-amber-400" />
          <p className="text-slate-500 text-[10px] font-black uppercase tracking-widest">
            AI Dönemsel Analiz
          </p>
        </div>
        {aiAktif && (
          <span className="text-[9px] font-black text-emerald-400/80 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded-full uppercase tracking-widest">
            Gemini
          </span>
        )}
      </div>

      <div className="bg-[#0C1829]/80 border border-white/8 rounded-3xl p-5 space-y-4">
        {/* Sekme + Yenile */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex gap-1 bg-[#071020]/60 border border-white/10 rounded-2xl p-1">
            {DONEMLER.map((d) => {
              const Icon = d.icon;
              const aktif = donem === d.id;
              return (
                <button
                  key={d.id}
                  onClick={() => setDonem(d.id)}
                  disabled={loading}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                    aktif
                      ? "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                      : "text-slate-500 hover:text-slate-300"
                  } disabled:opacity-40`}
                >
                  <Icon className="w-3 h-3" />
                  {d.label}
                </button>
              );
            })}
          </div>
          <motion.button
            whileTap={{ scale: 0.94 }}
            onClick={() => yukle(donem)}
            disabled={loading}
            className="flex items-center gap-1.5 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-400 font-black px-3 py-1.5 rounded-xl text-[10px] uppercase tracking-widest transition-colors disabled:opacity-40"
          >
            <motion.div animate={loading ? { rotate: 360 } : { rotate: 0 }} transition={loading ? { duration: 1, repeat: Infinity, ease: "linear" } : {}}>
              <RefreshCw className="w-3 h-3" />
            </motion.div>
            {loading ? "Hazırlanıyor" : "AI ile Analiz"}
          </motion.button>
        </div>

        {hata && (
          <div className="text-[10px] text-amber-400/80 bg-amber-500/10 border border-amber-500/20 rounded-xl px-3 py-2">
            {hata}
          </div>
        )}

        <AnimatePresence mode="wait">
          {loading && !veri ? (
            <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-2 py-2">
              {[0, 1, 2, 3].map((i) => (
                <motion.div
                  key={i}
                  className="h-2 bg-amber-500/20 rounded-full"
                  style={{ width: `${[90, 70, 80, 50][i]}%` }}
                  animate={{ opacity: [0.3, 0.7, 0.3] }}
                  transition={{ duration: 1, repeat: Infinity, delay: i * 0.15 }}
                />
              ))}
            </motion.div>
          ) : veri ? (
            <motion.div
              key={`${donem}-${veri.seviye}-${veri.baslik}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="space-y-4"
            >
              {/* Başlık + seviye */}
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div className="space-y-1 min-w-0">
                  <h3 className="text-sm font-black text-white tracking-tight truncate">
                    {veri.baslik}
                  </h3>
                  {veri.ozet && (
                    <p className="text-slate-400 text-xs leading-relaxed">{veri.ozet}</p>
                  )}
                </div>
                <span className={`shrink-0 text-[10px] font-black px-2 py-1 rounded-full border ${stil.bg} ${stil.renk} uppercase tracking-widest`}>
                  {stil.etiket}
                </span>
              </div>

              {/* Sistem Analizi rakamları */}
              {veri.sistemAnalizi && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <SistemKutu etiket="Toplam Gelir" deger={veri.sistemAnalizi.toplamGelir} renk="text-emerald-400" />
                  <SistemKutu etiket="Toplam Gider" deger={veri.sistemAnalizi.toplamGider} renk="text-red-400" />
                  <SistemKutu etiket="Net Nakit" deger={veri.sistemAnalizi.netNakit} renk="text-amber-300" />
                  <SistemKutu
                    etiket="Risk Skoru"
                    deger={veri.sistemAnalizi.riskSkoru != null ? `%${veri.sistemAnalizi.riskSkoru}` : "—"}
                    renk={
                      (veri.sistemAnalizi.riskSkoru || 0) >= 85
                        ? "text-red-400"
                        : (veri.sistemAnalizi.riskSkoru || 0) >= 60
                        ? "text-amber-400"
                        : "text-emerald-400"
                    }
                  />
                </div>
              )}

              {Array.isArray(veri.sistemAnalizi?.kritikKategoriler) && veri.sistemAnalizi.kritikKategoriler.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Kritik kategoriler:</span>
                  {veri.sistemAnalizi.kritikKategoriler.map((k) => (
                    <span key={k} className="text-[10px] font-bold text-amber-300 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full">
                      {k}
                    </span>
                  ))}
                </div>
              )}

              {/* Bulgular */}
              {Array.isArray(veri.bulgular) && veri.bulgular.length > 0 && (
                <div className="space-y-1.5">
                  <p className="flex items-center gap-1.5 text-[10px] font-black text-slate-500 uppercase tracking-widest">
                    <Info className="w-3 h-3 text-blue-400" /> Bulgular
                  </p>
                  <ul className="space-y-1.5">
                    {veri.bulgular.map((b, i) => (
                      <li key={i} className="flex gap-2 text-xs text-slate-300 leading-relaxed">
                        <span className="mt-1 w-1 h-1 rounded-full bg-blue-400 shrink-0" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Öneriler */}
              {Array.isArray(veri.oneriler) && veri.oneriler.length > 0 && (
                <div className="space-y-1.5">
                  <p className="flex items-center gap-1.5 text-[10px] font-black text-slate-500 uppercase tracking-widest">
                    <Lightbulb className="w-3 h-3 text-amber-400" /> Öneriler
                  </p>
                  <ul className="space-y-1.5">
                    {veri.oneriler.map((o, i) => (
                      <li key={i} className="flex gap-2 text-xs text-emerald-300 leading-relaxed">
                        <CheckCircle2 className="w-3 h-3 mt-0.5 shrink-0 text-emerald-400" />
                        <span>{o}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {veri.sonrakiSoru && (
                <p className="text-[10px] text-slate-500 italic pt-2 border-t border-white/5">
                  💬 {veri.sonrakiSoru}
                </p>
              )}
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

function SistemKutu({ etiket, deger, renk }) {
  return (
    <div className="bg-[#071020]/60 border border-white/8 rounded-2xl p-3">
      <p className="text-[9px] font-black uppercase tracking-widest text-slate-500 mb-1">{etiket}</p>
      <p className={`text-sm font-black tracking-tight ${renk}`}>{deger || "—"}</p>
    </div>
  );
}

// ── Ana Sayfa ──────────────────────────────────────────────────────
export default function AnaSayfa() {
  const ctx = useOutletContext();
  const {
    user,
    isletme = {},
    olaylar = [],
    riskScore = 0,
    totalGelir = 0,
    totalGider = 0,
    netBakiye = 0,
  } = ctx || {};

  return (
    <motion.div
      key="anasayfa"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.22 }}
    >
      <motion.div
        variants={container}
        initial="hidden"
        animate="visible"
        className="space-y-6"
      >
        <HosGeldinBandi user={user} isletme={isletme} />
        <OnboardingUyarisi isletme={isletme} olaylar={olaylar} />
        <BugununOzeti olaylar={olaylar} />
        <ModulKapilari />

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <div className="lg:col-span-3">
            <SonIslemler olaylar={olaylar} />
          </div>
          <div className="lg:col-span-2">
            <AiIpucu
              riskScore={riskScore}
              totalGelir={totalGelir}
              totalGider={totalGider}
              netBakiye={netBakiye}
              olaylar={olaylar}
              isletme={isletme}
            />
          </div>
        </div>

        <DonemselAiAnaliz olaylar={olaylar} isletme={isletme} />
      </motion.div>
    </motion.div>
  );
}
