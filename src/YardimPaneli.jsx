import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  HelpCircle, X, Home, FileText, BarChart, BookOpen,
} from "lucide-react";

const YARDIM_BOLUMLER = [
  {
    id: "ozet",
    icon: Home,
    baslik: "Özet",
    renk: "text-amber-400",
    bg: "bg-amber-500/10 border-amber-500/20",
    aciklama: "Ana kontrol paneliniz. Toplam gelir, gider, net bakiye ve risk skorunuzu anlık olarak takip edebilirsiniz.",
    adimlar: [
      "Toplam Gelir: Sisteme girilen tüm nakit girişlerinin toplamı.",
      "Toplam Gider: Sisteme girilen tüm nakit çıkışlarının toplamı.",
      "Net Bakiye: Gelir eksi gider farkı. Pozitif değer sağlıklı nakit akışını gösterir.",
      "Risk Skoru: Gider/Gelir oranı. %60 altı yeşil, %85 üstü kritik seviyeyi ifade eder.",
      "AI Analizi: Verilerinize göre otomatik üretilen nakit akış tespitleri.",
    ],
  },
  {
    id: "islemler",
    icon: FileText,
    baslik: "İşlemler",
    renk: "text-blue-400",
    bg: "bg-blue-500/10 border-blue-500/20",
    aciklama: "Tüm nakit olaylarınızın liste görünümü. Gelir-gider dengesi çubuğu ile finansal durumunuzu hızlı değerlendirin.",
    adimlar: [
      "Gelir/Gider Dengesi: Ortada sıfır noktasına göre yeşil (gelir) ve kırmızı (gider) taraflı çubuk gösterir.",
      "İşlem Listesi: Tarihe göre sıralı tüm nakit olayları görüntülenir.",
      "Sayfalama: 10 işlem görünür, daha fazlası için önceki/sonraki butonlarını kullanın.",
    ],
  },
  {
    id: "analiz",
    icon: BarChart,
    baslik: "Analiz",
    renk: "text-purple-400",
    bg: "bg-purple-500/10 border-purple-500/20",
    aciklama: "Kategoriye göre derin finansal analiz ve nakit akış grafikleri. Excel ve PDF export imkânı sunar.",
    adimlar: [
      "Gelirler / Giderler / Tüm İşlemler: Sekme seçerek pasta grafik ve kategori dağılımını filtreleyin.",
      "Nakit Akışı: Alan (AreaChart) veya Sütun (BarChart) görünümü arasında geçiş yapın.",
      "Karşılaştırma: Kategori bazlı gelir-gider yan yana bar grafiği.",
      "İndir butonu: Excel (3 sayfalı) veya PDF (klasik, Türkçe destekli) formatında rapor alın.",
    ],
  },
  {
    id: "veriGirisi",
    icon: BookOpen,
    baslik: "Veri Girişi",
    renk: "text-emerald-400",
    bg: "bg-emerald-500/10 border-emerald-500/20",
    aciklama: "İşletme bilgilerinizi güncelleyin, nakit olayları ekleyip düzenleyin ve CSV ile toplu veri yükleyin.",
    adimlar: [
      "İşletme Bilgileri: Şirket adı, mevcut kasa bakiyesi ve günlük ortalama satışı kaydedin.",
      "CSV Yükleme: Hazırladığınız CSV dosyasını sürükleyip bırakın veya tıklayarak seçin.",
      "Yeni Olay Ekle: Başlık, tutar, giriş/çıkış tipi, kategori, tarih ve tekrarlama bilgisi girin.",
      "Filtreler: Kategori, tip veya tarih aralığına göre kayıtları süzün.",
      "Düzenle / Sil: Tablodaki kalem ve çöp kutusu ikonlarıyla işlemleri yönetin.",
    ],
  },
];

export default function YardimPaneli({ onClose }) {
  const [aktif, setAktif] = useState(YARDIM_BOLUMLER[0].id);
  const bolum = YARDIM_BOLUMLER.find((b) => b.id === aktif);

  return (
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
        onClick={onClose}
      />
      <motion.div
        initial={{ scale: 0.93, opacity: 0, y: 24 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.93, opacity: 0, y: 24 }}
        transition={{ type: "spring", stiffness: 360, damping: 30 }}
        className="relative bg-[#0C1829] border border-[#1E3A5F] rounded-3xl w-full max-w-2xl shadow-2xl z-10 max-h-[88vh] flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-7 pt-6 pb-4 border-b border-white/8">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-2xl bg-amber-500/10 border border-amber-500/20">
              <HelpCircle className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h2 className="font-black text-base tracking-tight">Kullanım Kılavuzu</h2>
              <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest">
                CodeABI Finans Platformu
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-500 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-1 overflow-hidden">
          {/* Sol menü */}
          <div className="w-44 shrink-0 border-r border-white/8 p-3 space-y-1">
            {YARDIM_BOLUMLER.map((b) => {
              const Icon = b.icon;
              const isAktif = aktif === b.id;
              return (
                <button
                  key={b.id}
                  onClick={() => setAktif(b.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-2xl text-[11px] font-black uppercase tracking-widest transition-all text-left ${
                    isAktif
                      ? "bg-amber-500/10 border border-amber-500/20 text-amber-400"
                      : "text-slate-500 hover:text-slate-300 hover:bg-white/5"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  {b.baslik}
                </button>
              );
            })}
          </div>

          {/* Sağ içerik */}
          <AnimatePresence mode="wait">
            <motion.div
              key={aktif}
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.18 }}
              className="flex-1 overflow-y-auto p-6 space-y-5"
            >
              {bolum && (
                <>
                  <div className={`flex items-center gap-3 p-4 rounded-2xl border ${bolum.bg}`}>
                    <bolum.icon className={`w-6 h-6 shrink-0 ${bolum.renk}`} />
                    <p className="text-slate-300 text-sm leading-relaxed">{bolum.aciklama}</p>
                  </div>

                  <div className="space-y-2">
                    <p className="text-slate-500 text-[10px] font-black uppercase tracking-widest">
                      Nasıl Kullanılır
                    </p>
                    {bolum.adimlar.map((adim, i) => (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.06 }}
                        className="flex gap-3 bg-white/3 border border-white/6 rounded-2xl p-3.5"
                      >
                        <span
                          className={`shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black ${bolum.bg} ${bolum.renk} border`}
                        >
                          {i + 1}
                        </span>
                        <p className="text-slate-300 text-xs leading-relaxed">{adim}</p>
                      </motion.div>
                    ))}
                  </div>
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Footer */}
        <div className="px-7 py-4 border-t border-white/8">
          <p className="text-slate-600 text-[10px] font-bold text-center">
            Sorunuz mu var?{" "}
            <span className="text-amber-400/60">destek@codeabi.com</span> adresine ulaşabilirsiniz.
          </p>
        </div>
      </motion.div>
    </motion.div>
  );
}
