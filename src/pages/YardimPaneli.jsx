import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  HelpCircle, X, LayoutDashboard, Receipt, PieChart,
  PlusCircle, Bot, User, Home,
  MessageCircle, TrendingUp, Wand2, Sparkles,
} from "lucide-react";

/* ── Yardım Bölümleri ─────────────────────────────────────────────── */
const YARDIM_BOLUMLER = [
  {
    id: "anasayfa",
    icon: Home,
    baslik: "Ana Sayfa",
    renk: "text-amber-400",
    bg: "bg-amber-500/10 border-amber-500/20",
    aciklama:
      "Platformun karşılama ekranıdır. İşletmenizin bugünkü finansal nabzını, son işlemlerinizi ve AI destekli dönemsel analizleri tek bir sayfada takip edin.",
    adimlar: [
      "Hoş Geldin Bandı: Üst bölümde tarih, selamlama mesajı ve işletme adınız görünür. İşletme adını 'Veri Girişi' sayfasından ayarlayabilirsiniz.",
      "Bugünün Özeti: Bugünkü gelir, gider ve net nakit kartları; yalnızca o güne ait işlemleri anlık olarak gösterir. Üstte gün içi toplam işlem sayısı yer alır.",
      "Son İşlemler: En güncel 5 işleminiz kronolojik sırayla listelenir. 'Tümünü Gör' bağlantısıyla İşlemler sayfasına geçebilirsiniz.",
      "AI Dönemsel Analiz: Günlük, Haftalık veya Aylık dönem seçin; ardından 'AI ile Analiz' butonuna basın. Seçilen döneme ait gelir/gider özeti, risk skoru, bulgular ve öneriler üretilir.",
      "Onboarding Uyarısı: Henüz işletme bilgisi veya işlem girilmemişse, başlangıç rehberi sizi 'Veri Girişi' sayfasına yönlendirerek kurulumu tamamlamanıza yardımcı olur.",
    ],
  },
  {
    id: "ozet",
    icon: LayoutDashboard,
    baslik: "Özet",
    renk: "text-sky-400",
    bg: "bg-sky-500/10 border-sky-500/20",
    aciklama:
      "Tüm zamanların finansal tablosunu derin KPI kartları, AI içgörüsü ve genel nakit durum analizi ile tek ekranda görüntüleyin.",
    adimlar: [
      "KPI Kartları: Toplam Gelir, Toplam Gider, Net Bakiye ve Risk Skoru — Firestore'a kaydedilmiş tüm işlemlerin kümülatif toplamını gösterir.",
      "Net Bakiye: Gelir eksi gider. Pozitif değer sağlıklı nakit akışını, negatif değer açık pozisyonu gösterir.",
      "Risk Skoru: Gider/Gelir oranı yüzdesi. %60 altı yeşil (sağlıklı), %60–85 arası amber (dikkat), %85 üstü kırmızı (kritik) olarak renklendirilir.",
      "AI İpucu: Verilerinize göre otomatik üretilen nakit akış tespiti; Gemini AI aktifse gerçek zamanlı analiz, değilse akıllı yerel motor devreye girer.",
      "Genel Durum Analizi: 30 günlük nakit projeksiyonu, ödeme takvimi ve kategori bazlı harcama trendleri bu bölümde özetlenir.",
    ],
  },
  {
    id: "islemler",
    icon: Receipt,
    baslik: "İşlemler",
    renk: "text-blue-400",
    bg: "bg-blue-500/10 border-blue-500/20",
    aciklama:
      "Tüm nakit olaylarınızı kronolojik sırayla listeleyin. Tarih filtresi ile belirli bir dönemin gelir-gider dengesini hızlıca görüntüleyin.",
    adimlar: [
      "Gelir/Gider Dengesi: Sayfanın üstündeki yatay bar, döneme ait gelir fazlası (yeşil) veya gider fazlasını (kırmızı) görselleştirir; SAĞLIKLI / DİKKAT / KRİTİK etiketiyle durumu özetler.",
      "Tarih Filtresi: 'Tüm İşlemler' başlığının sağındaki tarih alanlarından başlangıç ve bitiş tarihi seçin. ✕ butonuyla filtreyi temizleyin.",
      "Sayfalama: Her sayfada 10 işlem görüntülenir. Alt kısımdaki Önceki / Sonraki butonları veya sayfa numaraları ile gezinin.",
      "İşlem Renkleri: Yeşil nokta gelir girişini, kırmızı nokta gider çıkışını belirtir.",
      "Durum Etiketleri: Kesin (yeşil), Beklenen (amber), Gecikmiş (kırmızı) renk kodlarıyla her işlemin tahsilat durumu gösterilir.",
    ],
  },
  {
    id: "analiz",
    icon: PieChart,
    baslik: "Analiz",
    renk: "text-purple-400",
    bg: "bg-purple-500/10 border-purple-500/20",
    aciklama:
      "Kategoriye göre derin finansal analiz, nakit akışı grafikleri ve Excel/PDF formatında detaylı raporlar. 'Para nereye gidiyor?' sorusunu görsel olarak cevaplayın.",
    adimlar: [
      "Sekme Filtresi: 'Gelirler', 'Giderler', 'Tüm İşlemler' sekmelerinden birini seçerek pasta grafiği ve kategori listesini filtreleyin.",
      "Pasta Grafik: Her kategorinin toplam içindeki yüzde payını gösterir. Bir dilime tıklayarak ilgili kategoriyi vurgulayabilirsiniz.",
      "Nakit Akışı Grafiği: Aylık gelir/gider/net değişimini alan (AreaChart) veya sütun (BarChart) görünümünde izleyin; sağ üstteki simge ile görünüm değiştirin.",
      "Karşılaştırma Grafiği: Kategori bazında gelir ve gideri yan yana sütun grafiğinde karşılaştırarak dengesizlikleri hızla tespit edin.",
      "Rapor İndir: 'İndir' butonuyla Excel (özet + gelir + gider sekmeleri) ya da PDF (Türkçe destekli; tüm işlemler + kategori tablosu) olarak dışa aktarın.",
    ],
  },
  {
    id: "veriGirisi",
    icon: PlusCircle,
    baslik: "Veri Girişi",
    renk: "text-emerald-400",
    bg: "bg-emerald-500/10 border-emerald-500/20",
    aciklama:
      "İşletme bilgilerinizi güncelleyin, nakit olayı ekleyip düzenleyin, CSV veya Excel dosyasıyla toplu veri yükleyin.",
    adimlar: [
      "İşletme Bilgileri: Şirket adı, mevcut kasa bakiyesi ve günlük ortalama satış rakamını kaydedin; bu değerler 30 günlük projeksiyon hesabında kullanılır.",
      "CSV / Excel Yükleme: Dosyayı sürükle-bırak veya tıkla-seç ile yükleyin. Beklenen sütunlar: başlık, tutar, tip (giriş / çıkış), kategori, tarih (YYYY-AA-GG), durum, tekrarlama.",
      "Yeni İşlem Ekle: '+ Yeni İşlem' butonuna tıklayın; başlık, tutar, tip, kategori, tarih, durum (Kesin / Beklenen / Gecikmiş), tekrarlama (Yok / Aylık / Haftalık) ve güven seviyesi alanlarını doldurun.",
      "Düzenle: Tablodaki kalem (✏️) ikonuna tıklayarak mevcut bir işlemi güncelleyin ve 'Kaydet' butonuyla değişiklikleri uygulayın.",
      "Sil: Çöp kutusu (🗑️) ikonuna tıklayarak işlemi kalıcı olarak silin. Bu işlem geri alınamaz.",
      "Filtreler: Arama kutusu, kategori ve tip filtrelerini kullanarak işlem tablosunda hızlıca arama yapın.",
    ],
  },
  {
    id: "asistan",
    icon: Bot,
    baslik: "AI Asistan",
    renk: "text-rose-400",
    bg: "bg-rose-500/10 border-rose-500/20",
    aciklama:
      "Ekranın sağ alt köşesindeki turuncu ✦ butonuna tıklayarak açılan AI Finans Asistanı, işletmenizin gerçek verileriyle beslenen 3 güçlü araç sunar: gerçek zamanlı sohbet, varsayımsal senaryo analizi ve doğal dil ile işlem kaydı.",
    sekmeler: [
      {
        id: "sohbet",
        icon: MessageCircle,
        baslik: "Sohbet",
        renk: "text-rose-400",
        bg: "bg-rose-500/10 border-rose-500/20",
        aciklama:
          "İşletmenizin canlı verilerine sahip gerçek zamanlı bir finans danışmanıyla sohbet edin.",
        detaylar: [
          "Asistan her mesajda anlık gelir, gider, net bakiye, risk skoru ve 30 günlük projeksiyon verilerinizi otomatik olarak görür; ek bilgi girmenize gerek yoktur.",
          "Finansal sorular sorun: 'Bu ay en fazla harcadığım kategori hangisi?', 'Nakit açığımı kapatmak için ne yapmalıyım?', 'Önümüzdeki ay riskli miyim?' gibi sorular yöneltin.",
          "Gemini AI aktifse bulut tabanlı derin analiz; değilse akıllı yerel motor devreye girerek verilerinize dayalı otomatik yanıt üretir.",
          "Sohbet geçmişi Firebase'de kullanıcıya özel saklanır; önceki konuşmalara aylık arşivden erişilebilir.",
          "Sohbeti Temizle: Panel üstündeki butona tıklayarak mevcut konuşmayı sıfırlayın ve temiz bir sayfa açın.",
        ],
      },
      {
        id: "senaryo",
        icon: TrendingUp,
        baslik: "Senaryo",
        renk: "text-amber-400",
        bg: "bg-amber-500/10 border-amber-500/20",
        aciklama:
          "\"Eğer X olursa ne olur?\" sorularını gerçek verilerinizle analiz edin.",
        detaylar: [
          "Varsayımsal durumlar oluşturun: 'Bu ay 30.000 TL ekstra gider çıkarsa', 'Bekleyen tahsilatların tamamı 15 gün gecikirse' gibi senaryolar yazın.",
          "Asistan seçilen döneme ait işlemlerinizi baz alarak 30 günlük nakit akışı üzerindeki etkiyi hesaplar ve riskli noktaları vurgular.",
          "Olası krizleri önceden görmenizi, acil nakit tampon miktarını planlamanızı ve önleyici aksiyonlar almanızı kolaylaştırır.",
          "Birden fazla senaryo karşılaştırabilir, en kötü / en iyi durum projeksiyonlarını yan yana değerlendirebilirsiniz.",
        ],
      },
      {
        id: "nl",
        icon: Wand2,
        baslik: "Metin → Olay",
        renk: "text-purple-400",
        bg: "bg-purple-500/10 border-purple-500/20",
        aciklama:
          "Doğal dilde yazdığınız cümleleri yapılandırılmış işlem kayıtlarına dönüştürün.",
        detaylar: [
          "Günlük konuşma dilinde yazın: 'Bugün tedarikçiye 8.500 TL ödedim', 'Geçen hafta müşteriden 15.000 TL tahsilat yaptım', '3 ay boyunca aylık 2.000 TL kira çıkışı var' gibi cümleler yeterlidir.",
          "Asistan metni otomatik olarak başlık, tutar, tip (giriş/çıkış), kategori, tarih ve tekrarlama bilgilerine ayrıştırır.",
          "Oluşturulan işlemi önizleyin; doğruysa tek tıkla Firestore'a kaydedin. İstediğiniz alanı kaydetmeden önce düzenleyebilirsiniz.",
          "Toplu girişler için de kullanabilirsiniz: birden fazla işlemi tek mesajda yazın, asistan her birini ayrı kart olarak listeler.",
        ],
      },
    ],
    adimlar: [
      "Paneli açmak için ekranın sağ alt köşesindeki turuncu ✦ butonuna tıklayın.",
      "Panel mini modda açılır; sağ üstteki ok simgesiyle tam ekrana alabilirsiniz.",
      "Üç sekme arasında geçiş yaparak farklı araçlara erişin: Sohbet, Senaryo ve Metin→Olay.",
    ],
  },
  {
    id: "hesabim",
    icon: User,
    baslik: "Hesabım",
    renk: "text-slate-300",
    bg: "bg-slate-500/10 border-slate-500/20",
    aciklama:
      "Navbar'daki kullanıcı avatarına tıklayarak profil panelini açın. Ad soyad güncelleme, şifre değiştirme ve çıkış işlemlerini buradan yapın.",
    adimlar: [
      "Ad Soyad: 'Ad Soyad' alanını düzenleyin ve 'Kaydet' butonuna basın; değişiklik Firebase profilinize anında yansır.",
      "Şifre Değiştir (e-posta hesabı): 'Şifreyi Değiştir' bölümüne tıklayın, mevcut ve yeni şifrenizi girin.",
      "Şifre Ekle (Google hesabı): Google ile giriş yaptıysanız 'Şifreyi Değiştir' bölümünde istediğiniz şifreyi belirleyerek hesabınıza e-posta/şifre girişi ekleyebilirsiniz.",
      "Şifremi Unuttum: Giriş ekranındaki 'Şifremi unuttum?' bağlantısı e-posta adresinize OTP kodu gönderir; kodu ve yeni şifrenizi girerek sıfırlayın.",
      "Çıkış Yap: Profil panelindeki kırmızı çıkış butonuna tıklayın; oturum kapatılır ve giriş ekranına yönlendirilirsiniz.",
    ],
  },
];

