/**
 * Yaklaşan tekrarlayan / planlı işlemler için uygulama içi bildirimler.
 */

import { expandTekrarlayan } from "./nakitTahmin";

const fmtTRY = (n) =>
  new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 0 }).format(Number(n) || 0);

function bugunStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function addDays(dateStr, n) {
  const d = new Date(dateStr + "T00:00:00");
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function bildirimId(olayId, tarih, zamanTipi) {
  return `${olayId || "o"}_${tarih}_${zamanTipi}`;
}

function mesajOlustur(olay, zamanTipi) {
  const tutar = fmtTRY(olay.tutar);
  const baslik = olay.baslik || "İşlem";
  const kat = olay.kategori ? ` (${olay.kategori})` : "";
  const tekrar = olay.tekrarlama && olay.tekrarlama !== "Yok" ? ` · ${olay.tekrarlama}` : "";

  if (olay.tip === "giris") {
    if (zamanTipi === "yarin") {
      return `Yarın "${baslik}" tahsilatı planlı: ${tutar}${kat}${tekrar}.`;
    }
    return `Bugün "${baslik}" tahsilatı: ${tutar}${kat}${tekrar}.`;
  }

  if (zamanTipi === "yarin") {
    return `Yarın "${baslik}" ödemesi planlı: ${tutar}${kat}${tekrar}.`;
  }
  return `Bugün "${baslik}" ödemesi: ${tutar}${kat}${tekrar}.`;
}

function baslikOlustur(zamanTipi, tip) {
  if (zamanTipi === "yarin") {
    return tip === "giris" ? "Yarın tahsilat" : "Yarın ödeme";
  }
  return tip === "giris" ? "Bugün tahsilat" : "Bugün ödeme";
}

/**
 * @param {Array} olaylar - Firestore nakit olayları
 * @param {string} [bugun] - YYYY-MM-DD
 * @returns {Array<{ id, olayId, tarih, zamanTipi, tip, baslikKisa, mesaj, oncelik, okundu? }>}
 */
export function hesaplaBildirimler(olaylar = [], bugun = bugunStr()) {
  const yarin = addDays(bugun, 1);
  const bitis = addDays(bugun, 90);
  const bildirimler = [];
  const seen = new Set();

 	const tekrarlayanKaynak = (olaylar || []).filter(
    (o) => o.tekrarlama === "Aylık" || o.tekrarlama === "Haftalık"
  );

  const expanded = expandTekrarlayan(tekrarlayanKaynak, bugun, bitis);

  for (const o of expanded) {
    const olayId = o.id || `${o.baslik}_${o.tarih}_${o.tutar}`;
    let zamanTipi = null;
    if (o.tarih === bugun) zamanTipi = "bugun";
    else if (o.tarih === yarin) zamanTipi = "yarin";
    if (!zamanTipi) continue;

    const key = bildirimId(olayId, o.tarih, zamanTipi);
    if (seen.has(key)) continue;
    seen.add(key);

    bildirimler.push({
      id: key,
      olayId,
      tarih: o.tarih,
      zamanTipi,
      tip: o.tip || "cikis",
      baslikKisa: baslikOlustur(zamanTipi, o.tip),
      mesaj: mesajOlustur(o, zamanTipi),
      oncelik: zamanTipi === "bugun" ? 1 : 2,
      tutar: Number(o.tutar) || 0,
      kategori: o.kategori || "",
    });
  }

  // Tek seferlik gelecek Beklenen işlemler (tekrar yok)
  for (const o of olaylar || []) {
    if (o.tekrarlama && o.tekrarlama !== "Yok") continue;
    if (o.durum !== "Beklenen") continue;
    if (!o.tarih || o.tarih < bugun) continue;

    let zamanTipi = null;
    if (o.tarih === bugun) zamanTipi = "bugun";
    else if (o.tarih === yarin) zamanTipi = "yarin";
    if (!zamanTipi) continue;

    const olayId = o.id || `${o.baslik}_${o.tarih}`;
    const key = bildirimId(olayId, o.tarih, zamanTipi);
    if (seen.has(key)) continue;
    seen.add(key);

    bildirimler.push({
      id: key,
      olayId,
      tarih: o.tarih,
      zamanTipi,
      tip: o.tip || "cikis",
      baslikKisa: baslikOlustur(zamanTipi, o.tip),
      mesaj: mesajOlustur({ ...o, tekrarlama: "Yok" }, zamanTipi),
      oncelik: zamanTipi === "bugun" ? 1 : 2,
      tutar: Number(o.tutar) || 0,
      kategori: o.kategori || "",
    });
  }

  return bildirimler.sort((a, b) => {
    if (a.oncelik !== b.oncelik) return a.oncelik - b.oncelik;
    return a.tarih.localeCompare(b.tarih);
  });
}

const LS_KEY = "codeabi_bildirim_okundu";

export function okunanBildirimleriYukle(uid) {
  try {
    const raw = localStorage.getItem(`${LS_KEY}_${uid}`);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function okunanBildirimleriKaydet(uid, ids) {
  try {
    localStorage.setItem(`${LS_KEY}_${uid}`, JSON.stringify(ids));
  } catch {
    /* ignore */
  }
}

export function tumunuOkunduIsaretle(uid, bildirimler) {
  const ids = bildirimler.map((b) => b.id);
  okunanBildirimleriKaydet(uid, ids);
  return ids;
}
