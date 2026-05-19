import React, { useState, useEffect } from "react";
import { Outlet, NavLink, useLocation } from "react-router-dom";
import { signOut } from "firebase/auth";
import { auth } from "../firebase";
import { motion, AnimatePresence } from "framer-motion";
import {
  TrendingUp, TrendingDown, Wallet, Activity,
  ScanLine, Sparkles, RefreshCw, AlertTriangle,
  CheckCircle2, ArrowUpRight, ArrowDownRight,
  LayoutDashboard, BarChart2, Receipt, PlusCircle,
  User, Save, X, LogOut, PieChart, HelpCircle, Home, Lock,
  Shield, Target, Zap, Compass, Gauge, Rocket, Crosshair, Flame,
} from "lucide-react";
import BackgroundAnimation from "./BackgroundAnimation";
import YardimPaneli from "./YardimPaneli";
import BildirimPaneli from "../components/BildirimPaneli";
import FloatingFinansAsistani from "./FloatingFinansAsistani";
import logo from "../assets/logo.png";
import { subscribeToNakitOlaylari, getIsletmeBilgileri, saveIsletmeBilgileri, ensureUserProfile } from "../services/firestore";
import { getNakitInsight, getGenelDurumAnaliz, isGeminiConfigured } from "../services/gemini";
import { hesaplaYerelIpucu } from "../services/yerelIpucu";
import { hesaplaYerelGenelDurum } from "../services/yerelGenelDurumAnaliz";
import { hesaplaProjeksiyon, hesaplaFinansBaglami, hesaplaIsletmeOtomatik, expandTekrarlayan } from "../services/nakitTahmin";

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
function seviyeStyle(seviye) {
  if (seviye === "iyi")    return { icon: CheckCircle2,   color: "text-emerald-400" };
  if (seviye === "kritik") return { icon: TrendingDown,   color: "text-red-400"     };
  return                          { icon: AlertTriangle,  color: "text-amber-400"   };
}

function gunSaatiBelirle() {
  const h = new Date().getHours();
  if (h < 11) return "sabah";
  if (h >= 18) return "aksam";
  return "gunduz";
}

function insightBaglamiHazirla(olaylar, isletme, projeksiyon) {
  const fmtK = (n) =>
    new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 0 }).format(Number(n) || 0);

  const bugun = new Date();
  const bugunStr = `${bugun.getFullYear()}-${String(bugun.getMonth() + 1).padStart(2, "0")}-${String(bugun.getDate()).padStart(2, "0")}`;
  const yarin = new Date(bugun);
  yarin.setDate(yarin.getDate() + 1);
  const yarinStr = `${yarin.getFullYear()}-${String(yarin.getMonth() + 1).padStart(2, "0")}-${String(yarin.getDate()).padStart(2, "0")}`;

  const gecikmisList = olaylar.filter((o) => o.durum === "Gecikmiş" && o.tip === "giris");
  const gecikmisT = gecikmisList.reduce((s, o) => s + (Number(o.tutar) || 0), 0);

  const bugunVadeli = olaylar.filter((o) => o.tarih === bugunStr && o.durum === "Beklenen");
  const bugunT = bugunVadeli.reduce((s, o) => s + (Number(o.tutar) || 0), 0);

  const yarinVadeli = olaylar.filter((o) => o.tarih === yarinStr && o.durum === "Beklenen");
  const yarinT = yarinVadeli.reduce((s, o) => s + (Number(o.tutar) || 0), 0);

  const beklenenGiris = olaylar.filter((o) => o.tip === "giris" && o.durum === "Beklenen" && o.tarih >= bugunStr);
  const beklenenCikis = olaylar.filter((o) => o.tip === "cikis" && o.durum === "Beklenen" && o.tarih >= bugunStr);
  const bGelir = beklenenGiris.reduce((s, o) => s + (Number(o.tutar) || 0), 0);
  const bGider = beklenenCikis.reduce((s, o) => s + (Number(o.tutar) || 0), 0);

  const giderOlaylari = olaylar.filter((o) => o.tip === "cikis");
  const topGider = giderOlaylari.reduce((s, o) => s + (Number(o.tutar) || 0), 0);
  const katDagilim = {};
  giderOlaylari.forEach((o) => { katDagilim[o.kategori || "Diğer"] = (katDagilim[o.kategori || "Diğer"] || 0) + (Number(o.tutar) || 0); });
  const enYogun = Object.entries(katDagilim).sort((a, b) => b[1] - a[1])[0];
  const enYogunKat = enYogun ? enYogun[0] : null;
  const enYogunYuzde = enYogun && topGider > 0 ? Math.round((enYogun[1] / topGider) * 100) : null;

  return {
    gecikmisAlacakSayisi: gecikmisList.length,
    gecikmisAlacakTutar: fmtK(gecikmisT),
    bugunVadesiGelenSayisi: bugunVadeli.length,
    bugunVadesiGelenTutar: fmtK(bugunT),
    yarinVadesiGelenSayisi: yarinVadeli.length,
    yarinVadesiGelenTutar: fmtK(yarinT),
    projeksiyonMinKasa: projeksiyon?.ozet?.minBakiye != null ? fmtK(projeksiyon.ozet.minBakiye) : null,
    projeksiyonMinKasaTarih: projeksiyon?.ozet?.minBakiyeTarih || null,
    enYogunGiderKategorisi: enYogunKat,
    enYogunGiderYuzde: enYogunYuzde,
    mevcutKasa: fmtK(isletme?.mevcutKasa || 0),
    beklenenGelirToplam: fmtK(bGelir),
    beklenenGiderToplam: fmtK(bGider),
    gunSaati: gunSaatiBelirle(),
  };
}

