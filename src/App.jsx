import React, { useState, useEffect } from 'react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer 
} from 'recharts';
import { 
  Wallet, TrendingDown, TrendingUp, Sparkles, AlertCircle, Lock, Mail, LogOut 
} from 'lucide-react';

// Firebase bağlantımız (Dosyayı daha önce src/firebase.js olarak açtığın için bu çalışacak)
import { auth } from './firebase';
import { 
  signInWithEmailAndPassword, 
  onAuthStateChanged, 
  signOut 
} from 'firebase/auth';

// Sahte veri dosyamız (Grafikler için)
import data from './data.json';

function App() {
  // --- STATE YÖNETİMİ ---
  const [user, setUser] = useState(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loading, setLoading] = useState(true); // Sayfa açılış kontrolü
  
  const [aiAnalysis, setAiAnalysis] = useState("");
  const [aiLoading, setAiLoading] = useState(false);

  // --- FIREBASE AUTH TAKİBİ ---
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // --- GİRİŞ & ÇIKIŞ İŞLEMLERİ ---
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError("");
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (err) {
      setLoginError("E-posta veya şifre hatalı. Lütfen kontrol edin.");
      console.error(err.message);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (err) {
      console.error("Çıkış yapılırken hata oluştu");
    }
  };

  // --- YAPAY ZEKA ANALİZİ (SIMULASYON) ---
  const runAiAnalysis = () => {
    setAiLoading(true);
    // Bir sonraki adımda buraya gerçek Gemini API kodunu ekleyeceğiz!
    setTimeout(() => {
      setAiAnalysis("Analiz Tamamlandı: 20 Mayıs tarihindeki 60.000 TL'lik ödeme vergi dönemine denk geliyor. Nakit dengesini korumak için 25 Mayıs'taki alacaklarınızı erkene çekmenizi veya kısa vadeli kredi limitinizi kontrol etmenizi öneririm.");
      setAiLoading(false);
    }, 2500);
  };

  // Sayfa ilk yüklenirken (Firebase kontrolü yaparken) boş ekran dönme
  if (loading) return null;

  // --- EĞER KULLANICI GİRİŞ YAPMAMIŞSA: LOGIN EKRANI ---
  if (!user) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-8 relative overflow-hidden border border-slate-200">
          <div className="absolute -top-10 -right-10 w-40 h-40 bg-blue-500 rounded-full opacity-5 blur-3xl"></div>
          
          <div className="text-center mb-8">
            <div className="bg-blue-100 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Lock className="w-8 h-8 text-blue-600" />
            </div>
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight">KOBİ Nakit Radar</h1>
            <p className="text-slate-500 text-sm mt-2 font-medium uppercase tracking-widest">Admin Girişi</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase ml-1">E-posta</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input 
                  type="email" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-600 focus:border-transparent outline-none transition-all"
                  placeholder="admin@kobi.com"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase ml-1">Şifre</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input 
                  type="password" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-600 focus:border-transparent outline-none transition-all"
                  placeholder="••••••••"
                  required
                />
              </div>
            </div>

            {loginError && (
              <div className="bg-red-50 text-red-600 text-xs p-3 rounded-lg flex items-center gap-2 border border-red-100 animate-shake">
                <AlertCircle className="w-4 h-4" />
                {loginError}
              </div>
            )}

            <button 
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 rounded-xl shadow-lg shadow-blue-200 transition-all active:scale-95"
            >
              Paneli Aç
            </button>
          </form>
          
          <p className="mt-8 text-center text-[10px] text-slate-400 font-medium">HACKATHON'26 - GOOGLE AI SPECIAL SUBMISSION</p>
        </div>
      </div>
    );
  }

  // --- EĞER GİRİŞ YAPILDIYSA: GERÇEK ADMIN PANELİ ---
  return (
    <div className="min-h-screen bg-[#f8fafc] p-6 lg:p-10 font-sans">
      
      {/* HEADER SECTION */}
      <header className="mb-10 flex flex-col md:flex-row justify-between items-center bg-white p-6 rounded-3xl shadow-sm border border-slate-200 gap-4">
        <div className="flex items-center gap-4">
          <div className="bg-blue-600 p-3 rounded-2xl">
            <TrendingUp className="text-white w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight italic">NAKİT <span className="text-blue-600">RADAR</span></h1>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded">V1.0 MVP</span>
              <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded flex items-center gap-1">
                <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></div> BULUT BAĞLANTISI AKTİF
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4 border-l pl-4 border-slate-100">
          <div className="text-right hidden sm:block">
            <p className="text-xs font-bold text-slate-900">{user.email}</p>
            <p className="text-[10px] text-slate-500 font-medium italic">Sistem Yöneticisi</p>
          </div>
          <button 
            onClick={handleLogout}
            className="group flex items-center gap-2 text-sm font-bold text-slate-600 hover:text-red-600 bg-slate-50 hover:bg-red-50 p-3 rounded-2xl transition-all"
          >
            <LogOut className="w-5 h-5 transition-transform group-hover:translate-x-1" />
          </button>
        </div>
      </header>

      {/* STAT CARDS SECTION */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
        <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 relative group transition-all hover:shadow-md">
          <div className="p-4 bg-blue-50 text-blue-600 rounded-2xl w-fit mb-4 group-hover:scale-110 transition-transform">
            <Wallet className="w-6 h-6" />
          </div>
          <p className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-1">Net Kasa Durumu</p>
          <h2 className="text-3xl font-black text-slate-900">₺ 125.000</h2>
        </div>

        <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 relative group transition-all hover:shadow-md">
          <div className="p-4 bg-rose-50 text-rose-600 rounded-2xl w-fit mb-4 group-hover:scale-110 transition-transform">
            <TrendingDown className="w-6 h-6" />
          </div>
          <p className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-1">Bekleyen Ödemeler</p>
          <h2 className="text-3xl font-black text-slate-900">₺ 185.000</h2>
        </div>

        <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 relative group transition-all hover:shadow-md">
          <div className="p-4 bg-emerald-50 text-emerald-600 rounded-2xl w-fit mb-4 group-hover:scale-110 transition-transform">
            <TrendingUp className="w-6 h-6" />
          </div>
          <p className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-1">Gelecek Tahsilatlar</p>
          <h2 className="text-3xl font-black text-slate-900">₺ 175.000</h2>
        </div>
      </div>

      {/* GRAPH & AI SECTION */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        
        {/* GRAPH PANEL */}
        <div className="lg:col-span-2 bg-white p-8 rounded-[2rem] shadow-sm border border-slate-100">
          <div className="flex justify-between items-center mb-8">
            <h3 className="text-lg font-black text-slate-900 tracking-tight uppercase">Finansal Projeksiyon</h3>
            <div className="flex gap-2">
              <span className="w-3 h-3 bg-emerald-500 rounded-full"></span>
              <span className="w-3 h-3 bg-rose-500 rounded-full"></span>
            </div>
          </div>
          <div className="h-96">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data}>
                <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#f1f5f9" />
                <XAxis 
                  dataKey="tarih" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{fill: '#94a3b8', fontSize: 12, fontWeight: 700}} 
                  dy={10}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{fill: '#94a3b8', fontSize: 12, fontWeight: 700}} 
                />
                <Tooltip 
                  contentStyle={{borderRadius: '20px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)'}} 
                />
                <Legend verticalAlign="top" align="right" iconType="circle" />
                <Line 
                  type="monotone" 
                  name="Gelir" 
                  dataKey="gelir" 
                  stroke="#10b981" 
                  strokeWidth={4} 
                  dot={{r: 6, fill: '#10b981', strokeWidth: 3, stroke: '#fff'}} 
                />
                <Line 
                  type="monotone" 
                  name="Gider" 
                  dataKey="gider" 
                  stroke="#f43f5e" 
                  strokeWidth={4} 
                  dot={{r: 6, fill: '#f43f5e', strokeWidth: 3, stroke: '#fff'}} 
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* AI AGENT PANEL */}
        <div className="bg-slate-900 p-8 rounded-[2rem] shadow-2xl flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600 rounded-full opacity-10 blur-[100px]"></div>
          
          <div>
            <div className="flex items-center gap-3 mb-6 bg-slate-800/50 w-fit px-4 py-2 rounded-2xl border border-slate-700">
              <Sparkles className="w-5 h-5 text-blue-400 animate-pulse" />
              <h3 className="text-sm font-black text-white uppercase tracking-widest">Agentic AI</h3>
            </div>
            
            <p className="text-slate-400 text-sm mb-8 leading-relaxed font-medium">
              Gemini tabanlı finans ajanlarımız verilerinizi tarıyor. Yaklaşan krizleri önceden fark edip size çözüm önerileri sunar.
            </p>

            {aiAnalysis && (
              <div className="bg-white p-5 rounded-2xl border-l-4 border-blue-500 shadow-inner mb-6 transform animate-in slide-in-from-bottom-4 duration-500">
                <div className="flex items-start gap-4">
                  <div className="bg-blue-50 p-2 rounded-lg">
                    <AlertCircle className="w-5 h-5 text-blue-600" />
                  </div>
                  <p className="text-slate-800 text-sm font-bold leading-relaxed italic">
                    "{aiAnalysis}"
                  </p>
                </div>
              </div>
            )}
          </div>

          <button 
            onClick={runAiAnalysis}
            disabled={aiLoading}
            className="group relative w-full bg-blue-600 hover:bg-blue-500 text-white font-black py-5 px-4 rounded-2xl transition-all flex items-center justify-center gap-3 disabled:opacity-50 overflow-hidden"
          >
            {aiLoading ? (
              <span className="flex items-center gap-3">
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                AJANLAR ÇALIŞIYOR...
              </span>
            ) : (
              <>
                <Sparkles className="w-5 h-5 group-hover:rotate-12 transition-transform" />
                DERİN ANALİZİ BAŞLAT
              </>
            )}
          </button>
        </div>

      </div>

      <footer className="mt-10 text-center">
        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.2em]">
          &copy; 2026 Kobi Nakit Radar AI - Tüm Hakları Saklıdır
        </p>
      </footer>
    </div>
  );
}

export default App;