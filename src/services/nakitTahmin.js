/**
 * Saf JS nakit akışı projeksiyon motoru — Gemini / Firebase bağımlılığı YOK.
 *
 * Girdi:  olaylar[], mevcutKasa, gunlukSatis, opsiyonlar
 * Çıktı:  { gunlukSeri, riskGunleri, ozet }
 */

const GUVEN_KATSAYI = { "Yüksek": 0.9, "Orta": 0.6, "Düşük": 0.3 };

function toDateStr(d) {
  return d.toISOString().slice(0, 10);
}

function addDays(dateStr, n) {
  const d = new Date(dateStr + "T00:00:00");
  d.setDate(d.getDate() + n);
  return toDateStr(d);
}

function daysBetween(a, b) {
  return Math.round((new Date(b) - new Date(a)) / 86400000);
}

function isWeekday(dateStr) {
  const day = new Date(dateStr + "T00:00:00").getDay();
  return day !== 0 && day !== 6;
}

/**
 * Tekrarlayan olayları horizon içinde genişletir.
 */
export function expandTekrarlayan(olaylar, baslangic, bitis) {
  const expanded = [];

  for (const olay of olaylar) {
    if (!olay.tekrarlama || olay.tekrarlama === "Yok") {
      expanded.push(olay);
      continue;
    }

    expanded.push(olay);

    if (olay.tekrarlama === "Haftalık") {
      let sonrakiTarih = addDays(olay.tarih, 7);
      while (sonrakiTarih <= bitis) {
        if (sonrakiTarih >= baslangic) {
          expanded.push({ ...olay, tarih: sonrakiTarih, _tekrarKopya: true });
        }
        sonrakiTarih = addDays(sonrakiTarih, 7);
      }
    } else {
      // Aylık: ayın aynı gününü koru (1'inde girdiyse hep 1'inde)
      const orig = new Date(olay.tarih + "T00:00:00");
      const origGun = orig.getDate();
      let ay = orig.getMonth() + 1;
      let yil = orig.getFullYear();

      while (true) {
        ay++;
        if (ay > 12) { ay = 1; yil++; }
        // Ayın son günü origGun'den küçükse ayın son gününü al
        const sonGun = new Date(yil, ay, 0).getDate();
        const gun = Math.min(origGun, sonGun);
        const sonrakiTarih = `${yil}-${String(ay).padStart(2, "0")}-${String(gun).padStart(2, "0")}`;
        if (sonrakiTarih > bitis) break;
        if (sonrakiTarih >= baslangic) {
          expanded.push({ ...olay, tarih: sonrakiTarih, _tekrarKopya: true });
        }
      }
    }
  }

  return expanded;
}

/**
 * Ana hesaplama fonksiyonu.
 *
 * @param {Array}  olaylar     - Firestore'dan gelen nakit olayları
 * @param {number} mevcutKasa  - Bugünkü kasa bakiyesi
 * @param {number} gunlukSatis - Tahmini günlük satış
 * @param {Object} [opts]
 * @param {number} [opts.horizon=30]           - Kaç gün ileri
 * @param {string} [opts.bugun]                - Override: bugün tarihi (YYYY-MM-DD)
 * @param {number} [opts.kasaEsikYuzdesi=10]   - Kasanın yüzde kaçı altı "riskli"
 * @param {Object} [opts.senaryoOverrides]      - { tedarikciErteleGun, tahsilatIndirYuzde, ekGelir, ... }
 */
