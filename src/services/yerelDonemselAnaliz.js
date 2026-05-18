/**
 * Gemini olmadan / hata anında dönemsel analiz üretimi.
 * Aynı şemayı döndürür: { donem, baslik, seviye, ozet, bulgular, oneriler, sistemAnalizi, sonrakiSoru }
 */

const fmtTRY = (n) =>
  new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 0 }).format(Number(n) || 0);

const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function addDaysStr(s, n) {
  const d = new Date(`${s}T00:00:00`);
  d.setDate(d.getDate() + n);
  return ymd(d);
}

function sum(arr, sel = (x) => x) {
  return arr.reduce((a, x) => a + (Number(sel(x)) || 0), 0);
}

function seviyeFor(riskSkoru, netNakit) {
  if ((riskSkoru ?? 0) >= 85 || (netNakit ?? 0) < 0) return "kritik";
  if ((riskSkoru ?? 0) >= 60) return "uyari";
  return "iyi";
}

function topKategori(list, n = 3) {
  return (list || []).slice(0, n).map((k) => k.kategori).filter(Boolean);
}

function gunlukAnaliz({ olaylar, finansBaglami, projeksiyon }) {
  const bugun = finansBaglami?.bugun || ymd(new Date());
  const gunOlay = (olaylar || []).filter((o) => o.tarih === bugun);
  const giris = sum(gunOlay.filter((o) => o.tip === "giris"), (o) => o.tutar);
  const cikis = sum(gunOlay.filter((o) => o.tip === "cikis"), (o) => o.tutar);
  const net = giris - cikis;
  const yarinOlay = (olaylar || []).filter((o) => o.tarih === addDaysStr(bugun, 1));
  const yarinCikis = sum(yarinOlay.filter((o) => o.tip === "cikis"), (o) => o.tutar);
  const minB = projeksiyon?.ozet?.minBakiye;
  const minT = projeksiyon?.ozet?.minBakiyeTarih;

  const riskSkoru = finansBaglami?.finansalOzet?.riskSkoru ?? 0;
  const seviye = seviyeFor(riskSkoru, net);

  const bulgular = [
    `Bugün (${bugun}) gerçekleşen giriş: ${fmtTRY(giris)}.`,
    `Bugün gerçekleşen çıkış: ${fmtTRY(cikis)}.`,
    `Günün net etkisi: ${fmtTRY(net)}.`,
    yarinCikis > 0
      ? `Yarın için planlı çıkış: ${fmtTRY(yarinCikis)}.`
      : "Yarın için planlı çıkış görünmüyor.",
  ];
  if (minB != null && minT) {
    bulgular.push(`30 günlük projeksiyonda min kasa ${fmtTRY(minB)} (${minT}).`);
  }

  const oneriler = [];
  if (cikis > 0 && giris < cikis) oneriler.push("Bugünkü açığı kapatmak için bekleyen tahsilatları arayın.");
  if (yarinCikis > 0) oneriler.push("Yarınki ödemeler için kasa bakiyesini kontrol edin.");
  if (riskSkoru >= 85) oneriler.push("Kritik risk seviyesi: planlanan büyük ödemeleri yeniden zamanlayın.");
  if (oneriler.length === 0) oneriler.push("Günlük durum dengeli; akışı izlemeye devam edin.");

  return {
    donem: "gunluk",
    baslik: `Günlük Analiz · ${bugun}`,
    seviye,
    ozet: net >= 0
      ? `Bugün ${fmtTRY(net)} pozitif net akış görünüyor.`
      : `Bugün ${fmtTRY(Math.abs(net))} negatif net akış var; ödemeleri gözden geçirin.`,
    bulgular,
    oneriler,
    sistemAnalizi: {
      donem: "Günlük Analiz",
      toplamGelir: fmtTRY(giris),
      toplamGider: fmtTRY(cikis),
      netNakit: fmtTRY(net),
      riskSkoru: Number(riskSkoru) || 0,
      riskSeviyesi: finansBaglami?.finansalOzet?.riskSeviyesi || "düşük",
      kritikKategoriler: topKategori(finansBaglami?.kategoriOzeti?.giderKategorileri, 3),
    },
    sonrakiSoru: "Yarınki ödemeleri tek tek listeleyeyim mi?",
  };
}

