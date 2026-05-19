import React, { useState, useEffect, useMemo, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Bell, X, CheckCheck, TrendingUp, TrendingDown, Calendar } from "lucide-react";
import {
  hesaplaBildirimler,
  okunanBildirimleriYukle,
  okunanBildirimleriKaydet,
  tumunuOkunduIsaretle,
} from "../services/bildirimler";

export default function BildirimPaneli({ olaylar = [], uid }) {
  const [acik, setAcik] = useState(false);
  const [okunanIds, setOkunanIds] = useState([]);
  const panelRef = useRef(null);

  useEffect(() => {
    if (uid) setOkunanIds(okunanBildirimleriYukle(uid));
  }, [uid]);

  const bildirimler = useMemo(() => hesaplaBildirimler(olaylar), [olaylar]);
  const okunmamisSayisi = bildirimler.filter((b) => !okunanIds.includes(b.id)).length;

  useEffect(() => {
    const handler = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) setAcik(false);
    };
    if (acik) document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [acik]);

  const tekOkundu = (id) => {
    if (okunanIds.includes(id)) return;
    const next = [...okunanIds, id];
    setOkunanIds(next);
    if (uid) okunanBildirimleriKaydet(uid, next);
  };

  const tumunuOkundu = () => {
    const next = tumunuOkunduIsaretle(uid, bildirimler);
    setOkunanIds(next);
  };

  return (
    <motion.div ref={panelRef} className="relative">
      <motion.button
        type="button"
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setAcik((v) => !v)}
        className={`relative flex items-center justify-center p-2 rounded-2xl border transition-all ${
          acik
            ? "bg-amber-500/15 border-amber-500/30 text-amber-400"
            : "bg-white/5 border-white/10 text-slate-400 hover:text-amber-400 hover:border-amber-500/20"
        }`}
        title="Bildirimler"
      >
        <Bell className="w-4 h-4" />
        {okunmamisSayisi > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] flex items-center justify-center rounded-full bg-rose-500 text-white text-[9px] font-black px-1">
            {okunmamisSayisi > 9 ? "9+" : okunmamisSayisi}
          </span>
        )}
      </motion.button>

      <AnimatePresence>
        {acik && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            className="absolute right-0 top-full mt-2 w-[min(100vw-2rem,380px)] bg-[#0C1829] border border-white/10 rounded-2xl shadow-2xl z-[100] overflow-hidden"
          >
            <motion.div className="flex items-center justify-between px-4 py-3 border-b border-white/8 bg-[#071020]/80">
              <motion.div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-amber-400" />
                <span className="text-xs font-black uppercase tracking-widest text-white">Bildirimler</span>
                {okunmamisSayisi > 0 && (
                  <span className="text-[9px] font-bold text-amber-400 bg-amber-500/15 px-1.5 py-0.5 rounded-full">
                    {okunmamisSayisi} yeni
                  </span>
                )}
              </motion.div>
              <motion.div className="flex items-center gap-1">
                {bildirimler.length > 0 && (
                  <button
                    type="button"
                    onClick={tumunuOkundu}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-400 hover:bg-emerald-500/10 transition-colors"
                    title="Tümünü okundu işaretle"
                  >
                    <CheckCheck className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setAcik(false)}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-white hover:bg-white/5 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </motion.div>
            </motion.div>

            <motion.div className="max-h-[min(60vh,420px)] overflow-y-auto">
              {bildirimler.length === 0 ? (
                <motion.div className="px-4 py-10 text-center text-slate-500 text-sm">
                  <Bell className="w-8 h-8 mx-auto mb-2 opacity-30" />
                  <p className="font-medium">Yaklaşan işlem bildirimi yok</p>
                  <p className="text-[11px] mt-1 text-slate-600">
                    Aylık veya haftalık tekrarlayan işlemler için 1 gün önce ve işlem günü hatırlatılır.
                  </p>
                </motion.div>
              ) : (
                <ul className="divide-y divide-white/5">
                  {bildirimler.map((b) => {
                    const okundu = okunanIds.includes(b.id);
                    const Icon = b.tip === "giris" ? TrendingUp : TrendingDown;
                    const iconRenk = b.tip === "giris" ? "text-emerald-400" : "text-rose-400";
                    const iconBg = b.tip === "giris" ? "bg-emerald-500/10" : "bg-rose-500/10";
                    return (
                      <li key={b.id}>
                        <button
                          type="button"
                          onClick={() => tekOkundu(b.id)}
                          className={`w-full text-left px-4 py-3 transition-colors hover:bg-white/[0.03] ${
                            okundu ? "opacity-55" : "bg-amber-500/[0.04]"
                          }`}
                        >
                          <motion.div className="flex gap-3">
                            <motion.div className={`p-2 rounded-xl shrink-0 ${iconBg}`}>
                              <Icon className={`w-4 h-4 ${iconRenk}`} />
                            </motion.div>
                            <motion.div className="flex-1 min-w-0">
                              <motion.div className="flex items-center justify-between gap-2 mb-0.5">
                                <span
                                  className={`text-[10px] font-black uppercase tracking-widest ${
                                    okundu ? "text-slate-500" : "text-amber-400"
                                  }`}
                                >
                                  {b.baslikKisa}
                                </span>
                                {!okundu && <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />}
                              </motion.div>
                              <p className="text-xs text-slate-300 leading-relaxed">{b.mesaj}</p>
                              <motion.div className="flex items-center gap-1 mt-1.5 text-[10px] text-slate-500">
                                <Calendar className="w-3 h-3" />
                                {b.tarih}
                                {b.zamanTipi === "yarin" && (
                                  <span className="text-amber-400/80"> · 1 gün kaldı</span>
                                )}
                              </motion.div>
                            </motion.div>
                          </motion.div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
