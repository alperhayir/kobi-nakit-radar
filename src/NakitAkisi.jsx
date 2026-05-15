import React, { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend
} from "recharts";

const fmt = (n) =>
  new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 0 }).format(n);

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

export default function NakitAkisi() {
  const { chartData } = useOutletContext();
  const [activeChart, setActiveChart] = useState("area");

  return (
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
  );
}
