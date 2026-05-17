import React, { useState, useRef, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  PlusCircle, Pencil, Trash2, X, Upload, Search,
  ArrowUpRight, ArrowDownRight, Calendar,
  Building2, Banknote, ShoppingCart, CheckCircle2,
  ChevronLeft, ChevronRight
} from "lucide-react";
import {
  addNakitOlay, updateNakitOlay, deleteNakitOlay
} from "./services/firestore";

const fmt = (n) =>
  new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 0 }).format(n);

const todayISO = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

const KATEGORILER = ["Kira", "Maaş", "Tedarikçi", "Satış", "Fatura", "Diğer"];
const DURUMLAR = ["Kesin", "Beklenen", "Gecikmiş"];
const TEKRARLAMA = ["Yok", "Aylık", "Haftalık"];
const GUVEN = ["Yüksek", "Orta", "Düşük"];

const EMPTY_FORM = {
  baslik: "", tutar: "", tip: "giris", kategori: "Satış",
  tarih: "", durum: "Kesin", tekrarlama: "Yok", guven: "Yüksek"
};

const durumRenk = {
  "Kesin": "bg-emerald-500/15 text-emerald-400 border-emerald-500/20",
  "Beklenen": "bg-amber-500/15 text-amber-400 border-amber-500/20",
  "Gecikmiş": "bg-red-500/15 text-red-400 border-red-500/20",
};
const guvenRenk = {
  "Yüksek": "text-emerald-400",
  "Orta": "text-amber-400",
  "Düşük": "text-red-400",
};

