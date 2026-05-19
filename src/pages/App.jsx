import React, { useState, useEffect, useRef } from 'react';
import { auth } from '../firebase';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup,
  onAuthStateChanged,
  signOut,
} from "firebase/auth";
import { motion, AnimatePresence } from "framer-motion";
import { Mail, Lock, Eye, EyeOff, ChevronRight, ArrowLeft, TrendingUp, RotateCcw, BarChart2, Sparkles, ShieldCheck, PieChart, Activity, CheckCircle2 } from "lucide-react";
import { Routes, Route, useNavigate } from "react-router-dom";
import Dashboard, { OzetSayfasi } from "./Dashboard";
import AnaSayfa from "./AnaSayfa";
import Islemler from "./Islemler";
import VeriGirisi from "./VeriGirisi";
import KategoriAnaliz from "./KategoriAnaliz";
import BackgroundAnimation from "./BackgroundAnimation";
import logoSvg from "../assets/logo.svg";

const BACKEND_URL = (import.meta.env.VITE_BACKEND_URL || "http://localhost:3001").replace(/\/$/, "");

const stagger = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } },
};
const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 380, damping: 28 } },
};

/* ─── Yükleme Geçiş Ekranı ─── */
function LoadingScreen() {
  return (
    <motion.div
      key="loading"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.05 }}
      transition={{ duration: 0.7, ease: "easeInOut" }}
      className="fixed inset-0 z-50 bg-[#0A1628] flex flex-col items-center justify-center"
    >
      <BackgroundAnimation />
      <div className="relative z-10 flex flex-col items-center gap-7">
        <motion.div
          initial={{ scale: 0.3, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 280, damping: 20 }}
          className="relative w-24 h-24"
        >
          <motion.div className="absolute inset-0 bg-amber-500/20 rounded-full"
            animate={{ scale: [1, 2, 1], opacity: [0.5, 0, 0.5] }}
            transition={{ duration: 1.8, repeat: Infinity }} />
          <motion.div className="absolute inset-0 bg-amber-500/10 rounded-full"
            animate={{ scale: [1, 2.8, 1], opacity: [0.4, 0, 0.4] }}
            transition={{ duration: 1.8, repeat: Infinity, delay: 0.4 }} />
          <div className="relative bg-amber-500/10 border border-amber-500/30 w-24 h-24 rounded-full flex items-center justify-center">
            <img src={logoSvg} alt="CodeABI" className="w-20 h-20" />
          </div>
        </motion.div>

        <motion.div
          className="w-52 h-[3px] bg-white/8 rounded-full overflow-hidden"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          <motion.div
            className="h-full bg-gradient-to-r from-amber-500 to-amber-300 rounded-full"
            initial={{ width: "0%" }}
            animate={{ width: "100%" }}
            transition={{ duration: 2.2, ease: "easeInOut", delay: 0.1 }}
          />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="text-center space-y-1"
        >
          <p className="text-white font-black text-lg tracking-tight">CodeABI</p>
          <p className="text-slate-500 text-[10px] font-bold uppercase tracking-[0.2em]">Hazırlanıyor…</p>
        </motion.div>
      </div>
    </motion.div>
  );
}

