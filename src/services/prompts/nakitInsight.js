export function buildNakitInsightPrompt({
  totalGelirStr,
  totalGiderStr,
  netBakiyeStr,
  riskScore,
  olaySayisi,
  son10Json,
}) {
  return `Sen bir KOBİ finans danışmanısın. Aşağıdaki nakit akış verilerini analiz et ve
işletmeye SADECE Türkçe, kısa, eyleme dönük TEK bir öneri/uyarı üret.

VERİ:
- Toplam Gelir: ${totalGelirStr}
- Toplam Gider: ${totalGiderStr}
- Net Bakiye: ${netBakiyeStr}
- Risk Skoru (gider/gelir %): ${riskScore}
- Toplam Olay Adedi: ${olaySayisi}
- Son 10 Olay (JSON):
${son10Json}

KURALLAR:
1) En kritik tek bir bulguyu belirle (yoğun gider kategorisi, gecikmiş alacak,
   düzensiz akış, riskli ay vs.). Genel klişeden kaçın.
2) "mesaj" en fazla 240 karakter, akıcı bir Türkçe cümle.
3) "seviye" SADECE şu üç değerden biri olabilir:
   - "iyi"    : risk skoru < 60 ve net bakiye pozitifse
   - "uyari"  : risk skoru 60-85 arası veya kategori dengesi sorunlu
   - "kritik" : risk skoru > 85 veya net bakiye negatifse
4) Sayısal değerleri (TRY, %) gerektikçe metnin içinde geç.
5) Çıktıyı YALNIZCA aşağıdaki JSON formatında ver. Başka bir metin, açıklama,
   markdown kod bloğu veya yorum EKLEME.

ÇIKTI ŞEMASI (JSON):
{
  "baslik": "kısa başlık (en fazla 40 karakter)",
  "mesaj": "tek cümle, Türkçe, somut öneri",
  "seviye": "iyi" | "uyari" | "kritik"
}`;
}
