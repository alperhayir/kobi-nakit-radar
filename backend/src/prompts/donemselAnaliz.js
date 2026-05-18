/**
 * Dönemsel (günlük / haftalık / aylık) AI analiz prompt'u.
 * Çıktı SADECE JSON formatında olacak.
 */

const DONEM_AYAR = {
  gunluk: {
    label: "Günlük Analiz",
    odak: [
      "Seçili güne ait gerçekleşen ve beklenen tüm hareketleri ele al.",
      "O günkü net etkiyi (giriş - çıkış) ve kasaya etkisini değerlendir.",
      "Ertesi gün için ihtiyatla yapılması gerekenleri vurgula.",
    ],
  },
  haftalik: {
    label: "Haftalık Analiz",
    odak: [
      "Son 7 günün (ya da seçili haftanın) toplam giriş ve çıkışını topla.",
      "Hangi gün(ler)de yoğunluk olduğunu, projeksiyondaki kritik günleri belirt.",
      "Hafta sonu / başı dağılımı, beklenen ödemelerin etkisi.",
    ],
  },
  aylik: {
    label: "Aylık Analiz",
    odak: [
      "Seçili ayın toplam gerçekleşen ve beklenen rakamlarını ayrı ele al.",
      "Geçen ayla farkı kısaca yorumla (varsa).",
      "En yüksek 2-3 gider kategorisini ve gelir yoğunluğunu açıkça yaz.",
      "Aydaki riskli işlem veya gecikmiş alacakları öne çıkar.",
    ],
  },
};

export function buildDonemselAnalizPrompt({ donem = "aylik", finansBaglamiJson, projeksiyonJson }) {
  const ayar = DONEM_AYAR[donem] || DONEM_AYAR.aylik;

  return `Sen CodeABI KOBİ Nakit Radar uygulamasının finans analistisin.
Görev: Aşağıdaki VERİ JSON'larından yola çıkarak "${ayar.label}" üret.

ANALİZ ODAKLARI
${ayar.odak.map((s) => `- ${s}`).join("\n")}

GENEL KURALLAR
- Türkçe, sade, KOBİ sahibinin anlayacağı dilde yaz. Gereksiz teknik terim yok.
- VERİ JSON'daki rakamları aynen kullan; kendi başına hesaplama yapma, tutar/tarih uydurma.
- VERİ JSON'da olmayan bir alan için tahmin etme; gerekiyorsa "veri yok" diyebilirsin.
- "bulgular" ve "oneriler" her madde tek cümle ve mümkünse somut rakam içersin.
- "sistemAnalizi" sadece VERİ JSON'da yer alan değerleri kullansın.
- Tüm sayıları "1.250 ₺" veya "%75" gibi okunabilir formatta yaz.
- "seviye" sadece şu üç değerden biri:
  - "iyi"    : nakit dengesi olumlu, net pozitif, risk skoru < 60
  - "uyari"  : risk skoru 60-85 arası veya kategori dengesizliği var
  - "kritik" : risk skoru > 85 veya net nakit negatif veya gecikmiş alacak yüksek

ÇIKTI ŞEMASI (SADECE GEÇERLİ JSON — başka metin, markdown veya açıklama YAZMA):
{
  "baslik": "kısa başlık (en fazla 60 karakter)",
  "seviye": "iyi" | "uyari" | "kritik",
  "ozet": "1-2 cümlelik genel durum",
  "bulgular": ["madde 1", "madde 2", "..."],
  "oneriler": ["öneri 1", "öneri 2", "..."],
  "sistemAnalizi": {
    "donem": "${ayar.label}",
    "toplamGelir": "ör. 12.500 ₺",
    "toplamGider": "ör. 8.400 ₺",
    "netNakit": "ör. 4.100 ₺",
    "riskSkoru": 0,
    "riskSeviyesi": "düşük" | "orta" | "yüksek",
    "kritikKategoriler": ["en yüksek 1-3 kategori adı"]
  },
  "sonrakiSoru": "kullanıcıya kısa öneri sorusu"
}

ÖNEMLİ: "bulgular" 3-6 madde, "oneriler" 2-4 madde olsun; her madde kısa.

FİNANS BAĞLAMI (kanonik veri):
${finansBaglamiJson}

PROJEKSİYON 30 GÜN (özet):
${projeksiyonJson}

Şimdi yalnızca yukarıdaki şemaya uygun, geçerli tek bir JSON döndür.`;
}
