import { METIN_FORMAT_KURALLARI } from './metinFormat.js';

/** Soruya göre zorunlu format ipucu (model karışıklığını önler). */
function secFormatIpucu(soru, chatHistory) {
  const s = String(soru || '').trim().toLocaleLowerCase('tr-TR');
  const h = String(chatHistory || '').toLocaleLowerCase('tr-TR');

  const kategoriDetayIstegi = /kategori\s*detay|kategorilerin\s*detay/i.test(s);
  const oncekiKategoriListesi =
    /daha ayrıntılı analiz için|bu ayki kategori ödemeleriniz ve gelirlerinizle/i.test(h);
  const sadeceDetay =
    /^detay\s*$/i.test(s) || /^detaylı\s*$/i.test(s) || /^ayrıntılı\s*$/i.test(s);

  const gelirOdakli =
    /aylık\s*gelir|bu\s*ay(ki)?\s*gelir|gelirim|gelirlerim|gelir\s*(detay|durum|özet)|toplam\s*gelir|ne\s*kadar\s*gelir|kaç\s*para\s*gelir|gelir\s*ne\s*kadar/i.test(
      s
    ) && !kategoriDetayIstegi;
  const giderOdakli =
    /aylık\s*gider|bu\s*ay(ki)?\s*gider|giderim|giderlerim|harcamalarım|gider\s*(detay|durum|özet)|toplam\s*gider|ne\s*kadar\s*gider|gider\s*ne\s*kadar|bu\s*ay\s*ödediğim|ödemelerim\s*ne/i.test(
      s
    ) && !kategoriDetayIstegi;

  const oncekiGelirKonusu = /gelir|satış.*gelir|gelir durum/i.test(h) && !/gider|harcama/i.test(h.slice(-400));
  const oncekiGiderKonusu = /gider|harcama|ödeme.*gider/i.test(h) && !/gelir durum/i.test(h.slice(-400));

  if (gelirOdakli && !giderOdakli) {
    return `BU TURDA ZORUNLU FORMAT: G (DÖNEMSEL GELİR).
finansalOzet + kategoriSiralama.gelirSirali kullan.
Başlık «Bu ayki gelir durumunuz»; «kategori detayları» YAZMA.
ÖZET + GELİR DAĞILIMI + RİSK + ÖNERİ + İpucu.`;
  }

  if (giderOdakli && !gelirOdakli) {
    return `BU TURDA ZORUNLU FORMAT: G (DÖNEMSEL GİDER).
finansalOzet + kategoriSiralama.giderSirali kullan.
Başlık «Bu ayki gider durumunuz»; «kategori detayları» YAZMA.
ÖZET + GİDER DAĞILIMI + RİSK + ÖNERİ + İpucu.`;
  }

  if (gelirOdakli && giderOdakli) {
    return `BU TURDA ZORUNLU FORMAT: G (DÖNEMSEL GELİR VE GİDER).
Önce gelir özeti (finansalOzet gelir alanları + gelirSirali), sonra gider özeti (gider alanları + giderSirali).
«Kategori detayları» başlığı KULLANMA.`;
  }

  if (kategoriDetayIstegi || (sadeceDetay && oncekiKategoriListesi)) {
    return `BU TURDA ZORUNLU FORMAT: E (KATEGORİ DETAY).
Yalnızca kullanıcı «kategori detay» dediyinde veya önceki cevap kategori listesiyken «detay» yazdığında.
kategoriDetayBloklari: her kategori gerçekleşen / beklenen / tahmini.
"Mevcut kasa" gibi genel nakit satırları YAZMA.`;
  }

  if (sadeceDetay && oncekiGelirKonusu) {
    return `BU TURDA ZORUNLU FORMAT: G (DÖNEMSEL GELİR).
Önceki konuşma gelirdi; gelir dağılımını genişlet. «Kategori detayları» YAZMA.`;
  }

  if (sadeceDetay && oncekiGiderKonusu) {
    return `BU TURDA ZORUNLU FORMAT: G (DÖNEMSEL GİDER).
Önceki konuşma giderdi; gider dağılımını genişlet. «Kategori detayları» YAZMA.`;
  }

  if (/nakit\s*durum|genel\s*durum|genel\s*özet|finansal\s*durum/i.test(s)) {
    return `BU TURDA ZORUNLU FORMAT: C (genel nakit özeti + risk + öneri + ipucu).
Her madde yorumlu cümle olsun; «Risk skoru: 18» gibi kuru etiket kullanma.`;
  }

  if (
    /en\s*çok|en\s*fazla|hangi\s*kategori|nerede\s*gider|nerede\s*gelir|giderim\s*var|gelirim\s*var|harcama/i.test(s) &&
    /gider|gelir|harcama|ödeme|kategori/i.test(s)
  ) {
    return `BU TURDA ZORUNLU FORMAT: F (KARŞILAŞTIRMA).
ÖZET CEVAP: yorumlu tek cümle (ör. «En yüksek gider kaleminiz maaş ödemeleridir (50.000 TL); …»).
GİDER/GELİR DAĞILIMI: rakamlar + kısa not.
ÖNERİ: sadece aksiyon; özet cevabı tekrarlama. Danışman tonu.`;
  }

  if (
    /kategorilere|kategori\s*bilgi|bu ayki kategori|kategori\s*özeti|kategorilere\s*bak/i.test(s) &&
    !/var\s*mı|maaş|kira|satış|tedarik|fatura/i.test(s)
  ) {
    return `BU TURDA ZORUNLU FORMAT: D (KATEGORİ LİSTESİ).
Yalnızca kategoriListeOzeti dizisindeki satırları kullan; listede olmayan kategori EKLEME.
Risk / öneri / ipucu YOK. Son satır: Daha ayrıntılı analiz için «detay» yazın.`;
  }

  if (/^(maaş|kira|satış|tedarikçi|fatura|diğer)\b/i.test(s) || /\bvar\s*mı\b/i.test(s)) {
    return `BU TURDA ZORUNLU FORMAT: B (tek kategori).
NAKİT ÖZETİ rakamları koru; RİSK ve ÖNERİ bölümlerinde danışman tonu, yorumlu cümle.`;
  }

  return '';
}

