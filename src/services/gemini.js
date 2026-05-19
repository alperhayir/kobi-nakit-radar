import { auth } from "../firebase";

const BACKEND_URL = (import.meta.env.VITE_BACKEND_URL || "http://localhost:3001").replace(/\/$/, "");

export function isGeminiConfigured() {
  return Boolean(BACKEND_URL);
}

async function getIdToken() {
  const user = auth.currentUser;
  if (!user) throw new Error("Oturum bulunamadı. Lütfen tekrar giriş yapın.");
  return user.getIdToken();
}

async function apiPost(path, body) {
  const token = await getIdToken();
  const res = await fetch(`${BACKEND_URL}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) {
    const err = new Error(data.error || "Sunucu hatası.");
    err.code = `HTTP_${res.status}`;
    throw err;
  }
  return data;
}

// ── 1) Nakit Insight ─────────────────────────────────────────────────
export async function getNakitInsight({ totalGelir = 0, totalGider = 0, netBakiye = 0, riskScore = 0, olaylar = [], insightBaglam = {} } = {}) {
  return apiPost("/api/gemini/nakit-insight", { totalGelir, totalGider, netBakiye, riskScore, olaylar, insightBaglam });
}

// ── 2) Chatbot ────────────────────────────────────────────────────────
export async function getChatResponse({ hesaplamaMotoruSonuclari, chatHistory, soru }) {
  const data = await apiPost("/api/gemini/chat", { hesaplamaMotoruSonuclari, chatHistory, soru });
  return data.text || "Yanıt alınamadı.";
}

// ── 3) Senaryo Analizi ────────────────────────────────────────────────
export async function getSenaryoAnalizi({ senaryoAciklamasi, projeksiyonJson, yeniProjeksiyonJson }) {
  return apiPost("/api/gemini/senaryo", { senaryoAciklamasi, projeksiyonJson, yeniProjeksiyonJson });
}

// ── 4) Tahsilat Mesajı ────────────────────────────────────────────────
export async function getTahsilatMesaji({ musteri, tutar, gecikmeGun, ton = "profesyonel" }) {
  const data = await apiPost("/api/gemini/tahsilat", { musteri, tutar, gecikmeGun, ton });
  return data.text || "Mesaj oluşturulamadı.";
}

// ── 5) Doğal Dil → Nakit Olayı ───────────────────────────────────────
export async function parseMetindenOlay(metin) {
  return apiPost("/api/gemini/parse-metin", { metin });
}

// ── 6) Dönemsel Analiz (günlük / haftalık / aylık) ───────────────────
export async function getDonemselAnaliz({ donem, finansBaglami, projeksiyonOzet }) {
  return apiPost("/api/gemini/donemsel-analiz", { donem, finansBaglami, projeksiyonOzet });
}

// ── 7) Genel Durum Analizi (holistik / SWOT / yol haritası) ─────────
export async function getGenelDurumAnaliz({ finansBaglami, projeksiyonOzet }) {
  return apiPost("/api/gemini/genel-durum", { finansBaglami, projeksiyonOzet });
}
