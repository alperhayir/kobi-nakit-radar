import React from "react";
import { useOutletContext } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowUpRight, ArrowDownRight } from "lucide-react";
import data from "./data.json";

const fmt = (n) =>
  new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 0 }).format(n);

const item = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 320, damping: 26 } },
};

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

export default function Islemler() {
  const { riskScore } = useOutletContext();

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
        <RiskMeter score={riskScore} />
      </motion.div>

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
  );
}