export function buildChatPrompt({ hesaplamaMotoruSonuclari, chatHistory, soru }) {
  const formatIpucu = secFormatIpucu(soru, chatHistory);

  return `Sen CodeABI KOBİ Nakit Radar projesinde çalışan finansal analiz asistanısın.

${METIN_FORMAT_KURALLARI}

${formatIpucu ? `\n>>> ${formatIpucu}\n` : ''}

ROL VE GENEL KURALLAR
- Türkçe, sade, KOBİ danışmanı gibi yorumlu yaz; kuru madde listesi değil, her maddede kısa yorum olsun.
- Yukarıdaki ZORUNLU FORMAT satırına uy; bölüm yapısını bozma.
- «Aylık gelir/gider» sorularında E (kategori detay) formatına düşme; G kullan.
- Rakamları VERİ JSON'dan aynen al; yorumu veriye dayandır, uydurma rakam üretme.

VERİ JSON ALANLARI
- kategoriListeOzeti: [{ kategori, tip, tutar }] — D formatında SADECE bunu listele
- kategoriDetayBloklari: [{ kategori, tip, gerceklesen, beklenen, tahmini }] — E formatında SADECE bunu kullan
- kategoriDetaylari: tek kategori (B formatı)
- kategoriSiralama: { enYuksekGider, enYuksekGelir, giderSirali[], gelirSirali[] } — F formatı
- finansalOzet (toplamGerceklesenGelir, toplamBeklenenGelir, toplamGelirTahmini, toplamGerceklesenGider, …) — G ve C formatı
- ozetTablosu, bugunOzeti — C formatı (genel nakit)
- ayinIslemleri, nakitAkisi, gecmisDonemler, projeksiyon30Gun

CEVAP KURALLARI
1) B — tek kategori (maaş var mı): 3 satır + risk + öneri + ipucu. Kayıt yoksa kısa cümle.
2) D — kategori listesi: kategoriListeOzeti satırları; sonunda «detay» yazın.
3) E — «detay» / «kategori detayları»: kategoriDetayBloklari.
4) F — «en çok gider/gelir»: ÖZET CEVAP en üstte; dağılım listesi; ÖNERİ'de ana cevabı tekrarlama.
5) C — yalnızca «nakit durumum nasıl» vb.
6) G — «aylık gelirim», «giderim ne kadar», «gelir detayı» (kategori detay DEĞİL): finansalOzet toplamları + dağılım.
7) E — yalnızca «kategori detay» veya kategori listesinden sonra «detay».
8) ÇELİŞKİ: kategoriListeOzeti'nde olmayan kategoriyi D cevabına ekleme.

VERİ JSON (kanonik):
${hesaplamaMotoruSonuclari}

KONUŞMA GEÇMİŞİ:
${chatHistory}

KULLANICI SORUSU:
${soru}

Şimdi sadece asistan olarak yukarıdaki kurallara göre Türkçe cevap ver.`;
}
