/**
 * Gemini olmadan veya hata durumunda temel sohbet cevapları (0 API).
 */
export function cevapYerelSohbet(soru, projeksiyon, bugunOzeti = null) {
  const s = String(soru || "").toLocaleLowerCase("tr-TR");
  const { ozet } = projeksiyon || {};
  if (!ozet) {
    return "Nakit verileri henüz yüklenmedi. Birkaç saniye sonra tekrar deneyin.";
  }

  const fmt = (n) =>
    new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 0 }).format(n || 0);

  if (/maaş|maas|ödeyebilir|odeyebilir/.test(s)) {
    const yeterli = ozet.minBakiye >= 0 && ozet.sonBakiye > 0;
    if (yeterli) {
      return `Projeksiyona göre önümüzdeki 30 günde minimum kasa ${fmt(ozet.minBakiye)} (${ozet.minBakiyeTarih}). Mevcut trendle maaş ödemeleri için nakit yeterli görünüyor; yine de ${ozet.minBakiyeTarih} öncesi kritik ödemeleri kontrol edin.`;
    }
    return `Dikkat: ${ozet.minBakiyeTarih} tarihinde kasa ${fmt(ozet.minBakiye)} seviyesine inebilir. Maaş ödemesi öncesi geciken alacakları (${fmt(ozet.toplamGecikmisAlacak)}) hızlandırmanız veya bazı giderleri ertelemeniz önerilir.`;
  }

  if (/riskli|hafta|en kötü|en kotu/.test(s)) {
    if (ozet.riskAraliklari?.length) {
      const a = ozet.riskAraliklari[0];
      return `En riskli dönem ${a.baslangic} – ${a.bitis} arası; minimum kasa ${fmt(a.minBakiye)}. Bu haftalarda tahsilatı hızlandırın veya tedarikçi ödemelerini yeniden planlayın.`;
    }
    return `Önümüzdeki 30 günde belirgin risk aralığı yok; minimum kasa ${fmt(ozet.minBakiye)} (${ozet.minBakiyeTarih}).`;
  }

  if (/nakit|durum|kasa|özet|ozet/.test(s)) {
    const bugunSatir =
      bugunOzeti != null
        ? `• Bugünkü gelir: ${fmt(bugunOzeti.bugunkuGerceklesenGelir)}\n`
        : "";
    return (
      `Güncel nakit durumunuz:\n\n` +
      `NAKİT ÖZETİ\n` +
      `• 30 gün sonu kasa: ${fmt(ozet.sonBakiye)}\n` +
      `• En düşük kasa: ${fmt(ozet.minBakiye)} (${ozet.minBakiyeTarih})\n` +
      bugunSatir +
      `• Geciken alacak: ${fmt(ozet.toplamGecikmisAlacak)}\n\n` +
      `İpucu: "En riskli hafta hangisi?"`
    );
  }

  return `Nakit motoru özeti: minimum kasa ${fmt(ozet.minBakiye)} (${ozet.minBakiyeTarih}), 30 gün sonu ${fmt(ozet.sonBakiye)}. Daha detaylı yorum için Gemini bağlantısını kontrol edin veya yenile butonuna basın.`;
}
