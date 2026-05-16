import { GoogleGenerativeAI } from "@google/generative-ai";

const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
const modelName = import.meta.env.VITE_GEMINI_MODEL || "gemini-1.5-flash";

let cachedClient = null;

function getClient() {
  if (!apiKey || apiKey === "your_gemini_api_key_here") return null;
  if (!cachedClient) {
    cachedClient = new GoogleGenerativeAI(apiKey);
  }
  return cachedClient;
}

export function isGeminiConfigured() {
  return Boolean(apiKey) && apiKey !== "your_gemini_api_key_here";
}

const fmtTRY = (n) => {
  try {
    return new Intl.NumberFormat("tr-TR", {
      style: "currency",
      currency: "TRY",
      maximumFractionDigits: 0,
    }).format(n || 0);
  } catch {
    return `${n} TRY`;
  }
};

function buildPrompt({ totalGelir, totalGider, netBakiye, riskScore, olaylar }) {
  const son10 = (olaylar || [])
    .slice()
    .sort((a, b) => (b.tarih || "").localeCompare(a.tarih || ""))
    .slice(0, 10)
    .map((o) => ({
      tarih: o.tarih,
      baslik: o.baslik,
      tutar: o.tutar,
      tip: o.tip,
      kategori: o.kategori,
      durum: o.durum,
    }));

  return `Sen bir KOBİ finans danışmanısın. Aşağıdaki nakit akış verilerini analiz et ve
işletmeye SADECE Türkçe, kısa, eyleme dönük TEK bir öneri/uyarı üret.

VERİ:
- Toplam Gelir: ${fmtTRY(totalGelir)}
- Toplam Gider: ${fmtTRY(totalGider)}
- Net Bakiye: ${fmtTRY(netBakiye)}
- Risk Skoru (gider/gelir %): ${riskScore}
- Toplam Olay Adedi: ${(olaylar || []).length}
- Son 10 Olay (JSON):
${JSON.stringify(son10, null, 2)}

KURALLAR:
1) En kritik tek bir bulguyu belirle (yoğun gider kategorisi, gecikmiş alacak,
   düzensiz akış, riskli ay vs.). Genel klişeden kaçın.
2) "mesaj" en fazla 240 karakter, akıcı bir Türkçe cümle.
3) "seviye" SADECE şu üç değerden biri olabilir:
   - "iyi"    : risk skoru < 60 ve net bakiye pozitifse
   - "uyari"  : risk skoru 60-85 arası veya kategori dengesi sorunlu
   - "kritik" : risk skoru > 85 veya net bakiye negatifse
4) Sayısal değerleri (TRY, %) gerektikçe metnin içinde geç.
5) Çıktıyı YALNIZCA aşağıdaki JSON formatında ver. Başka bir metin, açıklama,
   markdown kod bloğu veya yorum EKLEME.

ÇIKTI ŞEMASI (JSON):
{
  "baslik": "kısa başlık (en fazla 40 karakter)",
  "mesaj": "tek cümle, Türkçe, somut öneri",
  "seviye": "iyi" | "uyari" | "kritik"
}`;
}

function safeParseJson(text) {
  if (!text) return null;
  let raw = String(text).trim();
  if (raw.startsWith("```")) {
    raw = raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "");
  }
  try {
    return JSON.parse(raw);
  } catch {
    const start = raw.indexOf("{");
    const end = raw.lastIndexOf("}");
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(raw.slice(start, end + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

const VALID_SEVIYE = new Set(["iyi", "uyari", "kritik"]);

/**
 * Nakit akışı verilerini Gemini'ye gönderir, tek bir öneri/uyarı döndürür.
 * @returns {Promise<{baslik:string, mesaj:string, seviye:'iyi'|'uyari'|'kritik'}>}
 */
export async function getNakitInsight({
  totalGelir = 0,
  totalGider = 0,
  netBakiye = 0,
  riskScore = 0,
  olaylar = [],
} = {}) {
  const client = getClient();
  if (!client) {
    const err = new Error("GEMINI_NOT_CONFIGURED");
    err.code = "GEMINI_NOT_CONFIGURED";
    throw err;
  }

  const prompt = buildPrompt({ totalGelir, totalGider, netBakiye, riskScore, olaylar });
  const model = client.getGenerativeModel({
    model: modelName,
    generationConfig: {
      responseMimeType: "application/json",
      temperature: 0.4,
    },
  });

  const result = await model.generateContent(prompt);
  const text = result?.response?.text?.() || "";
  const json = safeParseJson(text);

  if (!json) {
    const err = new Error("GEMINI_INVALID_JSON");
    err.code = "GEMINI_INVALID_JSON";
    err.raw = text;
    throw err;
  }

  return {
    baslik: String(json.baslik || "Nakit Analizi").slice(0, 60),
    mesaj: String(json.mesaj || "").slice(0, 320),
    seviye: VALID_SEVIYE.has(json.seviye) ? json.seviye : "uyari",
  };
}