/* ── Bileşen ──────────────────────────────────────────────────────── */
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
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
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
                CodeABI · Finans Platformu
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-500 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-1 overflow-hidden">
          {/* Sol Menü */}
          <div className="w-44 shrink-0 border-r border-white/8 p-3 space-y-1 overflow-y-auto">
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

          {/* Sağ İçerik */}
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
                  {/* Açıklama Bandı */}
                  <div className={`flex items-start gap-3 p-4 rounded-2xl border ${bolum.bg}`}>
                    <bolum.icon className={`w-5 h-5 shrink-0 mt-0.5 ${bolum.renk}`} />
                    <p className="text-slate-300 text-sm leading-relaxed">{bolum.aciklama}</p>
                  </div>

                  {/* AI Asistan — Özel Sekme Kartları */}
                  {bolum.id === "asistan" && bolum.sekmeler && (
                    <div className="space-y-3">
                      <p className="text-slate-500 text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5">
                        <Sparkles className="w-3 h-3 text-amber-400" />
                        3 Güçlü Araç
                      </p>
                      {bolum.sekmeler.map((sekme, si) => {
                        const SekmeIcon = sekme.icon;
                        return (
                          <motion.div
                            key={sekme.id}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: si * 0.09 }}
                            className={`border rounded-2xl p-4 space-y-3 ${sekme.bg}`}
                          >
                            <div className="flex items-center gap-2.5">
                              <div className="p-1.5 rounded-xl bg-white/5 border border-white/10">
                                <SekmeIcon className={`w-4 h-4 ${sekme.renk}`} />
                              </div>
                              <div>
                                <p className={`text-xs font-black uppercase tracking-widest ${sekme.renk}`}>
                                  {sekme.baslik}
                                </p>
                                <p className="text-slate-400 text-[11px] leading-snug mt-0.5">
                                  {sekme.aciklama}
                                </p>
                              </div>
                            </div>
                            <ul className="space-y-1.5 pl-1">
                              {sekme.detaylar.map((detay, di) => (
                                <li key={di} className="flex gap-2 text-[11px] text-slate-300 leading-relaxed">
                                  <span className={`mt-1.5 w-1 h-1 rounded-full shrink-0 ${sekme.renk.replace("text-", "bg-")}`} />
                                  <span>{detay}</span>
                                </li>
                              ))}
                            </ul>
                          </motion.div>
                        );
                      })}
                    </div>
                  )}

                  {/* Adımlar */}
                  {bolum.adimlar.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-slate-500 text-[10px] font-black uppercase tracking-widest">
                        {bolum.id === "asistan" ? "Nasıl Açılır" : "Nasıl Kullanılır"}
                      </p>
                      {bolum.adimlar.map((adim, i) => (
                        <motion.div
                          key={i}
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: i * 0.06 }}
                          className="flex gap-3 bg-white/3 border border-white/6 rounded-2xl p-3.5"
                        >
                          <span className={`shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black ${bolum.bg} ${bolum.renk} border`}>
                            {i + 1}
                          </span>
                          <p className="text-slate-300 text-xs leading-relaxed">{adim}</p>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Footer */}
        <div className="px-7 py-4 border-t border-white/8">
          <p className="text-slate-600 text-[10px] font-bold text-center">
            Sorunuz mu var?{" "}
            <span className="text-amber-400/60">codeabii2026@gmail.com</span>{" "}
            adresine ulaşabilirsiniz.
          </p>
        </div>
      </motion.div>
    </motion.div>
  );
}