export function hesaplaProjeksiyon(
  olaylar = [],
  mevcutKasa = 0,
  gunlukSatis = 0,
  opts = {}
) {
  const {
    horizon = 30,
    bugun = toDateStr(new Date()),
    kasaEsikYuzdesi = 10,
    senaryoOverrides = {},
  } = opts;

  const bitis = addDays(bugun, horizon);
  const kasaEsik = mevcutKasa * (kasaEsikYuzdesi / 100);

  let islenecekOlaylar = olaylar.map((o) => ({ ...o }));

  if (senaryoOverrides.tedarikciErteleGun) {
    islenecekOlaylar = islenecekOlaylar.map((o) => {
      if (o.kategori === "Tedarikçi" && o.tip === "cikis") {
        return { ...o, tarih: addDays(o.tarih, senaryoOverrides.tedarikciErteleGun) };
      }
      return o;
    });
  }

  if (senaryoOverrides.tahsilatIndirYuzde) {
    const carpan = 1 - senaryoOverrides.tahsilatIndirYuzde / 100;
    islenecekOlaylar = islenecekOlaylar.map((o) => {
      if (o.durum === "Beklenen" && o.tip === "giris") {
        return { ...o, tutar: Math.round(o.tutar * carpan) };
      }
      return o;
    });
  }

  const expanded = expandTekrarlayan(islenecekOlaylar, bugun, bitis);

  const gunlukHareketler = {};
  for (const o of expanded) {
    if (o.tarih < bugun || o.tarih > bitis) continue;

    if (!gunlukHareketler[o.tarih]) {
      gunlukHareketler[o.tarih] = { giris: 0, cikis: 0, olaylar: [] };
    }

    const katsayi = o.durum === "Kesin" ? 1
      : o.durum === "Gecikmiş" ? (GUVEN_KATSAYI[o.guven] || 0.3)
      : (GUVEN_KATSAYI[o.guven] || 0.6);

    const agirlikliTutar = Math.round((o.tutar || 0) * katsayi);

    if (o.tip === "giris") {
      gunlukHareketler[o.tarih].giris += agirlikliTutar;
    } else {
      gunlukHareketler[o.tarih].cikis += agirlikliTutar;
    }
    gunlukHareketler[o.tarih].olaylar.push({
      baslik: o.baslik,
      tutar: o.tutar,
      agirlikliTutar,
      tip: o.tip,
      durum: o.durum,
    });
  }

  const gunlukSeri = [];
  let bakiye = mevcutKasa;

  for (let i = 0; i <= horizon; i++) {
    const tarih = addDays(bugun, i);
    const hareket = gunlukHareketler[tarih] || { giris: 0, cikis: 0, olaylar: [] };

    const satis = i === 0 ? 0 : (isWeekday(tarih) ? gunlukSatis : 0);
    const gunlukNet = hareket.giris + satis - hareket.cikis;
    bakiye += gunlukNet;

    gunlukSeri.push({
      tarih,
      bakiye,
      giris: hareket.giris + satis,
      cikis: hareket.cikis,
      net: gunlukNet,
      riskli: bakiye < 0 || bakiye < kasaEsik,
      olaylar: hareket.olaylar,
    });
  }

  const riskGunleri = gunlukSeri.filter((g) => g.riskli);

  const minGun = gunlukSeri.reduce((min, g) => (g.bakiye < min.bakiye ? g : min), gunlukSeri[0]);

  let riskAraliklari = [];
  let aralik = null;
  for (const g of gunlukSeri) {
    if (g.riskli) {
      if (!aralik) aralik = { baslangic: g.tarih, bitis: g.tarih, minBakiye: g.bakiye };
      aralik.bitis = g.tarih;
      aralik.minBakiye = Math.min(aralik.minBakiye, g.bakiye);
    } else if (aralik) {
      riskAraliklari.push(aralik);
      aralik = null;
    }
  }
  if (aralik) riskAraliklari.push(aralik);

  const toplamBeklenenGiris = expanded
    .filter((o) => o.tip === "giris" && o.durum === "Beklenen" && o.tarih >= bugun && o.tarih <= bitis)
    .reduce((s, o) => s + (o.tutar || 0), 0);

  const toplamKesinCikis = expanded
    .filter((o) => o.tip === "cikis" && o.durum === "Kesin" && o.tarih >= bugun && o.tarih <= bitis)
    .reduce((s, o) => s + (o.tutar || 0), 0);

  const toplamGecikmisAlacak = expanded
    .filter((o) => o.tip === "giris" && o.durum === "Gecikmiş")
    .reduce((s, o) => s + (o.tutar || 0), 0);

  const ozet = {
    baslangicKasa: mevcutKasa,
    gunlukSatis,
    horizon,
    bugun,
    bitis,
    sonBakiye: gunlukSeri[gunlukSeri.length - 1]?.bakiye ?? mevcutKasa,
    minBakiye: minGun.bakiye,
    minBakiyeTarih: minGun.tarih,
    riskliGunSayisi: riskGunleri.length,
    riskAraliklari,
    toplamBeklenenGiris,
    toplamKesinCikis,
    toplamGecikmisAlacak,
  };

  return { gunlukSeri, riskGunleri, ozet };
}