// ── Auth Yan Paneller ────────────────────────────────────────────────
function AuthSolPanel() {
  const ozellikler = [
    { icon: TrendingUp, baslik: "Nakit Takibi",      aciklama: "Gelir ve giderlerinizi anlık izleyin",          renk: "text-emerald-400", bg: "bg-emerald-500/10 border-emerald-500/20" },
    { icon: PieChart,   baslik: "Kategori Analizi", aciklama: "Harcama alışkanlıklarınızı keşfedin",        renk: "text-purple-400",  bg: "bg-purple-500/10 border-purple-500/20"  },
    { icon: BarChart2,  baslik: "Akıllı Raporlar",  aciklama: "Excel ve PDF formatında rapor alın",          renk: "text-blue-400",    bg: "bg-blue-500/10 border-blue-500/20"     },
    { icon: Sparkles,   baslik: "AI Analizi",       aciklama: "Yapay zeka destekli finansal öngörüler",    renk: "text-amber-400",   bg: "bg-amber-500/10 border-amber-500/20"   },
  ];

  return (
    <div className="hidden xl:flex flex-col flex-1 gap-6 max-w-xs">
      <motion.div
        initial={{ opacity: 0, x: -30 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.3, duration: 0.6 }}
      >
        <p className="text-amber-400 text-[10px] font-black uppercase tracking-widest mb-2">CODEABI FİNANS PLATFORMU</p>
        <h1 className="text-2xl font-black tracking-tight leading-snug text-white">
          İşletmenizi<br />
          <span className="text-amber-400">finansal olarak</span><br />
          güçlendirin
        </h1>
        <p className="text-slate-500 text-sm mt-3 leading-relaxed">
          Nakit akışınızı anlık izleyin, riskleri erkenden tespit edin.
        </p>
      </motion.div>

      <div className="space-y-3">
        {ozellikler.map((o, i) => {
          const Icon = o.icon;
          return (
            <motion.div
              key={o.baslik}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.45 + i * 0.1 }}
              className={`flex items-center gap-3 p-3.5 rounded-2xl border ${o.bg} backdrop-blur-sm`}
            >
              <div className={`p-2 rounded-xl ${o.bg}`}>
                <Icon className={`w-4 h-4 ${o.renk}`} />
              </div>
              <div>
                <p className={`text-xs font-black ${o.renk}`}>{o.baslik}</p>
                <p className="text-slate-500 text-[10px] leading-relaxed">{o.aciklama}</p>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

function AuthSagPanel() {
  const metrikler = [
    { deger: "₺2.4M+",  etiket: "Takip Edilen Nakit",     icon: TrendingUp,  renk: "text-emerald-400", bg: "bg-emerald-500/10 border-emerald-500/20", trend: "+12%" },
    { deger: "%94",     etiket: "Kullanıcı Memnuniyeti", icon: ShieldCheck, renk: "text-amber-400",   bg: "bg-amber-500/10 border-amber-500/20",   trend: "+3%"  },
    { deger: "1.200+",  etiket: "Aktif İşletme",          icon: Activity,    renk: "text-blue-400",    bg: "bg-blue-500/10 border-blue-500/20",     trend: "+28%" },
  ];

  return (
    <div className="hidden xl:flex flex-col flex-1 gap-5 max-w-xs">
      <motion.div
        initial={{ opacity: 0, x: 30 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.3, duration: 0.6 }}
      >
        <p className="text-blue-400 text-[10px] font-black uppercase tracking-widest mb-2">PLATFORM VERİLERİ</p>
        <h2 className="text-xl font-black tracking-tight text-white leading-snug">
          Güvenilir finansal<br />
          <span className="text-blue-400">takip platformu</span>
        </h2>
      </motion.div>

      <div className="space-y-3">
        {metrikler.map((m, i) => {
          const Icon = m.icon;
          return (
            <motion.div
              key={m.etiket}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.45 + i * 0.12 }}
              className={`p-4 rounded-2xl border ${m.bg} backdrop-blur-sm`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <Icon className={`w-4 h-4 ${m.renk}`} />
                <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${m.bg} ${m.renk}`}>{m.trend}</span>
              </div>
              <p className={`text-2xl font-black tracking-tight ${m.renk}`}>{m.deger}</p>
              <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest mt-0.5">{m.etiket}</p>
            </motion.div>
          );
        })}
      </div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.9 }}
        className="bg-gradient-to-br from-amber-500/8 to-transparent border border-amber-500/15 rounded-2xl p-4"
      >
        <p className="text-amber-400 text-xs font-black mb-1.5">🔒 Güvenli &amp; Şifreli</p>
        <p className="text-slate-500 text-[10px] leading-relaxed">
          Firebase altyapısı ile verileriniz güvenle saklanır. Google güvencesiyle korunur.
        </p>
      </motion.div>
    </div>
  );
}

function App() {
  const [step, setStep] = useState(1); // 1 = form, 2 = OTP giriş
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [emailOtp, setEmailOtp] = useState("");
  const [pendingUser, setPendingUser] = useState(null); // doğrulama bekleyen Firebase user
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorKey, setErrorKey] = useState(0);
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [showTransition, setShowTransition] = useState(false);
  const isOtpFlow = useRef(false);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [resetStep, setResetStep] = useState(1); // 1=email, 2=otp+şifre, 3=başarı
  const [resetOtp, setResetOtp] = useState("");
  const [resetNewPassword, setResetNewPassword] = useState("");
  const [resetNewPasswordConfirm, setResetNewPasswordConfirm] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      if (!isOtpFlow.current) {
        setUser(u ?? null);
        if (!u) {
          setStep(1);
          setIsForgotPassword(false);
          setResetStep(1);
          setResetOtp("");
          setResetNewPassword("");
          setResetNewPasswordConfirm("");
          setEmailOtp("");
          setEmail("");
          setPassword("");
          setPasswordConfirm("");
          setError("");
          isOtpFlow.current = false;
        }
      }
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  const triggerError = (msg) => { setError(msg); setErrorKey(k => k + 1); };

  const loginWithTransition = (u) => {
    setShowTransition(true);
    setTimeout(() => {
      isOtpFlow.current = false;
      setUser(u);
      setShowTransition(false);
      navigate('/', { replace: true });
    }, 2600);
  };

  // ── OTP: backend üretir + EmailJS ile gönderir ──
  const sendOtp = async (targetEmail) => {
    const res = await fetch(`${BACKEND_URL}/api/otp/send`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: targetEmail }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || "Doğrulama kodu gönderilemedi.");
    }
  };

  // --- GOOGLE ---
  const handleGoogleAuth = async () => {
    setLoading(true);
    setError("");
    try {
      isOtpFlow.current = true;
      const result = await signInWithPopup(auth, new GoogleAuthProvider());
      // Google auth başarılı → OTP gönder
      try {
        setPendingUser(result.user);
        setEmail(result.user.email);
        setEmailOtp("");
        await sendOtp(result.user.email);
        setStep(2);
      } catch (otpErr) {
        console.error("OTP gönderilemedi:", otpErr);
        await signOut(auth);
        isOtpFlow.current = false;
        triggerError("Doğrulama kodu gönderilemedi. Lütfen tekrar deneyin.");
      }
    } catch (err) {
      isOtpFlow.current = false;
      if (err?.code !== "auth/popup-closed-by-user") {
        triggerError("Google hatası: " + err.message);
      }
    } finally { setLoading(false); }
  };

  // --- E-POSTA ---
  const handleEmailSubmit = async () => {
    setError("");
    if (!email || !password) { triggerError("E-posta ve şifre alanlarını doldurun."); return; }
    if (isRegister) {
      if (password !== passwordConfirm) { triggerError("Şifreler uyuşmuyor!"); return; }
      if (password.length < 6) { triggerError("Şifre en az 6 karakter olmalıdır."); return; }
    }
    setLoading(true);
    try {
      isOtpFlow.current = true;
      let result;
      if (isRegister) {
        result = await createUserWithEmailAndPassword(auth, email, password);
      } else {
        result = await signInWithEmailAndPassword(auth, email, password);
      }
      // Firebase auth başarılı → OTP gönder
      try {
        setPendingUser(result.user);
        setEmailOtp("");
        await sendOtp(email);
        setStep(2);
      } catch (otpErr) {
        // OTP gönderilemedi → Firebase oturumunu kapat, aksi hâlde auto-login olur
        console.error("OTP gönderilemedi:", otpErr);
        await signOut(auth);
        isOtpFlow.current = false;
        triggerError("Doğrulama kodu gönderilemedi. Lütfen tekrar deneyin.");
      }
    } catch (err) {
      isOtpFlow.current = false;
      const code = err?.code;
      if (code === "auth/email-already-in-use") triggerError("Bu e-posta zaten kayıtlı. Giriş yapmayı deneyin.");
      else if (code === "auth/invalid-email") triggerError("Geçersiz e-posta adresi.");
      else if (code === "auth/weak-password") triggerError("Şifre çok zayıf. En az 6 karakter girin.");
      else if (code === "auth/invalid-credential") triggerError("E-posta veya şifre hatalı. Daha önce Google ile giriş yaptıysanız, Google butonu ile deneyin.");
      else if (code === "auth/user-not-found") triggerError("Bu e-posta ile kayıtlı hesap bulunamadı. Kayıt olmayı deneyin.");
      else triggerError("Giriş başarısız. Bilgilerinizi kontrol edin.");
    } finally { setLoading(false); }
  };

  // --- OTP DOĞRULAMA ---
  const handleOtpVerify = async () => {
    if (emailOtp.length !== 6) { triggerError("Lütfen 6 haneli kodu girin."); return; }
    setLoading(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/otp/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code: emailOtp }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { triggerError(data.error || "Doğrulama başarısız."); return; }
      loginWithTransition(pendingUser);
    } catch {
      triggerError("Sunucuya bağlanılamadı. Backend çalışıyor mu?");
    } finally { setLoading(false); }
  };

  const resendOtp = async () => {
    setEmailOtp("");
    setError("");
    setLoading(true);
    try {
      await sendOtp(email);
    } catch {
      triggerError("Kod tekrar gönderilemedi.");
    } finally { setLoading(false); }
  };

  const goBackToStep1 = () => {
    isOtpFlow.current = false;
    signOut(auth);
    setStep(1);
    setError("");
    setEmailOtp("");
    setPendingUser(null);
  };

  const handlePasswordReset = async () => {
    if (!email) { triggerError("E-posta adresinizi girin."); return; }
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${BACKEND_URL}/api/otp/send-reset`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { triggerError(data.error || "Kod gönderilemedi."); return; }
      setResetStep(2);
    } catch {
      triggerError("Şifre sıfırlama başarısız. Tekrar deneyin.");
    } finally { setLoading(false); }
  };

  const handleResetSubmit = async () => {
    if (!resetOtp || resetOtp.length < 6) { triggerError("6 haneli kodu girin."); return; }
    if (!resetNewPassword || !resetNewPasswordConfirm) { triggerError("Şifre alanlarını doldurun."); return; }
    if (resetNewPassword !== resetNewPasswordConfirm) { triggerError("Şifreler uyuşmuyor."); return; }
    if (resetNewPassword.length < 6) { triggerError("Şifre en az 6 karakter olmalıdır."); return; }
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${BACKEND_URL}/api/otp/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code: resetOtp, newPassword: resetNewPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { triggerError(data.error || "Bir hata oluştu."); return; }
      setResetStep(3);
    } catch {
      triggerError("Şifre güncellenemedi. Tekrar deneyin.");
    } finally { setLoading(false); }
  };

  const isAuthScreen = !user && !showTransition;

  return (
    <div className={`min-h-screen bg-[#0A1628] font-sans text-white ${(user && !showTransition) ? "" : "flex items-center justify-center p-4 overflow-hidden relative"}`}>

      {/* 3D arka plan animasyonu */}
      {(!user || showTransition) && <BackgroundAnimation />}

      {/* Arka plan blob'ları */}
      {isAuthScreen && <>
        <motion.div
          className="absolute w-[600px] h-[600px] bg-amber-500/6 rounded-full blur-[150px] pointer-events-none"
          animate={{ x: [0, 80, -50, 0], y: [0, -60, 80, 0] }}
          transition={{ duration: 24, repeat: Infinity, ease: "easeInOut" }}
          style={{ top: "-20%", left: "-15%" }}
        />
        <motion.div
          className="absolute w-[500px] h-[500px] bg-blue-900/15 rounded-full blur-[130px] pointer-events-none"
          animate={{ x: [0, -60, 40, 0], y: [0, 70, -40, 0] }}
          transition={{ duration: 30, repeat: Infinity, ease: "easeInOut" }}
          style={{ bottom: "-10%", right: "-10%" }}
        />
        <motion.div
          className="absolute w-72 h-72 bg-amber-600/5 rounded-full blur-[90px] pointer-events-none"
          animate={{ x: [0, 30, -20, 0], y: [0, -40, 30, 0] }}
          transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
          style={{ top: "45%", right: "10%" }}
        />
      </>}

      {/* reCAPTCHA konteyneri kaldırıldı */}

      <AnimatePresence mode="wait">
        {!authReady || showTransition ? (
          <LoadingScreen key="transition" />
        ) : user ? (
          <Routes>
            <Route element={<Dashboard user={user} />}>
              <Route index element={<AnaSayfa />} />
              <Route path="/ozet" element={<OzetSayfasi />} />
              <Route path="/islemler" element={<Islemler />} />
              <Route path="/analiz" element={<KategoriAnaliz />} />
              <Route path="/veri-girisi" element={<VeriGirisi />} />
              <Route path="*" element={<AnaSayfa />} />
            </Route>
          </Routes>
        ) : (
          <motion.div
            key="auth"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 0.97 }}
            transition={{ duration: 0.3 }}
            className="w-full max-w-6xl flex items-center justify-center gap-10 px-4"
          >
            <AuthSolPanel />
            <motion.div
              initial={{ opacity: 0, y: 48, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 260, damping: 26 }}
              className="bg-[#0C1829] border border-[#1E3A5F] p-8 rounded-[2.5rem] w-full max-w-md shadow-2xl relative overflow-hidden shrink-0"
            >
            {/* Kart iç glow */}
            <div className="absolute inset-0 rounded-[2.5rem] bg-gradient-to-br from-amber-500/4 via-transparent to-blue-900/6 pointer-events-none" />
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-px bg-gradient-to-r from-transparent via-amber-500/30 to-transparent" />

            <AnimatePresence mode="wait">
              {step === 1 && !isForgotPassword ? (

                /* ── FORM ── */
                <motion.div
                  key={`form-${isRegister}`}
                  variants={stagger}
                  initial="hidden"
                  animate="visible"
                  exit={{ opacity: 0, x: -40, transition: { duration: 0.18 } }}
                  className="space-y-5"
                >
                  {/* Logo + Başlık */}
                  <motion.div variants={fadeUp} className="text-center space-y-3 pb-1">
                    <div className="relative w-16 h-16 mx-auto">
                      <motion.div className="absolute inset-0 bg-amber-500/20 rounded-full" animate={{ scale: [1, 1.8, 1], opacity: [0.4, 0, 0.4] }} transition={{ duration: 3, repeat: Infinity }} />
                      <motion.div className="absolute inset-0 bg-amber-500/10 rounded-full" animate={{ scale: [1, 2.4, 1], opacity: [0.3, 0, 0.3] }} transition={{ duration: 3, repeat: Infinity, delay: 0.5 }} />
                      <div className="relative bg-amber-500/10 border border-amber-500/25 w-16 h-16 rounded-full flex items-center justify-center">
                        <img src={logoSvg} alt="CodeABI" className="w-14 h-14" />
                      </div>
                    </div>
                    <div>
                      <motion.h2 key={String(isRegister)} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} className="text-2xl font-black tracking-tighter">
                        {isRegister ? "YENİ HESAP" : "HESABA GİRİŞ"}
                      </motion.h2>
                      <p className="text-slate-600 text-[10px] font-bold uppercase tracking-widest mt-1">CodeABI · FİNANS PLATFORMU</p>
                    </div>
                  </motion.div>

                  {/* E-posta alanları */}
                  <motion.div variants={fadeUp} className="space-y-3">
                    <div className="relative">
                      <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-500" />
                      <input
                        type="email" placeholder="E-posta adresi" value={email}
                        onChange={e => setEmail(e.target.value)}
                        onKeyDown={e => e.key === "Enter" && handleEmailSubmit()}
                        className="w-full bg-[#071020]/80 border border-[#1E3A5F] p-4 pl-11 rounded-2xl outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500/50 transition-all text-sm placeholder:text-slate-600"
                      />
                    </div>
                    <div className="relative">
                      <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-500" />
                      <input
                        type={showPassword ? "text" : "password"} placeholder="Şifre" value={password}
                        autoComplete={isRegister ? "new-password" : "current-password"}
                        onChange={e => setPassword(e.target.value)}
                        onKeyDown={e => e.key === "Enter" && !isRegister && handleEmailSubmit()}
                        className="w-full bg-[#071020]/80 border border-[#1E3A5F] p-4 pl-11 pr-12 rounded-2xl outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500/50 transition-all text-sm placeholder:text-slate-600"
                      />
                      <button type="button" onClick={() => setShowPassword(s => !s)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-600 hover:text-slate-400 transition-colors">
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {!isRegister && (
                      <div className="flex justify-end -mt-1">
                        <button type="button"
                          onClick={() => { setIsForgotPassword(true); setError(""); setResetSent(false); }}
                          className="text-slate-500 hover:text-amber-400 text-[10px] font-bold uppercase tracking-widest transition-colors">
                          Şifremi unuttum?
                        </button>
                      </div>
                    )}
                    {isRegister && (
                      <div className="relative">
                        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-500" />
                        <input
                          type={showPassword ? "text" : "password"} placeholder="Şifre tekrar" value={passwordConfirm}
                          autoComplete="new-password"
                          onChange={e => setPasswordConfirm(e.target.value)}
                          onKeyDown={e => e.key === "Enter" && handleEmailSubmit()}
                          className="w-full bg-[#071020]/80 border border-[#1E3A5F] p-4 pl-11 pr-12 rounded-2xl outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500/50 transition-all text-sm placeholder:text-slate-600"
                        />
                      </div>
                    )}
                  </motion.div>

                  {/* Hata */}
                  <AnimatePresence>
                    {error && (
                      <motion.p key={errorKey} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1, x: [0, -10, 10, -8, 8, -4, 4, 0] }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }}
                        className="text-red-400 text-[10px] font-bold text-center uppercase tracking-widest bg-red-500/8 border border-red-500/20 py-2.5 px-4 rounded-xl">{error}</motion.p>
                    )}
                  </AnimatePresence>

                  {/* Ana Buton */}
                  <motion.div variants={fadeUp}>
                    <motion.button
                      whileHover={{ scale: 1.02, boxShadow: "0 0 35px rgba(245,158,11,0.28)" }}
                      whileTap={{ scale: 0.97 }}
                      onClick={handleEmailSubmit}
                      disabled={loading}
                      className="w-full bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-[#0A1628] p-4 rounded-2xl font-black flex items-center justify-center gap-2 transition-colors text-sm tracking-wide"
                    >
                      <AnimatePresence mode="wait">
                        {loading ? (
                          <motion.div key="dots" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex gap-1.5">
                            {[0, 1, 2].map(i => (
                              <motion.div key={i} className="w-2 h-2 bg-[#0A1628] rounded-full" animate={{ y: [0, -8, 0] }} transition={{ duration: 0.55, repeat: Infinity, delay: i * 0.13 }} />
                            ))}
                          </motion.div>
                        ) : (
                          <motion.span key="lbl" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex items-center gap-2">
                            {isRegister ? "KAYIT OL" : "GİRİŞ YAP"} <ChevronRight className="w-4 h-4" />
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </motion.button>
                  </motion.div>

                  {/* Ayraç */}
                  <motion.div variants={fadeUp} className="relative">
                    <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-[#1A2235]" /></div>
                    <span className="relative bg-[#0C1829] px-4 text-slate-600 text-[10px] font-bold uppercase mx-auto flex w-fit">veya</span>
                  </motion.div>

                  {/* Google */}
                  <motion.div variants={fadeUp}>
                    <motion.button
                      whileHover={{ scale: 1.02, boxShadow: "0 4px 24px rgba(0,0,0,0.3)" }}
                      whileTap={{ scale: 0.97 }}
                      onClick={handleGoogleAuth}
                      className="w-full bg-white/95 hover:bg-white border border-slate-200 text-slate-800 font-black py-4 rounded-2xl flex items-center justify-center gap-3 transition-colors shadow-sm text-sm"
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24">
                        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
                        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                      </svg>
                      GOOGLE İLE GİRİŞ YAP
                    </motion.button>
                  </motion.div>

                  {/* Kayıt / Giriş geçişi */}
                  <motion.p variants={fadeUp} className="text-center text-[10px] font-bold text-slate-600">
                    {isRegister ? "HESABINIZ VAR MI?" : "HESABINIZ YOK MU?"}
                    <motion.button whileTap={{ scale: 0.92 }} onClick={() => { setIsRegister(s => !s); setError(""); setPasswordConfirm(""); }}
                      className="text-amber-400 ml-2 hover:text-amber-300 hover:underline transition-colors">
                      {isRegister ? "GİRİŞ YAP" : "HEMEN KAYDOL"}
                    </motion.button>
                  </motion.p>
                </motion.div>

              ) : step === 1 ? (

                /* ── ŞİFRE SIFIRLAMA ── */
                <motion.div
                  key="forgot-password"
                  variants={stagger}
                  initial="hidden"
                  animate="visible"
                  exit={{ opacity: 0, x: 40, transition: { duration: 0.18 } }}
                  className="space-y-5"
                >
                  <motion.button variants={fadeUp} whileTap={{ scale: 0.88 }}
                    onClick={() => { setIsForgotPassword(false); setResetStep(1); setResetOtp(""); setResetNewPassword(""); setResetNewPasswordConfirm(""); setError(""); }}
                    className="flex items-center gap-1.5 text-slate-500 hover:text-amber-400 transition-colors text-[10px] font-bold uppercase tracking-widest">
                    <ArrowLeft className="w-3.5 h-3.5" /> Geri dön
                  </motion.button>

                  <motion.div variants={fadeUp} className="text-center space-y-2 pb-1">
                    <div className="w-14 h-14 mx-auto rounded-full bg-amber-500/10 border border-amber-500/25 flex items-center justify-center">
                      <Lock className="w-6 h-6 text-amber-400" />
                    </div>
                    <h2 className="text-xl font-black tracking-tighter">ŞİFRE SIFIRLAMA</h2>
                    <p className="text-slate-500 text-xs">
                      {resetStep === 1 ? "E-posta adresinize doğrulama kodu göndereceğiz." : resetStep === 2 ? "Kodu girin ve yeni şifrenizi belirleyin." : ""}
                    </p>
                  </motion.div>

                  {resetStep === 1 ? (
                    <>
                      <motion.div variants={fadeUp} className="relative">
                        <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                        <input
                          type="email" placeholder="E-posta adresi" value={email}
                          onChange={e => setEmail(e.target.value)}
                          onKeyDown={e => e.key === "Enter" && handlePasswordReset()}
                          className="w-full bg-[#071020]/80 border border-[#1E3A5F] p-4 pl-11 rounded-2xl outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500/50 transition-all text-sm placeholder:text-slate-600"
                        />
                      </motion.div>
                      <AnimatePresence>
                        {error && (
                          <motion.p key={errorKey} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                            className="text-red-400 text-[10px] font-bold text-center uppercase tracking-widest bg-red-500/8 border border-red-500/20 py-2 px-4 rounded-xl">{error}</motion.p>
                        )}
                      </AnimatePresence>
                      <motion.button variants={fadeUp}
                        whileHover={{ scale: 1.02, boxShadow: "0 0 28px rgba(245,158,11,0.25)" }}
                        whileTap={{ scale: 0.97 }}
                        onClick={handlePasswordReset}
                        disabled={loading}
                        className="w-full bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-[#0A1628] p-4 rounded-2xl font-black flex items-center justify-center gap-2 transition-colors text-sm"
                      >
                        {loading ? (
                          <div className="flex gap-1.5 justify-center">
                            {[0, 1, 2].map(i => <motion.div key={i} className="w-2 h-2 bg-[#0A1628] rounded-full" animate={{ y: [0, -8, 0] }} transition={{ duration: 0.55, repeat: Infinity, delay: i * 0.13 }} />)}
                          </div>
                        ) : (
                          <span className="flex items-center gap-2"><Mail className="w-4 h-4" /> KOD GÖNDER</span>
                        )}
                      </motion.button>
                    </>
                  ) : resetStep === 2 ? (
                    <div className="space-y-3">
                      <p className="text-slate-500 text-[11px] text-center"><span className="text-amber-400 font-bold">{email}</span> adresine 6 haneli kod gönderildi.</p>
                      <motion.input
                        variants={fadeUp}
                        type="text" inputMode="numeric" maxLength={6} placeholder="000000"
                        value={resetOtp}
                        onChange={e => setResetOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                        className="w-full bg-[#071020]/80 border border-[#1E3A5F] p-4 rounded-2xl outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500/50 transition-all text-2xl font-mono tracking-[0.4em] text-center text-amber-400 placeholder:text-slate-700"
                      />
                      <motion.input
                        variants={fadeUp}
                        type="password" placeholder="Yeni şifre"
                        autoComplete="new-password"
                        value={resetNewPassword}
                        onChange={e => setResetNewPassword(e.target.value)}
                        className="w-full bg-[#071020]/80 border border-[#1E3A5F] p-4 rounded-2xl outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500/50 transition-all text-sm placeholder:text-slate-600"
                      />
                      <motion.input
                        variants={fadeUp}
                        type="password" placeholder="Yeni şifre tekrar"
                        autoComplete="new-password"
                        value={resetNewPasswordConfirm}
                        onChange={e => setResetNewPasswordConfirm(e.target.value)}
                        className="w-full bg-[#071020]/80 border border-[#1E3A5F] p-4 rounded-2xl outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500/50 transition-all text-sm placeholder:text-slate-600"
                      />
                      <AnimatePresence>
                        {error && (
                          <motion.p key={errorKey} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                            className="text-red-400 text-[10px] font-bold text-center uppercase tracking-widest bg-red-500/8 border border-red-500/20 py-2 px-4 rounded-xl">{error}</motion.p>
                        )}
                      </AnimatePresence>
                      <motion.button
                        variants={fadeUp}
                        whileHover={{ scale: 1.02, boxShadow: "0 0 28px rgba(245,158,11,0.25)" }}
                        whileTap={{ scale: 0.97 }}
                        onClick={handleResetSubmit}
                        disabled={loading}
                        className="w-full bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-[#0A1628] p-4 rounded-2xl font-black flex items-center justify-center gap-2 transition-colors text-sm"
                      >
                        {loading ? (
                          <div className="flex gap-1.5 justify-center">
                            {[0, 1, 2].map(i => <motion.div key={i} className="w-2 h-2 bg-[#0A1628] rounded-full" animate={{ y: [0, -8, 0] }} transition={{ duration: 0.55, repeat: Infinity, delay: i * 0.13 }} />)}
                          </div>
                        ) : (
                          <span className="flex items-center gap-2"><Lock className="w-4 h-4" /> ŞİFREYİ GÜNCELLE</span>
                        )}
                      </motion.button>
                      <button onClick={() => { setResetStep(1); setResetOtp(""); setError(""); }}
                        className="w-full text-slate-600 hover:text-slate-400 text-[10px] font-bold uppercase tracking-widest transition-colors">
                        Kodu Tekrar Gönder
                      </button>
                    </div>
                  ) : (
                    <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="text-center space-y-4 py-4">
                      <div className="w-14 h-14 mx-auto rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
                        <CheckCircle2 className="w-7 h-7 text-emerald-400" />
                      </div>
                      <div>
                        <p className="font-black text-white">Şifreniz Güncellendi!</p>
                        <p className="text-slate-500 text-xs mt-1">Yeni şifrenizle giriş yapabilirsiniz.</p>
                      </div>
                      <button onClick={() => { setIsForgotPassword(false); setResetStep(1); setResetOtp(""); setResetNewPassword(""); setResetNewPasswordConfirm(""); }}
                        className="text-amber-400 hover:text-amber-300 text-[10px] font-bold uppercase tracking-widest transition-colors">
                        Giriş sayfasına dön
                      </button>
                    </motion.div>
                  )}
                </motion.div>

              ) : (

                /* ── E-POSTA OTP ── */
                <motion.div
                  key="email-otp"
                  initial={{ opacity: 0, x: 60 }}
                  animate={{ opacity: 1, x: 0, transition: { type: "spring", stiffness: 300, damping: 28 } }}
                  exit={{ opacity: 0, x: 60 }}
                  className="space-y-6 text-center"
                >
                  <motion.button whileTap={{ scale: 0.88 }} onClick={goBackToStep1}
                    className="absolute top-8 left-8 text-slate-500 hover:text-amber-400 transition-colors">
                    <ArrowLeft className="w-5 h-5" />
                  </motion.button>

                  <motion.div initial={{ scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 380, damping: 22, delay: 0.1 }}
                    className="relative w-20 h-20 mx-auto">
                    <motion.div className="absolute inset-0 bg-amber-500/20 rounded-full" animate={{ scale: [1, 1.7, 1], opacity: [0.5, 0, 0.5] }} transition={{ duration: 2.2, repeat: Infinity }} />
                    <motion.div className="absolute inset-0 bg-amber-500/10 rounded-full" animate={{ scale: [1, 2.2, 1], opacity: [0.4, 0, 0.4] }} transition={{ duration: 2.2, repeat: Infinity, delay: 0.4 }} />
                    <div className="relative bg-amber-500/10 border border-amber-500/30 w-20 h-20 rounded-full flex items-center justify-center">
                      <Mail className="text-amber-400 w-9 h-9" />
                    </div>
                  </motion.div>

                  <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18 }}>
                    <h2 className="text-2xl font-black">E-POSTA DOĞRULAMA</h2>
                    <p className="text-slate-500 text-sm mt-1">
                      <span className="text-amber-400 font-bold">{email}</span> adresine 6 haneli kod gönderildi.
                    </p>
                    <p className="text-slate-600 text-[10px] font-bold mt-1">Kod 5 dakika geçerlidir.</p>
                  </motion.div>

                  <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.26 }}>
                    <input
                      type="text" inputMode="numeric" maxLength={6} placeholder="000000" value={emailOtp}
                      onChange={e => setEmailOtp(e.target.value.replace(/\D/g, ""))}
                      onKeyDown={e => e.key === "Enter" && handleOtpVerify()}
                      className="w-full bg-[#071020]/90 border-2 border-[#1E3A5F] p-5 rounded-2xl text-center text-4xl font-black tracking-[0.5em] outline-none focus:border-amber-500 focus:shadow-[0_0_24px_rgba(245,158,11,0.18)] transition-all text-amber-400"
                    />
                  </motion.div>

                  <AnimatePresence>
                    {error && (
                      <motion.p key={errorKey} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1, x: [0, -10, 10, -8, 8, -4, 4, 0] }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }}
                        className="text-red-400 text-[10px] font-bold uppercase tracking-widest bg-red-500/8 border border-red-500/20 py-2.5 rounded-xl">{error}</motion.p>
                    )}
                  </AnimatePresence>

                  <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.34 }} className="space-y-3">
                    <motion.button
                      whileHover={{ scale: 1.02, boxShadow: "0 0 32px rgba(245,158,11,0.3)" }}
                      whileTap={{ scale: 0.97 }}
                      onClick={handleOtpVerify}
                      disabled={loading}
                      className="w-full bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-[#0A1628] p-4 rounded-2xl font-black uppercase tracking-widest transition-colors text-sm"
                    >
                      {loading ? (
                        <div className="flex gap-1.5 justify-center">
                          {[0, 1, 2].map(i => <motion.div key={i} className="w-2 h-2 bg-[#0A1628] rounded-full" animate={{ y: [0, -8, 0] }} transition={{ duration: 0.55, repeat: Infinity, delay: i * 0.13 }} />)}
                        </div>
                      ) : "DOĞRULAMAYI TAMAMLA"}
                    </motion.button>
                    <motion.button whileTap={{ scale: 0.95 }} onClick={resendOtp} disabled={loading}
                      className="flex items-center gap-1.5 mx-auto text-slate-600 hover:text-amber-400 text-[10px] font-bold uppercase tracking-widest transition-colors disabled:opacity-40">
                      <RotateCcw className="w-3 h-3" /> Kodu Tekrar Gönder
                    </motion.button>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
            <AuthSagPanel />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;
