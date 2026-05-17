import { hesaplaProjeksiyon } from "./nakitTahmin";

/**
 * Gemini çağırmadan, nakit motorundan anlık ipucu üretir (0 API isteği).
 */
export function hesaplaYerelIpucu({
  olaylar = [],
  mevcutKasa = 0,
  gunlukSatis = 0,
  riskScore = 0,
}) {
  const proj = hesaplaProjeksiyon(olaylar, mevcutKasa, gunlukSatis);
  const { ozet } = proj;

  if (ozet.riskAraliklari?.length > 0) {
    const a = ozet.riskAraliklari[0];
    const fmt = (n) => new Intl.NumberFormat("tr-TR").format(n);
    return {
      baslik: "Nakit Risk Uyarısı",
      text: `${a.baslangic} – ${a.bitis} arasında nakit sıkışması riski var (min ${fmt(a.minBakiye)} ₺). Geciken alacakları hızlandırın veya kritik ödemeleri yeniden planlayın.`,
      seviye: "kritik",
      kaynak: "motor",
    };
  }

  if (ozet.toplamGecikmisAlacak > 0) {
    const fmt = (n) =>
      new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 0 }).format(n);
    return {
      baslik: "Geciken Alacak",
      text: `Toplam ${fmt(ozet.toplamGecikmisAlacak)} geciken alacak nakit akışınızı zayıflatıyor. Tahsilat takibini önceliklendirin.`,
      seviye: "uyari",
      kaynak: "motor",
    };
  }

  if (riskScore >= 85 || ozet.minBakiye < 0) {
    return {
      baslik: "Yüksek Risk",
      text: `Gider/gelir oranı %${riskScore}. ${ozet.minBakiyeTarih} tarihinde kasa en düşük seviyeye inebilir.`,
      seviye: "kritik",
      kaynak: "motor",
    };
  }

  if (riskScore >= 60) {
    return {
      baslik: "Dikkat",
      text: `Gider/gelir oranı %${riskScore}. Önümüzdeki 30 günde minimum kasa ${new Intl.NumberFormat("tr-TR").format(ozet.minBakiye)} ₺ seviyesinde.`,
      seviye: "uyari",
      kaynak: "motor",
    };
  }

  return {
    baslik: "Nakit Durumu",
    text: `Önümüzdeki 30 günde minimum kasa ${new Intl.NumberFormat("tr-TR").format(ozet.minBakiye)} ₺. Nakit akışınız genel olarak dengeli görünüyor.`,
    seviye: "iyi",
    kaynak: "motor",
  };
}
