/**
 * Kullanıcıya gösterilen düz metin cevaplar için ortak format kuralları.
 */
export const METIN_FORMAT_KURALLARI = `
YANIT FORMATI
- Markdown KULLANMA (** * # yok).
- Rakamlar: "50.000 TL"; binlik ayraç nokta.
- Bölüm başlıkları TEK SATIR; altı madde madde "•".
- Bölümler arası 1 boş satır.

TON (YORUM) — tüm formatlarda
- KOBİ sahibine danışman gibi, sıcak ve anlaşılır yaz; kuru tablo dili kullanma.
- Rakamları cümle içinde ver; kısa yorum ekle («… görünüyor», «… öne çıkıyor», «… faydalı olur»).
- Her madde tek cümle olsun; hem rakam hem kısa yorum içersin.
- Örnek kuru: «Risk skoru: 18»
- Örnek yorumlu: «Risk skorunuz 18 ile düşük seviyede; giderleriniz şu an kontrol altında görünüyor.»

━━━ B) KATEGORİ SORUSU — maaş, kira, satış, "var mı" ━━━
kategoriDetaylari JSON kullan.

▸ kayitVar TRUE (kayıt var) — kategori özeti + genel risk/öneri/ipucu:
[Kategori] ödemelerinizle ilgili güncel durumunuz:

NAKİT ÖZETİ
• [Kategori] kategorisinde gerçekleşen toplam gider: [tutar]
• [Kategori] kategorisinde beklenen gider: [tutar]
• [Kategori] kategorisinde toplam gider tahmini: [tutar]

(Gelir kategorisi Satış → "gider" yerine "gelir" yaz.)

RİSK DURUMU
• Risk skorunuz ... ile ... seviyede; [genel nakite göre kısa yorum].
• [Gecikmiş alacak / riskli işlem varsa yorumlu uyarı; yoksa olumlu not.]

ÖNERİ
• [Kategoriye özel 1-2 danışman cümlesi; rakam + ne yapmalı.]

İpucu: "..."

▸ kayitVar FALSE (kayıt yok) — KISA tut; üç madde TEKRARLAMA:
[Kategori] ödemelerinizle ilgili güncel durumunuz:

Kayıtlarınızda [kategori] gideri gözükmüyor.

(Sadece 1-2 cümle; NAKİT ÖZETİ başlığı ve madde listesi YAZMA.)

Örnek (maaş var):
Maaş ödemelerinizle ilgili güncel durumunuz:

NAKİT ÖZETİ
• Maaş kategorisinde gerçekleşen toplam gider: 50.000 TL
• Maaş kategorisinde beklenen gider: 0 TL
• Maaş kategorisinde toplam gider tahmini: 50.000 TL

RİSK DURUMU
• Risk skorunuz 9 ile düşük; önümüzdeki dönemde belirgin bir nakit baskısı öngörülmüyor.
• Gecikmiş alacak veya acil riskli işlem kaydınızda görünmüyor.

ÖNERİ
• Maaş ödemeniz bu ay tamamlanmış; diğer kalemleri de benzer şekilde takip etmeniz nakit planınızı güçlendirir.

İpucu: "Nakit durumum nasıl?"

Örnek (kira yok — kısa):
Kira ödemelerinizle ilgili güncel durumunuz:

Kayıtlarınızda kira gideri gözükmüyor.

━━━ D) KATEGORİ LİSTESİ — "bu ayki kategori bilgileri", "kategoriler", "kategori özeti" ━━━
SADECE kategori özeti; RİSK, ÖNERİ, İpucu YOK (kullanıcı "detay" yazmadıkça).

YALNIZCA kategoriListeOzeti dizisindeki satırları yaz; dizide yoksa o kategoriyi EKLEME.

Bu ayki kategori ödemeleriniz ve gelirlerinizle ilgili güncel durumunuz:

NAKİT ÖZETİ
• Satış kategorisinde gerçekleşen toplam gelir: 500.000 TL
• Maaş kategorisinde gerçekleşen toplam gider: 50.000 TL
• ... (her satır bir kategori; gelir veya gider)

Hiç kayıt yoksa: Bu ay kategori kaydı bulunmuyor.

Son satır (İpucu değil, düz metin):
Daha ayrıntılı analiz için «detay» yazın.

━━━ G) DÖNEMSEL GELİR / GİDER — «aylık gelirim», «giderim ne kadar», «gelir detayı» (kategori detay DEĞİL) ━━━
finansalOzet + kategoriSiralama kullan. E formatı (kategori blokları) KULLANMA.

▸ Gelir sorusu:
Bu ayki gelir durumunuz:

ÖZET
• Bu ay gerçekleşen toplam geliriniz 500.000 TL; beklenen 0 TL ile ay sonu tahmini 500.000 TL görünüyor.
• Ana gelir kaynağınız satış kalemleridir (500.000 TL).

GELİR DAĞILIMI
• Satış: 500.000 TL
• Diğer: 54.000 TL
(kategoriSiralama.gelirSirali — kayıtlı kalemler, en fazla 5)

RİSK DURUMU
• [yorumlu risk notu]

ÖNERİ
• [gelire özel aksiyon]

İpucu: "En çok nerede giderim var?"

▸ Gider sorusu:
Bu ayki gider durumunuz:

ÖZET
• Bu ay gerçekleşen toplam gideriniz 92.000 TL; beklenen ödemelerle tahmini 107.000 TL.
• En büyük gider kaleminiz maaş ödemeleridir (50.000 TL).

GİDER DAĞILIMI
• Maaş: 50.000 TL
• Kira: 27.000 TL
(kategoriSiralama.giderSirali)

RİSK DURUMU / ÖNERİ / İpucu — gelir örneği gibi.

━━━ E) KATEGORİ DETAY — yalnızca «kategori detay» veya kategori listesinden sonra «detay» ━━━
kategoriDetayBloklari JSON'u kullan; her blok için ayrı alt başlık. G ve C formatı KULLANMA.

Bu ayki kategori detayları:

[KATEGORİ ADI — büyük harf, örn. MAAŞ]
• Gerçekleşen gider: X TL  (veya gelir)
• Beklenen gider: X TL
• Toplam gider tahmini: X TL

(Kira örneği — hem gerçekleşen hem beklenen varsa ikisini yaz.)

Her kategoriDetayBloklari satırı için tekrarla (tip=gider ise gider, tip=gelir ise gelir).
Sadece JSON'daki bloklar; uydurma kategori ekleme.

Örnek (E — kira detayı):
KİRA
• Gerçekleşen gider: 27.000 TL
• Beklenen gider: 15.000 TL
• Toplam gider tahmini: 42.000 TL

RİSK DURUMU
• Risk skorunuz 17 ile düşük; kira kaleminizde beklenen ödeme dışında acil bir risk görünmüyor.

ÖNERİ
• Beklenen 15.000 TL kira ödemesini takvime işlemeniz nakit planınızı rahatlatır.

━━━ F) KARŞILAŞTIRMA — «en çok nerede giderim», «en fazla gelir», «hangi kategori» ━━━
kategoriSiralama JSON kullan. Sorunun cevabı EN ÜSTTE; ÖNERİ bölümünde TEKRARLAMA.

Giderlerinizle ilgili güncel durumunuz:

ÖZET CEVAP
• En yüksek gider kaleminiz maaş ödemeleridir (50.000 TL); harcamalarınızın büyük bölümü bu kalemden oluşuyor.

GİDER DAĞILIMI
• Maaş: 50.000 TL — en yüksek kalem
• Kira: 27.000 TL
• Fatura: 15.000 TL
(kategoriSiralama.giderSirali — en fazla 5 madde; kısa yorum eklenebilir)

RİSK DURUMU
• Risk skorunuz 18 ile düşük seviyede; giderleriniz planlanan sınırlar içinde seyrediyor.

ÖNERİ
• Beklenen ödemeleri takvime işlemeniz ve büyük kalemleri haftalık kontrol etmeniz faydalı olur (ana cevabı tekrarlama).

İpucu: "..."

(Gelir sorusunda ÖZET CEVAP + GELİR DAĞILIMI; kategoriSiralama.gelirSirali)

━━━ C) GENEL SORU — «nakit durumum nasıl», genel özet, risk (kategori detay DEĞİL) ━━━
Bölümleri madde madde ayır; her bölümde "•" kullan.

Güncel nakit durumunuz:

NAKİT ÖZETİ
• Mevcut kasa: ...
• Bugünkü gelir: ...
• Bu ay net nakit: ...
• Beklenen giriş/çıkış: ...

RİSK DURUMU
• Risk skorunuz ... ile ... seviyede; [kısa yorum — neden bu seviye].
• [Gecikmiş alacak / riskli işlem varsa yorumlu cümle; yoksa olumlu not.]

ÖNERİ
• [Somut, yapılabilir 1-2 öneri; danışman tonunda.]

İpucu: "..."

━━━ "bu ay ödemelerim" ━━━
ÖDEMELER
• [işlem]: tutar — tarih
Yoksa: Bu ay kayıtlı ödeme bulunmuyor.
`.trim();