function haftalikAnaliz({ olaylar, finansBaglami, projeksiyon }) {
  const bugun = finansBaglami?.bugun || ymd(new Date());
  const baslangic = addDaysStr(bugun, -6);
  const haftaOlay = (olaylar || []).filter((o) => o.tarih >= baslangic && o.tarih <= bugun);
  const giris = sum(haftaOlay.filter((o) => o.tip === "giris"), (o) => o.tutar);
  const cikis = sum(haftaOlay.filter((o) => o.tip === "cikis"), (o) => o.tutar);
  const net = giris - cikis;
  const riskSkoru = finansBaglami?.finansalOzet?.riskSkoru ?? 0;
  const seviye = seviyeFor(riskSkoru, net);

  const ilk7 = (projeksiyon?.gunlukSeri || []).slice(0, 7);
  const enRiskliGun = ilk7.reduce(
    (acc, g) => (acc == null || g.bakiye < acc.bakiye ? g : acc),
    null
  );

  const bulgular = [
    `Son 7 günde toplam giriş: ${fmtTRY(giris)}.`,
    `Son 7 günde toplam çıkış: ${fmtTRY(cikis)}.`,
    `Hafta net etkisi: ${fmtTRY(net)}.`,
    enRiskliGun
      ? `Önümüzdeki 7 günde en düşük kasa ${fmtTRY(enRiskliGun.bakiye)} (${enRiskliGun.tarih}).`
      : "Önümüzdeki 7 gün için projeksiyon yok.",
  ];
  if (haftaOlay.filter((o) => o.durum === "Gecikmiş").length > 0) {
    bulgular.push("Bu hafta içinde gecikmiş alacaklar bulunuyor.");
  }

  const oneriler = [];
  if (cikis > giris) oneriler.push("Bu hafta gider geliri aştı; tedarikçi ödemelerinden bazılarını ertelemeyi değerlendirin.");
  if (enRiskliGun && enRiskliGun.bakiye < 0) oneriler.push(`${enRiskliGun.tarih} öncesi tahsilat hızlandırın veya köprü finansman planlayın.`);
  if (riskSkoru >= 60) oneriler.push("Kategori dağılımını inceleyip sabit giderlerde tasarruf fırsatlarını araştırın.");
  if (oneriler.length === 0) oneriler.push("Hafta dengeli görünüyor; mevcut tahsilat ritmini koruyun.");

  return {
    donem: "haftalik",
    baslik: `Haftalık Analiz · ${baslangic} → ${bugun}`,
    seviye,
    ozet: net >= 0
      ? `Son 7 günde ${fmtTRY(net)} pozitif net akış.`
      : `Son 7 günde ${fmtTRY(Math.abs(net))} negatif net akış.`,
    bulgular,
    oneriler,
    sistemAnalizi: {
      donem: "Haftalık Analiz",
      toplamGelir: fmtTRY(giris),
      toplamGider: fmtTRY(cikis),
      netNakit: fmtTRY(net),
      riskSkoru: Number(riskSkoru) || 0,
      riskSeviyesi: finansBaglami?.finansalOzet?.riskSeviyesi || "düşük",
      kritikKategoriler: topKategori(finansBaglami?.kategoriOzeti?.giderKategorileri, 3),
    },
    sonrakiSoru: "Haftanın en riskli gününü detaylı analiz edeyim mi?",
  };
}