/**
 * Gemini'ye gönderilecek kısa özet (token tasarrufu).
 */
export function projeksiyonOzeti(projeksiyon) {
  const { ozet } = projeksiyon;
  return JSON.stringify(ozet, null, 2);
}

/* ─────────────────────────────────────────────────────────────────────
 *  Geniş finans bağlamı (AI sohbeti için)
 *  Tek bir ayın gerçekleşen/beklenen gelir-gider, kategori dağılımı,
 *  riskli işlemler ve geçmiş 3 ay verisini birlikte üretir.
 *  nakit projeksiyonunu BOZMAZ; yanına ek alan döner.
 * ───────────────────────────────────────────────────────────────────── */

function ayKey(tarih) {
  return String(tarih || "").slice(0, 7);
}

function ayBaslangic(yyyymm) {
  return `${yyyymm}-01`;
}

function ayBitis(yyyymm) {
  const [y, m] = yyyymm.split("-").map(Number);
  const d = new Date(y, m, 0);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function oncekiAyKey(yyyymm) {
  const [y, m] = yyyymm.split("-").map(Number);
  const d = new Date(y, m - 2, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function sum(arr, sel = (x) => x) {
  return arr.reduce((s, x) => s + (Number(sel(x)) || 0), 0);
}

function ayOzetiHesapla(olaylar, yyyymm) {
  const baslangic = ayBaslangic(yyyymm);
  const bitis = ayBitis(yyyymm);
  const expandedOlaylar = expandTekrarlayan(olaylar, baslangic, bitis);
  const ayIslem = expandedOlaylar.filter((o) => ayKey(o.tarih) === yyyymm);

  const gerceklesenGelir = sum(
    ayIslem.filter((o) => o.tip === "giris" && o.durum === "Kesin"),
    (o) => o.tutar
  );
  const beklenenGelir = sum(
    ayIslem.filter((o) => o.tip === "giris" && o.durum === "Beklenen"),
    (o) => o.tutar
  );
  const gecikmisGelir = sum(
    ayIslem.filter((o) => o.tip === "giris" && o.durum === "Gecikmiş"),
    (o) => o.tutar
  );
  const gerceklesenGider = sum(
    ayIslem.filter((o) => o.tip === "cikis" && o.durum === "Kesin"),
    (o) => o.tutar
  );
  const beklenenGider = sum(
    ayIslem.filter((o) => o.tip === "cikis" && o.durum === "Beklenen"),
    (o) => o.tutar
  );

  const toplamGelirTahmini = gerceklesenGelir + beklenenGelir + gecikmisGelir;
  const toplamGiderTahmini = gerceklesenGider + beklenenGider;
  const netNakit = gerceklesenGelir - gerceklesenGider;
  const netNakitTahmini = toplamGelirTahmini - toplamGiderTahmini;

  const tabanGelir = toplamGelirTahmini || gerceklesenGelir;
  const tabanGider = toplamGiderTahmini || gerceklesenGider;
  const riskSkoru =
    tabanGelir > 0
      ? Math.round((tabanGider / tabanGelir) * 100)
      : tabanGider > 0
      ? 100
      : 0;
  const riskSeviyesi =
    riskSkoru >= 85 ? "yüksek" : riskSkoru >= 60 ? "orta" : "düşük";

  const kategoriToplam = (filtre) => {
    const m = new Map();
    for (const o of ayIslem.filter(filtre)) {
      const k = o.kategori || "Diğer";
      m.set(k, (m.get(k) || 0) + (Number(o.tutar) || 0));
    }
    return [...m.entries()]
      .map(([kategori, tutar]) => ({ kategori, tutar }))
      .sort((a, b) => b.tutar - a.tutar);
  };

  return {
    ay: yyyymm,
    araliki: { baslangic: ayBaslangic(yyyymm), bitis: ayBitis(yyyymm) },
    toplamGerceklesenGelir: gerceklesenGelir,
    toplamBeklenenGelir: beklenenGelir,
    toplamGecikmisGelir: gecikmisGelir,
    toplamGerceklesenGider: gerceklesenGider,
    toplamBeklenenGider: beklenenGider,
    toplamGelirTahmini,
    toplamGiderTahmini,
    netNakit,
    netNakitTahmini,
    riskSkoru,
    riskSeviyesi,
    gelirKategorileri: kategoriToplam((o) => o.tip === "giris"),
    giderKategorileri: kategoriToplam((o) => o.tip === "cikis"),
    islemSayisi: ayIslem.length,
  };
}

/** Bugünkü (YYYY-MM-DD) gelir/gider özeti */
function gunOzetiHesapla(olaylar, bugun) {
  const gunIslem = olaylar.filter((o) => o.tarih === bugun);

  const bugunkuGerceklesenGelir = sum(
    gunIslem.filter((o) => o.tip === "giris" && o.durum === "Kesin"),
    (o) => o.tutar
  );
  const bugunkuBeklenenGelir = sum(
    gunIslem.filter((o) => o.tip === "giris" && o.durum === "Beklenen"),
    (o) => o.tutar
  );
  const bugunkuGecikmisGelir = sum(
    gunIslem.filter((o) => o.tip === "giris" && o.durum === "Gecikmiş"),
    (o) => o.tutar
  );
  const bugunkuGerceklesenGider = sum(
    gunIslem.filter((o) => o.tip === "cikis" && o.durum === "Kesin"),
    (o) => o.tutar
  );
  const bugunkuBeklenenGider = sum(
    gunIslem.filter((o) => o.tip === "cikis" && o.durum === "Beklenen"),
    (o) => o.tutar
  );

  const bugunkuToplamGelir =
    bugunkuGerceklesenGelir + bugunkuBeklenenGelir + bugunkuGecikmisGelir;

  return {
    tarih: bugun,
    bugunkuGerceklesenGelir,
    bugunkuBeklenenGelir,
    bugunkuGecikmisGelir,
    bugunkuToplamGelir,
    bugunkuGerceklesenGider,
    bugunkuBeklenenGider,
    bugunNet: bugunkuGerceklesenGelir - bugunkuGerceklesenGider,
    islemSayisi: gunIslem.length,
  };
}

function riskliIslemleri(olaylar, bugun) {
  return olaylar
    .filter((o) => {
      if (o.durum === "Gecikmiş") return true;
      if (o.tip === "cikis" && o.durum === "Beklenen" && o.tarih >= bugun)
        return (Number(o.tutar) || 0) >= 5000;
      return false;
    })
    .slice()
    .sort((a, b) => (b.tutar || 0) - (a.tutar || 0))
    .slice(0, 8)
    .map((o) => ({
      baslik: o.baslik,
      tutar: Number(o.tutar) || 0,
      tip: o.tip,
      durum: o.durum,
      kategori: o.kategori,
      tarih: o.tarih,
    }));
}

/**
 * İşlemlerden otomatik kasa ve günlük ortalama satış (Veri Girişi ile aynı mantık).
 */
export function hesaplaIsletmeOtomatik(olaylar = []) {
  const totalGelir = olaylar
    .filter((o) => o.tip === "giris")
    .reduce((s, o) => s + (Number(o.tutar) || 0), 0);
  const totalGider = olaylar
    .filter((o) => o.tip === "cikis")
    .reduce((s, o) => s + (Number(o.tutar) || 0), 0);
  const mevcutKasa = totalGelir - totalGider;
  const gunSayisi = new Set(
    olaylar.filter((o) => o.tip === "giris" && o.tarih).map((o) => o.tarih)
  ).size;
  const gunlukSatis = gunSayisi > 0 ? Math.round(totalGelir / gunSayisi) : 0;
  return { mevcutKasa, gunlukSatis };
}

const STANDART_KATEGORILER = ["Kira", "Maaş", "Tedarikçi", "Satış", "Fatura", "Diğer"];

function normKategori(s) {
  return String(s || "").trim().toLocaleLowerCase("tr-TR");
}

/** Seçili ayda kategori bazlı gerçekleşen / beklenen / tahmini (sohbet için). */
export function hesaplaKategoriDetaylari(olaylar, aktifAy) {
  const expandedOlaylar = expandTekrarlayan(olaylar, ayBaslangic(aktifAy), ayBitis(aktifAy));
  const ayIslem = expandedOlaylar
    .filter((o) => ayKey(o.tarih) === aktifAy)
    .map((o) => ({ ...o, tutar: Number(o.tutar) || 0 }));

  const kategoriler = new Set(STANDART_KATEGORILER);
  for (const o of ayIslem) {
    if (o.kategori) kategoriler.add(o.kategori);
  }

  const detay = {};
  for (const kategori of kategoriler) {
    const filtre = ayIslem.filter((o) => normKategori(o.kategori) === normKategori(kategori));
    if (filtre.length === 0) {
      detay[kategori] = { kayitVar: false, islemSayisi: 0 };
      continue;
    }
    const toplam = (pred) => filtre.filter(pred).reduce((s, o) => s + o.tutar, 0);
    const gerceklesenGider = toplam((o) => o.tip === "cikis" && o.durum === "Kesin");
    const beklenenGider = toplam((o) => o.tip === "cikis" && o.durum === "Beklenen");
    const gecikmisGider = toplam((o) => o.tip === "cikis" && o.durum === "Gecikmiş");
    const gerceklesenGelir = toplam((o) => o.tip === "giris" && o.durum === "Kesin");
    const beklenenGelir = toplam((o) => o.tip === "giris" && o.durum === "Beklenen");
    const gecikmisGelir = toplam((o) => o.tip === "giris" && o.durum === "Gecikmiş");
    detay[kategori] = {
      kayitVar: true,
      islemSayisi: filtre.length,
      gerceklesenGider,
      beklenenGider,
      toplamGiderTahmini: gerceklesenGider + beklenenGider + gecikmisGider,
      gerceklesenGelir,
      beklenenGelir,
      toplamGelirTahmini: gerceklesenGelir + beklenenGelir + gecikmisGelir,
    };
  }
  return detay;
}

/** Her kategori için gerçekleşen / beklenen / tahmini blokları («detay» modu). */
export function hesaplaKategoriDetayBloklari(kategoriDetaylari = {}) {
  const bloklar = [];
  for (const [kategori, d] of Object.entries(kategoriDetaylari)) {
    if (!d?.kayitVar) continue;
    const hasGelir =
      d.gerceklesenGelir > 0 || d.beklenenGelir > 0 || d.toplamGelirTahmini > 0;
    const hasGider =
      d.gerceklesenGider > 0 || d.beklenenGider > 0 || d.toplamGiderTahmini > 0;
    if (hasGelir) {
      bloklar.push({
        kategori,
        tip: "gelir",
        gerceklesen: d.gerceklesenGelir,
        beklenen: d.beklenenGelir,
        tahmini: d.toplamGelirTahmini,
      });
    }
    if (hasGider) {
      bloklar.push({
        kategori,
        tip: "gider",
        gerceklesen: d.gerceklesenGider,
        beklenen: d.beklenenGider,
        tahmini: d.toplamGiderTahmini,
      });
    }
  }
  return bloklar.sort((a, b) => b.gerceklesen + b.beklenen - (a.gerceklesen + a.beklenen));
}

/** En yüksek gelir/gider kategorileri (sıralı). */
export function hesaplaKategoriSiralama(finansalOzet = {}) {
  const giderSirali = [...(finansalOzet.giderKategorileri || [])].sort(
    (a, b) => (b.tutar || 0) - (a.tutar || 0)
  );
  const gelirSirali = [...(finansalOzet.gelirKategorileri || [])].sort(
    (a, b) => (b.tutar || 0) - (a.tutar || 0)
  );
  return {
    enYuksekGider: giderSirali[0] || null,
    enYuksekGelir: gelirSirali[0] || null,
    giderSirali,
    gelirSirali,
  };
}

/** Bu ay gerçekleşen gelir/gider kategori satırları (liste özeti için). */
export function hesaplaKategoriListeOzeti(kategoriDetaylari = {}) {
  const satirlar = [];
  for (const [kategori, d] of Object.entries(kategoriDetaylari)) {
    if (!d?.kayitVar) continue;
    if (d.gerceklesenGelir > 0) {
      satirlar.push({ kategori, tip: "gelir", tutar: d.gerceklesenGelir });
    }
    if (d.gerceklesenGider > 0) {
      satirlar.push({ kategori, tip: "gider", tutar: d.gerceklesenGider });
    }
  }
  return satirlar.sort((a, b) => b.tutar - a.tutar);
}

/**
 * Sohbet için zenginleştirilmiş finans bağlamı.
 * @returns {object} JSON-serileştirilebilir nesne
 */
export function hesaplaFinansBaglami({
  olaylar = [],
  isletme = {},
  bugun = toDateStr(new Date()),
  seciliAy,
} = {}) {
  const aktifAy = seciliAy || bugun.slice(0, 7);
  const oncekiAy = oncekiAyKey(aktifAy);

  const sonUcAyKeys = [];
  let cur = aktifAy;
  for (let i = 0; i < 3; i++) {
    sonUcAyKeys.push(cur);
    cur = oncekiAyKey(cur);
  }

  // Tekrarlayan olayları aktif ay aralığı için genişlet
  const expandedAktifAy = expandTekrarlayan(olaylar, ayBaslangic(aktifAy), ayBitis(aktifAy));

  const ayIslemleri = expandedAktifAy
    .filter((o) => ayKey(o.tarih) === aktifAy)
    .map((o) => ({
      baslik: o.baslik,
      tutar: Number(o.tutar) || 0,
      tip: o.tip,
      kategori: o.kategori,
      tarih: o.tarih,
      durum: o.durum,
      tekrarlama: o.tekrarlama,
    }));

  const finansalOzet = ayOzetiHesapla(olaylar, aktifAy);
  const oncekiAyOzeti = ayOzetiHesapla(olaylar, oncekiAy);
  const sonUcAy = sonUcAyKeys.map((k) => ayOzetiHesapla(olaylar, k));

  // Beklenen girişler/çıkışları da genişletilmiş veriden al
  const bugundenSonra = expandTekrarlayan(olaylar, bugun, addDays(bugun, 90));

  const beklenenGirisler = bugundenSonra
    .filter((o) => o.tip === "giris" && o.durum === "Beklenen" && o.tarih >= bugun)
    .slice(0, 10)
    .map((o) => ({ baslik: o.baslik, tutar: o.tutar, tarih: o.tarih, kategori: o.kategori }));

  const beklenenCikislar = bugundenSonra
    .filter((o) => o.tip === "cikis" && o.durum === "Beklenen" && o.tarih >= bugun)
    .slice(0, 10)
    .map((o) => ({ baslik: o.baslik, tutar: o.tutar, tarih: o.tarih, kategori: o.kategori }));

  const { mevcutKasa, gunlukSatis } = hesaplaIsletmeOtomatik(olaylar);
  const bugunOzeti = gunOzetiHesapla(olaylar, bugun);
  const kategoriDetaylari = hesaplaKategoriDetaylari(olaylar, aktifAy);
  const kategoriListeOzeti = hesaplaKategoriListeOzeti(kategoriDetaylari);
  const kategoriDetayBloklari = hesaplaKategoriDetayBloklari(kategoriDetaylari);
  const kategoriSiralama = hesaplaKategoriSiralama(finansalOzet);

  return {
    seciliAy: aktifAy,
    bugun,
    bugunOzeti,
    kategoriDetaylari,
    kategoriListeOzeti,
    kategoriDetayBloklari,
    kategoriSiralama,
    isletme: {
      isletmeAdi: isletme?.isletmeAdi || "",
      mevcutKasa,
      gunlukSatis,
    },
    finansalOzet,
    kategoriOzeti: {
      gelirKategorileri: finansalOzet.gelirKategorileri,
      giderKategorileri: finansalOzet.giderKategorileri,
    },
    nakitAkisi: {
      beklenenGirisler,
      beklenenCikislar,
      riskliIslemler: riskliIslemleri(olaylar, bugun),
    },
    gecmisDonemler: {
      oncekiAy: oncekiAyOzeti,
      sonUcAy,
    },
    ozetTablosu: {
      mevcutKasa,
      bugunkuGelir: bugunOzeti.bugunkuGerceklesenGelir,
      bugunkuToplamGelir: bugunOzeti.bugunkuToplamGelir,
      seciliAyNetNakit: finansalOzet.netNakit,
      seciliAyTahminiNet: finansalOzet.netNakitTahmini,
      riskSkoru: finansalOzet.riskSkoru,
      riskSeviyesi: finansalOzet.riskSeviyesi,
      toplamIslemSayisi: olaylar.length,
    },
    ayinIslemleri: ayIslemleri.slice(0, 200),
  };
}

/**
 * Senaryo sekmesi /api/gemini/senaryo için bağlam (prompt JSON alanlarıyla uyumlu).
 */
export function hesaplaSenaryoBaglami({
  olaylar = [],
  isletme = {},
  senaryoOverrides = {},
  senaryoAciklamasi = "",
  bugun = toDateStr(new Date()),
} = {}) {
  const otomatik = hesaplaIsletmeOtomatik(olaylar);
  const mevcutKasa = Number(isletme?.mevcutKasa) || otomatik.mevcutKasa;
  const gunlukSatis = Number(isletme?.gunlukSatis) || otomatik.gunlukSatis;
  const isletmeEfektif = { ...isletme, mevcutKasa, gunlukSatis };

  const finans = hesaplaFinansBaglami({ olaylar, isletme: isletmeEfektif, bugun });
  const mevcutProjeksiyon = hesaplaProjeksiyon(olaylar, mevcutKasa, gunlukSatis, { bugun });
  const senaryoProjeksiyon = hesaplaProjeksiyon(olaylar, mevcutKasa, gunlukSatis, {
    bugun,
    senaryoOverrides,
  });

  const bitis30 = addDays(bugun, 30);
  const yaklasanKayitlar = olaylar
    .filter(
      (o) =>
        o.tarih >= bugun &&
        o.tarih <= bitis30 &&
        (o.durum === "Beklenen" || o.durum === "Kesin")
    )
    .map((o) => ({
      baslik: o.baslik,
      tutar: Number(o.tutar) || 0,
      tip: o.tip,
      durum: o.durum,
      kategori: o.kategori,
      tarih: o.tarih,
    }))
    .sort((a, b) => a.tarih.localeCompare(b.tarih) || b.tutar - a.tutar)
    .slice(0, 15);

  const gecikmisAlacaklar = olaylar
    .filter((o) => o.tip === "giris" && o.durum === "Gecikmiş")
    .map((o) => ({
      baslik: o.baslik,
      tutar: Number(o.tutar) || 0,
      tarih: o.tarih,
      kategori: o.kategori,
      guven: o.guven,
    }))
    .sort((a, b) => b.tutar - a.tutar)
    .slice(0, 10);

  const beklenenTahsilatlar = olaylar
    .filter((o) => o.tip === "giris" && o.durum === "Beklenen" && o.tarih >= bugun)
    .map((o) => ({
      baslik: o.baslik,
      tutar: Number(o.tutar) || 0,
      tarih: o.tarih,
      kategori: o.kategori,
      guven: o.guven,
    }))
    .sort((a, b) => a.tarih.localeCompare(b.tarih))
    .slice(0, 10);

  const senaryoVar =
    Boolean(senaryoAciklamasi?.trim()) ||
    Number(senaryoOverrides?.tedarikciErteleGun) > 0 ||
    Number(senaryoOverrides?.tahsilatIndirYuzde) > 0;

  const mo = mevcutProjeksiyon.ozet;
  const so = senaryoProjeksiyon.ozet;

  return {
    isletmeBaglami: {
      isletmeAdi: isletmeEfektif.isletmeAdi || "",
      mevcutKasa,
      gunlukSatis,
      seciliAy: finans.seciliAy,
      riskSkoru: finans.finansalOzet?.riskSkoru,
      riskSeviyesi: finans.finansalOzet?.riskSeviyesi,
      toplamIslemSayisi: finans.ozetTablosu?.toplamIslemSayisi,
    },
    nakitAkisiOzeti: {
      seciliAy: finans.seciliAy,
      finansalOzet: finans.finansalOzet,
      ozetTablosu: finans.ozetTablosu,
      bugunOzeti: finans.bugunOzeti,
      projeksiyon30Gun: mo,
    },
    yaklasanIslemler: {
      onumuzdeki30Gun: yaklasanKayitlar,
      beklenenGirisler: finans.nakitAkisi?.beklenenGirisler || [],
      beklenenCikislar: finans.nakitAkisi?.beklenenCikislar || [],
      riskliIslemler: finans.nakitAkisi?.riskliIslemler || [],
    },
    tahsilatlar: {
      gecikmisAlacaklar,
      beklenenTahsilatlar,
      toplamGecikmisTutar: gecikmisAlacaklar.reduce((s, o) => s + o.tutar, 0),
      toplamBeklenenTutar: beklenenTahsilatlar.reduce((s, o) => s + o.tutar, 0),
    },
    hesaplananSenaryoSonucu: senaryoVar
      ? {
          senaryoAciklamasi: senaryoAciklamasi || null,
          senaryoOverrides,
          onceki: {
            minBakiye: mo.minBakiye,
            minBakiyeTarih: mo.minBakiyeTarih,
            sonBakiye: mo.sonBakiye,
            riskliGunSayisi: mo.riskliGunSayisi,
            toplamBeklenenGiris: mo.toplamBeklenenGiris,
            toplamKesinCikis: mo.toplamKesinCikis,
            toplamGecikmisAlacak: mo.toplamGecikmisAlacak,
          },
          senaryoSonrasi: {
            minBakiye: so.minBakiye,
            minBakiyeTarih: so.minBakiyeTarih,
            sonBakiye: so.sonBakiye,
            riskliGunSayisi: so.riskliGunSayisi,
            toplamBeklenenGiris: so.toplamBeklenenGiris,
            toplamKesinCikis: so.toplamKesinCikis,
            toplamGecikmisAlacak: so.toplamGecikmisAlacak,
          },
          fark: {
            minBakiye: so.minBakiye - mo.minBakiye,
            sonBakiye: so.sonBakiye - mo.sonBakiye,
            riskliGunSayisi: so.riskliGunSayisi - mo.riskliGunSayisi,
          },
        }
      : null,
  };
}

/**
 * Sohbete gönderilecek tek string: projeksiyon özeti + finans bağlamı.
 */
export function finansBaglamMetni(projeksiyon, baglam) {
  return JSON.stringify(
    {
      projeksiyon30Gun: projeksiyon?.ozet || null,
      ...baglam,
    },
    null,
    2
  );
}
