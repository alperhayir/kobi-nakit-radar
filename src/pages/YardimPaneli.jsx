import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  HelpCircle, X, LayoutDashboard, Receipt, PieChart,
  PlusCircle, Bot, User,
} from "lucide-react";

const YARDIM_BOLUMLER = [
  {
    id: "ozet",
    icon: LayoutDashboard,
    baslik: "Özet",
    renk: "text-amber-400",
    bg: "bg-amber-500/10 border-amber-500/20",
    aciklama: "İşletmenizin finansal durumunu tek bakışta görün. Gelir, gider, net bakiye ve 30 günlük nakit projeksiyonunuz anlık olarak güncellenir.",
    adimlar: [
      "Toplam Gelir / Gider: Firestore'a kaydedilmiş tüm nakit girişleri ve çıkışlarının toplamı.",
      "Net Bakiye: Gelir eksi gider. Pozitif değer sağlıklı nakit akışını, negatif değer açık pozisyonu gösterir.",
      "Risk Skoru: Gider/Gelir oranı yüzdesi. %60 altı yeşil (sağlıklı), %60–85 arası amber (dikkat), %85 üstü kırmızı (kritik).",
      "30 Günlük Projeksiyon: Mevcut kasa bakiyesi, bekleyen ödemeler ve günlük ortalama satış baz alınarak hesaplanır.",
      "AI İpucu: Verilerinize göre otomatik üretilen nakit akış tespiti. Her yenilemede güncellenir.",
    ],
  },
  {
    id: "islemler",
    icon: Receipt,
    baslik: "İşlemler",
    renk: "text-blue-400",
    bg: "bg-blue-500/10 border-blue-500/20",
    aciklama: "Tüm nakit olaylarınızı kronolojik sırayla listeleyin. Tarih filtresi ile belirli bir dönemin gelir-gider dengesini hızlıca görüntüleyin.",
    adimlar: [
      "Gelir/Gider Dengesi: Ortada sıfır noktasına göre yeşil (gelir fazla) veya kırmızı (gider fazla) çubuk gösterir; SAĞLIKLI / DİKKAT / KRİTİK etiketiyle durumu özetler.",
      "Tarih Filtresi: 'Tüm İşlemler' başlığının sağında başlangıç ve bitiş tarihi seçerek listeyi filtreleyin. ✕ butonuyla filtreyi temizleyin.",
      "Sayfalama: Her sayfada 10 işlem gösterilir. Önceki / Sonraki butonları veya sayfa numaralarıyla gezin.",
      "İşlem Renkleri: Yeşil nokta gelir girişini, kırmızı nokta gider çıkışını gösterir.",
      "Durum Renkleri: Kesin (yeşil), Beklenen (amber), Gecikmiş (kırmızı) renk kodlarıyla işlem durumu belirtilir.",
    ],
  },
  {
    id: "analiz",
    icon: PieChart,
    baslik: "Analiz",
    renk: "text-purple-400",
    bg: "bg-purple-500/10 border-purple-500/20",
    aciklama: "Kategoriye göre derin finansal analiz ve nakit akış grafikleri. Excel (3 sayfalı) veya PDF formatında rapor alın.",
    adimlar: [
      "Sekmeler: 'Gelirler', 'Giderler', 'Tüm İşlemler' sekmelerini seçerek pasta grafiği ve kategori dağılımını filtreleyin.",
      "Pasta Grafik: Her kategorinin toplam içindeki yüzde payını gösterir. Bir dilime tıklayarak o kategoriyi vurgulayabilirsiniz.",
      "Nakit Akışı Grafiği: Aylık gelir/gider/net değişimini alan (AreaChart) veya sütun (BarChart) görünümünde izleyin; sağ üstteki ikon ile geçiş yapın.",
      "Karşılaştırma Grafiği: Kategori bazında gelir ve gideri yan yana sütun grafiğinde karşılaştırın.",
      "Rapor İndir: Sağ üstteki 'İndir' butonu ile Excel (özet, gelir ve gider sekmeleri) ya da PDF (Türkçe destekli klasik rapor) formatında dışa aktarın.",
    ],
  },
  {
    id: "veriGirisi",
    icon: PlusCircle,
    baslik: "Veri Girişi",
    renk: "text-emerald-400",
    bg: "bg-emerald-500/10 border-emerald-500/20",
    aciklama: "İşletme bilgilerini güncelleyin, nakit olayları ekleyip düzenleyin ve CSV dosyasıyla toplu veri yükleyin.",
    adimlar: [
      "İşletme Bilgileri: Şirket adı, mevcut kasa bakiyesi ve günlük ortalama satış rakamını kaydedin; bu veriler projeksiyon hesabında kullanılır.",
      "CSV Yükleme: Dosya sürükle-bırak veya tıkla-seç ile CSV yükleyin. Beklenen sütunlar: başlık, tutar, tip (giriş/çıkış), kategori, tarih (YYYY-AA-GG), durum, tekrarlama.",
      "Yeni Olay Ekle: '+ Yeni İşlem' butonuna tıklayın; başlık, tutar, tip, kategori, tarih, durum (Kesin/Beklenen/Gecikmiş), tekrarlama (Yok/Aylık/Haftalık) ve güven seviyesi alanlarını doldurun.",
      "Düzenle: Tablodaki kalem (✏️) ikonuna tıklayarak mevcut bir işlemi güncelleyin.",
      "Sil: Çöp kutusu (🗑️) ikonuna tıklayarak işlemi kalıcı olarak silin. Bu işlem geri alınamaz.",
      "Filtreler: Arama kutusu, kategori ve tip filtrelerini kullanarak tablo içinde hızlıca arama yapın.",
    ],
  },
  {
    id: "asistan",
    icon: Bot,
    baslik: "AI Asistan",
    renk: "text-rose-400",
    bg: "bg-rose-500/10 border-rose-500/20",
    aciklama: "Ekranın sağ alt köşesindeki turuncu bot ikonuna tıklayarak AI Finans Asistanı'nı açın. Verilerinize dayalı gerçek zamanlı analizler alın.",
    adimlar: [
      "Sohbet Sekmesi: Finansal sorularınızı yazın, asistan mevcut gelir/gider/projeksiyon verilerinizi bağlam olarak kullanarak yanıt üretir.",
      "Senaryo Sekmesi: 'Eğer X kadar ekstra gider çıkarsa ne olur?' gibi varsayımsal durumları analiz ettirin; 30 günlük nakit etkisini görün.",
      "Metin→Olay Sekmesi: 'Bugün tedarikçiye 5000 TL ödedim' gibi doğal dil cümlesini yapılandırılmış işleme dönüştürün ve tek tıkla kaydedin.",
      "Sohbeti Temizle: Sohbet panelinin üst kısmındaki 'Sohbeti Temizle' butonu ile tüm konuşma geçmişini silin.",
      "Bağlam: Asistan her mesajda anlık finansal özetinizi (gelir, gider, net, projeksiyon) otomatik olarak görür, ek bilgi girmenize gerek yoktur.",
    ],
  },
  {
    id: "hesabim",
    icon: User,
    baslik: "Hesabım",
    renk: "text-slate-300",
    bg: "bg-slate-500/10 border-slate-500/20",
    aciklama: "Navbar'daki kullanıcı avatarına tıklayarak profil panelini açın. Ad soyad güncelleme, şifre değiştirme ve çıkış işlemlerini buradan yapın.",
    adimlar: [
      "Ad Soyad: 'Ad Soyad' alanını düzenleyin ve 'Kaydet' butonuna basın; değişiklik Firebase profilinize yansır.",
      "Şifre Değiştir (e-posta hesabı): 'Şifreyi Değiştir' bağlantısına tıklayın, mevcut şifrenizi ve yeni şifrenizi girin.",
      "Şifre Ekle (Google hesabı): Google ile giriş yaptıysanız 'Şifreyi Değiştir' bölümünde istediğiniz şifreyi belirleyerek hesabınıza e-posta/şifre girişi ekleyebilirsiniz.",
      "Şifremi Unuttum: Giriş ekranındaki 'Şifremi unuttum?' bağlantısı e-posta adresinize OTP kodu gönderir; kodu ve yeni şifrenizi girerek sıfırlayın.",
      "Çıkış Yap: Profil panelindeki kırmızı çıkış butonuna tıklayın; oturum kapatılır ve giriş ekranına yönlendirilirsiniz.",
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
