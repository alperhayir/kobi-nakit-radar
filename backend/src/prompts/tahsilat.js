export function buildTahsilatPrompt({ musteri, tutarStr, gecikmeGun, ton }) {
  return `Gecikmiş alacak bilgisi:
- Müşteri: ${musteri}
- Tutar: ${tutarStr}
- Gecikme: ${gecikmeGun} gün
- Ton: ${ton} (profesyonel / samimi / kesin — belirtilen tonda yaz)

Kısa bir tahsilat hatırlatma mesajı yaz: en fazla 3 cümle, Türkçe, nazik ama net.
Sadece mesaj metnini ver; başlık, JSON veya alıntı işareti kullanma.`;
}