export default function VeriGirisi() {
  const { olaylar, isletme, handleSaveIsletme, uid } = useOutletContext();

  const [localIsletme, setLocalIsletme] = useState(isletme);
  const [isletmeKaydedildi, setIsletmeKaydedildi] = useState(false);

  useEffect(() => { setLocalIsletme(isletme); }, [isletme]);

  // ── Otomatik hesaplanan değerler ──
  const mevcutKasa = olaylar.reduce((s, o) => o.tip === "giris" ? s + (o.tutar || 0) : s - (o.tutar || 0), 0);
  const gunlerSet = new Set(olaylar.filter(o => o.tip === "giris").map(o => o.tarih));
  const gunlukSatis = gunlerSet.size > 0
    ? olaylar.filter(o => o.tip === "giris").reduce((s, o) => s + (o.tutar || 0), 0) / gunlerSet.size
    : 0;

  const handleIsletmeKaydet = async () => {
    const payload = { ...localIsletme, mevcutKasa, gunlukSatis };
    await handleSaveIsletme(payload);
    setIsletmeKaydedildi(true);
    setTimeout(() => setIsletmeKaydedildi(false), 2000);
  };

  // ── Modal state ──
  const [modalAcik, setModalAcik] = useState(false);
  const [duzenlenenId, setDuzenlenenId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [kaydetLoading, setKaydetLoading] = useState(false);

  const openEkle = () => {
    setDuzenlenenId(null);
    setForm({ ...EMPTY_FORM, tarih: todayISO() });
    setModalAcik(true);
  };

  const openDuzenle = (olay) => {
    setDuzenlenenId(olay.id);
    setForm({
      baslik: olay.baslik || "",
      tutar: olay.tutar || "",
      tip: olay.tip || "giris",
      kategori: olay.kategori || "Satış",
      tarih: olay.tarih || "",
      durum: olay.durum || "Kesin",
      tekrarlama: olay.tekrarlama || "Yok",
      guven: olay.guven || "Yüksek",
    });
    setModalAcik(true);
  };

  const handleKaydet = async () => {
    if (!form.baslik || !form.tutar) return;
    if (!form.tarih) return;
    setKaydetLoading(true);
    const payload = { ...form, tutar: parseFloat(form.tutar) };
    try {
      if (duzenlenenId) {
        await updateNakitOlay(uid, duzenlenenId, payload);
      } else {
        await addNakitOlay(uid, payload);
      }
      setModalAcik(false);
      setForm(EMPTY_FORM);
      setDuzenlenenId(null);
    } catch (e) {
      console.error("Kaydetme hatası:", e);
    } finally {
      setKaydetLoading(false);
    }
  };

  const handleSil = async (olayId) => {
    try {
      await deleteNakitOlay(uid, olayId);
    } catch (e) {
      console.error("Silme hatası:", e);
    }
  };

  // ── Filtreler ──
  const [arama, setArama] = useState("");
  const [kategoriFiltre, setKategoriFiltre] = useState("");
  const [tipFiltre, setTipFiltre] = useState("");
  const [tarihBaslangic, setTarihBaslangic] = useState("");
  const [tarihBitis, setTarihBitis] = useState("");
  const [veriSayfa, setVeriSayfa] = useState(1);
  const VERI_SAYFA_BOYUTU = 10;

  const filtrelenmis = olaylar.filter((o) => {
    if (arama && !o.baslik?.toLowerCase().includes(arama.toLowerCase())) return false;
    if (kategoriFiltre && o.kategori !== kategoriFiltre) return false;
    if (tipFiltre && o.tip !== tipFiltre) return false;
    if (tarihBaslangic && o.tarih < tarihBaslangic) return false;
    if (tarihBitis && o.tarih > tarihBitis) return false;
    return true;
  });

  // Filtre değişince sayfayı sıfırla
  useEffect(() => { setVeriSayfa(1); }, [arama, kategoriFiltre, tipFiltre, tarihBaslangic, tarihBitis]);

  const toplamVeriSayfa = Math.max(1, Math.ceil(filtrelenmis.length / VERI_SAYFA_BOYUTU));
  const sayfaVeri = filtrelenmis.slice((veriSayfa - 1) * VERI_SAYFA_BOYUTU, veriSayfa * VERI_SAYFA_BOYUTU);

  // ── CSV ──
  const [csvDosya, setCsvDosya] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef(null);

  return (
    <motion.div
      key="giris"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.22 }}
      className="space-y-6"
    >
      {/* ── a) İşletme Bilgileri Kartı ── */}
      <div className="bg-[#0C1829]/80 backdrop-blur border border-white/8 rounded-3xl p-6 space-y-5">
        <div className="flex items-center gap-2">
          <Building2 className="w-5 h-5 text-amber-400" />
          <div>
            <h2 className="font-black text-base tracking-tight">İşletme Bilgileri</h2>
            <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest">Temel finansal verilerinizi girin</p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label className="text-slate-500 text-[10px] font-black uppercase tracking-widest">İşletme Adı</label>
            <input
              type="text"
              placeholder="Örn: ABC Ticaret Ltd."
              value={localIsletme.isletmeAdi}
              onChange={e => setLocalIsletme(s => ({ ...s, isletmeAdi: e.target.value }))}
              className="w-full bg-[#071020]/60 border border-white/10 p-3.5 rounded-2xl outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500/50 transition-all text-sm text-white placeholder:text-slate-600"
            />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-slate-500 text-[10px] font-black uppercase tracking-widest">Mevcut Kasa (₺)</label>
              <span className="text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20">Otomatik</span>
            </div>
            <div className="relative">
              <Banknote className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <div className="w-full bg-[#071020]/60 border border-amber-500/20 p-3.5 pl-10 rounded-2xl text-sm font-bold text-amber-300">
                {fmt(mevcutKasa)}
              </div>
            </div>
            <p className="text-slate-600 text-[10px]">Tüm gelir ve gider işlemlerinden otomatik hesaplanır.</p>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-slate-500 text-[10px] font-black uppercase tracking-widest">Günlük Ort. Satış (₺)</label>
              <span className="text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">Otomatik</span>
            </div>
            <div className="relative">
              <ShoppingCart className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <div className="w-full bg-[#071020]/60 border border-emerald-500/20 p-3.5 pl-10 rounded-2xl text-sm font-bold text-emerald-300">
                {fmt(gunlukSatis)}
              </div>
            </div>
            <p className="text-slate-600 text-[10px]">Toplam gelir ÷ işlem yapılan gün sayısı ({gunlerSet.size} gün).</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <motion.button
            whileHover={{ scale: 1.02, boxShadow: "0 0 28px rgba(245,158,11,0.22)" }}
            whileTap={{ scale: 0.97 }}
            onClick={handleIsletmeKaydet}
            className="flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-[#06090F] font-black px-6 py-3 rounded-2xl text-sm transition-colors"
          >
            <CheckCircle2 className="w-4 h-4" /> Kaydet
          </motion.button>
          <AnimatePresence>
            {isletmeKaydedildi && (
              <motion.span initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="flex items-center gap-1.5 text-emerald-400 text-xs font-bold">
                <CheckCircle2 className="w-4 h-4" /> Kaydedildi!
              </motion.span>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* ── d) CSV Yükleme Alanı ── */}
      <div className="bg-[#0C1829]/80 backdrop-blur border border-white/8 rounded-3xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Upload className="w-5 h-5 text-amber-400" />
          <div>
            <h2 className="font-black text-base tracking-tight">CSV ile Toplu Yükleme</h2>
            <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest">Dosyanızı sürükleyin veya seçin</p>
          </div>
        </div>

        <div
          onDragOver={e => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={e => { e.preventDefault(); setDragOver(false); setCsvDosya(e.dataTransfer.files[0] || null); }}
          onClick={() => fileRef.current?.click()}
          className={`border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-all ${
            dragOver
              ? "border-amber-500/50 bg-amber-500/5"
              : csvDosya
                ? "border-emerald-500/30 bg-emerald-500/5"
                : "border-white/10 hover:border-white/20 bg-[#071020]/30"
          }`}
        >
          <input
            ref={fileRef}
            type="file"
            accept=".csv"
            className="hidden"
            onChange={e => setCsvDosya(e.target.files[0] || null)}
          />
          {csvDosya ? (
            <div className="space-y-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
              <p className="text-emerald-400 text-sm font-bold">{csvDosya.name}</p>
              <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest">
                {(csvDosya.size / 1024).toFixed(1)} KB
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <Upload className="w-8 h-8 text-slate-600 mx-auto" />
              <p className="text-slate-400 text-sm font-bold">CSV dosyanızı buraya sürükleyin</p>
              <p className="text-slate-600 text-[10px] font-bold uppercase tracking-widest">veya tıklayarak seçin</p>
            </div>
          )}
        </div>

        {csvDosya && (
          <div className="space-y-3">
            <div className="bg-[#071020]/60 border border-white/8 rounded-2xl p-4">
              <p className="text-slate-500 text-[10px] font-black uppercase tracking-widest mb-3">Önizleme</p>
              <div className="h-24 flex items-center justify-center text-slate-600 text-xs font-bold">
                CSV parse edildiğinde veriler burada gösterilecek
              </div>
            </div>
            <div className="flex gap-3">
              <motion.button
                whileHover={{ scale: 1.02, boxShadow: "0 0 28px rgba(245,158,11,0.22)" }}
                whileTap={{ scale: 0.97 }}
                className="flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-[#06090F] font-black px-5 py-2.5 rounded-2xl text-sm transition-colors"
              >
                <CheckCircle2 className="w-4 h-4" /> Onayla
              </motion.button>
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={() => setCsvDosya(null)}
                className="flex items-center gap-2 bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 font-black px-5 py-2.5 rounded-2xl text-sm transition-colors"
              >
                <X className="w-4 h-4" /> İptal
              </motion.button>
            </div>
          </div>
        )}
      </div>

      {/* ── e) Filtre ve Arama Çubuğu ── */}
      <div className="bg-[#0C1829]/80 backdrop-blur border border-white/8 rounded-3xl p-5">
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input
              type="text"
              placeholder="Olay ara..."
              value={arama}
              onChange={e => setArama(e.target.value)}
              className="w-full bg-[#071020]/60 border border-white/10 p-3 pl-10 rounded-2xl outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500/50 transition-all text-sm text-white placeholder:text-slate-600"
            />
          </div>
          <div className="flex flex-wrap gap-3">
            <select
              value={kategoriFiltre}
              onChange={e => setKategoriFiltre(e.target.value)}
              className="bg-[#071020]/60 border border-white/10 px-3.5 py-3 rounded-2xl text-sm text-slate-300 outline-none focus:ring-2 focus:ring-amber-500/40 transition-all appearance-none cursor-pointer"
            >
              <option value="">Tüm Kategoriler</option>
              {KATEGORILER.map(k => <option key={k} value={k}>{k}</option>)}
            </select>
            <select
              value={tipFiltre}
              onChange={e => setTipFiltre(e.target.value)}
              className="bg-[#071020]/60 border border-white/10 px-3.5 py-3 rounded-2xl text-sm text-slate-300 outline-none focus:ring-2 focus:ring-amber-500/40 transition-all appearance-none cursor-pointer"
            >
              <option value="">Giriş / Çıkış</option>
              <option value="giris">Giriş</option>
              <option value="cikis">Çıkış</option>
            </select>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
                <input
                  type="date"
                  value={tarihBaslangic}
                  onChange={e => setTarihBaslangic(e.target.value)}
                  className="bg-[#071020]/60 border border-white/10 p-3 pl-9 rounded-2xl text-sm text-slate-300 outline-none focus:ring-2 focus:ring-amber-500/40 transition-all [color-scheme:dark]"
                />
              </div>
              <span className="text-slate-600 text-xs font-bold">—</span>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
                <input
                  type="date"
                  value={tarihBitis}
                  onChange={e => setTarihBitis(e.target.value)}
                  className="bg-[#071020]/60 border border-white/10 p-3 pl-9 rounded-2xl text-sm text-slate-300 outline-none focus:ring-2 focus:ring-amber-500/40 transition-all [color-scheme:dark]"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── b) Nakit Olayları Tablosu ── */}
      <div className="bg-[#0C1829]/80 backdrop-blur border border-white/8 rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h2 className="font-black text-base tracking-tight">Nakit Olayları</h2>
            <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest">{filtrelenmis.length} kayıt listeleniyor</p>
          </div>
          <motion.button
            whileHover={{ scale: 1.02, boxShadow: "0 0 28px rgba(245,158,11,0.22)" }}
            whileTap={{ scale: 0.97 }}
            onClick={openEkle}
            className="flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-[#06090F] font-black px-5 py-2.5 rounded-2xl text-sm transition-colors"
          >
            <PlusCircle className="w-4 h-4" /> Yeni Olay Ekle
          </motion.button>
        </div>

        {filtrelenmis.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px]">
              <thead>
                <tr className="border-b border-white/8">
                  {["Başlık", "Tutar", "Tip", "Kategori", "Tarih", "Durum", "Tekrarlama", "Güven", ""].map(h => (
                    <th key={h} className="text-left text-slate-500 text-[10px] font-black uppercase tracking-widest py-3 px-3">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sayfaVeri.map((o, i) => (
                  <motion.tr
                    key={o.id}
                    initial={{ opacity: 0, x: 16 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.04 }}
                    className="border-b border-white/5 hover:bg-white/3 transition-colors"
                  >
                    <td className="py-3 px-3 text-sm font-bold text-white">{o.baslik}</td>
                    <td className={`py-3 px-3 text-sm font-black ${o.tip === "giris" ? "text-emerald-400" : "text-red-400"}`}>
                      {o.tip === "giris" ? "+" : "-"}{fmt(o.tutar)}
                    </td>
                    <td className="py-3 px-3">
                      <span className={`inline-flex items-center gap-1 text-[10px] font-black px-2.5 py-1 rounded-full border ${o.tip === "giris" ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/20" : "bg-red-500/15 text-red-400 border-red-500/20"}`}>
                        {o.tip === "giris" ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                        {o.tip === "giris" ? "Giriş" : "Çıkış"}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-300 font-bold">{o.kategori}</td>
                    <td className="py-3 px-3 text-xs text-slate-400 font-bold">{o.tarih}</td>
                    <td className="py-3 px-3">
                      <span className={`text-[10px] font-black px-2.5 py-1 rounded-full border ${durumRenk[o.durum] || ""}`}>
                        {o.durum}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-400 font-bold">{o.tekrarlama}</td>
                    <td className="py-3 px-3">
                      <span className={`text-[10px] font-black ${guvenRenk[o.guven] || ""}`}>{o.guven}</span>
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex gap-2">
                        <motion.button whileTap={{ scale: 0.88 }} onClick={() => openDuzenle(o)} className="text-slate-600 hover:text-amber-400 transition-colors">
                          <Pencil className="w-3.5 h-3.5" />
                        </motion.button>
                        <motion.button whileTap={{ scale: 0.88 }} onClick={() => handleSil(o.id)} className="text-slate-600 hover:text-red-400 transition-colors">
                          <Trash2 className="w-3.5 h-3.5" />
                        </motion.button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="bg-[#0C1829]/60 border border-dashed border-white/10 rounded-3xl p-10 text-center">
            <PlusCircle className="w-8 h-8 text-slate-700 mx-auto mb-3" />
            <p className="text-slate-600 text-sm font-bold">Henüz veri girilmedi</p>
            <p className="text-slate-700 text-[10px] mt-1">Yukarıdaki butonu kullanarak nakit olaylarınızı ekleyin</p>
          </div>
        )}

        {/* Sayfalama */}
        {toplamVeriSayfa > 1 && (
          <div className="flex items-center justify-between pt-2 border-t border-white/6">
            <motion.button
              onClick={() => setVeriSayfa((p) => Math.max(1, p - 1))}
              disabled={veriSayfa === 1}
              whileTap={{ scale: 0.93 }}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/5 border border-white/8 text-[11px] font-black text-blue-200/70 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-white/10 transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Önceki
            </motion.button>
            <div className="flex items-center gap-2">
              <span className="text-slate-500 text-[10px] font-bold">{veriSayfa} / {toplamVeriSayfa}</span>
              <div className="flex gap-1">
                {Array.from({ length: toplamVeriSayfa }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    onClick={() => setVeriSayfa(p)}
                    className={`w-7 h-7 rounded-lg text-[11px] font-black transition-colors ${
                      p === veriSayfa
                        ? "bg-amber-500 text-[#06090F]"
                        : "bg-white/5 text-slate-500 hover:bg-white/10"
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
            <motion.button
              onClick={() => setVeriSayfa((p) => Math.min(toplamVeriSayfa, p + 1))}
              disabled={veriSayfa === toplamVeriSayfa}
              whileTap={{ scale: 0.93 }}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/5 border border-white/8 text-[11px] font-black text-blue-200/70 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-white/10 transition-colors"
            >
              Sonraki <ChevronRight className="w-3.5 h-3.5" />
            </motion.button>
          </div>
        )}
      </div>

      {/* ── c) Olay Ekleme / Düzenleme Modal ── */}
      <AnimatePresence>
        {modalAcik && (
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
              onClick={() => setModalAcik(false)}
            />
            <motion.div
              initial={{ scale: 0.93, opacity: 0, y: 24 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.93, opacity: 0, y: 24 }}
              transition={{ type: "spring", stiffness: 360, damping: 30 }}
              className="relative bg-[#0C1829] border border-[#1E3A5F] rounded-3xl p-7 w-full max-w-lg shadow-2xl z-10 max-h-[90vh] overflow-y-auto"
            >
              <button onClick={() => setModalAcik(false)} className="absolute top-5 right-5 text-slate-500 hover:text-white transition-colors">
                <X className="w-5 h-5" />
              </button>

              <div className="space-y-5">
                <div>
                  <h2 className="font-black text-lg tracking-tight">{duzenlenenId ? "Olayı Düzenle" : "Yeni Olay Ekle"}</h2>
                  <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest">Nakit olayı detaylarını girin</p>
                </div>

                <div className="space-y-1.5">
                  <label className="text-slate-500 text-[10px] font-black uppercase tracking-widest">Başlık</label>
                  <input
                    type="text"
                    placeholder="Olay başlığı"
                    value={form.baslik}
                    onChange={e => setForm(s => ({ ...s, baslik: e.target.value }))}
                    className="w-full bg-[#071020]/60 border border-white/10 p-3.5 rounded-2xl outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500/50 transition-all text-sm text-white placeholder:text-slate-600"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-slate-500 text-[10px] font-black uppercase tracking-widest">Tutar (₺)</label>
                    <input
                      type="number"
                      min="0"
                      placeholder="0"
                      value={form.tutar}
                      onChange={e => setForm(s => ({ ...s, tutar: e.target.value }))}
                      className="w-full bg-[#071020]/60 border border-white/10 p-3.5 rounded-2xl outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500/50 transition-all text-sm text-amber-300 placeholder:text-slate-600"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-slate-500 text-[10px] font-black uppercase tracking-widest">Giriş / Çıkış</label>
                    <div className="flex bg-[#071020]/60 border border-white/10 p-1 rounded-2xl gap-1">
                      <button
                        onClick={() => setForm(s => ({ ...s, tip: "giris" }))}
                        className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
                          form.tip === "giris" ? "bg-emerald-500 text-[#0A1628] shadow-md" : "text-slate-500 hover:text-slate-300"
                        }`}
                      >
                        <ArrowUpRight className="w-3.5 h-3.5" /> Giriş
                      </button>
                      <button
                        onClick={() => setForm(s => ({ ...s, tip: "cikis" }))}
                        className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
                          form.tip === "cikis" ? "bg-red-500 text-white shadow-md" : "text-slate-500 hover:text-slate-300"
                        }`}
                      >
                        <ArrowDownRight className="w-3.5 h-3.5" /> Çıkış
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-slate-500 text-[10px] font-black uppercase tracking-widest">Kategori</label>
                    <select
                      value={form.kategori}
                      onChange={e => setForm(s => ({ ...s, kategori: e.target.value }))}
                      className="w-full bg-[#071020]/60 border border-white/10 p-3.5 rounded-2xl outline-none focus:ring-2 focus:ring-amber-500/40 transition-all text-sm text-slate-300 appearance-none cursor-pointer"
                    >
                      {KATEGORILER.map(k => <option key={k} value={k}>{k}</option>)}
                    </select>
                  </div>

                  {duzenlenenId ? (
                    <div className="space-y-1.5">
                      <label className="text-slate-500 text-[10px] font-black uppercase tracking-widest">Tarih</label>
                      <input
                        type="date"
                        value={form.tarih}
                        onChange={e => setForm(s => ({ ...s, tarih: e.target.value }))}
                        className="w-full bg-[#071020]/60 border border-white/10 p-3.5 rounded-2xl outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500/50 transition-all text-sm text-white [color-scheme:dark]"
                      />
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-slate-500 text-[10px] font-black uppercase tracking-widest">Tarih</label>
                        <span className="text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20">Otomatik</span>
                      </div>
                      <div className="w-full bg-[#071020]/60 border border-amber-500/20 p-3.5 rounded-2xl text-sm font-bold text-amber-300">
                        {new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", year: "numeric" }).format(new Date())}
                      </div>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-slate-500 text-[10px] font-black uppercase tracking-widest">Durum</label>
                    <select
                      value={form.durum}
                      onChange={e => setForm(s => ({ ...s, durum: e.target.value }))}
                      className="w-full bg-[#071020]/60 border border-white/10 p-3.5 rounded-2xl outline-none focus:ring-2 focus:ring-amber-500/40 transition-all text-sm text-slate-300 appearance-none cursor-pointer"
                    >
                      {DURUMLAR.map(d => <option key={d} value={d}>{d}</option>)}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-slate-500 text-[10px] font-black uppercase tracking-widest">Tekrarlama</label>
                    <select
                      value={form.tekrarlama}
                      onChange={e => setForm(s => ({ ...s, tekrarlama: e.target.value }))}
                      className="w-full bg-[#071020]/60 border border-white/10 p-3.5 rounded-2xl outline-none focus:ring-2 focus:ring-amber-500/40 transition-all text-sm text-slate-300 appearance-none cursor-pointer"
                    >
                      {TEKRARLAMA.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-slate-500 text-[10px] font-black uppercase tracking-widest">Güven Seviyesi</label>
                    <select
                      value={form.guven}
                      onChange={e => setForm(s => ({ ...s, guven: e.target.value }))}
                      className="w-full bg-[#071020]/60 border border-white/10 p-3.5 rounded-2xl outline-none focus:ring-2 focus:ring-amber-500/40 transition-all text-sm text-slate-300 appearance-none cursor-pointer"
                    >
                      {GUVEN.map(g => <option key={g} value={g}>{g}</option>)}
                    </select>
                  </div>
                </div>

                <div className="flex gap-3 pt-2">
                  <motion.button
                    whileHover={{ scale: 1.02, boxShadow: "0 0 28px rgba(245,158,11,0.22)" }}
                    whileTap={{ scale: 0.97 }}
                    onClick={handleKaydet}
                    disabled={kaydetLoading || !form.baslik || !form.tutar || !form.tarih}
                    className="flex-1 flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed text-[#06090F] font-black py-3 rounded-2xl text-sm transition-colors"
                  >
                    <PlusCircle className="w-4 h-4" /> {kaydetLoading ? "Kaydediliyor..." : duzenlenenId ? "Güncelle" : "Kaydet"}
                  </motion.button>
                  <motion.button
                    whileTap={{ scale: 0.97 }}
                    onClick={() => setModalAcik(false)}
                    className="flex items-center gap-2 bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 font-black px-6 py-3 rounded-2xl text-sm transition-colors"
                  >
                    <X className="w-4 h-4" /> İptal
                  </motion.button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
