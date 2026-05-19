import React, { useState, useMemo, useRef } from "react";
import { useOutletContext } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend,
  AreaChart, Area,
} from "recharts";
import { PieChart as PieIcon, TrendingDown, TrendingUp, Activity, LayoutList, Download, FileSpreadsheet, FileText, X } from "lucide-react";
import * as XLSX from "xlsx";
import { expandTekrarlayan } from "../services/nakitTahmin";
import pdfMake from "pdfmake/build/pdfmake";
import pdfFonts from "pdfmake/build/vfs_fonts";
pdfMake.vfs = pdfFonts.vfs;

const fmt = (n) =>
  new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 0 }).format(n);

const COLORS = [
  "#f59e0b", "#60a5fa", "#34d399", "#f87171", "#a78bfa",
  "#fb923c", "#38bdf8", "#4ade80", "#e879f9", "#facc15",
];

const CustomTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  const d = payload[0];
  return (
    <div className="bg-[#0C1829] border border-white/8 rounded-2xl p-3 text-xs shadow-2xl">
      <p className="text-slate-400 font-bold mb-1 uppercase tracking-widest">{d.name}</p>
      <p style={{ color: d.payload.fill || d.color }} className="font-black text-base">{fmt(d.value)}</p>
      <p className="text-slate-500 text-[10px] mt-0.5">%{d.payload.yuzde?.toFixed(1)}</p>
    </div>
  );
};

const CustomNakitTooltip = ({ active, payload, label }) => {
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

const CustomLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, yuzde }) => {
  if (yuzde < 5) return null;
  const RADIAN = Math.PI / 180;
  const r = innerRadius + (outerRadius - innerRadius) * 0.55;
  const x = cx + r * Math.cos(-midAngle * RADIAN);
  const y = cy + r * Math.sin(-midAngle * RADIAN);
  return (
    <text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central"
      fontSize={11} fontWeight="900">
      %{yuzde.toFixed(0)}
    </text>
  );
};

