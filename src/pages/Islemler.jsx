import React, { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowUpRight, ArrowDownRight, ChevronLeft, ChevronRight, X, TrendingUp, TrendingDown, Wallet, BarChart2 } from "lucide-react";

const fmt = (n) =>
  new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 0 }).format(n);

const item = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 320, damping: 26 } },
};

const SAYFA_BOYUTU = 10;

function GelirGiderBar({ totalGelir, totalGider }) {
  const toplam = totalGelir + totalGider;
  const net = totalGelir - totalGider;
  const ratio = toplam > 0 ? (net / toplam) * 100 : 0;
  const isPositive = ratio >= 0;
  const color = ratio > 20 ? "#10b981" : ratio >= 0 ? "#f59e0b" : ratio > -20 ? "#f59e0b" : "#ef4444";
  const label = ratio > 20 ? "SAĞLIKLI" : ratio >= 0 ? "DENGEDE" : ratio > -20 ? "DİKKAT" : "KRİTİK";
  const barWidth = `${Math.abs(ratio) / 2}%`;
  const barLeft = isPositive ? "50%" : `${50 + ratio / 2}%`;

  const gelirPay = toplam > 0 ? Math.round((totalGelir / toplam) * 100) : 0;
  const giderPay = toplam > 0 ? Math.round((totalGider / toplam) * 100) : 0;

  const seviye = ratio > 20 ? "iyi" : ratio >= 0 ? "dengeli" : ratio > -20 ? "dikkat" : "kritik";
  const rozetStil = {
    iyi:     "bg-emerald-500/15 border-emerald-500/30 text-emerald-400",
    dengeli: "bg-amber-500/15 border-amber-500/30 text-amber-400",
    dikkat:  "bg-amber-500/15 border-amber-500/30 text-amber-400",
    kritik:  "bg-rose-500/15 border-rose-500/30 text-rose-400",
  }[seviye];

  return (
    <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#0C1829]/90 via-[#101d35]/80 to-[#0a1628]/90 p-6 space-y-5 relative overflow-hidden">
      {/* Dekoratif arka plan */}
      <div className="pointer-events-none absolute -top-20 -right-20 w-48 h-48 bg-emerald-500/10 rounded-full blur-3xl" />
      <div className="pointer-events-none absolute -bottom-20 -left-20 w-48 h-48 bg-rose-500/8 rounded-full blur-3xl" />

      {/* Başlık */}
      <div className="flex justify-between items-center relative">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-xl bg-white/5 border border-white/10">
            <BarChart2 className="w-4 h-4 text-slate-400" />
          </div>
          <span className="text-slate-400 text-[10px] font-black uppercase tracking-widest">Gelir / Gider Oranı</span>
        </div>
        <span className={`text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full border ${rozetStil}`}>
          {label}
        </span>
      </div>

      {/* Bar */}
      <div className="relative space-y-2">
        <div className="relative h-5 bg-white/8 rounded-full overflow-hidden shadow-inner">
          {/* Glass shine */}
          <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/[0.06] to-transparent rounded-full z-[5]" />
          {/* Merkez göstergesi */}
          <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-white/20 z-10 -translate-x-[0.25px]" />
          {/* Animasyonlu bar */}
          <motion.div
            className="absolute top-0 bottom-0 rounded-full shadow-lg"
            style={{ backgroundColor: color }}
            initial={{ width: 0, left: "50%" }}
            animate={{ width: barWidth, left: barLeft }}
            transition={{ duration: 1.2, ease: "easeOut", delay: 0.3 }}
          />
        </div>
        <div className="flex justify-between text-[9px] font-bold px-1">
          <span className="text-red-400/60">← Gider Fazla</span>
          <span className="text-slate-600">◆ Denge</span>
          <span className="text-emerald-400/60">Gelir Fazla →</span>
        </div>
      </div>

      {/* KPI Kartları */}
      <div className="grid grid-cols-3 gap-3 relative">
        <div className="rounded-2xl border border-emerald-500/15 bg-emerald-500/[0.04] p-3.5 space-y-1.5">
          <div className="flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
            <p className="text-[9px] text-slate-500 uppercase font-black tracking-widest">Toplam Gelir</p>
          </div>
          <motion.p
            className="text-base font-black text-emerald-400 tracking-tight"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.5 }}
          >
            {fmt(totalGelir)}
          </motion.p>
          <span className="inline-block text-[9px] font-bold text-emerald-400/70 bg-emerald-500/10 px-1.5 py-0.5 rounded-full">
            %{gelirPay} pay
          </span>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-3.5 space-y-1.5">
          <div className="flex items-center gap-1.5 justify-center">
            <Wallet className="w-3.5 h-3.5 text-slate-400" />
            <p className="text-[9px] text-slate-500 uppercase font-black tracking-widest">Net</p>
          </div>
          <motion.p
            className={`text-base font-black tracking-tight text-center ${net >= 0 ? "text-emerald-400" : "text-rose-400"}`}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.65 }}
          >
            {net >= 0 ? "+" : ""}{fmt(net)}
          </motion.p>
          <div className="text-center">
            <span className={`inline-block text-[9px] font-bold px-1.5 py-0.5 rounded-full ${net >= 0 ? "text-emerald-400/70 bg-emerald-500/10" : "text-rose-400/70 bg-rose-500/10"}`}>
              {net >= 0 ? "Pozitif" : "Negatif"}
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-rose-500/15 bg-rose-500/[0.04] p-3.5 space-y-1.5">
          <div className="flex items-center gap-1.5 justify-end">
            <TrendingDown className="w-3.5 h-3.5 text-rose-400" />
            <p className="text-[9px] text-slate-500 uppercase font-black tracking-widest">Toplam Gider</p>
          </div>
          <motion.p
            className="text-base font-black text-rose-400 tracking-tight text-right"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.8 }}
          >
            {fmt(totalGider)}
          </motion.p>
          <div className="text-right">
            <span className="inline-block text-[9px] font-bold text-rose-400/70 bg-rose-500/10 px-1.5 py-0.5 rounded-full">
              %{giderPay} pay
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Islemler() {
  const { totalGelir, totalGider, olaylar } = useOutletContext();
  const [sayfa, setSayfa] = useState(1);
  const [filterBaslangic, setFilterBaslangic] = useState("");
  const [filterBitis, setFilterBitis] = useState("");

  const sortedOlaylar = [...olaylar].sort((a, b) => (b.tarih || "").localeCompare(a.tarih || ""));

  const filteredOlaylar = sortedOlaylar.filter(o => {
    if (filterBaslangic && (o.tarih || "") < filterBaslangic) return false;
    if (filterBitis && (o.tarih || "") > filterBitis) return false;
    return true;
  });

  const toplamSayfa = Math.max(1, Math.ceil(filteredOlaylar.length / SAYFA_BOYUTU));
  const sayfaOlaylar = filteredOlaylar.slice((sayfa - 1) * SAYFA_BOYUTU, sayfa * SAYFA_BOYUTU);

  return (
    <motion.div
      key="islemler"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.22 }}
      className="space-y-6"
    >
      <motion.div
        variants={item} initial="hidden" animate="visible"
        className="bg-[#0C1829]/80 backdrop-blur border border-white/8 rounded-3xl p-6"
      >
        <GelirGiderBar totalGelir={totalGelir} totalGider={totalGider} />
      </motion.div>

      <motion.div
        variants={item} initial="hidden" animate="visible"
        className="bg-[#0C1829]/80 backdrop-blur border border-white/8 rounded-3xl p-6 space-y-4"
      >
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h2 className="font-black text-base tracking-tight">Tüm İşlemler</h2>
            <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest">{filteredOlaylar.length} kayıt{filterBaslangic || filterBitis ? " (filtrelenmiş)" : ""}</p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-1.5">
              <input
                type="date" value={filterBaslangic}
                onChange={e => { setFilterBaslangic(e.target.value); setSayfa(1); }}
                className="bg-white/5 border border-white/10 rounded-xl px-2.5 py-1.5 text-[10px] font-bold text-slate-400 outline-none focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/30 transition-colors [color-scheme:dark]"
              />
              <span className="text-slate-600 text-[10px] font-bold">—</span>
              <input
                type="date" value={filterBitis}
                onChange={e => { setFilterBitis(e.target.value); setSayfa(1); }}
                className="bg-white/5 border border-white/10 rounded-xl px-2.5 py-1.5 text-[10px] font-bold text-slate-400 outline-none focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/30 transition-colors [color-scheme:dark]"
              />
              {(filterBaslangic || filterBitis) && (
                <button
                  onClick={() => { setFilterBaslangic(""); setFilterBitis(""); setSayfa(1); }}
                  className="text-slate-500 hover:text-red-400 transition-colors"
                  title="Filtreyi temizle"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            {toplamSayfa > 1 && (
              <p className="text-slate-500 text-[10px] font-bold">
                Sayfa {sayfa} / {toplamSayfa}
              </p>
            )}
          </div>
        </div>
        <div className="space-y-2">
          {sayfaOlaylar.map((o, i) => {
            const isGiris = o.tip === "giris";
            return (
              <motion.div
                key={o.id}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.04 }}
                className="flex items-center justify-between bg-white/4 border border-white/6 rounded-2xl px-5 py-3.5"
              >
                <div className="flex items-center gap-3">
                  <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${isGiris ? "bg-emerald-400" : "bg-red-400"}`} />
                  <div>
                    <p className="text-sm font-bold text-white">{o.baslik}</p>
                    <p className="text-[10px] text-slate-500 font-bold">{o.tarih} · {o.kategori} · {o.tekrarlama || "Yok"}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className={`text-sm font-black flex items-center gap-1 justify-end ${isGiris ? "text-emerald-400" : "text-red-400"}`}>
                    {isGiris ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                    {isGiris ? "+" : "-"}{fmt(o.tutar)}
                  </p>
                  <p className={`text-[10px] font-black ${o.durum === "Kesin" ? "text-emerald-400/60" : o.durum === "Gecikmiş" ? "text-red-400/60" : "text-amber-400/60"}`}>
                    {o.durum}
                  </p>
                </div>
              </motion.div>
            );
          })}
          {filteredOlaylar.length === 0 && (
            <div className="text-center py-8">
              <p className="text-slate-600 text-sm font-bold">{olaylar.length === 0 ? "Henüz işlem yok" : "Bu tarih aralığında işlem bulunamadı"}</p>
            </div>
          )}
        </div>

        {/* Sayfa geçiş butonları */}
        {toplamSayfa > 1 && (
          <div className="flex items-center justify-between pt-2 border-t border-white/6">
            <motion.button
              onClick={() => setSayfa((p) => Math.max(1, p - 1))}
              disabled={sayfa === 1}
              whileTap={{ scale: 0.93 }}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/5 border border-white/8 text-[11px] font-black text-blue-200/70 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-white/10 transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Önceki
            </motion.button>
            <div className="flex gap-1">
              {Array.from({ length: toplamSayfa }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  onClick={() => setSayfa(p)}
                  className={`w-7 h-7 rounded-lg text-[11px] font-black transition-colors ${
                    p === sayfa
                      ? "bg-amber-500 text-[#06090F]"
                      : "bg-white/5 text-slate-500 hover:bg-white/10"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
            <motion.button
              onClick={() => setSayfa((p) => Math.min(toplamSayfa, p + 1))}
              disabled={sayfa === toplamSayfa}
              whileTap={{ scale: 0.93 }}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/5 border border-white/8 text-[11px] font-black text-blue-200/70 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-white/10 transition-colors"
            >
              Sonraki <ChevronRight className="w-3.5 h-3.5" />
            </motion.button>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
