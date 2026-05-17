import { GoogleGenerativeAI } from "@google/generative-ai";
import {
  buildNakitInsightPrompt,
  buildChatPrompt,
  buildSenaryoPrompt,
  buildTahsilatPrompt,
  buildDogalDilOlayPrompt,
} from "./prompts/index.js";

const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
const modelName = import.meta.env.VITE_GEMINI_MODEL || "gemini-2.0-flash";
const fallbackModelNames = (import.meta.env.VITE_GEMINI_FALLBACK_MODELS || "")
  .split(",")
  .map((m) => m.trim())
  .filter(Boolean);
const modelCandidates = [...new Set([modelName, ...fallbackModelNames])];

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

function requireClient() {
  const client = getClient();
  if (!client) {
    const err = new Error("Gemini API anahtarı ayarlanmamış. .env dosyasını kontrol edin.");
    err.code = "GEMINI_NOT_CONFIGURED";
    throw err;
  }
  return client;
}

function makeModel(client, model, temp = 0.4) {
  return client.getGenerativeModel({
    model,
    generationConfig: { temperature: temp },
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let _queue = Promise.resolve();
let _lastCallTime = 0;
const MIN_INTERVAL = 4500;
const _activeOps = new Set();

function enqueue(fn) {
  _queue = _queue.then(async () => {
    const now = Date.now();
    const elapsed = now - _lastCallTime;
    if (elapsed < MIN_INTERVAL) {
      await sleep(MIN_INTERVAL - elapsed);
    }
    _lastCallTime = Date.now();
    return fn();
  }).catch((e) => { throw e; });
  return _queue;
}

function parseRetryDelay(errMsg) {
  const m = String(errMsg).match(/retryDelay["\s:]+(\d+)s/i);
  return m ? Number(m[1]) : null;
}

function isDailyLimit(errMsg) {
  return /PerDay|GenerateRequestsPerDay/i.test(String(errMsg));
}

async function callWithRetry(fn, opKey = "default", maxRetries = 1) {
  if (_activeOps.has(opKey)) {
    throw new Error("Aynı işlem zaten çalışıyor. Lütfen bekleyin.");
  }
  _activeOps.add(opKey);

  try {
    return await enqueue(async () => {
      for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
          return await fn();
        } catch (e) {
          const msg = e?.message || e?.toString?.() || "";
          const is429 = msg.includes("429") || msg.includes("quota") || msg.includes("Quota");

          if (is429 && isDailyLimit(msg)) {
            throw new Error("Günlük API limiti aşıldı. Yarın tekrar deneyin veya yeni bir API anahtarı kullanın.");
          }

          if (is429 && attempt < maxRetries) {
            const apiDelay = parseRetryDelay(msg);
            const waitSec = apiDelay ? Math.min(apiDelay + 2, 45) : 25;
            console.warn(`Gemini rate limit, ${waitSec}s bekleniyor (API önerisi)...`);
            await sleep(waitSec * 1000);
            continue;
          }

          if (is429) {
            throw new Error("API dakika başına istek limiti aşıldı. 30 saniye bekleyip tekrar deneyin.");
          }

          throw e;
        }
      }
    });
  } finally {
    _activeOps.delete(opKey);
  }
}

function withTimeout(promise, ms, label = "İstek") {
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      setTimeout(() => reject(new Error(`${label} zaman aşımına uğradı (${Math.round(ms / 1000)} sn). Tekrar deneyin.`)), ms);
    }),
  ]);
}

async function generateWithFallback(client, prompt, { opKey, temperature = 0.4, maxRetries = 1, timeoutMs = 35000 } = {}) {
  let lastError = null;

  for (const model of modelCandidates) {
    try {
      return await callWithRetry(async () => {
        const genModel = makeModel(client, model, temperature);
        const result = await withTimeout(
          genModel.generateContent(prompt),
          timeoutMs,
          "AI yanıtı"
        );
        return {
          text: result?.response?.text?.() || "",
          model,
        };
      }, `${opKey}:${model}`, maxRetries);
    } catch (e) {
      lastError = e;
      const msg = e?.message || e?.toString?.() || "";
      const quotaOrMissing = msg.includes("limit")
        || msg.includes("quota")
        || msg.includes("429")
        || msg.includes("404")
        || msg.includes("not found")
        || msg.includes("not supported");

      if (quotaOrMissing) {
        console.warn(`Gemini model fallback: ${model} başarısız, sonraki model deneniyor.`, msg);
        continue;
      }
      throw e;
    }
  }

  throw lastError || new Error("Kullanılabilir Gemini modeli bulunamadı.");
}

export function getGeminiModelInfo() {
  return {
    primary: modelName,
    fallbacks: fallbackModelNames,
    candidates: modelCandidates,
  };
}

// ── 1) Nakit Insight (mevcut) ──────────────────────────────────────

const VALID_SEVIYE = new Set(["iyi", "uyari", "kritik"]);