export default function KategoriAnaliz() {
  const { olaylar, chartData } = useOutletContext();
  const [activeTab, setActiveTab] = useState("gelir");
  const [activeChart, setActiveChart] = useState("area");
  const [showExport, setShowExport] = useState(false);
  const [grafikBaslangic, setGrafikBaslangic] = useState("");
  const [grafikBitis, setGrafikBitis] = useState("");

  const { giderData, gelirData, tumData, karsilastirma } = useMemo(() => {
    const giderMap = {};
    const gelirMap = {};

    const bugun = new Date();
    const bugunStr = `${bugun.getFullYear()}-${String(bugun.getMonth() + 1).padStart(2, "0")}-${String(bugun.getDate()).padStart(2, "0")}`;
    const tarihler = (olaylar || []).map((o) => o.tarih).filter(Boolean).sort();
    const enEski = tarihler[0] || bugunStr;
    const expanded = expandTekrarlayan(olaylar || [], enEski, bugunStr);

    expanded.forEach((o) => {
      const kat = o.kategori || "Diğer";
      if (o.tip === "cikis") {
        giderMap[kat] = (giderMap[kat] || 0) + (o.tutar || 0);
      } else {
        gelirMap[kat] = (gelirMap[kat] || 0) + (o.tutar || 0);
      }
    });

    const totalGider = Object.values(giderMap).reduce((a, b) => a + b, 0);
    const totalGelir = Object.values(gelirMap).reduce((a, b) => a + b, 0);

    const giderData = Object.entries(giderMap)
      .sort((a, b) => b[1] - a[1])
      .map(([name, value], i) => ({
        name, value, yuzde: totalGider > 0 ? (value / totalGider) * 100 : 0,
        fill: COLORS[i % COLORS.length],
      }));

    const gelirData = Object.entries(gelirMap)
      .sort((a, b) => b[1] - a[1])
      .map(([name, value], i) => ({
        name, value, yuzde: totalGelir > 0 ? (value / totalGelir) * 100 : 0,
        fill: COLORS[i % COLORS.length],
      }));

    // Tüm işlemler (gelir + gider birleşik kategoriler)
    const allKats = new Set([...Object.keys(giderMap), ...Object.keys(gelirMap)]);
    const tumMap = {};
    Array.from(allKats).forEach((kat) => {
      tumMap[kat] = (gelirMap[kat] || 0) + (giderMap[kat] || 0);
    });
    const totalTum = Object.values(tumMap).reduce((a, b) => a + b, 0);
    const tumData = Object.entries(tumMap)
      .sort((a, b) => b[1] - a[1])
      .map(([name, value], i) => ({
        name, value, yuzde: totalTum > 0 ? (value / totalTum) * 100 : 0,
        fill: COLORS[i % COLORS.length],
      }));

    // Karşılaştırma: her kategoride gelir vs gider
    const karsilastirma = Array.from(allKats).map((kat) => ({
      name: kat,
      gelir: gelirMap[kat] || 0,
      gider: giderMap[kat] || 0,
    })).sort((a, b) => (b.gelir + b.gider) - (a.gelir + a.gider));

    return { giderData, gelirData, tumData, karsilastirma };
  }, [olaylar]);

  const activeData = activeTab === "gider" ? giderData : activeTab === "gelir" ? gelirData : tumData;
  const totalActive = activeData.reduce((s, d) => s + d.value, 0);

  const fmtPlain = (n) =>
    new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 2 }).format(n);

  const handleExcel = () => {
    const wb = XLSX.utils.book_new();

    // Kategori özeti
    const kategoriRows = [
      ["Kategori", "Gelir (₺)", "Gider (₺)", "Net (₺)"],
      ...karsilastirma.map((r) => [r.name, fmtPlain(r.gelir), fmtPlain(r.gider), fmtPlain(r.gelir - r.gider)]),
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(kategoriRows), "Kategori Özeti");

    // Nakit akış
    const akisRows = [
      ["Tarih", "Gelir (₺)", "Gider (₺)", "Net (₺)"],
      ...(chartData || []).map((r) => [r.tarih, fmtPlain(r.gelir), fmtPlain(r.gider), fmtPlain(r.net ?? r.gelir - r.gider)]),
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(akisRows), "Nakit Akış");

    // Tüm işlemler
    const islemRows = [
      ["Tarih", "Başlık", "Kategori", "Tip", "Tutar (₺)", "Durum"],
      ...(olaylar || []).map((o) => [
        o.tarih, o.baslik, o.kategori,
        o.tip === "giris" ? "Gelir" : "Gider",
        fmtPlain(o.tutar), o.durum,
      ]),
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(islemRows), "İşlemler");

    XLSX.writeFile(wb, `CodeABI_Analiz_${new Date().toISOString().slice(0, 10)}.xlsx`);
    setShowExport(false);
  };

  const handlePDF = () => {
    const tarih = new Date().toLocaleDateString("tr-TR");

    const tableHeaderStyle = { bold: true, fillColor: "#eeeeee", color: "#000000" };

    const kategoriBody = karsilastirma.map((r) => [
      r.name,
      fmtPlain(r.gelir),
      fmtPlain(r.gider),
      fmtPlain(r.gelir - r.gider),
    ]);

    const islemBody = (olaylar || []).map((o) => [
      o.tarih || "",
      o.baslik || "",
      o.kategori || "",
      o.tip === "giris" ? "Gelir" : "Gider",
      fmtPlain(o.tutar),
      o.durum || "",
    ]);

    const docDef = {
      defaultStyle: { font: "Roboto", fontSize: 9, color: "#222222" },
      content: [
        { text: "CodeABI — Finans Analizi", style: "header" },
        { text: `Rapor tarihi: ${tarih}`, style: "subheader" },
        { canvas: [{ type: "line", x1: 0, y1: 4, x2: 515, y2: 4, lineWidth: 0.5, lineColor: "#cccccc" }], margin: [0, 0, 0, 12] },

        { text: "Kategori Özeti", style: "sectionTitle" },
        {
          table: {
            headerRows: 1,
            widths: ["*", "auto", "auto", "auto"],
            body: [
              [
                { text: "Kategori", ...tableHeaderStyle },
                { text: "Gelir (₺)", ...tableHeaderStyle },
                { text: "Gider (₺)", ...tableHeaderStyle },
                { text: "Net (₺)", ...tableHeaderStyle },
              ],
              ...kategoriBody,
            ],
          },
          layout: "lightHorizontalLines",
          margin: [0, 4, 0, 16],
        },

        { text: "Tüm İşlemler", style: "sectionTitle" },
        {
          table: {
            headerRows: 1,
            widths: ["auto", "*", "auto", "auto", "auto", "auto"],
            body: [
              [
                { text: "Tarih", ...tableHeaderStyle },
                { text: "Başlık", ...tableHeaderStyle },
                { text: "Kategori", ...tableHeaderStyle },
                { text: "Tip", ...tableHeaderStyle },
                { text: "Tutar (₺)", ...tableHeaderStyle },
                { text: "Durum", ...tableHeaderStyle },
              ],
              ...islemBody,
            ],
          },
          layout: "lightHorizontalLines",
          margin: [0, 4, 0, 0],
        },
      ],
      styles: {
        header: { fontSize: 18, bold: true, color: "#000000", margin: [0, 0, 0, 4] },
        subheader: { fontSize: 9, color: "#666666", margin: [0, 0, 0, 4] },
        sectionTitle: { fontSize: 11, bold: true, color: "#000000", margin: [0, 0, 0, 2] },
      },
      pageMargins: [30, 30, 30, 30],
    };

    pdfMake.createPdf(docDef).download(`CodeABI_Analiz_${new Date().toISOString().slice(0, 10)}.pdf`);
    setShowExport(false);
  };

  return (
    <motion.div
      key="analiz"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.22 }}
      className="space-y-6"
    >
      {/* Nakit Akış Grafiği */}
      <div className="bg-[#0C1829]/80 backdrop-blur border border-white/8 rounded-3xl p-6 space-y-5">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h3 className="font-black text-base tracking-tight flex items-center gap-2">
              <Activity className="w-5 h-5 text-amber-400" /> Nakit Akış Analizi
            </h3>
            <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest mt-0.5">Zaman bazlı gelir &amp; gider</p>
          </div>
          <div className="flex bg-[#071020]/60 border border-white/8 p-1 rounded-2xl gap-1">
            {["area", "bar"].map((t) => (
              <motion.button
                key={t}
                onClick={() => setActiveChart(t)}
                className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-colors ${
                  activeChart === t ? "bg-amber-500 text-[#06090F]" : "text-blue-200/50 hover:text-blue-100"
                }`}
              >
                {t === "area" ? "Alan" : "Sütun"}
              </motion.button>
            ))}
          </div>
        </div>

        {/* Tarih Filtresi */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Başlangıç</label>
            <input
              type="date"
              value={grafikBaslangic}
              onChange={(e) => setGrafikBaslangic(e.target.value)}
              className="bg-[#071020]/80 border border-white/10 rounded-xl px-3 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-amber-500/50 transition-colors"
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Bitiş</label>
            <input
              type="date"
              value={grafikBitis}
              onChange={(e) => setGrafikBitis(e.target.value)}
              className="bg-[#071020]/80 border border-white/10 rounded-xl px-3 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-amber-500/50 transition-colors"
            />
          </div>
          {(grafikBaslangic || grafikBitis) && (
            <button
              onClick={() => { setGrafikBaslangic(""); setGrafikBitis(""); }}
              className="text-[10px] font-bold text-amber-400 hover:text-amber-300 bg-amber-500/10 border border-amber-500/20 px-2.5 py-1.5 rounded-xl transition-colors"
            >
              Temizle
            </button>
          )}
        </div>

        <AnimatePresence mode="wait">
          {(() => {
            const filteredChartData = (chartData || []).filter((d) => {
              if (grafikBaslangic && d.tarih < grafikBaslangic) return false;
              if (grafikBitis && d.tarih > grafikBitis) return false;
              return true;
            });
            return (
          <motion.div
            key={activeChart}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.25 }}
            className="h-80"
          >
            <ResponsiveContainer width="100%" height={320} minHeight={1}>
              {activeChart === "area" ? (
                <AreaChart data={filteredChartData} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                  <defs>
                    <linearGradient id="nakitGelirGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="nakitGiderGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#ef4444" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="tarih" tick={{ fill: "#64748b", fontSize: 11, fontWeight: 700 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: "#64748b", fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(v) => `₺${v / 1000}k`} />
                  <Tooltip content={<CustomNakitTooltip />} />
                  <Legend formatter={(v) => <span style={{ color: "#94a3b8", fontSize: 11, fontWeight: 700 }}>{v === "gelir" ? "Gelir" : "Gider"}</span>} />
                  <Area type="monotone" dataKey="gelir" stroke="#10b981" strokeWidth={2.5} fill="url(#nakitGelirGrad)" dot={{ fill: "#10b981", r: 4 }} activeDot={{ r: 6 }} />
                  <Area type="monotone" dataKey="gider" stroke="#ef4444" strokeWidth={2.5} fill="url(#nakitGiderGrad)" dot={{ fill: "#ef4444", r: 4 }} activeDot={{ r: 6 }} />
                </AreaChart>
              ) : (
                <BarChart data={filteredChartData} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} barGap={4}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="tarih" tick={{ fill: "#64748b", fontSize: 11, fontWeight: 700 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: "#64748b", fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(v) => `₺${v / 1000}k`} />
                  <Tooltip content={<CustomNakitTooltip />} />
                  <Legend formatter={(v) => <span style={{ color: "#94a3b8", fontSize: 11, fontWeight: 700 }}>{v === "gelir" ? "Gelir" : v === "gider" ? "Gider" : "Net"}</span>} />
                  <Bar dataKey="gelir" fill="#10b981" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="gider" fill="#ef4444" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="net"   fill="#f59e0b" radius={[6, 6, 0, 0]} />
                </BarChart>
              )}
            </ResponsiveContainer>
          </motion.div>
            );
          })()}
        </AnimatePresence>
      </div>

      {/* Başlık + Sekme + İndir */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="font-black text-base tracking-tight flex items-center gap-2">
            <PieIcon className="w-5 h-5 text-amber-400" /> Kategori Analizi
          </h2>
          <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest mt-0.5">
            Harcama ve gelir dağılımı
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex bg-[#071020]/60 border border-white/8 p-1 rounded-2xl gap-1">
            {[
              { id: "gelir",  label: "Gelirler",      icon: TrendingUp,   activeClass: "bg-emerald-500 text-white" },
              { id: "gider",  label: "Giderler",      icon: TrendingDown, activeClass: "bg-red-500 text-white"     },
              { id: "tum",    label: "Tüm İşlemler",  icon: LayoutList,   activeClass: "bg-amber-500 text-[#06090F]" },
            ].map(({ id, label, icon: Icon, activeClass }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-colors ${
                  activeTab === id ? activeClass : "text-blue-200/50 hover:text-blue-100"
                }`}
              >
                <Icon className="w-3.5 h-3.5" /> {label}
              </button>
            ))}
          </div>

          <div className="relative">
            <motion.button
              onClick={() => setShowExport((v) => !v)}
              whileTap={{ scale: 0.93 }}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-[#071020]/60 border border-white/8 text-[10px] font-black uppercase tracking-widest text-blue-200/70 hover:text-white hover:border-amber-500/40 transition-all"
            >
              <Download className="w-3.5 h-3.5" /> İndir
            </motion.button>
            <AnimatePresence>
              {showExport && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.95 }}
                  transition={{ duration: 0.15 }}
                  className="absolute right-0 top-full mt-2 bg-[#0C1829] border border-white/10 rounded-2xl p-2 shadow-2xl z-50 min-w-[170px]"
                >
                  <p className="text-[9px] text-slate-500 font-black uppercase tracking-widest px-3 pt-1 pb-2">Format Seç</p>
                  <button
                    onClick={handleExcel}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold text-emerald-400 hover:bg-emerald-500/10 transition-colors"
                  >
                    <FileSpreadsheet className="w-4 h-4" /> Excel (.xlsx)
                  </button>
                  <button
                    onClick={handlePDF}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold text-red-400 hover:bg-red-500/10 transition-colors"
                  >
                    <FileText className="w-4 h-4" /> PDF (.pdf)
                  </button>
                  <div className="border-t border-white/6 mt-1 pt-1">
                    <button
                      onClick={() => setShowExport(false)}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[10px] font-bold text-slate-500 hover:bg-white/5 transition-colors"
                    >
                      <X className="w-3.5 h-3.5" /> İptal
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Pasta + Liste */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pasta Grafiği */}
        <div className="bg-[#0C1829]/80 backdrop-blur border border-white/8 rounded-3xl p-6">
          <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest mb-1">
            Toplam {activeTab === "gider" ? "Gider" : activeTab === "gelir" ? "Gelir" : "İşlem Hacmi"}
          </p>
          <p className={`text-2xl font-black mb-4 ${activeTab === "gider" ? "text-red-400" : activeTab === "gelir" ? "text-emerald-400" : "text-amber-400"}`}>
            {fmt(totalActive)}
          </p>
          {activeData.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-52 text-slate-600">
              <PieIcon className="w-10 h-10 mb-3 opacity-30" />
              <p className="text-xs font-bold">Henüz veri yok</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={220} minHeight={1}>
              <PieChart>
                <Pie
                  data={activeData}
                  cx="50%" cy="50%"
                  innerRadius={55} outerRadius={90}
                  paddingAngle={2}
                  dataKey="value"
                  labelLine={false}
                  label={CustomLabel}
                >
                  {activeData.map((entry, i) => (
                    <Cell key={i} fill={entry.fill} stroke="transparent" />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Kategori listesi */}
        <div className="bg-[#0C1829]/80 backdrop-blur border border-white/8 rounded-3xl p-6 space-y-3">
          <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest mb-3">
            Kategoriler
          </p>
          {activeData.length === 0 ? (
            <p className="text-slate-600 text-sm text-center py-8">Veri bulunamadı</p>
          ) : (
            activeData.map((d, i) => (
              <motion.div
                key={d.name}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.04 }}
              >
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: d.fill }} />
                    <span className="text-xs font-bold text-white/80">{d.name}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-[10px] text-slate-500 font-bold">%{d.yuzde.toFixed(1)}</span>
                    <span className="text-xs font-black" style={{ color: d.fill }}>{fmt(d.value)}</span>
                  </div>
                </div>
                <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                  <motion.div
                    className="h-full rounded-full"
                    style={{ backgroundColor: d.fill }}
                    initial={{ width: 0 }}
                    animate={{ width: `${d.yuzde}%` }}
                    transition={{ duration: 0.6, delay: i * 0.06, ease: "easeOut" }}
                  />
                </div>
              </motion.div>
            ))
          )}
        </div>
      </div>

      {/* Karşılaştırma Bar Grafiği */}
      {karsilastirma.length > 0 && (
        <div className="bg-[#0C1829]/80 backdrop-blur border border-white/8 rounded-3xl p-6">
          <p className="font-black text-sm mb-1">Kategori Karşılaştırması</p>
          <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest mb-5">
            Gelir &amp; gider — kategori bazlı
          </p>
          <ResponsiveContainer width="100%" height={220} minHeight={1}>
            <BarChart data={karsilastirma} barSize={14} barGap={3}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e3a5f" vertical={false} />
              <XAxis dataKey="name" tick={{ fill: "#64748b", fontSize: 10, fontWeight: 700 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#64748b", fontSize: 10 }} axisLine={false} tickLine={false}
                tickFormatter={(v) => `${(v / 1000).toFixed(0)}K`} />
              <Tooltip
                cursor={{ fill: "rgba(255,255,255,0.03)" }}
                content={({ active, payload, label }) => {
                  if (!active || !payload?.length) return null;
                  return (
                    <div className="bg-[#0C1829] border border-white/8 rounded-2xl p-3 text-xs shadow-2xl">
                      <p className="text-slate-400 font-bold mb-2 uppercase tracking-widest">{label}</p>
                      {payload.map((p) => (
                        <p key={p.name} style={{ color: p.fill }} className="font-bold">
                          {p.name === "gelir" ? "Gelir" : "Gider"}: {fmt(p.value)}
                        </p>
                      ))}
                    </div>
                  );
                }}
              />
              <Legend formatter={(v) => v === "gelir" ? "Gelir" : "Gider"}
                wrapperStyle={{ fontSize: 10, fontWeight: 700, color: "#64748b" }} />
              <Bar dataKey="gelir" fill="#34d399" radius={[4, 4, 0, 0]} />
              <Bar dataKey="gider" fill="#f87171" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </motion.div>
  );
}
