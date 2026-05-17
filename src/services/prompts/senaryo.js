export function buildSenaryoPrompt({ senaryoAciklamasi, projeksiyonJson, yeniProjeksiyonJson }) {
  return `Kullanıcı aşağıdaki senaryoyu simüle etmek istiyor.

Senaryo açıklaması: "${senaryoAciklamasi}"

Mevcut nakit projeksiyonu (özet/kanonik JSON):
${projeksiyonJson}

Senaryo uygulandıktan sonraki nakit projeksiyonu (özet/kanonik JSON):
${yeniProjeksiyonJson}

Görev:
- İki projeksiyon arasındaki farkı analiz et (özellikle minimum kasa, riskli günler, kritik tarih aralıkları).
- En kritik 2 bulguyu ve 1 somut aksiyon önerisini ver.

KURALLAR:
- Verilen JSON'daki sayıları yeniden hesaplama; sadece yorumla ve karşılaştır.
- Çıktıyı YALNIZCA şu JSON şemasında ver, başka metin ekleme:
{
  "bulgular": ["...", "..."],
  "oneri": "..."
}`;
}
