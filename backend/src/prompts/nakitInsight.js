/**
 * Nakit Insight — tek cümlelik, vurucu, eyleme dönük kısa uyarı / öneri.
 *
 * Artık prompt'a zengin finans bağlamı da girdiğinden AI spesifik
 * ve aksiyona yönelik mesajlar üretebilir.
 */

export function buildNakitInsightPrompt({
  totalGelirStr,
  totalGiderStr,
  netBakiyeStr,
  riskScore,
  olaySayisi,
  son10Json,
  // ── Yeni zengin bağlam alanları ──
  gecikmisAlacakSayisi = 0,
  gecikmisAlacakTutar = "0 ₺",
  bugunVadesiGelenSayisi = 0,
  bugunVadesiGelenTutar = "0 ₺",
  yarinVadesiGelenSayisi = 0,
  yarinVadesiGelenTutar = "0 ₺",
  projeksiyonMinKasa = null,
  projeksiyonMinKasaTarih = null,
  enYogunGiderKategorisi = null,
  enYogunGiderYuzde = null,
  mevcutKasa = "0 ₺",
  beklenenGelirToplam = "0 ₺",
  beklenenGiderToplam = "0 ₺",
  gunSaati = "gunduz",
  sonGosterilenMesaj = "",
}) {
  const saatBaglam =
    gunSaati === "sabah"
      ? "Kullanıcı güne yeni başlıyor; bugün dikkat etmesi gereken şeyi söyle."
      : gunSaati === "aksam"
      ? "Gün sonu; bugünkü durumu özetle veya yarına hazırlık önerisi ver."
      : "Gündüz vakti; o an en kritik olan aksiyonu söyle.";

  const tekrarKurali = sonGosterilenMesaj
    ? `\n8) ÖNEMLİ: Önceki mesajın "${sonGosterilenMesaj.slice(0, 80)}" idi. FARKLI bir açıdan, farklı bir bulguya odaklan. Tekrarlama.`
    : "";

  return `Sen bir KOBİ finans danışmanısın. Kullanıcının nakit akış verilerini analiz et ve
SADECE Türkçe, kısa, eyleme dönük TEK bir cümle öneri/uyarı üret.

BAĞLAM & VERİ:
- Toplam Gelir: ${totalGelirStr}
- Toplam Gider: ${totalGiderStr}
- Net Bakiye: ${netBakiyeStr}
- Mevcut Kasa: ${mevcutKasa}
- Risk Skoru (gider/gelir %): ${riskScore}
- Toplam Olay Adedi: ${olaySayisi}
- Gecikmiş Alacak: ${gecikmisAlacakSayisi} adet, toplam ${gecikmisAlacakTutar}
- Bugün Vadesi Gelen: ${bugunVadesiGelenSayisi} adet, toplam ${bugunVadesiGelenTutar}
- Yarın Vadesi Gelen: ${yarinVadesiGelenSayisi} adet, toplam ${yarinVadesiGelenTutar}
- Beklenen Gelir (önümüzdeki dönem): ${beklenenGelirToplam}
- Beklenen Gider (önümüzdeki dönem): ${beklenenGiderToplam}
- Projeksiyon Min Kasa: ${projeksiyonMinKasa != null ? projeksiyonMinKasa : "veri yok"} (tarih: ${projeksiyonMinKasaTarih || "yok"})
- En Yoğun Gider Kategorisi: ${enYogunGiderKategorisi || "belirsiz"} (pay: ${enYogunGiderYuzde != null ? `%${enYogunGiderYuzde}` : "bilinmiyor"})
- Son 10 Olay:
${son10Json}

GÜN SAATİ: ${gunSaati}
${saatBaglam}

KURALLAR:
1) Yukarıdaki verilerden EN KRİTİK olan TEK bir bulgu seç. Öncelik sırası:
   a) Gecikmiş alacak varsa → tahsilat uyarısı
   b) Bugün/yarın büyük vade varsa → ödeme hatırlatması
   c) Projeksiyon min kasa negatifse → nakit açığı uyarısı
   d) Tek kategoride %50+ yoğunlaşma → dağılım uyarısı
   e) Net bakiye negatifse → genel nakit uyarısı
   f) Her şey iyiyse → olumlu kısa tebrik + küçük öneri
2) "mesaj" en fazla 240 karakter, akıcı bir Türkçe cümle. SOMUT rakam içersin.
3) "baslik" en fazla 50 karakter; mesajın 2-3 kelimelik özeti.
4) "seviye" SADECE şu üç değerden biri:
   - "iyi"    : risk skoru < 60, net bakiye pozitif, gecikmiş alacak yok
   - "uyari"  : risk skoru 60-85 arası VEYA gecikmiş alacak var VEYA kategori dengesizliği
   - "kritik" : risk skoru > 85 VEYA net bakiye negatif VEYA projeksiyon min kasa negatif
5) Genel klişe cümle YAZMA. "Dikkatli olun" gibi boş ifadeler yerine "Tedarikçi kategorisinde 
   45.000 ₺ birikim var; 3 gün içinde vadesi dolacak" gibi spesifik yaz.
6) Sayısal değerleri (₺, %, adet, gün) metnin içinde doğal şekilde kullan.
7) Çıktıyı YALNIZCA aşağıdaki JSON formatında ver. Başka metin/markdown EKLEME.${tekrarKurali}

ÇIKTI ŞEMASI (JSON):
{
  "baslik": "kısa başlık (en fazla 50 karakter)",
  "mesaj": "tek cümle, Türkçe, somut öneri/uyarı",
  "seviye": "iyi" | "uyari" | "kritik"
}`;
}
