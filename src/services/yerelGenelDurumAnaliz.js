/**
 * Gemini olmadığında / hata anında genel durum analizini lokal motorla üretir.
 * Aynı şemayı döndürür.
 */

const fmtTRY = (n) =>
  new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 0 }).format(Number(n) || 0);

function pickKategoriAdlar(list, n = 3) {
  return (list || []).slice(0, n).map((k) => k.kategori).filter(Boolean);
}

function seviyeFromSkor(skor) {
  if (skor >= 75) return "iyi";
  if (skor >= 50) return "uyari";
  return "kritik";
}

export function hesaplaYerelGenelDurum({ olaylar = [], finansBaglami, projeksiyon }) {
  const f = finansBaglami?.finansalOzet || {};
  const kat = finansBaglami?.kategoriOzeti || {};
  const akis = finansBaglami?.nakitAkisi || {};
  const onceki = finansBaglami?.gecmisDonemler?.oncekiAy || {};
  const oz = projeksiyon?.ozet || {};

  const riskSkoru = Number(f.riskSkoru) || 0;
  const minB = Number(oz.minBakiye);
  const gercGelir = Number(f.toplamGerceklesenGelir) || 0;
  const gercGider = Number(f.toplamGerceklesenGider) || 0;
  const netNakit = Number(f.netNakit) || 0;
  const netTahmin = Number(f.netNakitTahmini) || 0;
  const bekGelir = Number(f.toplamBeklenenGelir) || 0;
  const bekGider = Number(f.toplamBeklenenGider) || 0;

  // Sağlık skoru (100'den başlayıp ceza/bonus uygula)
  let saglik = 100;
  if (Number.isFinite(minB) && minB < 0) saglik -= 35;
  else if (Number.isFinite(minB) && minB < gercGider * 0.1) saglik -= 15;
  if (netNakit < 0) saglik -= 20;
  if (netTahmin < 0) saglik -= 10;
  if (riskSkoru >= 85) saglik -= 20;
  else if (riskSkoru >= 60) saglik -= 10;
  if (bekGelir > gercGelir * 0.3) saglik -= 5;
  if (akis.gecikmisAlacakAdedi > 0) saglik -= Math.min(10, akis.gecikmisAlacakAdedi * 2);
  if (gercGelir > 0 && netNakit > 0) saglik += 5;
  saglik = Math.max(0, Math.min(100, Math.round(saglik)));
  const seviye = seviyeFromSkor(saglik);

  // GZFT
  const guclu = [];
  const zayif = [];
  const firsat = [];
  const tehdit = [];

  if (netNakit > 0) guclu.push(`Ay net pozitif: ${fmtTRY(netNakit)}.`);
  if (gercGelir > 0) guclu.push(`Gerçekleşen gelir ${fmtTRY(gercGelir)} ile aktif tahsilat var.`);
  if (Array.isArray(kat.gelirKategorileri) && kat.gelirKategorileri.length >= 3) {
    guclu.push(`Gelir ${kat.gelirKategorileri.length} kategoriye dağılmış (yoğunlaşma riski düşük).`);
  }
  if (Number.isFinite(minB) && minB >= 0) {
    guclu.push(`30 günlük projeksiyonda min kasa ${fmtTRY(minB)} (negatife düşmüyor).`);
  }
  if (guclu.length === 0) guclu.push("Henüz öne çıkan güçlü yön tespit edilmedi.");

  if (gercGider > gercGelir) zayif.push(`Gerçekleşen gider geliri ${fmtTRY(gercGider - gercGelir)} aşıyor.`);
  if (riskSkoru >= 60) zayif.push(`Risk skoru yüksek (%${riskSkoru}).`);
  if (akis.gecikmisAlacakAdedi > 0) {
    zayif.push(`${akis.gecikmisAlacakAdedi} adet gecikmiş alacak tahsilat akışını zayıflatıyor.`);
  }
  const topGider = (kat.giderKategorileri || [])[0];
  if (topGider && gercGider > 0 && topGider.tutar / gercGider > 0.5) {
    zayif.push(`Giderlerin %${Math.round((topGider.tutar / gercGider) * 100)}'i tek kategoride: ${topGider.kategori}.`);
  }
  if (zayif.length === 0) zayif.push("Belirgin bir zayıflık görünmüyor.");

  if (bekGelir > 0) firsat.push(`${fmtTRY(bekGelir)} beklenen gelir tahsilata çevrilebilir.`);
  if (onceki && onceki.ay && gercGelir > (onceki.toplamGerceklesenGelir || 0)) {
    firsat.push(`Gelir geçen aya göre ${fmtTRY(gercGelir - (onceki.toplamGerceklesenGelir || 0))} arttı.`);
  }
  const enHizliBuyuyenKat = (kat.gelirKategorileri || [])[0];
  if (enHizliBuyuyenKat) {
    firsat.push(`En güçlü gelir kategorisi "${enHizliBuyuyenKat.kategori}" odaklı kampanya yapılabilir.`);
  }
  if (firsat.length === 0) firsat.push("Kayıtlı veriden somut fırsat çıkarılamadı.");

  if (Number.isFinite(minB) && minB < 0) tehdit.push(`Projeksiyon min kasa ${fmtTRY(minB)}; nakit açığı riski var.`);
  if (bekGider > gercGelir + bekGelir) tehdit.push("Beklenen giderler toplam tahmini geliri aşıyor.");
  if (riskSkoru >= 85) tehdit.push("Risk skoru kritik bölgede; planlı çıkışlar yeniden takvimlenmeli.");
  const topGiderKategori = (kat.giderKategorileri || [])[0];
  if (topGiderKategori && gercGider > 0 && topGiderKategori.tutar / gercGider > 0.6) {
    tehdit.push(`Tek kategoriye (${topGiderKategori.kategori}) aşırı bağımlılık var.`);
  }
  if (tehdit.length === 0) tehdit.push("Net bir tehdit belirlenmedi.");

  // Stratejik öneriler
  const stratejik = [];
  if (akis.gecikmisAlacakAdedi > 0) {
    stratejik.push({
      alan: "Tahsilat",
      aksiyon: "Gecikmiş alacaklara öncelik vererek 7 gün içinde tek tek arama yapın.",
      etki: "Kasa girişi hızlanır, risk skoru düşer.",
    });
  }
  if (bekGider > gercGelir * 0.4) {
    stratejik.push({
      alan: "Gider Kontrol",
      aksiyon: "En büyük 3 beklenen çıkışı vade pazarlığı için listeleyin.",
      etki: "Likidite üzerindeki baskı 30 gün içinde azalır.",
    });
  }
  if (topGider && gercGider > 0 && topGider.tutar / gercGider > 0.5) {
    stratejik.push({
      alan: "Kategori Dengesi",
      aksiyon: `"${topGider.kategori}" kategorisinde alternatif tedarikçi/teklif değerlendirin.`,
      etki: "Sabit gider yükü azalır.",
    });
  }
  if (Number.isFinite(minB) && minB < gercGider * 0.15) {
    stratejik.push({
      alan: "Nakit Rezervi",
      aksiyon: "Aylık brüt giderin %15'i tutarında rezerv hedefi belirleyin.",
      etki: "Olası gecikmelerde tampon oluşur.",
    });
  }
  if (stratejik.length === 0) {
    stratejik.push({
      alan: "Süreklilik",
      aksiyon: "Mevcut tahsilat ve gider ritmini gözlemlemeye devam edin.",
      etki: "Sapmalar erken yakalanır.",
    });
  }

  // Yol haritası
  const k30 = [];
  const k60 = [];
  const k90 = [];

  if (akis.gecikmisAlacakAdedi > 0) k30.push("Gecikmiş alacakların %50'sini tahsil etmek için arama planı kur.");
  if (bekGelir > 0) k30.push(`${fmtTRY(bekGelir)} beklenen gelirin yarısını kesinleştir.`);
  k30.push("Haftalık nakit toplantısı / kontrol noktası ekle.");

  k60.push("Sabit giderlerin en büyük 3 kalemi için vade veya iskonto pazarlığı tamamla.");
  if (topGider) k60.push(`"${topGider.kategori}" kategorisinde alternatif teklif al.`);
  k60.push("Gelir kategorilerinden en güçlü olanını büyütmek için mini kampanya planı çıkar.");

  k90.push("Aylık brüt giderin %15'i kadar nakit rezerv hedefine ulaşmayı planla.");
  k90.push("Yeni müşteri/segment ekleyerek gelir yoğunlaşma riskini azalt.");
  k90.push("3 aylık karşılaştırmalı rapor çıkar; sapma alanlarına yatırım yap.");

  // KPI cümleleri
  const kpi = {
    likidite: Number.isFinite(minB)
      ? `30 günlük min kasa ${fmtTRY(minB)} (${oz.minBakiyeTarih || "tarih yok"}).`
      : "Projeksiyon verisi yetersiz.",
    karlilik:
      gercGelir > 0
        ? `Gerçekleşen net: ${fmtTRY(netNakit)} (gelir ${fmtTRY(gercGelir)}, gider ${fmtTRY(gercGider)}).`
        : "Henüz gerçekleşen gelir kaydı yok.",
    tahsilatHizi:
      akis.gecikmisAlacakAdedi > 0
        ? `${akis.gecikmisAlacakAdedi} gecikmiş alacak tahsilatı yavaşlatıyor.`
        : "Belirgin gecikmiş alacak yok.",
    giderEsneklik:
      topGider && gercGider > 0
        ? `En yüksek gider %${Math.round((topGider.tutar / gercGider) * 100)} pay ile "${topGider.kategori}".`
        : "Gider dağılımı dengeli görünüyor.",
  };

  const baslik = `Genel Nakit Sağlığı · ${finansBaglami?.seciliAy || ""}`.trim();
  const kapanis =
    saglik >= 75
      ? "Tablo iyi; mevcut disiplini koruyarak rezerv hedefine odaklan."
      : saglik >= 50
      ? "Birkaç uyarı var; tahsilat ve gider kontrolüne öncelik ver."
      : "Acil müdahale gerekli; tahsilatı hızlandır ve büyük çıkışları yeniden takvimle.";

  return {
    baslik,
    saglikSkoru: saglik,
    saglikSeviyesi: seviye,
    genelOzet:
      netNakit >= 0
        ? `İşletme şu ana kadar ${fmtTRY(netNakit)} net pozitif sonuç üretti; ${onceki?.ay ? `geçen aya göre ${fmtTRY((gercGelir || 0) - (onceki.toplamGerceklesenGelir || 0))} gelir farkı var.` : ""}`.trim()
        : `İşletme bu dönemde ${fmtTRY(Math.abs(netNakit))} açık verdi; tahsilat ve gider kontrolü ön planda.`,
    guclu,
    zayif,
    firsat,
    tehdit,
    stratejik,
    yolHaritasi: { k30, k60, k90 },
    kpi,
    kapanis,
  };
}
