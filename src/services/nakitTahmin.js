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
function expandTekrarlayan(olaylar, baslangic, bitis) {
  const expanded = [];

  for (const olay of olaylar) {
    if (!olay.tekrarlama || olay.tekrarlama === "Yok") {
      expanded.push(olay);
      continue;
    }

    expanded.push(olay);

    const stepDays = olay.tekrarlama === "Haftalık" ? 7 : 30;
    let sonrakiTarih = addDays(olay.tarih, stepDays);

    while (sonrakiTarih <= bitis) {
      if (sonrakiTarih >= baslangic) {
        expanded.push({ ...olay, tarih: sonrakiTarih, _tekrarKopya: true });
      }
      sonrakiTarih = addDays(sonrakiTarih, stepDays);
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
