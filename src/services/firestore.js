import {
  doc, getDoc, setDoc, addDoc, updateDoc, deleteDoc,
  collection, query, orderBy, onSnapshot, serverTimestamp,
  getDocs, writeBatch,
} from "firebase/firestore";
import { db } from "../firebase";

// ── Refs ────────────────────────────────────────────────────────────
const userRef = (uid) => doc(db, "users", uid);
const olaylarCol = (uid) => collection(db, "users", uid, "nakitOlaylari");
const olayRef = (uid, olayId) => doc(db, "users", uid, "nakitOlaylari", olayId);
const chatCol = (uid) => collection(db, "users", uid, "chatGecmisi");

// ── İşletme Bilgileri ───────────────────────────────────────────────
export async function getIsletmeBilgileri(uid) {
  const snap = await getDoc(userRef(uid));
  return snap.exists() ? snap.data() : null;
}

export async function saveIsletmeBilgileri(uid, data) {
  await setDoc(userRef(uid), { ...data, updatedAt: serverTimestamp() }, { merge: true });
}

/** Yeni kullanıcı için boş profil (demo veri yok). */
export async function ensureUserProfile(uid) {
  const snap = await getDoc(userRef(uid));
  if (snap.exists()) return false;
  await setDoc(userRef(uid), {
    isletmeAdi: "",
    mevcutKasa: 0,
    gunlukSatis: 0,
    createdAt: serverTimestamp(),
  });
  return true;
}

// ── Nakit Olayları CRUD ─────────────────────────────────────────────
export async function addNakitOlay(uid, olay) {
  return addDoc(olaylarCol(uid), { ...olay, createdAt: serverTimestamp() });
}

export async function updateNakitOlay(uid, olayId, data) {
  await updateDoc(olayRef(uid, olayId), { ...data, updatedAt: serverTimestamp() });
}

export async function deleteNakitOlay(uid, olayId) {
  await deleteDoc(olayRef(uid, olayId));
}

// ── Real-time Listener ──────────────────────────────────────────────
export function subscribeToNakitOlaylari(uid, callback, onError) {
  const q = query(olaylarCol(uid), orderBy("tarih", "asc"));
  return onSnapshot(
    q,
    (snapshot) => {
      const olaylar = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      callback(olaylar);
    },
    (err) => onError?.(err)
  );
}

// ── Chat Geçmişi ───────────────────────────────────────────────────
export async function addChatMessage(uid, msg) {
  return addDoc(chatCol(uid), { ...msg, createdAt: serverTimestamp() });
}

export function subscribeToChatGecmisi(uid, callback, onError) {
  const q = query(chatCol(uid), orderBy("createdAt", "asc"));
  return onSnapshot(
    q,
    (snapshot) => {
      const messages = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      callback(messages);
    },
    (err) => onError?.(err)
  );
}

export async function clearChatGecmisi(uid) {
  const snap = await getDocs(chatCol(uid));
  if (snap.empty) return;
  const batch = writeBatch(db);
  snap.docs.forEach((d) => batch.delete(d.ref));
  await batch.commit();
}