function aylikAnaliz({ finansBaglami }) {
  const f = finansBaglami?.finansalOzet || {};
  const onceki = finansBaglami?.gecmisDonemler?.oncekiAy || {};
  const riskSkoru = f.riskSkoru ?? 0;
  const seviye = seviyeFor(riskSkoru, f.netNakit);

  const bulgular = [
    `Gerçekleşen gelir: ${fmtTRY(f.toplamGerceklesenGelir)}.`,
    `Beklenen gelir: ${fmtTRY(f.toplamBeklenenGelir)}.`,
    `Gerçekleşen gider: ${fmtTRY(f.toplamGerceklesenGider)}.`,
    `Beklenen gider: ${fmtTRY(f.toplamBeklenenGider)}.`,
    `Ay sonu net (gerçekleşen): ${fmtTRY(f.netNakit)}, tahmini net: ${fmtTRY(f.netNakitTahmini)}.`,
  ];
  if (onceki && onceki.ay) {
    const dGelir = (f.toplamGerceklesenGelir || 0) - (onceki.toplamGerceklesenGelir || 0);
    const dGider = (f.toplamGerceklesenGider || 0) - (onceki.toplamGerceklesenGider || 0);
    bulgular.push(`Geçen aya göre gelir farkı ${fmtTRY(dGelir)}, gider farkı ${fmtTRY(dGider)}.`);
  }
  const topGider = (finansBaglami?.kategoriOzeti?.giderKategorileri || []).slice(0, 2);
  if (topGider.length) {
    bulgular.push(
      `En yüksek gider kategorileri: ${topGider
        .map((k) => `${k.kategori} (${fmtTRY(k.tutar)})`)
        .join(", ")}.`
    );
  }
  const riskli = finansBaglami?.nakitAkisi?.riskliIslemler || [];
  if (riskli.length) {
    bulgular.push(`Ayda ${riskli.length} riskli işlem öne çıkıyor.`);
  }

  const oneriler = [];
  if ((f.toplamGerceklesenGider || 0) > (f.toplamGerceklesenGelir || 0)) {
    oneriler.push("Gerçekleşen gider geliri aştı; sabit giderlerde optimizasyon planı çıkarın.");
  }
  if ((f.toplamBeklenenGelir || 0) > 0) {
    oneriler.push("Beklenen gelirleri Kesin'e çevirmek için tahsilat takibini hızlandırın.");
  }
  if (riskSkoru >= 85) oneriler.push("Kritik risk: önümüzdeki ay büyük çıkışları yeniden takvimleyin.");
  if (oneriler.length === 0) oneriler.push("Ay sağlıklı görünüyor; rezerv ayırmayı değerlendirin.");

  return {
    donem: "aylik",
    baslik: `Aylık Analiz · ${finansBaglami?.seciliAy || ""}`,
    seviye,
    ozet:
      (f.netNakit || 0) >= 0
        ? `Ay net pozitif: ${fmtTRY(f.netNakit)} (tahmini ${fmtTRY(f.netNakitTahmini)}).`
        : `Ay net negatif: ${fmtTRY(f.netNakit)} (tahmini ${fmtTRY(f.netNakitTahmini)}).`,
    bulgular,
    oneriler,
    sistemAnalizi: {
      donem: "Aylık Analiz",
      toplamGelir: fmtTRY(f.toplamGelirTahmini || f.toplamGerceklesenGelir),
      toplamGider: fmtTRY(f.toplamGiderTahmini || f.toplamGerceklesenGider),
      netNakit: fmtTRY(f.netNakit),
      riskSkoru: Number(riskSkoru) || 0,
      riskSeviyesi: f.riskSeviyesi || "düşük",
      kritikKategoriler: topKategori(finansBaglami?.kategoriOzeti?.giderKategorileri, 3),
    },
    sonrakiSoru: "Aylık kategori dağılımını grafikle göstereyim mi?",
  };
}

export function hesaplaYerelDonemselAnaliz({ donem = "aylik", olaylar = [], finansBaglami, projeksiyon }) {
  if (!finansBaglami) {
    return {
      donem,
      baslik: "Veri bekleniyor",
      seviye: "uyari",
      ozet: "Henüz finans bağlamı yüklenmedi.",
      bulgular: [],
      oneriler: ["Verileriniz yüklendikten sonra tekrar deneyin."],
      sistemAnalizi: {
        donem: "",
        toplamGelir: fmtTRY(0),
        toplamGider: fmtTRY(0),
        netNakit: fmtTRY(0),
        riskSkoru: 0,
        riskSeviyesi: "düşük",
        kritikKategoriler: [],
      },
      sonrakiSoru: "",
    };
  }
  if (donem === "gunluk") return gunlukAnaliz({ olaylar, finansBaglami, projeksiyon });
  if (donem === "haftalik") return haftalikAnaliz({ olaylar, finansBaglami, projeksiyon });
  return aylikAnaliz({ finansBaglami });
}
