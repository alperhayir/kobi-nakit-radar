const KATEGORILER = ["Kira", "Maaş", "Tedarikçi", "Satış", "Fatura", "Diğer"];
const DURUMLAR    = ["Kesin", "Beklenen", "Gecikmiş"];
const TEKRARLAMA  = ["Yok", "Aylık", "Haftalık"];
const GUVEN       = ["Yüksek", "Orta", "Düşük"];

export function buildDogalDilOlayPrompt({ metin, referansTarihi }) {
  return `Kullanıcı işletmesi için doğal dilde bir nakit hareketi veya gelecek ödeme/tahsilat tarif ediyor.
Görevin: metni TEK bir nakit olayına dönüştür ve YALNIZCA aşağıdaki JSON şemasında cevap ver.

REFERANS TARİHİ (bugün varsayımı): ${referansTarihi}
Kullanıcı tarih söylemediyse makul bir tarih ata: gelecek ödemeler için yakın gelecek, gecikmiş alacak için geçmişe yakın veya bugün.

ŞEMA (tüm alanlar zorunlu):
{
  "baslik": "kısa açıklayıcı başlık",
  "tutar": <pozitif sayı, TRY, sadece rakam>,
  "tip": "giris" | "cikis",
  "kategori": ${JSON.stringify(KATEGORILER)} değerlerinden biri,
  "tarih": "YYYY-MM-DD",
  "durum": ${JSON.stringify(DURUMLAR)} değerlerinden biri,
  "tekrarlama": ${JSON.stringify(TEKRARLAMA)} değerlerinden biri,
  "guven": ${JSON.stringify(GUVEN)} değerlerinden biri,
  "eminlik": <0 ile 1 arası model güveni>,
  "not": "tek cümle — çıkarımı özetle"
}

KURALLAR:
- Türkçe metni oku; belirsizlik varsa makul varsayımla doldur ve düşük eminlik ver.
- "gelir, tahsilat, müşteri ödedi" → tip "giris"; "gider, fatura, kira, maaş, ödeme" → tip "cikis".
- Çıktıda markdown, kod bloğu veya JSON dışı metin OLMAMALI — saf JSON objesi.
- tutar her zaman pozitif olsun; yön "tip" ile belirtilsin.

KULLANICI METNİ:
"""${metin.replace(/"""/g, '"')}"""`;
}
