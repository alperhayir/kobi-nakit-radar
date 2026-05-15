import React, { useState, useEffect } from 'react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer 
} from 'recharts';
import { 
  Wallet, TrendingDown, TrendingUp, Sparkles, AlertCircle, Lock, Mail, LogOut 
} from 'lucide-react';

// Firebase bağlantımız
import { auth } from './firebase';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged, 
  signOut 
} from 'firebase/auth';

// Veri dosyamız
import data from './data.json';

function App() {
  // --- STATE'LER ---
  const [user, setUser] = useState(null);
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [loading, setLoading] = useState(true);
  const [aiAnalysis, setAiAnalysis] = useState("");
  const [aiLoading, setAiLoading] = useState(false);

  // --- OTURUM KONTROLÜ ---
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // --- GOOGLE GİRİŞ ---
  const handleGoogleSignIn = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (err) {
      setAuthError("Google bağlantısı başarısız: " + err.message);
    }
  };

  // --- E-POSTA GİRİŞ / KAYIT ---
  const handleAuth = async (e) => {
    e.preventDefault();
    setAuthError("");
    try {
      if (isSignUp) {
        await createUserWithEmailAndPassword(auth, email, password);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (err) {
      setAuthError(err.message);
    }
  };

  // --- ÇIKIŞ ---
  const handleLogout = async () => {
    await signOut(auth);
  };

  // --- AI ANALİZ (SIMULASYON) ---
  const runAiAnalysis = () => {
    setAiLoading(true);
    setTimeout(() => {
      setAiAnalysis("Analiz: Nakit akışınız Mayıs sonu için dengeli görünüyor. Ancak 20 Mayıs'taki gider artışına karşı 15.000 TL yedek akçe ayırmanız önerilir.");
      setAiLoading(false);
    }, 2500);
  };

  if (loading) return null;

  // --- EĞER GİRİŞ YAPILMAMIŞSA (AUTH EKRANI) ---
  if (!user) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 font-sans">
        <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-8 border border-slate-200">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-black text-slate-900 tracking-tight">
              {isSignUp ? "Hesap Oluştur" : "Hoş Geldiniz"}
            </h1>
            <p className="text-slate-400 text-[10px] mt-2 font-black uppercase tracking-[0.2em]">
              NAKİT RADAR AI SİSTEMİ
            </p>
          </div>

          <form onSubmit={handleAuth} className="space-y-4">
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input 
                type="email" placeholder="E-posta" value={email} required
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-600 outline-none transition-all"
              />
            </div>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input 
                type="password" placeholder="Şifre (Min. 6 Karakter)" value={password} required
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-600 outline-none transition-all"
              />
            </div>
            
            {authError && (
              <div className="bg-red-50 p-3 rounded-lg flex items-center gap-2 border border-red-100 animate-pulse">
                <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
                <p className="text-red-600 text-[10px] font-bold uppercase">{authError}</p>
              </div>
            )}
            
            <button className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black py-4 rounded-xl shadow-lg transition-all active:scale-95 uppercase tracking-widest">
              {isSignUp ? "Sisteme Kaydol" : "Panel Girişi"}
            </button>
          </form>

          <div className="relative my-6 text-center">
            <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-slate-100"></span></div>
            <span className="relative bg-white px-4 text-slate-400 text-[10px] font-black uppercase">Veya</span>
          </div>

          <button 
            onClick={handleGoogleSignIn}
            className="w-full bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold py-3 rounded-xl flex items-center justify-center gap-3 transition-all active:scale-95 shadow-sm"
          >
            <svg width="20" height="20" viewBox="0 0 24 24">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
            </svg>
            Google ile Devam Et
          </button>

          <p className="mt-8 text-center text-xs font-bold text-slate-500 uppercase">
            {isSignUp ? "Hesabınız var mı?" : "Hesabınız yok mu?"}
            <button 
              onClick={() => { setIsSignUp(!isSignUp); setAuthError(""); }}
              className="text-blue-600 ml-2 hover:underline tracking-tighter"
            >
              {isSignUp ? "ŞİMDİ GİRİŞ YAP" : "HEMEN KAYDOL"}
            </button>
          </p>
        </div>
      </div>
    );
  }

  // --- GİRİŞ YAPILMIŞSA (DASHBOARD) ---
  return (
    <div className="min-h-screen bg-[#f8fafc] p-6 lg:p-10 font-sans text-slate-900">
      
      {/* HEADER */}
      <header className="mb-10 flex flex-col md:flex-row justify-between items-center bg-white p-6 rounded-[2rem] shadow-sm border border-slate-200 gap-4">
        <div className="flex items-center gap-4">
          <div className="bg-blue-600 p-3 rounded-2xl shadow-lg shadow-blue-100">
            <TrendingUp className="text-white w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tighter italic">NAKİT <span className="text-blue-600">RADAR</span></h1>
            <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded flex items-center gap-1 w-fit">
              <div className="w-1 h-1 bg-emerald-500 rounded-full animate-pulse"></div> BULUT SİSTEMİ AKTİF
            </span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right hidden sm:block">
            <p className="text-xs font-black uppercase text-slate-900">{user.displayName || user.email.split('@')[0]}</p>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Yönetici</p>
          </div>
          <button 
            onClick={handleLogout}
            className="group flex items-center gap-2 text-xs font-black text-slate-400 hover:text-red-600 bg-slate-50 hover:bg-red-50 p-3 rounded-2xl transition-all uppercase tracking-tighter"
          >
            <LogOut className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            Çıkış Yap
          </button>
        </div>
      </header>

      {/* STAT CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
        <div className="bg-white p-8 rounded-[2rem] shadow-sm border border-slate-100">
          <div className="p-4 bg-blue-50 text-blue-600 rounded-2xl w-fit mb-4"><Wallet className="w-6 h-6" /></div>
          <p className="text-xs font-black text-slate-400 uppercase tracking-[0.2em] mb-1">Net Kasa</p>
          <h2 className="text-3xl font-black italic">₺ 125.000</h2>
        </div>
        <div className="bg-white p-8 rounded-[2rem] shadow-sm border border-slate-100">
          <div className="p-4 bg-rose-50 text-rose-600 rounded-2xl w-fit mb-4"><TrendingDown className="w-6 h-6" /></div>
          <p className="text-xs font-black text-slate-400 uppercase tracking-[0.2em] mb-1">Giderler</p>
          <h2 className="text-3xl font-black italic">₺ 185.000</h2>
        </div>
        <div className="bg-white p-8 rounded-[2rem] shadow-sm border border-slate-100">
          <div className="p-4 bg-emerald-50 text-emerald-600 rounded-2xl w-fit mb-4"><TrendingUp className="w-6 h-6" /></div>
          <p className="text-xs font-black text-slate-400 uppercase tracking-[0.2em] mb-1">Gelirler</p>
          <h2 className="text-3xl font-black italic">₺ 175.000</h2>
        </div>
      </div>

      {/* GRAPH & AI */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        <div className="lg:col-span-2 bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-100 min-h-[450px]">
          <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest mb-8 border-l-4 border-blue-600 pl-4">Finansal Projeksiyon</h3>
          <div className="h-[350px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data}>
                <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="tarih" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10, fontWeight: 900}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10, fontWeight: 900}} />
                <Tooltip contentStyle={{borderRadius: '20px', border: 'none', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)'}} />
                <Line type="monotone" name="Gelir" dataKey="gelir" stroke="#10b981" strokeWidth={5} dot={{r: 6, fill: '#10b981', strokeWidth: 3, stroke: '#fff'}} />
                <Line type="monotone" name="Gider" dataKey="gider" stroke="#f43f5e" strokeWidth={5} dot={{r: 6, fill: '#f43f5e', strokeWidth: 3, stroke: '#fff'}} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-slate-900 p-8 rounded-[2.5rem] shadow-2xl flex flex-col justify-between relative overflow-hidden">
          <div className="absolute -top-24 -right-24 w-64 h-64 bg-blue-600 rounded-full opacity-20 blur-[80px]"></div>
          <div>
            <div className="flex items-center gap-3 mb-8 bg-slate-800/50 w-fit px-4 py-2 rounded-2xl border border-slate-700">
              <Sparkles className="w-4 h-4 text-blue-400 animate-pulse" />
              <h3 className="text-[10px] font-black text-white uppercase tracking-[0.3em]">AGENTIC AI</h3>
            </div>
            <p className="text-slate-400 text-sm mb-10 leading-relaxed font-bold italic">
              "Verilerinizi Gemini motoruyla tarıyoruz. Nakit krizlerini henüz oluşmadan tespit edelim."
            </p>
            {aiAnalysis && (
              <div className="bg-white/5 backdrop-blur-md p-6 rounded-3xl border border-white/10 mb-8 animate-in slide-in-from-bottom-4 duration-700">
                <p className="text-blue-400 text-xs font-black mb-2 uppercase tracking-widest underline">Yapay Zeka Raporu:</p>
                <p className="text-white text-sm font-bold italic leading-relaxed">"{aiAnalysis}"</p>
              </div>
            )}
          </div>
          <button 
            onClick={runAiAnalysis}
            disabled={aiLoading}
            className="w-full bg-blue-600 hover:bg-blue-500 text-white font-black py-5 rounded-2xl transition-all flex items-center justify-center gap-3 disabled:opacity-50 shadow-xl shadow-blue-900/20"
          >
            {aiLoading ? (
               <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
            ) : (
              <Sparkles className="w-5 h-5" />
            )}
            <span className="uppercase tracking-[0.1em]">{aiLoading ? "Analiz Ediliyor..." : "Derin Analizi Başlat"}</span>
          </button>
        </div>
      </div>

      <footer className="mt-12 text-center">
        <p className="text-[9px] text-slate-400 font-black uppercase tracking-[0.4em] opacity-50">&copy; 2026 KOBİ NAKİT RADAR AI - GOOGLE AI HACKATHON</p>
      </footer>
    </div>
  );
}

export default App;