export async function getNakitInsight({
  totalGelir = 0,
  totalGider = 0,
  netBakiye = 0,
  riskScore = 0,
  olaylar = [],
} = {}) {
  const client = requireClient();

  const son10 = (olaylar || [])
    .slice()
    .sort((a, b) => (b.tarih || "").localeCompare(a.tarih || ""))
    .slice(0, 10)
    .map((o) => ({
      tarih: o.tarih, baslik: o.baslik, tutar: o.tutar,
      tip: o.tip, kategori: o.kategori, durum: o.durum,
    }));

  const prompt = buildNakitInsightPrompt({
    totalGelirStr: fmtTRY(totalGelir),
    totalGiderStr: fmtTRY(totalGider),
    netBakiyeStr: fmtTRY(netBakiye),
    riskScore,
    olaySayisi: (olaylar || []).length,
    son10Json: JSON.stringify(son10, null, 2),
  });

  const { text } = await generateWithFallback(client, prompt, {
    opKey: "nakitInsight",
    temperature: 0.4,
  });
    const json = safeParseJson(text);

    if (!json) {
      const err = new Error("AI yanıtı işlenemedi, lütfen tekrar deneyin.");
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

// ── 2) Chatbot (multi-turn, düz metin) ─────────────────────────────

export async function getChatResponse({ hesaplamaMotoruSonuclari, chatHistory, soru }) {
  const client = requireClient();
  const prompt = buildChatPrompt({ hesaplamaMotoruSonuclari, chatHistory, soru });
  const { text } = await generateWithFallback(client, prompt, {
    opKey: "chat",
    temperature: 0.5,
    maxRetries: 0,
    timeoutMs: 30000,
  });
  return text || "Yanıt alınamadı.";
}

// ── 3) Senaryo Analizi (JSON) ───────────────────────────────────────

export async function getSenaryoAnalizi({ senaryoAciklamasi, projeksiyonJson, yeniProjeksiyonJson }) {
  const client = requireClient();
  const prompt = buildSenaryoPrompt({ senaryoAciklamasi, projeksiyonJson, yeniProjeksiyonJson });
  const { text } = await generateWithFallback(client, prompt, {
    opKey: "senaryo",
    temperature: 0.4,
  });
    const json = safeParseJson(text);

    if (!json) {
      const err = new Error("AI yanıtı işlenemedi, lütfen tekrar deneyin.");
      err.code = "GEMINI_INVALID_JSON";
      err.raw = text;
      throw err;
    }

    return {
      bulgular: Array.isArray(json.bulgular) ? json.bulgular.map(String) : [],
      oneri: String(json.oneri || ""),
    };
}

// ── 4) Tahsilat Mesajı (düz metin) ─────────────────────────────────

export async function getTahsilatMesaji({ musteri, tutar, gecikmeGun, ton = "profesyonel" }) {
  const client = requireClient();
  const prompt = buildTahsilatPrompt({
    musteri,
    tutarStr: fmtTRY(tutar),
    gecikmeGun,
    ton,
  });
  const { text } = await generateWithFallback(client, prompt, {
    opKey: "tahsilat",
    temperature: 0.6,
  });
  return text || "Mesaj oluşturulamadı.";
}

// ── 5) Doğal Dil → Nakit Olayı (JSON) ──────────────────────────────

const VALID_TIP = new Set(["giris", "cikis"]);
const VALID_KATEGORI = new Set(["Kira", "Maaş", "Tedarikçi", "Satış", "Fatura", "Diğer"]);
const VALID_DURUM = new Set(["Kesin", "Beklenen", "Gecikmiş"]);
const VALID_TEKRARLAMA = new Set(["Yok", "Aylık", "Haftalık"]);
const VALID_GUVEN = new Set(["Yüksek", "Orta", "Düşük"]);

export async function parseMetindenOlay(metin) {
  const client = requireClient();
  const referansTarihi = new Date().toISOString().slice(0, 10);
  const prompt = buildDogalDilOlayPrompt({ metin, referansTarihi });
  const { text } = await generateWithFallback(client, prompt, {
    opKey: "parseMetin",
    temperature: 0.3,
  });
    const json = safeParseJson(text);

    if (!json || !json.baslik || !json.tutar) {
      const err = new Error("Metin çözümlenemedi. Lütfen daha açık bir şekilde yazın (ör: 'Yarın tedarikçiye 15.000 TL ödeme').");
      err.code = "GEMINI_PARSE_FAILED";
      err.raw = text;
      throw err;
    }

    return {
      baslik: String(json.baslik).slice(0, 100),
      tutar: Math.abs(Number(json.tutar)) || 0,
      tip: VALID_TIP.has(json.tip) ? json.tip : "cikis",
      kategori: VALID_KATEGORI.has(json.kategori) ? json.kategori : "Diğer",
      tarih: /^\d{4}-\d{2}-\d{2}$/.test(json.tarih) ? json.tarih : referansTarihi,
      durum: VALID_DURUM.has(json.durum) ? json.durum : "Beklenen",
      tekrarlama: VALID_TEKRARLAMA.has(json.tekrarlama) ? json.tekrarlama : "Yok",
      guven: VALID_GUVEN.has(json.guven) ? json.guven : "Orta",
      eminlik: Math.min(1, Math.max(0, Number(json.eminlik) || 0.5)),
      not: String(json.not || "").slice(0, 200),
    };
}
