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
} from "lucide-react";
import BackgroundAnimation from "./BackgroundAnimation";
import YardimPaneli from "./YardimPaneli";
import FloatingFinansAsistani from "./FloatingFinansAsistani";
import logoSvg from "../assets/logo.svg";
import { subscribeToNakitOlaylari, getIsletmeBilgileri, saveIsletmeBilgileri, ensureUserProfile } from "../services/firestore";
import { getNakitInsight, isGeminiConfigured } from "../services/gemini";
import { hesaplaYerelIpucu } from "../services/yerelIpucu";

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

function AiInsight({ riskScore = 0, totalGelir = 0, totalGider = 0, netBakiye = 0, olaylar = [], isletme = {} }) {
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
                              onChange={e => setGoogleYeniSifre(e.target.value)}
                              className="w-full bg-[#071020]/80 border border-[#1E3A5F] p-3.5 rounded-2xl outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500/50 transition-all text-sm text-white placeholder:text-slate-600"
                            />
                            <input
                              type="password" placeholder="Yeni şifre tekrar" value={googleYeniSifreTekrar}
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
                        onChange={e => setMevcutSifre(e.target.value)}
                        className="w-full bg-[#071020]/80 border border-[#1E3A5F] p-3.5 rounded-2xl outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500/50 transition-all text-sm text-white placeholder:text-slate-600"
                      />
                      <input
                        type="password" placeholder="Yeni şifre" value={yeniSifre}
                        onChange={e => setYeniSifre(e.target.value)}
                        className="w-full bg-[#071020]/80 border border-[#1E3A5F] p-3.5 rounded-2xl outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500/50 transition-all text-sm text-white placeholder:text-slate-600"
                      />
                      <input
                        type="password" placeholder="Yeni şifre tekrar" value={yeniSifreTekrar}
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
  const activeTabId = TABS.find(t => t.path === location.pathname)?.id || "ana";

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
                <NavLink to="/" className="flex items-center gap-3 shrink-0 hover:opacity-80 transition-opacity">
                  <img src={logoSvg} alt="CodeABI" className="w-9 h-9" />
                  <div>
                    <span className="font-black text-sm tracking-tighter">CodeABI</span>
                    <span className="text-blue-300/50 text-[10px] font-bold uppercase tracking-widest block -mt-0.5">FİNANS PLATFORMU</span>
                  </div>
                </NavLink>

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
            <Outlet context={{ user, totalGelir, totalGider, netBakiye, riskScore, chartData, olaylar, isletme, handleSaveIsletme, yukleniyor, uid: user.uid }} />
          </AnimatePresence>
        </main>
        <FloatingFinansAsistani />
      </motion.div>
    </DashboardContext.Provider>
  );
}
