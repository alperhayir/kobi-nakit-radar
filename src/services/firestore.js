import {
  doc, getDoc, setDoc, addDoc, updateDoc, deleteDoc,
  collection, query, orderBy, onSnapshot, serverTimestamp
} from "firebase/firestore";
import { db } from "../firebase";

// ── Refs ────────────────────────────────────────────────────────────
const userRef = (uid) => doc(db, "users", uid);
const olaylarCol = (uid) => collection(db, "users", uid, "nakitOlaylari");
const olayRef = (uid, olayId) => doc(db, "users", uid, "nakitOlaylari", olayId);

// ── İşletme Bilgileri ───────────────────────────────────────────────
export async function getIsletmeBilgileri(uid) {
  const snap = await getDoc(userRef(uid));
  return snap.exists() ? snap.data() : null;
}

export async function saveIsletmeBilgileri(uid, data) {
  await setDoc(userRef(uid), data, { merge: true });
}

// ── Nakit Olayları CRUD ─────────────────────────────────────────────
export async function addNakitOlay(uid, olay) {
  return addDoc(olaylarCol(uid), { ...olay, createdAt: serverTimestamp() });
}

export async function updateNakitOlay(uid, olayId, data) {
  await updateDoc(olayRef(uid, olayId), data);
}

export async function deleteNakitOlay(uid, olayId) {
  await deleteDoc(olayRef(uid, olayId));
}

// ── Real-time Listener ──────────────────────────────────────────────
export function subscribeToNakitOlaylari(uid, callback) {
  const q = query(olaylarCol(uid), orderBy("createdAt", "desc"));
  return onSnapshot(q, (snapshot) => {
    const olaylar = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    callback(olaylar);
  });
}

// ── Demo Verisi Seed ────────────────────────────────────────────────
const DEMO_ISLETME = {
  isletmeAdi: "Radar Kahve & Bistro",
  mevcutKasa: 52000,
  gunlukSatis: 8000,
};

const DEMO_OLAYLAR = [
  { baslik: "Aylık Kira Ödemesi", tutar: 25000, tip: "cikis", kategori: "Kira", tarih: "2026-05-01", durum: "Kesin", tekrarlama: "Aylık", guven: "Yüksek" },
  { baslik: "Personel Maaşları", tutar: 80000, tip: "cikis", kategori: "Maaş", tarih: "2026-05-01", durum: "Kesin", tekrarlama: "Aylık", guven: "Yüksek" },
  { baslik: "Haftalık Satış Geliri", tutar: 85000, tip: "giris", kategori: "Satış", tarih: "2026-05-03", durum: "Kesin", tekrarlama: "Haftalık", guven: "Yüksek" },
  { baslik: "Tedarikçi Ödemesi – A Firması", tutar: 32000, tip: "cikis", kategori: "Tedarikçi", tarih: "2026-05-10", durum: "Beklenen", tekrarlama: "Yok", guven: "Orta" },
  { baslik: "Elektrik & Doğalgaz Faturası", tutar: 8500, tip: "cikis", kategori: "Fatura", tarih: "2026-05-15", durum: "Beklenen", tekrarlama: "Aylık", guven: "Orta" },
  { baslik: "Beklenen Müşteri Ödemesi", tutar: 60000, tip: "giris", kategori: "Satış", tarih: "2026-05-18", durum: "Beklenen", tekrarlama: "Yok", guven: "Orta" },
  { baslik: "Gecikmiş Alacak – B Müşterisi", tutar: 35000, tip: "giris", kategori: "Diğer", tarih: "2026-04-28", durum: "Gecikmiş", tekrarlama: "Yok", guven: "Düşük" },
  { baslik: "Tedarikçi Ödemesi – C Firması", tutar: 40000, tip: "cikis", kategori: "Tedarikçi", tarih: "2026-05-20", durum: "Kesin", tekrarlama: "Yok", guven: "Yüksek" },
  { baslik: "Toptan Satış Geliri", tutar: 210000, tip: "giris", kategori: "Satış", tarih: "2026-05-25", durum: "Beklenen", tekrarlama: "Yok", guven: "Düşük" },
];

export async function seedDemoDataIfNeeded(uid) {
  const snap = await getDoc(userRef(uid));
  if (snap.exists()) return false;

  await setDoc(userRef(uid), { ...DEMO_ISLETME, createdAt: serverTimestamp() });

  const col = olaylarCol(uid);
  const promises = DEMO_OLAYLAR.map((o) =>
    addDoc(col, { ...o, createdAt: serverTimestamp() })
  );
  await Promise.all(promises);
  return true;
}
