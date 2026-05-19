import React, { useState, useEffect, useRef, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  MessageCircle, X, Send, Trash2, Bot, User,
  TrendingUp, AlertTriangle, Sparkles, Loader2,
  FileText, Wand2, ChevronRight, CheckCircle2, Calendar,
} from "lucide-react";
import { DashboardContext } from "./Dashboard";
import {
  hesaplaProjeksiyon,
  hesaplaFinansBaglami,
  hesaplaSenaryoBaglami,
  finansBaglamMetni,
} from "../services/nakitTahmin";
import {
  getChatResponse,
  getSenaryoAnalizi,
  getTahsilatMesaji,
  parseMetindenOlay,
  isGeminiConfigured,
} from "../services/gemini";
import {
  addChatMessage,
  subscribeToChatGecmisi,
  clearChatGecmisi,
  addNakitOlay,
} from "../services/firestore";
import { cevapYerelSohbet } from "../services/yerelSohbet";
import { asistanMesajTemizle } from "../utils/asistanMesaj";

const TABS = [
  { id: "sohbet", label: "Sohbet", icon: MessageCircle },
  { id: "senaryo", label: "Senaryo", icon: TrendingUp },
  { id: "nl", label: "Metin→Olay", icon: Wand2 },
];

export default function FloatingFinansAsistani() {
  const ctx = React.useContext(DashboardContext);
  const { olaylar, isletme, uid } = ctx;
  const [acik, setAcik] = useState(false);
  const [tab, setTab] = useState("sohbet");

  return (
    <>
      {/* FAB */}
      <motion.button
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.92 }}
        onClick={() => setAcik((p) => !p)}
        className="fixed bottom-5 right-5 z-50 w-14 h-14 rounded-full bg-gradient-to-br from-amber-500 to-amber-600 text-white shadow-lg shadow-amber-500/30 flex items-center justify-center"
      >
        {acik ? <X className="w-6 h-6" /> : <Bot className="w-6 h-6" />}
      </motion.button>

      {/* Panel */}
      <AnimatePresence>
        {acik && (
          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 40, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 400, damping: 30 }}
            className="fixed bottom-24 right-5 z-50 w-[380px] max-h-[70vh] bg-[#0C1829]/95 backdrop-blur-xl border border-white/10 rounded-3xl shadow-2xl shadow-black/40 flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="px-4 pt-4 pb-2 border-b border-white/8">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span className="text-xs font-black text-amber-400 uppercase tracking-widest">
                  AI Finans Asistanı
                </span>
                {isGeminiConfigured() && (
                  <span className="text-[9px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded-full">
                    Gemini
                  </span>
                )}
              </div>
              <div className="flex gap-1">
                {TABS.map((t) => {
                  const Icon = t.icon;
                  const active = tab === t.id;
                  return (
                    <button
                      key={t.id}
                      onClick={() => setTab(t.id)}
                      className={`flex items-center gap-1 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-colors ${
                        active
                          ? "bg-amber-500/15 text-amber-400 border border-amber-500/30"
                          : "text-slate-500 hover:text-slate-300"
                      }`}
                    >
                      <Icon className="w-3 h-3" />
                      {t.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-hidden">
              {tab === "sohbet" && (
                <SohbetTab olaylar={olaylar} isletme={isletme} uid={uid} />
              )}
              {tab === "senaryo" && (
                <SenaryoTab olaylar={olaylar} isletme={isletme} />
              )}
              {tab === "nl" && (
                <NLTab uid={uid} />
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

// ── Sohbet Tab ─────────────────────────────────────────────────────

function bugunYYYYMM() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function ayEtiketi(yyyymm) {
  if (!/^\d{4}-\d{2}$/.test(yyyymm)) return yyyymm;
  const [y, m] = yyyymm.split("-").map(Number);
  const isim = new Date(y, m - 1, 1).toLocaleString("tr-TR", { month: "long" });
  return `${isim} ${y}`;
}

function SohbetTab({ olaylar, isletme, uid }) {
  const [messages, setMessages] = useState([]);
  const [optimistic, setOptimistic] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingHint, setLoadingHint] = useState("");
  const [chatError, setChatError] = useState("");
  const [seciliAy, setSeciliAy] = useState(() => bugunYYYYMM());
  const scrollRef = useRef(null);

  const mevcutAylar = useMemo(() => {
    const set = new Set();
    set.add(bugunYYYYMM());
    for (const o of olaylar || []) {
      const k = String(o?.tarih || "").slice(0, 7);
      if (/^\d{4}-\d{2}$/.test(k)) set.add(k);
    }
    return [...set].sort((a, b) => (a < b ? 1 : -1)); // yeniden eskiye
  }, [olaylar]);

  const projeksiyon = useMemo(
    () => hesaplaProjeksiyon(olaylar, isletme.mevcutKasa || 0, isletme.gunlukSatis || 0),
    [olaylar, isletme]
  );
  const finansBaglami = useMemo(
    () => hesaplaFinansBaglami({ olaylar, isletme, seciliAy }),
    [olaylar, isletme, seciliAy]
  );
  const ozetStr = useMemo(
    () => finansBaglamMetni(projeksiyon, finansBaglami),
    [projeksiyon, finansBaglami]
  );

  useEffect(() => {
    if (!uid) return;
    const unsub = subscribeToChatGecmisi(
      uid,
      (msgs) => {
        setMessages((prev) => {
          if (msgs.length === 0 && prev.length > 0) return prev;
          return msgs;
        });
        setChatError("");
      },
      (err) => {
        const msg = err?.message || String(err);
        setChatError(
          msg.includes("permission") || msg.includes("Permission")
            ? "Sohbet kaydı için Firestore Rules'a chatGecmisi ekleyin ve Publish edin."
            : `Sohbet bağlantı hatası: ${msg}`
        );
      }
    );
    return () => unsub();
  }, [uid]);

  const displayMessages = useMemo(
    () => [...messages, ...optimistic],
    [messages, optimistic]
  );

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [displayMessages, loading]);

  const persistMessage = async (msg) => {
    if (!uid) return false;
    try {
      await addChatMessage(uid, msg);
      return true;
    } catch (e) {
      console.warn("Sohbet Firestore kaydı başarısız:", e);
      const msgText = e?.message || String(e);
      setChatError(
        msgText.includes("permission") || msgText.includes("Permission")
          ? "Mesaj kaydedilemedi: Firestore Rules → chatGecmisi kuralı eksik. firestore.rules dosyasını Console'a yapıştırın."
          : `Mesaj kaydedilemedi: ${msgText}`
      );
      return false;
    }
  };

  const handleSend = async (textOverride) => {
    const soru = (typeof textOverride === "string" ? textOverride : input).trim();
    if (!soru || loading) return;

    setInput("");
    setOptimistic([{ id: `opt-user-${Date.now()}`, role: "user", content: soru }]);
    setLoading(true);
    setLoadingHint("Yanıt hazırlanıyor...");

    const historyStr = [...messages, { role: "user", content: soru }]
      .slice(-10)
      .map((m) => `${m.role === "user" ? "Kullanıcı" : "Asistan"}: ${m.content}`)
      .join("\n");

    let cevap = "";
    let yerelMi = false;

    try {
      if (!isGeminiConfigured()) {
        cevap = cevapYerelSohbet(soru, projeksiyon, finansBaglami?.bugunOzeti);
        yerelMi = true;
      } else {
        setLoadingHint("Gemini yanıt üretiyor (birkaç saniye sürebilir)...");
        cevap = await getChatResponse({
          hesaplamaMotoruSonuclari: ozetStr,
          chatHistory: historyStr,
          soru,
        });
      }
    } catch (e) {
      const msg = e?.message || "Yanıt alınamadı.";
      if (msg.includes("limit") || msg.includes("429") || msg.includes("zaman aşımı")) {
        cevap = cevapYerelSohbet(soru, projeksiyon, finansBaglami?.bugunOzeti)
          + "\n\n(Gemini geçici olarak kullanılamadı; yukarıdaki özet nakit motorundan üretildi.)";
        yerelMi = true;
      } else {
        cevap = msg;
      }
    }

    const userMsg = { id: `local-u-${Date.now()}`, role: "user", content: soru };
    const asstMsg = {
      id: `local-a-${Date.now() + 1}`,
      role: "assistant",
      content: cevap,
      ...(yerelMi ? { kaynak: "motor" } : {}),
    };

    setOptimistic([]);
    setMessages((prev) => [...prev, userMsg, asstMsg]);

    if (uid) {
      const ok1 = await persistMessage({ role: "user", content: soru });
      const ok2 = await persistMessage({
        role: "assistant",
        content: cevap,
        ...(yerelMi ? { kaynak: "motor" } : {}),
      });
      if (ok1 && ok2) setChatError("");
    }

    setLoading(false);
    setLoadingHint("");
  };

  const handleClear = async () => {
    if (loading) return;
    const onay = typeof window !== "undefined"
      ? window.confirm("Tüm sohbet geçmişi silinsin mi? Bu işlem geri alınamaz.")
      : true;
    if (!onay) return;

    setOptimistic([]);
    setMessages([]);
    setChatError("");
    if (!uid) return;
    try {
      await clearChatGecmisi(uid);
    } catch (e) {
      const msg = e?.message || String(e);
      setChatError(
        msg.includes("permission") || msg.includes("Permission")
          ? "Sohbet silinemedi: Firestore Rules → chatGecmisi izinleri eksik."
          : `Sohbet silinemedi: ${msg}`
      );
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex flex-col h-[50vh]">
      {/* Üst bar: Sohbeti Temizle */}
      <div className="flex items-center justify-end gap-2 px-3 pt-2 pb-2 border-b border-white/6">
        <button
          type="button"
          onClick={handleClear}
          disabled={loading || (messages.length === 0 && optimistic.length === 0)}
          className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-red-400/80 hover:text-red-400 hover:bg-red-500/10 border border-red-500/20 rounded-lg px-2 py-1 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          title="Tüm sohbet geçmişini sil"
        >
          <Trash2 className="w-3 h-3" /> Sohbeti Temizle
        </button>
      </div>
      {/* Messages */}
      <motion.div ref={scrollRef} className="flex-1 overflow-y-auto p-3 space-y-2">
        {chatError && (
          <div className="text-[10px] text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2">
            {chatError}
          </div>
        )}
        {displayMessages.length === 0 && !loading && (
          <div className="text-center py-8 space-y-2">
            <Bot className="w-8 h-8 text-amber-400/40 mx-auto" />
            <p className="text-slate-500 text-xs">
              Nakit akışınız hakkında soru sorun.
            </p>
            <div className="space-y-1">
              {["Bu ay maaşları ödeyebilir miyim?", "En riskli hafta hangisi?", "Nakit durumum nasıl?"].map((s) => (
                <button
                  key={s}
                  onClick={() => handleSend(s)}
                  disabled={loading}
                  className="block w-full text-left text-[11px] text-amber-400/70 hover:text-amber-300 bg-amber-500/5 hover:bg-amber-500/10 border border-amber-500/10 rounded-xl px-3 py-2 transition-colors disabled:opacity-40"
                >
                  <ChevronRight className="w-3 h-3 inline mr-1" />
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {displayMessages.map((m, i) => (
          <div
            key={m.id || i}
            className={`flex gap-2 ${m.role === "user" ? "justify-end" : "justify-start"}`}
          >
            {m.role === "assistant" && (
              <div className="w-6 h-6 rounded-full bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0 mt-0.5">
                <Bot className="w-3 h-3 text-amber-400" />
              </div>
            )}
            <motion.div
              className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl text-[13px] leading-relaxed ${
                m.role === "user"
                  ? "bg-blue-500/15 text-blue-100 border border-blue-500/20 whitespace-pre-wrap"
                  : "bg-white/5 text-slate-200 border border-white/8 whitespace-pre-line"
              }`}
            >
              {m.role === "assistant" ? asistanMesajTemizle(m.content) : m.content}
            </motion.div>
            {m.role === "user" && (
              <div className="w-6 h-6 rounded-full bg-blue-500/15 border border-blue-500/20 flex items-center justify-center shrink-0 mt-0.5">
                <User className="w-3 h-3 text-blue-400" />
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="flex gap-2 items-center">
            <div className="w-6 h-6 rounded-full bg-amber-500/15 border border-amber-500/30 flex items-center justify-center">
              <Loader2 className="w-3 h-3 text-amber-400 animate-spin" />
            </div>
            <div className="bg-white/5 border border-white/8 rounded-2xl px-3 py-2">
              <div className="flex gap-1">
                {[0, 1, 2].map((i) => (
                  <motion.div
                    key={i}
                    className="w-1.5 h-1.5 bg-amber-400/50 rounded-full"
                    animate={{ opacity: [0.3, 1, 0.3] }}
                    transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}
      </motion.div>

      {loading && loadingHint ? (
        <p className="text-[10px] text-slate-500 px-3 pb-1">{loadingHint}</p>
      ) : null}
      {/* Input */}
      <div className="p-3 border-t border-white/8">
        <div className="flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Sorunuzu yazın..."
            className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-600 outline-none focus:border-amber-500/40 transition-colors"
          />
          <button
            onClick={() => handleSend()}
            disabled={loading || !input.trim()}
            className="p-2 rounded-xl bg-amber-500/15 text-amber-400 hover:bg-amber-500/25 disabled:opacity-30 transition-colors"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Senaryo Tab ────────────────────────────────────────────────────

function SenaryoTab({ olaylar, isletme }) {
  const [erteleGun, setErteleGun] = useState(0);
  const [tahsilatIndir, setTahsilatIndir] = useState(0);
  const [serbestSenaryo, setSerbestSenaryo] = useState("");
  const [loading, setLoading] = useState(false);
  const [sonuc, setSonuc] = useState(null);

  const mevcutProjeksiyon = useMemo(
    () => hesaplaProjeksiyon(olaylar, isletme.mevcutKasa || 0, isletme.gunlukSatis || 0),
    [olaylar, isletme]
  );

  const senaryoProjeksiyon = useMemo(
    () =>
      hesaplaProjeksiyon(olaylar, isletme.mevcutKasa || 0, isletme.gunlukSatis || 0, {
        senaryoOverrides: {
          tedarikciErteleGun: erteleGun,
          tahsilatIndirYuzde: tahsilatIndir,
        },
      }),
    [olaylar, isletme, erteleGun, tahsilatIndir]
  );

  const handleAnaliz = async () => {
    setLoading(true);
    setSonuc(null);
    try {
      const parcalar = [];
      if (erteleGun > 0) parcalar.push(`Tedarikçi ödemelerini ${erteleGun} gün ertele`);
      if (tahsilatIndir > 0) parcalar.push(`Beklenen tahsilatlar %${tahsilatIndir} azalsın`);
      if (serbestSenaryo.trim()) parcalar.push(serbestSenaryo.trim());
      const senaryoAciklamasi =
        parcalar.length > 0 ? parcalar.join("; ") : "Mevcut nakit akışım nasıl görünüyor?";

      const baglam = hesaplaSenaryoBaglami({
        olaylar,
        isletme,
        senaryoOverrides: {
          tedarikciErteleGun: erteleGun,
          tahsilatIndirYuzde: tahsilatIndir,
        },
        senaryoAciklamasi,
      });

      const r = await getSenaryoAnalizi({
        senaryoAciklamasi,
        ...baglam,
      });
      setSonuc(r);
    } catch (e) {
      const msg = e?.message || "Hata oluştu";
      const userMsg = msg.includes("limit") || msg.includes("429")
        ? "API istek limiti aşıldı. 30 saniye bekleyip tekrar deneyin."
        : msg;
      setSonuc({ bulgular: [userMsg], oneri: "", aksiyonlar: [] });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 space-y-4 overflow-y-auto max-h-[50vh]">
      <div className="space-y-3">
        <div>
          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1">
            Tedarikçi erteleme (gün): {erteleGun}
          </label>
          <input
            type="range"
            min={0} max={30} value={erteleGun}
            onChange={(e) => setErteleGun(Number(e.target.value))}
            className="w-full accent-amber-500"
          />
        </div>

        <div>
          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1">
            Tahsilat düşüşü (%): {tahsilatIndir}
          </label>
          <input
            type="range"
            min={0} max={80} step={5} value={tahsilatIndir}
            onChange={(e) => setTahsilatIndir(Number(e.target.value))}
            className="w-full accent-amber-500"
          />
        </div>

        {/* Kısa karşılaştırma */}
        <div className="grid grid-cols-2 gap-2 text-[10px]">
          <div className="bg-white/5 border border-white/8 rounded-xl p-2">
            <span className="text-slate-500 block">Mevcut min kasa</span>
            <span className={`font-bold ${mevcutProjeksiyon.ozet.minBakiye < 0 ? "text-red-400" : "text-emerald-400"}`}>
              {mevcutProjeksiyon.ozet.minBakiye.toLocaleString("tr-TR")} ₺
            </span>
            <span className="text-slate-600 block">{mevcutProjeksiyon.ozet.minBakiyeTarih}</span>
          </div>
          <div className="bg-white/5 border border-white/8 rounded-xl p-2">
            <span className="text-slate-500 block">Senaryo min kasa</span>
            <span className={`font-bold ${senaryoProjeksiyon.ozet.minBakiye < 0 ? "text-red-400" : "text-emerald-400"}`}>
              {senaryoProjeksiyon.ozet.minBakiye.toLocaleString("tr-TR")} ₺
            </span>
            <span className="text-slate-600 block">{senaryoProjeksiyon.ozet.minBakiyeTarih}</span>
          </div>
        </div>

        <div>
          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1">
            Senaryo sorusu (isteğe bağlı)
          </label>
          <textarea
            value={serbestSenaryo}
            onChange={(e) => setSerbestSenaryo(e.target.value)}
            placeholder="Örn: Büyük bir müşteri ödemesi 2 hafta gecikirse ne olur?"
            rows={2}
            className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs text-slate-200 placeholder:text-slate-600 resize-none focus:outline-none focus:border-amber-500/40"
          />
        </div>

        <button
          onClick={handleAnaliz}
          disabled={loading}
          className="w-full py-2 rounded-xl bg-amber-500/15 text-amber-400 text-xs font-bold hover:bg-amber-500/25 disabled:opacity-40 transition-colors flex items-center justify-center gap-2"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          {loading ? "Analiz hazırlanıyor..." : "AI ile Analiz Et"}
        </button>
      </div>

      {sonuc && (
        <div className="space-y-3 bg-amber-500/5 border border-amber-500/15 rounded-xl p-3 text-xs text-slate-300">
          {sonuc.senaryoYorumu && (
            <SenaryoBolum baslik="Senaryonun yorumu" metin={sonuc.senaryoYorumu} />
          )}
          {sonuc.nakitEtkisi && (
            <SenaryoBolum baslik="Nakit akışına olası etki" metin={sonuc.nakitEtkisi} />
          )}
          {sonuc.kritikNokta && (
            <SenaryoBolum baslik="En kritik nokta" metin={sonuc.kritikNokta} />
          )}
          {sonuc.aksiyonlar?.length > 0 && (
            <div>
              <p className="text-[10px] font-bold text-emerald-400/80 uppercase tracking-widest mb-1">
                Önerilen aksiyonlar
              </p>
              <ul className="space-y-1">
                {sonuc.aksiyonlar.map((a, i) => (
                  <li key={i} className="flex gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{a}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {sonuc.kisaSonuc && (
            <p className="text-amber-200/90 font-medium border-t border-white/5 pt-2">{sonuc.kisaSonuc}</p>
          )}
          {!sonuc.senaryoYorumu && sonuc.bulgular?.map((b, i) => (
            <div key={i} className="flex gap-2 text-xs text-slate-300">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
              <span>{b}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function SenaryoBolum({ baslik, metin }) {
  return (
    <div>
      <p className="text-[10px] font-bold text-amber-400/80 uppercase tracking-widest mb-0.5">{baslik}</p>
      <p className="leading-relaxed">{metin}</p>
    </div>
  );
}

// ── NL (Doğal Dil → Olay) Tab ──────────────────────────────────────

function NLTab({ uid }) {
  const [metin, setMetin] = useState("");
  const [loading, setLoading] = useState(false);
  const [parsed, setParsed] = useState(null);
  const [saved, setSaved] = useState(false);

  const handleParse = async () => {
    if (!metin.trim() || loading) return;
    setLoading(true);
    setParsed(null);
    setSaved(false);
    try {
      const result = await parseMetindenOlay(metin.trim());
      setParsed(result);
    } catch (e) {
      setParsed({ _error: e?.message || "Çözümlenemedi" });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!parsed || parsed._error || !uid) return;
    const { eminlik, not, _error, ...olay } = parsed;
    await addNakitOlay(uid, olay);
    setSaved(true);
  };

  const fmtTRY = (n) =>
    new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 0 }).format(n || 0);

  return (
    <div className="p-4 space-y-3 overflow-y-auto max-h-[50vh]">
      <p className="text-[10px] text-slate-500 leading-relaxed">
        Bir ödeme veya tahsilat tanımlayın, AI otomatik nakit olayına çevirsin.
        <span className="text-amber-400/60 block mt-0.5">Soru sormak için Sohbet sekmesini kullanın.</span>
      </p>
      <textarea
        value={metin}
        onChange={(e) => { setMetin(e.target.value); setParsed(null); setSaved(false); }}
        placeholder='Ör: "Yarın tedarikçiye 15 bin ödeme yapacağız" veya "Ahmet 20.000 TL alacağı 3 gün geç ödedi"'
        className="w-full h-20 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-600 outline-none focus:border-amber-500/40 transition-colors resize-none"
      />
      <button
        onClick={handleParse}
        disabled={loading || !metin.trim()}
        className="w-full py-2 rounded-xl bg-amber-500/15 text-amber-400 text-xs font-bold hover:bg-amber-500/25 disabled:opacity-40 transition-colors flex items-center justify-center gap-2"
      >
        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
        {loading ? "Çözümleniyor..." : "Çözümle"}
      </button>

      {parsed && !parsed._error && (
        <div className="bg-white/5 border border-white/8 rounded-xl p-3 space-y-1.5 text-xs">
          <div className="flex justify-between">
            <span className="text-slate-500">Başlık</span>
            <span className="text-white font-bold">{parsed.baslik}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Tutar</span>
            <span className="text-white font-bold">{fmtTRY(parsed.tutar)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Tip</span>
            <span className={parsed.tip === "giris" ? "text-emerald-400" : "text-red-400"}>
              {parsed.tip === "giris" ? "Gelir" : "Gider"}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Kategori</span>
            <span className="text-white">{parsed.kategori}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Tarih</span>
            <span className="text-white">{parsed.tarih}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Durum</span>
            <span className="text-white">{parsed.durum}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Güven</span>
            <span className="text-white">{parsed.guven}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">AI Eminliği</span>
            <span className="text-amber-400">{Math.round(parsed.eminlik * 100)}%</span>
          </div>
          {parsed.not && (
            <p className="text-slate-400 italic pt-1 border-t border-white/5">{parsed.not}</p>
          )}

          {!saved ? (
            <button
              onClick={handleSave}
              className="w-full mt-2 py-2 rounded-xl bg-emerald-500/15 text-emerald-400 text-xs font-bold hover:bg-emerald-500/25 transition-colors flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              Onayla ve Kaydet
            </button>
          ) : (
            <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold justify-center pt-1">
              <CheckCircle2 className="w-4 h-4" />
              Kaydedildi!
            </div>
          )}
        </div>
      )}

      {parsed?._error && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-3 text-xs text-red-400">
          {parsed._error}
        </div>
      )}
    </div>
  );
}