function AiInsight({ riskScore = 0, totalGelir = 0, totalGider = 0, netBakiye = 0, olaylar = [], isletme = {} }) {
  const [loading, setLoading] = useState(false);
  const [insight, setInsight] = useState(null);
  const [baslik, setBaslik] = useState(null);
  const [aiAktif, setAiAktif] = useState(false);
  const [sonMesaj, setSonMesaj] = useState("");

  const projeksiyon = React.useMemo(
    () => hesaplaProjeksiyon(olaylar, isletme?.mevcutKasa || 0, isletme?.gunlukSatis || 0),
    [olaylar, isletme]
  );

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
      const baglam = insightBaglamiHazirla(olaylar, isletme, projeksiyon);
      baglam.sonGosterilenMesaj = sonMesaj;
      const r = await getNakitInsight({ totalGelir, totalGider, netBakiye, riskScore, olaylar, insightBaglam: baglam });
      const style = seviyeStyle(r.seviye);
      setInsight({ icon: style.icon, color: style.color, text: r.mesaj });
      setBaslik(r.baslik);
      setSonMesaj(r.mesaj || "");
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

  const seviye = insight?.color?.includes("emerald")
    ? "iyi"
    : insight?.color?.includes("red")
    ? "kritik"
    : "uyari";

  const kartStil = {
    iyi: {
      bg: "from-emerald-500/10 via-cyan-500/5 to-transparent",
      border: "border-emerald-500/25",
      serit: "bg-emerald-400",
      glow: "",
    },
    uyari: {
      bg: "from-amber-500/10 via-yellow-500/5 to-transparent",
      border: "border-amber-500/25",
      serit: "bg-amber-400",
      glow: "",
    },
    kritik: {
      bg: "from-rose-500/10 via-orange-500/5 to-transparent",
      border: "border-rose-500/25",
      serit: "bg-rose-400",
      glow: "ring-1 ring-rose-500/20",
    },
  }[seviye];

  return (
    <div className={`relative overflow-hidden bg-gradient-to-br ${kartStil.bg} border ${kartStil.border} rounded-3xl px-6 py-5 bg-[#0C1829] ${kartStil.glow}`}>
      {/* Sol kenar seviye şeridi */}
      <div className={`absolute left-0 top-5 bottom-5 w-1 rounded-r-full ${kartStil.serit}`} />

      {/* Üst başlık satırı */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className={`p-1.5 rounded-xl ${seviye === "iyi" ? "bg-emerald-500/15 border border-emerald-500/25" : seviye === "kritik" ? "bg-rose-500/15 border border-rose-500/25" : "bg-amber-500/15 border border-amber-500/25"}`}>
            <Sparkles className={`w-4 h-4 ${seviye === "iyi" ? "text-emerald-400" : seviye === "kritik" ? "text-rose-400" : "text-amber-400"}`} />
          </div>
          <span className={`text-[10px] font-black uppercase tracking-widest truncate ${seviye === "iyi" ? "text-emerald-400" : seviye === "kritik" ? "text-rose-400" : "text-amber-400"}`}>
            {baslik || "AI Nakit Analizi"}
          </span>
          {aiAktif && (
            <span className="text-[9px] font-black text-cyan-300 bg-cyan-500/10 border border-cyan-400/25 px-1.5 py-0.5 rounded-full uppercase tracking-widest">
              Gemini
            </span>
          )}
        </div>
        <motion.button
          whileTap={{ scale: 0.88 }}
          onClick={loadInsight}
          disabled={loading}
          className={`p-2 rounded-xl transition-all disabled:opacity-40 ${seviye === "iyi" ? "text-emerald-400/60 hover:text-emerald-400 hover:bg-emerald-500/10" : seviye === "kritik" ? "text-rose-400/60 hover:text-rose-400 hover:bg-rose-500/10" : "text-amber-400/60 hover:text-amber-400 hover:bg-amber-500/10"}`}
        >
          <motion.div animate={loading ? { rotate: 360 } : { rotate: 0 }} transition={loading ? { duration: 1, repeat: Infinity, ease: "linear" } : {}}>
            <RefreshCw className="w-4 h-4" />
          </motion.div>
        </motion.button>
      </div>

      {/* Mesaj içeriği */}
      <AnimatePresence mode="wait">
        {loading ? (
          <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-2 py-1">
            {[0, 1, 2].map((i) => (
              <motion.div
                key={i}
                className={`h-2.5 rounded-full ${seviye === "iyi" ? "bg-emerald-500/20" : seviye === "kritik" ? "bg-rose-500/20" : "bg-amber-500/20"}`}
                style={{ width: `${[92, 68, 45][i]}%` }}
                animate={{ opacity: [0.3, 0.7, 0.3] }}
                transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }}
              />
            ))}
          </motion.div>
        ) : insight ? (
          <motion.div
            key={`insight-${insight.text?.slice(0, 20)}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="space-y-3"
          >
            <div className="flex gap-3.5 items-start">
              <div className={`p-2 rounded-xl shrink-0 ${seviye === "iyi" ? "bg-emerald-500/10" : seviye === "kritik" ? "bg-rose-500/10" : "bg-amber-500/10"}`}>
                <insight.icon className={`w-5 h-5 ${insight.color}`} />
              </div>
              <motion.p
                className="text-slate-200 text-sm leading-relaxed font-medium pt-1"
                initial={{ clipPath: "inset(0 100% 0 0)" }}
                animate={{ clipPath: "inset(0 0% 0 0)" }}
                transition={{ duration: 0.5, ease: "easeOut", delay: 0.15 }}
              >
                {insight.text}
              </motion.p>
            </div>

            {/* Alt bilgi satırı */}
            <div className="flex items-center justify-between pt-2 border-t border-white/5 ml-14">
              <span className="text-[9px] text-slate-500/80 font-medium">
                {new Date().toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })} güncellendi
              </span>
              <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full border ${seviye === "iyi" ? "text-emerald-400 bg-emerald-500/10 border-emerald-500/20" : seviye === "kritik" ? "text-rose-400 bg-rose-500/10 border-rose-500/20" : "text-amber-400 bg-amber-500/10 border-amber-500/20"}`}>
                {seviye === "iyi" ? "Durum İyi" : seviye === "kritik" ? "Kritik" : "Uyarı"}
              </span>
            </div>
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
  const [sifrePanelAcik, setSifrePanelAcik] = useState(false);
  const [mevcutSifre, setMevcutSifre] = useState("");
  const [yeniSifre, setYeniSifre] = useState("");
  const [yeniSifreTekrar, setYeniSifreTekrar] = useState("");
  const [sifreHata, setSifreHata] = useState("");
  const [sifreBasari, setSifreBasari] = useState(false);
  const [sifreLoading, setSifreLoading] = useState(false);
  const [googleSifrePanelAcik, setGoogleSifrePanelAcik] = useState(false);
  const [googleYeniSifre, setGoogleYeniSifre] = useState("");
  const [googleYeniSifreTekrar, setGoogleYeniSifreTekrar] = useState("");
  const [googleSifreBasari, setGoogleSifreBasari] = useState(false);
  const isEmailUser = user.providerData?.some(p => p.providerId === "password");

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

  const handleSifreDegistir = async () => {
    if (!mevcutSifre || !yeniSifre || !yeniSifreTekrar) { setSifreHata("Tüm alanları doldurun."); return; }
    if (yeniSifre !== yeniSifreTekrar) { setSifreHata("Yeni şifreler uyuşmuyor."); return; }
    if (yeniSifre.length < 6) { setSifreHata("Şifre en az 6 karakter olmalıdır."); return; }
    setSifreLoading(true);
    setSifreHata("");
    try {
      const { EmailAuthProvider, reauthenticateWithCredential, updatePassword } = await import("firebase/auth");
      const credential = EmailAuthProvider.credential(user.email, mevcutSifre);
      await reauthenticateWithCredential(auth.currentUser, credential);
      await updatePassword(auth.currentUser, yeniSifre);
      setSifreBasari(true);
      setMevcutSifre(""); setYeniSifre(""); setYeniSifreTekrar("");
      setTimeout(() => { setSifreBasari(false); setSifrePanelAcik(false); }, 2500);
    } catch (e) {
      const code = e?.code;
      if (code === "auth/wrong-password" || code === "auth/invalid-credential") setSifreHata("Mevcut şifre yanlış.");
      else setSifreHata("Şifre değiştirilemedi. Lütfen tekrar deneyin.");
    } finally { setSifreLoading(false); }
  };

  const handleGoogleSifreAyarla = async () => {
    if (!googleYeniSifre || !googleYeniSifreTekrar) { setSifreHata("Her iki alanı da doldurun."); return; }
    if (googleYeniSifre !== googleYeniSifreTekrar) { setSifreHata("Şifreler uyuşmuyor."); return; }
    if (googleYeniSifre.length < 6) { setSifreHata("Şifre en az 6 karakter olmalıdır."); return; }
    setSifreLoading(true);
    setSifreHata("");
    try {
      const { EmailAuthProvider, linkWithCredential } = await import("firebase/auth");
      const credential = EmailAuthProvider.credential(user.email, googleYeniSifre);
      await linkWithCredential(auth.currentUser, credential);
      setGoogleSifreBasari(true);
      setGoogleYeniSifre(""); setGoogleYeniSifreTekrar("");
      setTimeout(() => { setGoogleSifreBasari(false); setGoogleSifrePanelAcik(false); }, 2500);
    } catch (e) {
      const code = e?.code;
      if (code === "auth/provider-already-linked") setSifreHata("Bu hesapta zaten şifre tanımlı.");
      else setSifreHata("Şifre ayarlanamadı. Lütfen tekrar deneyin.");
    } finally { setSifreLoading(false); }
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

          <div className="space-y-2">
            {!isEmailUser ? (
              /* Google kullanıcısı – şifre ayarla */
              <div className="space-y-2">
                {googleSifreBasari ? (
                  <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}
                    className="bg-emerald-500/10 border border-emerald-500/20 rounded-2xl px-4 py-3">
                    <p className="text-emerald-400 text-xs font-bold flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4" /> Şifre başarıyla ayarlandı!</p>
                    <p className="text-slate-500 text-[11px] mt-1">Artık e-posta ve şifrenizle de giriş yapabilirsiniz.</p>
                  </motion.div>
                ) : (
                  <>
                    <button
                      onClick={() => { setGoogleSifrePanelAcik(s => !s); setSifreHata(""); }}
                      className="flex items-center gap-2 text-slate-500 hover:text-amber-400 transition-colors text-[10px] font-black uppercase tracking-widest"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      {googleSifrePanelAcik ? "İptal" : "Şifreyi Değiştir"}
                    </button>
                    <AnimatePresence>
                      {googleSifrePanelAcik && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2 }}
                          className="overflow-hidden"
                        >
                          <div className="space-y-2.5 pt-2 border-t border-white/8">
                            <p className="text-slate-500 text-[11px]">Google hesabınıza şifre ekleyerek e-posta ile de giriş yapabilirsiniz.</p>
                            <input
                              type="password" placeholder="Yeni şifre" value={googleYeniSifre}
                              autoComplete="new-password"
                              onChange={e => setGoogleYeniSifre(e.target.value)}
                              className="w-full bg-[#071020]/80 border border-[#1E3A5F] p-3.5 rounded-2xl outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500/50 transition-all text-sm text-white placeholder:text-slate-600"
                            />
                            <input
                              type="password" placeholder="Yeni şifre tekrar" value={googleYeniSifreTekrar}
                              autoComplete="new-password"
                              onChange={e => setGoogleYeniSifreTekrar(e.target.value)}
                              className="w-full bg-[#071020]/80 border border-[#1E3A5F] p-3.5 rounded-2xl outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500/50 transition-all text-sm text-white placeholder:text-slate-600"
                            />
                            {sifreHata && <p className="text-red-400 text-[10px] font-bold bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2">{sifreHata}</p>}
                            <motion.button
                              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                              onClick={handleGoogleSifreAyarla}
                              disabled={sifreLoading}
                              className="w-full flex items-center justify-center gap-2 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-400 font-black py-3 rounded-2xl text-sm transition-colors disabled:opacity-50"
                            >
                              {sifreLoading ? (
                                <div className="flex gap-1.5">{[0,1,2].map(i => <motion.div key={i} className="w-2 h-2 bg-amber-400 rounded-full" animate={{ y: [0,-6,0] }} transition={{ duration: 0.5, repeat: Infinity, delay: i*0.12 }} />)}</div>
                              ) : <><Lock className="w-4 h-4" /> Şifreyi Kaydet</>}
                            </motion.button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </>
                )}
              </div>
            ) : (
              /* E-posta kullanıcısı – şifre değiştir */
              <>
              <button
                onClick={() => { setSifrePanelAcik(s => !s); setSifreHata(""); }}
                className="flex items-center gap-2 text-slate-500 hover:text-amber-400 transition-colors text-[10px] font-black uppercase tracking-widest"
              >
                <Lock className="w-3.5 h-3.5" />
                {sifrePanelAcik ? "İptal" : "Şifre Değiştir"}
              </button>
              <AnimatePresence>
                {sifrePanelAcik && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <div className="space-y-2.5 pt-2 border-t border-white/8">
                      <input
                        type="password" placeholder="Mevcut şifre" value={mevcutSifre}
                        autoComplete="current-password"
                        onChange={e => setMevcutSifre(e.target.value)}
                        className="w-full bg-[#071020]/80 border border-[#1E3A5F] p-3.5 rounded-2xl outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500/50 transition-all text-sm text-white placeholder:text-slate-600"
                      />
                      <input
                        type="password" placeholder="Yeni şifre" value={yeniSifre}
                        autoComplete="new-password"
                        onChange={e => setYeniSifre(e.target.value)}
                        className="w-full bg-[#071020]/80 border border-[#1E3A5F] p-3.5 rounded-2xl outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500/50 transition-all text-sm text-white placeholder:text-slate-600"
                      />
                      <input
                        type="password" placeholder="Yeni şifre tekrar" value={yeniSifreTekrar}
                        autoComplete="new-password"
                        onChange={e => setYeniSifreTekrar(e.target.value)}
                        className="w-full bg-[#071020]/80 border border-[#1E3A5F] p-3.5 rounded-2xl outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500/50 transition-all text-sm text-white placeholder:text-slate-600"
                      />
                      {sifreHata && (
                        <p className="text-red-400 text-[10px] font-bold bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2">{sifreHata}</p>
                      )}
                      <AnimatePresence>
                        {sifreBasari && (
                          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                            className="flex items-center gap-1.5 text-emerald-400 text-xs font-bold">
                            <CheckCircle2 className="w-4 h-4" /> Şifre başarıyla değiştirildi!
                          </motion.p>
                        )}
                      </AnimatePresence>
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.97 }}
                        onClick={handleSifreDegistir}
                        disabled={sifreLoading}
                        className="w-full flex items-center justify-center gap-2 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-400 font-black py-3 rounded-2xl text-sm transition-colors disabled:opacity-50"
                      >
                        {sifreLoading ? (
                          <div className="flex gap-1.5">
                            {[0, 1, 2].map(i => (
                              <motion.div key={i} className="w-2 h-2 bg-amber-400 rounded-full" animate={{ y: [0, -6, 0] }} transition={{ duration: 0.5, repeat: Infinity, delay: i * 0.12 }} />
                            ))}
                          </div>
                        ) : (
                          <><Lock className="w-4 h-4" /> Şifreyi Güncelle</>
                        )}
                      </motion.button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
              </>
            )}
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

// ── Tab definitions ────────────────────────────────────────────────
const TABS = [
  { id: "ana",      label: "Ana Sayfa",     icon: Home,            path: "/"              },
  { id: "ozet",     label: "Özet",          icon: LayoutDashboard, path: "/ozet"          },
  { id: "islemler", label: "İşlemler",      icon: Receipt,         path: "/islemler"     },
  { id: "analiz",   label: "Analiz",        icon: PieChart,        path: "/analiz"       },
  { id: "giris",    label: "Veri Girişi",   icon: PlusCircle,      path: "/veri-girisi"  },
];

// ── Genel Durum AI Analizi (Holistik / SWOT / Yol Haritası) ────────
// Tema: indigo → violet → cyan gradient. AnaSayfa'dakinden tamamen farklı.

function SaglikSkoruGauge({ skor = 0, seviye = "uyari" }) {
  const renk =
    seviye === "iyi" ? "#22d3ee" : seviye === "kritik" ? "#f43f5e" : "#a78bfa";
  const R = 64;
  const C = 2 * Math.PI * R;
  const dash = (skor / 100) * C;
  return (
    <div className="relative w-40 h-40 shrink-0">
      <svg viewBox="0 0 160 160" className="w-full h-full -rotate-90">
        <circle cx="80" cy="80" r={R} stroke="rgba(255,255,255,0.06)" strokeWidth="12" fill="none" />
        <motion.circle
          cx="80"
          cy="80"
          r={R}
          stroke={renk}
          strokeWidth="12"
          strokeLinecap="round"
          fill="none"
          initial={{ strokeDasharray: `0 ${C}` }}
          animate={{ strokeDasharray: `${dash} ${C}` }}
          transition={{ duration: 1.1, ease: "easeOut" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <motion.span
          className="text-4xl font-black tracking-tighter"
          style={{ color: renk }}
          initial={{ opacity: 0, scale: 0.7 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.4 }}
        >
          {skor}
        </motion.span>
        <span className="text-[9px] font-black uppercase tracking-widest text-slate-500">/ 100</span>
      </div>
    </div>
  );
}

function GZFTKarti({ baslik, ikon: Icon, renk, items = [] }) {
  return (
    <div className={`rounded-2xl border ${renk.border} ${renk.bg} p-4 space-y-3 backdrop-blur-sm`}>
      <div className="flex items-center gap-2">
        <div className={`p-1.5 rounded-lg ${renk.iconBg}`}>
          <Icon className={`w-3.5 h-3.5 ${renk.iconText}`} />
        </div>
        <p className={`text-[10px] font-black uppercase tracking-widest ${renk.iconText}`}>{baslik}</p>
      </div>
      <ul className="space-y-1.5">
        {(items || []).slice(0, 5).map((s, i) => (
          <li key={i} className="flex gap-2 text-[11.5px] leading-relaxed text-slate-300">
            <span className={`mt-1 w-1 h-1 rounded-full shrink-0 ${renk.dot}`} />
            <span>{s}</span>
          </li>
        ))}
        {(!items || items.length === 0) && (
          <li className="text-[11px] text-slate-500 italic">—</li>
        )}
      </ul>
    </div>
  );
}

function YolHaritasiSutun({ etiket, ufuk, items = [], renk }) {
  return (
    <div className="rounded-2xl border border-white/8 bg-gradient-to-b from-white/[0.02] to-transparent p-4 space-y-3">
      <div>
        <p className={`text-[10px] font-black uppercase tracking-widest ${renk}`}>{etiket}</p>
        <p className="text-[9px] text-slate-500 mt-0.5">{ufuk}</p>
      </div>
      <ul className="space-y-2">
        {(items || []).slice(0, 4).map((s, i) => (
          <li key={i} className="flex gap-2 text-[11.5px] leading-relaxed text-slate-300">
            <span className={`mt-0.5 w-3.5 h-3.5 rounded-full flex items-center justify-center text-[8px] font-black bg-white/5 ${renk} shrink-0`}>
              {i + 1}
            </span>
            <span>{s}</span>
          </li>
        ))}
        {(!items || items.length === 0) && (
          <li className="text-[11px] text-slate-500 italic">—</li>
        )}
      </ul>
    </div>
  );
}

function GenelDurumAnaliz({ olaylar = [], isletme = {} }) {
  const [loading, setLoading] = React.useState(false);
  const [aiAktif, setAiAktif] = React.useState(false);
  const [veri, setVeri] = React.useState(null);
  const [hata, setHata] = React.useState("");

  const finansBaglami = React.useMemo(
    () => hesaplaFinansBaglami({ olaylar, isletme }),
    [olaylar, isletme]
  );
  const projeksiyon = React.useMemo(
    () => hesaplaProjeksiyon(olaylar, isletme?.mevcutKasa || 0, isletme?.gunlukSatis || 0),
    [olaylar, isletme]
  );

  const yerelGoster = React.useCallback(() => {
    const r = hesaplaYerelGenelDurum({ olaylar, finansBaglami, projeksiyon });
    setVeri(r);
    setAiAktif(false);
  }, [olaylar, finansBaglami, projeksiyon]);

  const yukle = async () => {
    setLoading(true);
    setHata("");
    if (!isGeminiConfigured()) {
      yerelGoster();
      setLoading(false);
      return;
    }
    try {
      const r = await getGenelDurumAnaliz({
        finansBaglami,
        projeksiyonOzet: projeksiyon?.ozet,
      });
      setVeri(r);
      setAiAktif(true);
    } catch (e) {
      console.warn("Genel durum analizi başarısız:", e?.message || e);
      setHata(
        e?.message?.includes("limit") || e?.code === "HTTP_429"
          ? "API limiti aşıldı; yerel motorla devam edildi."
          : ""
      );
      yerelGoster();
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    if (!veri) yerelGoster();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    yerelGoster();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [olaylar, isletme]);

  const seviye = veri?.saglikSeviyesi || "uyari";
  const seviyeRenk =
    seviye === "iyi"
      ? "from-cyan-400 to-emerald-400"
      : seviye === "kritik"
      ? "from-rose-400 to-orange-400"
      : "from-violet-400 to-fuchsia-400";

  const seviyeRozet =
    seviye === "iyi"
      ? { label: "SAĞLIKLI", bg: "bg-cyan-500/15 border-cyan-400/30 text-cyan-300" }
      : seviye === "kritik"
      ? { label: "KRİTİK", bg: "bg-rose-500/15 border-rose-400/30 text-rose-300" }
      : { label: "DİKKAT", bg: "bg-violet-500/15 border-violet-400/30 text-violet-300" };

  return (
    <motion.div variants={item} initial="hidden" animate="visible" className="space-y-3">
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <Compass className="w-3.5 h-3.5 text-violet-400" />
          <p className="text-slate-500 text-[10px] font-black uppercase tracking-widest">
            AI Genel Durum Raporu
          </p>
          {aiAktif && (
            <span className="text-[9px] font-black text-cyan-300 bg-cyan-500/10 border border-cyan-400/30 px-1.5 py-0.5 rounded-full uppercase tracking-widest">
              Gemini
            </span>
          )}
        </div>
        <motion.button
          whileTap={{ scale: 0.94 }}
          onClick={yukle}
          disabled={loading}
          className="flex items-center gap-1.5 bg-gradient-to-r from-violet-500/20 via-indigo-500/20 to-cyan-500/20 hover:from-violet-500/30 hover:to-cyan-500/30 border border-violet-400/30 text-violet-200 font-black px-3 py-1.5 rounded-xl text-[10px] uppercase tracking-widest transition-all disabled:opacity-40"
        >
          <motion.div animate={loading ? { rotate: 360 } : { rotate: 0 }} transition={loading ? { duration: 1, repeat: Infinity, ease: "linear" } : {}}>
            <RefreshCw className="w-3 h-3" />
          </motion.div>
          {loading ? "Tarayıcı çalışıyor" : "Yeniden Tara"}
        </motion.button>
      </div>

      <div className="relative rounded-3xl overflow-hidden border border-violet-400/15 bg-gradient-to-br from-[#0e1230]/90 via-[#10142e]/80 to-[#0a1828]/90">
        {/* Dekoratif arka plan ışıkları */}
        <div className="pointer-events-none absolute -top-32 -left-24 w-72 h-72 bg-violet-500/20 rounded-full blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -right-24 w-72 h-72 bg-cyan-500/20 rounded-full blur-3xl" />

        {hata && (
          <div className="relative text-[10px] text-amber-300 bg-amber-500/10 border-b border-amber-500/20 px-5 py-2">
            {hata}
          </div>
        )}

        <AnimatePresence mode="wait">
          {loading && !veri ? (
            <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="relative p-8 space-y-3">
              {[0, 1, 2, 3, 4].map((i) => (
                <motion.div
                  key={i}
                  className="h-2 bg-violet-500/20 rounded-full"
                  style={{ width: `${[85, 70, 90, 60, 75][i]}%` }}
                  animate={{ opacity: [0.3, 0.7, 0.3] }}
                  transition={{ duration: 1, repeat: Infinity, delay: i * 0.12 }}
                />
              ))}
            </motion.div>
          ) : veri ? (
            <motion.div
              key={`gd-${veri.saglikSkoru}-${veri.baslik}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="relative p-5 sm:p-6 space-y-6"
            >
              {/* HERO: gauge + başlık + özet */}
              <div className="flex flex-col md:flex-row md:items-center gap-5">
                <SaglikSkoruGauge skor={veri.saglikSkoru || 0} seviye={seviye} />
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div className="min-w-0">
                      <p className="text-[10px] font-black uppercase tracking-widest text-violet-300/80">
                        Sağlık Skoru
                      </p>
                      <h3 className={`text-xl sm:text-2xl font-black tracking-tight bg-gradient-to-r ${seviyeRenk} bg-clip-text text-transparent leading-tight`}>
                        {veri.baslik}
                      </h3>
                    </div>
                    <span className={`shrink-0 text-[10px] font-black px-2.5 py-1 rounded-full border ${seviyeRozet.bg} uppercase tracking-widest`}>
                      {seviyeRozet.label}
                    </span>
                  </div>
                  {veri.genelOzet && (
                    <p className="text-slate-300 text-sm leading-relaxed">{veri.genelOzet}</p>
                  )}
                </div>
              </div>

              {/* KPI cümleleri */}
              {veri.kpi && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                  {[
                    { etiket: "Likidite", icon: Gauge, val: veri.kpi.likidite, renk: "text-cyan-300" },
                    { etiket: "Karlılık", icon: TrendingUp, val: veri.kpi.karlilik, renk: "text-emerald-300" },
                    { etiket: "Tahsilat Hızı", icon: Zap, val: veri.kpi.tahsilatHizi, renk: "text-amber-300" },
                    { etiket: "Gider Esnekliği", icon: Activity, val: veri.kpi.giderEsneklik, renk: "text-fuchsia-300" },
                  ].filter((k) => k.val).map((k) => {
                    const Icon = k.icon;
                    return (
                      <div key={k.etiket} className="rounded-2xl border border-white/8 bg-white/[0.02] p-3 space-y-1.5">
                        <div className="flex items-center gap-1.5">
                          <Icon className={`w-3 h-3 ${k.renk}`} />
                          <span className="text-[9px] font-black uppercase tracking-widest text-slate-500">
                            {k.etiket}
                          </span>
                        </div>
                        <p className="text-[11.5px] text-slate-300 leading-snug">{k.val}</p>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* GZFT 2x2 */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <GZFTKarti
                  baslik="Güçlü Yönler"
                  ikon={Shield}
                  renk={{
                    bg: "bg-emerald-500/[0.06]",
                    border: "border-emerald-400/20",
                    iconBg: "bg-emerald-500/15",
                    iconText: "text-emerald-300",
                    dot: "bg-emerald-400",
                  }}
                  items={veri.guclu}
                />
                <GZFTKarti
                  baslik="Zayıf Yönler"
                  ikon={AlertTriangle}
                  renk={{
                    bg: "bg-rose-500/[0.06]",
                    border: "border-rose-400/20",
                    iconBg: "bg-rose-500/15",
                    iconText: "text-rose-300",
                    dot: "bg-rose-400",
                  }}
                  items={veri.zayif}
                />
                <GZFTKarti
                  baslik="Fırsatlar"
                  ikon={Rocket}
                  renk={{
                    bg: "bg-cyan-500/[0.06]",
                    border: "border-cyan-400/20",
                    iconBg: "bg-cyan-500/15",
                    iconText: "text-cyan-300",
                    dot: "bg-cyan-400",
                  }}
                  items={veri.firsat}
                />
                <GZFTKarti
                  baslik="Tehditler"
                  ikon={Flame}
                  renk={{
                    bg: "bg-amber-500/[0.06]",
                    border: "border-amber-400/20",
                    iconBg: "bg-amber-500/15",
                    iconText: "text-amber-300",
                    dot: "bg-amber-400",
                  }}
                  items={veri.tehdit}
                />
              </div>

              {/* Stratejik Aksiyonlar */}
              {Array.isArray(veri.stratejik) && veri.stratejik.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 px-1">
                    <Crosshair className="w-3.5 h-3.5 text-violet-300" />
                    <p className="text-[10px] font-black uppercase tracking-widest text-violet-300/90">
                      Stratejik Aksiyonlar
                    </p>
                  </div>
                  <div className="space-y-2">
                    {veri.stratejik.map((s, i) => (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.05 * i }}
                        className="rounded-2xl border border-white/8 bg-gradient-to-r from-violet-500/[0.05] via-transparent to-cyan-500/[0.05] p-3.5 flex flex-col sm:flex-row gap-3"
                      >
                        <span className="shrink-0 inline-flex items-center justify-center text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full bg-gradient-to-r from-violet-500/25 to-cyan-500/25 border border-violet-400/30 text-violet-100 self-start">
                          {s.alan || "Aksiyon"}
                        </span>
                        <div className="flex-1 min-w-0 space-y-1">
                          <p className="text-[12.5px] text-slate-200 leading-snug">
                            <Target className="w-3 h-3 inline mr-1 -mt-0.5 text-violet-300" />
                            {s.aksiyon}
                          </p>
                          {s.etki && (
                            <p className="text-[11px] text-slate-400 leading-snug italic">
                              → {s.etki}
                            </p>
                          )}
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}

              {/* Yol Haritası 30/60/90 */}
              {veri.yolHaritasi && (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 px-1">
                    <Compass className="w-3.5 h-3.5 text-cyan-300" />
                    <p className="text-[10px] font-black uppercase tracking-widest text-cyan-300/90">
                      30 / 60 / 90 Gün Yol Haritası
                    </p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <YolHaritasiSutun etiket="İlk 30 Gün" ufuk="Hızlı kazanımlar" items={veri.yolHaritasi.k30} renk="text-emerald-300" />
                    <YolHaritasiSutun etiket="31 - 60 Gün" ufuk="Yapısal düzenlemeler" items={veri.yolHaritasi.k60} renk="text-violet-300" />
                    <YolHaritasiSutun etiket="61 - 90 Gün" ufuk="Büyüme & dayanıklılık" items={veri.yolHaritasi.k90} renk="text-cyan-300" />
                  </div>
                </div>
              )}

              {veri.kapanis && (
                <div className="pt-3 border-t border-white/8">
                  <p className="text-[12px] text-slate-300 italic flex items-start gap-2">
                    <Sparkles className="w-3.5 h-3.5 mt-0.5 text-violet-300 shrink-0" />
                    <span>{veri.kapanis}</span>
                  </p>
                </div>
              )}
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

// ── Özet Sayfası ───────────────────────────────────────────────────
export function OzetSayfasi() {
  const { totalGelir, totalGider, netBakiye, riskScore, olaylar, isletme } = React.useContext(DashboardContext);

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
        <AiInsight
          riskScore={riskScore}
          totalGelir={totalGelir}
          totalGider={totalGider}
          netBakiye={netBakiye}
          olaylar={olaylar}
          isletme={isletme}
        />
      </motion.div>

      <GenelDurumAnaliz olaylar={olaylar} isletme={isletme} />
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
      try {
        await ensureUserProfile(user.uid);
      } catch (e) {
        console.error("Profil oluşturulamadı:", e);
      }

      const bilgiler = await getIsletmeBilgileri(user.uid);
      if (bilgiler) {
        setIsletme({
          isletmeAdi: bilgiler.isletmeAdi || "",
          mevcutKasa: bilgiler.mevcutKasa || 0,
          gunlukSatis: bilgiler.gunlukSatis || 0,
        });
      }

      unsubscribe = subscribeToNakitOlaylari(
        user.uid,
        (data) => {
          setOlaylar(data);
          setYukleniyor(false);
        },
        (err) => {
          console.error("Nakit olayları dinlenemedi:", err);
          setYukleniyor(false);
        }
      );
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

  const isletmeEfektif = React.useMemo(() => {
    const { mevcutKasa, gunlukSatis } = hesaplaIsletmeOtomatik(olaylar);
    return { ...isletme, mevcutKasa, gunlukSatis };
  }, [isletme, olaylar]);

  // İşlemler değişince Firestore'daki mevcutKasa / gunlukSatis senkronize et
  useEffect(() => {
    if (yukleniyor) return;
    const { mevcutKasa, gunlukSatis } = hesaplaIsletmeOtomatik(olaylar);
    if (mevcutKasa === isletme.mevcutKasa && gunlukSatis === isletme.gunlukSatis) return;

    const timer = setTimeout(async () => {
      try {
        await saveIsletmeBilgileri(user.uid, { mevcutKasa, gunlukSatis });
        setIsletme((prev) => ({ ...prev, mevcutKasa, gunlukSatis }));
      } catch (e) {
        console.warn("Otomatik kasa senkronu başarısız:", e);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [olaylar, yukleniyor, user.uid, isletme.mevcutKasa, isletme.gunlukSatis]);

  const chartData = React.useMemo(() => {
    const bugun = new Date();
    const bugunStr = `${bugun.getFullYear()}-${String(bugun.getMonth() + 1).padStart(2, "0")}-${String(bugun.getDate()).padStart(2, "0")}`;
    const tarihler = olaylar.map((o) => o.tarih).filter(Boolean).sort();
    const enEski = tarihler[0] || bugunStr;
    const expanded = expandTekrarlayan(olaylar, enEski, bugunStr);

    return expanded.reduce((acc, o) => {
      if (!o.tarih) return acc;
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
    }, []).map(d => ({ ...d, net: d.gelir - d.gider })).sort((a, b) => a.tarih.localeCompare(b.tarih));
  }, [olaylar]);

  const avatarChar = (user.displayName || user.email || "?")[0].toUpperCase();
  const activeTabId = TABS.find(t => t.path === location.pathname)?.id || "ana";

  const handleSaveIsletme = async (data) => {
    const { mevcutKasa, gunlukSatis } = hesaplaIsletmeOtomatik(olaylar);
    const merged = { ...data, mevcutKasa, gunlukSatis };
    setIsletme(merged);
    await saveIsletmeBilgileri(user.uid, merged);
  };

  return (
    <DashboardContext.Provider value={{ totalGelir, totalGider, netBakiye, riskScore, chartData, olaylar, isletme: isletmeEfektif, handleSaveIsletme, yukleniyor, uid: user.uid }}>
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
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="flex items-center gap-3 lg:gap-4 py-3 min-w-0">
              <NavLink to="/" className="flex items-center gap-2 sm:gap-3 shrink-0 hover:opacity-80 transition-opacity">
                <img src={logo} alt="CodeABI" className="h-12 w-12 sm:h-14 sm:w-14 shrink-0 object-contain" />
                <div className="leading-tight hidden sm:block">
                  <span className="text-blue-300/50 text-[10px] font-bold uppercase tracking-widest block">FİNANS PLATFORMU</span>
                  <span className="font-black text-sm tracking-tighter block -mt-0.5">CodeABI</span>
                </div>
              </NavLink>

              <nav className="hidden md:flex items-center gap-0 min-w-0">
                  {TABS.map((tab) => {
                    const Icon = tab.icon;
                    const isActive = activeTabId === tab.id;
                    return (
                      <NavLink
                        key={tab.id}
                        to={tab.path}
                        className={`relative flex items-center gap-1.5 px-2.5 lg:px-3 py-3.5 text-[11px] font-black uppercase tracking-wide whitespace-nowrap shrink-0 transition-colors ${
                          isActive ? "text-amber-400" : "text-blue-200/40 hover:text-blue-100"
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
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

              <div className="flex items-center gap-2 shrink-0 ml-auto">
                <BildirimPaneli olaylar={olaylar} uid={user?.uid} />
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setYardimAcik(true)}
                  className="flex items-center gap-1.5 text-slate-500 hover:text-amber-400 bg-white/5 hover:bg-amber-500/10 border border-white/10 hover:border-amber-500/20 px-3 py-2 rounded-2xl transition-all whitespace-nowrap shrink-0"
                  title="Yardım"
                >
                  <HelpCircle className="w-4 h-4 shrink-0" />
                  <span className="hidden lg:inline text-[10px] font-black uppercase tracking-wide">Yardım</span>
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setProfilAcik(true)}
                  className="flex items-center gap-2 bg-white/5 hover:bg-white/10 border border-white/10 px-2 sm:px-3 py-2 rounded-2xl transition-colors min-w-0 max-w-[min(100%,280px)]"
                >
                  <div className="w-7 h-7 rounded-full bg-amber-500/15 border border-amber-500/30 flex items-center justify-center font-black text-amber-300 text-xs shrink-0">
                    {avatarChar}
                  </div>
                  <span className="hidden md:block text-xs font-bold text-white whitespace-nowrap truncate min-w-0">
                    {user.displayName || "Kullanıcı"}
                  </span>
                  <User className="w-3.5 h-3.5 text-slate-500 shrink-0 hidden md:block" />
                </motion.button>
              </div>
            </div>

            {/* Mobil / tablet tabs */}
            <div className="flex md:hidden gap-0 overflow-x-auto pb-0 scrollbar-none">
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
            <Outlet context={{ user, totalGelir, totalGider, netBakiye, riskScore, chartData, olaylar, isletme: isletmeEfektif, handleSaveIsletme, yukleniyor, uid: user.uid }} />
          </AnimatePresence>
        </main>
        <FloatingFinansAsistani />
      </motion.div>
    </DashboardContext.Provider>
  );
}
