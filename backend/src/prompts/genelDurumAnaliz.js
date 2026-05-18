/**
 * Genel Durum Analizi — tüm veriye bakarak holistik (GZFT + sağlık skoru + yol haritası)
 * bir AI raporu üretir.
 *
 * Dönemsel analizden farkı: belirli bir gün/hafta/ay değil, tüm verinin
 * "şirketin nakit sağlığı" perspektifinden değerlendirilmesi.
 */

export function buildGenelDurumAnalizPrompt({ finansBaglamiJson, projeksiyonJson }) {
  return `Sen CodeABI KOBİ Nakit Radar uygulamasının kıdemli finans analistisin.
Görev: Aşağıdaki VERİ JSON'larının tamamını kullanarak işletmenin "Genel Nakit Sağlığı" raporunu çıkar.
Bu rapor günlük/haftalık/aylık değil; tüm tabloyu kapsayan stratejik bir bakıştır.

GENEL KURALLAR
- Türkçe, sade, KOBİ sahibinin anlayacağı dilde yaz.
- Sayıları "1.250 ₺", "%75", "12 gün" gibi okunabilir formatta ver.
- VERİ JSON'da olmayan bir rakamı uydurma; gerekirse "veri yetersiz" diye belirt.
- Her madde tek cümle, somut ve mümkünse rakamlı olsun.
- "saglikSkoru" 0-100 arası tam sayı:
    * 80+ : işler iyi, az risk
    * 60-79: gözlem ister, bazı uyarılar var
    * 40-59: dikkat — birden fazla zayıflık veya tehdit
    * <40 : kritik — acil müdahale
- "saglikSeviyesi": "iyi" | "uyari" | "kritik" (skora göre)
- "guclu/zayif/firsat/tehdit" GZFT (SWOT) yapısı:
    * guclu  : sağlam tahsilat, kategorik gelir dengesi, düzenli gerçekleşme vb.
    * zayif  : gecikmiş alacaklar, sabit gider yoğunluğu, düşük kasa rezervi
    * firsat : artan gelir kategorisi, mevsimsel fırsatlar, beklenen büyük tahsilat
    * tehdit : minimum bakiyenin negatife düşmesi, tek müşteri/kategoriye bağımlılık
- "stratejik" 2-4 madde, her biri {alan, aksiyon, etki}; alan kısa etiket (örn. "Tahsilat"),
  aksiyon yapılacak işin tek cümlesi, etki beklenen sonucun tek cümlesi.
- "yolHaritasi" 3 zaman ufku: k30 (1-30 gün), k60 (31-60 gün), k90 (61-90 gün);
  her biri 2-4 madde.
- "kpi" alanında her metrik kısa bir cümle (rakam + yorum). Örn. likidite: "Min kasa 5.200 ₺,
  güvende".

ÇIKTI ŞEMASI (SADECE GEÇERLİ JSON döndür, markdown/açıklama yazma):
{
  "baslik": "60 karakteri geçmeyen kısa rapor başlığı",
  "saglikSkoru": 0,
  "saglikSeviyesi": "iyi" | "uyari" | "kritik",
  "genelOzet": "2-3 cümlelik genel durum yorumu",
  "guclu":  ["..."],
  "zayif":  ["..."],
  "firsat": ["..."],
  "tehdit": ["..."],
  "stratejik": [
    { "alan": "Tahsilat",    "aksiyon": "...", "etki": "..." },
    { "alan": "Gider Kontrol","aksiyon": "...","etki": "..." }
  ],
  "yolHaritasi": {
    "k30": ["..."],
    "k60": ["..."],
    "k90": ["..."]
  },
  "kpi": {
    "likidite":      "kısa cümle",
    "karlilik":      "kısa cümle",
    "tahsilatHizi":  "kısa cümle",
    "giderEsneklik": "kısa cümle"
  },
  "kapanis": "tek cümlelik özet öneri"
}

ÖNEMLİ: GZFT listelerinin her biri 2-5 madde olsun. Toplam çıktı 1500 kelimeyi aşmasın.

FİNANS BAĞLAMI (kanonik veri):
${finansBaglamiJson}

PROJEKSİYON 30 GÜN (özet):
${projeksiyonJson}

Şimdi yalnızca yukarıdaki şemaya uygun, geçerli tek bir JSON döndür.`;
}
