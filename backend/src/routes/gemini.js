import { Router } from 'express';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { requireAuth } from '../middleware/auth.js';
import {
  buildNakitInsightPrompt,
  buildChatPrompt,
  buildSenaryoPrompt,
  buildTahsilatPrompt,
  buildDogalDilOlayPrompt,
} from '../prompts/index.js';

const router = Router();

// ── Gemini istemcisi ──────────────────────────────────────────────────
const apiKey = process.env.GEMINI_API_KEY;
const modelName = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
const fallbackModels = (process.env.GEMINI_FALLBACK_MODELS || '')
  .split(',')
  .map((m) => m.trim())
  .filter(Boolean);
const modelCandidates = [...new Set([modelName, ...fallbackModels])];

function getClient() {
  if (!apiKey) throw new Error('GEMINI_API_KEY ortam değişkeni ayarlanmamış.');
  return new GoogleGenerativeAI(apiKey);
}

// ── Yardımcılar ───────────────────────────────────────────────────────
const fmtTRY = (n) =>
  new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', maximumFractionDigits: 0 }).format(n || 0);

function safeParseJson(text) {
  if (!text) return null;
  let raw = String(text).trim();
  if (raw.startsWith('```')) raw = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
  try { return JSON.parse(raw); } catch { /* devam */ }
  const s = raw.indexOf('{'), e = raw.lastIndexOf('}');
  if (s >= 0 && e > s) {
    try { return JSON.parse(raw.slice(s, e + 1)); } catch { /* devam */ }
  }
  return null;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function callGemini(prompt, { temperature = 0.4, opKey = 'default', timeoutMs = 35000 } = {}) {
  const client = getClient();
  let lastErr = null;

  for (const model of modelCandidates) {
    try {
      const genModel = client.getGenerativeModel({ model, generationConfig: { temperature } });
      const result = await Promise.race([
        genModel.generateContent(prompt),
        new Promise((_, rej) => setTimeout(() => rej(new Error('Zaman aşımı')), timeoutMs)),
      ]);
      return result?.response?.text?.() || '';
    } catch (e) {
      lastErr = e;
      const msg = String(e?.message || '');
      const isQuota = msg.includes('429') || msg.includes('quota') || msg.includes('Quota');
      const isNotFound = msg.includes('404') || msg.includes('not found') || msg.includes('not supported');
      if (isQuota || isNotFound) {
        console.warn(`[Gemini] ${model} başarısız (${opKey}), sonraki deneniyor:`, msg.slice(0, 80));
        if (isQuota) await sleep(3000);
        continue;
      }
      throw e;
    }
  }
  throw lastErr || new Error('Kullanılabilir Gemini modeli bulunamadı.');
}

// ── Tüm rotalar Firebase auth gerektirir ─────────────────────────────
router.use(requireAuth);

// ── 1) Nakit Insight ──────────────────────────────────────────────────
router.post('/nakit-insight', async (req, res) => {
  try {
    const { totalGelir = 0, totalGider = 0, netBakiye = 0, riskScore = 0, olaylar = [] } = req.body;

    const son10 = [...(olaylar)]
      .sort((a, b) => (b.tarih || '').localeCompare(a.tarih || ''))
      .slice(0, 10)
      .map(({ tarih, baslik, tutar, tip, kategori, durum }) => ({ tarih, baslik, tutar, tip, kategori, durum }));

    const prompt = buildNakitInsightPrompt({
      totalGelirStr: fmtTRY(totalGelir),
      totalGiderStr: fmtTRY(totalGider),
      netBakiyeStr:  fmtTRY(netBakiye),
      riskScore,
      olaySayisi: olaylar.length,
      son10Json: JSON.stringify(son10, null, 2),
    });

    const text = await callGemini(prompt, { opKey: 'nakitInsight' });
    const json = safeParseJson(text);
    if (!json) return res.status(502).json({ error: 'AI yanıtı işlenemedi.' });

    const VALID_SEVIYE = new Set(['iyi', 'uyari', 'kritik']);
    return res.json({
      baslik: String(json.baslik || 'Nakit Analizi').slice(0, 60),
      mesaj:  String(json.mesaj || '').slice(0, 320),
      seviye: VALID_SEVIYE.has(json.seviye) ? json.seviye : 'uyari',
    });
  } catch (e) {
    console.error('[/gemini/nakit-insight]', e.message);
    return res.status(500).json({ error: e.message });
  }
});

// ── 2) Chatbot ────────────────────────────────────────────────────────
router.post('/chat', async (req, res) => {
  try {
    const { hesaplamaMotoruSonuclari, chatHistory, soru } = req.body;
    if (!soru) return res.status(400).json({ error: 'soru alanı gereklidir.' });

    const prompt = buildChatPrompt({ hesaplamaMotoruSonuclari, chatHistory, soru });
    const text = await callGemini(prompt, { opKey: 'chat', temperature: 0.5, timeoutMs: 30000 });
    return res.json({ text: text || 'Yanıt alınamadı.' });
  } catch (e) {
    console.error('[/gemini/chat]', e.message);
    return res.status(500).json({ error: e.message });
  }
});

// ── 3) Senaryo Analizi ────────────────────────────────────────────────
router.post('/senaryo', async (req, res) => {
  try {
    const { senaryoAciklamasi, projeksiyonJson, yeniProjeksiyonJson } = req.body;
    const prompt = buildSenaryoPrompt({ senaryoAciklamasi, projeksiyonJson, yeniProjeksiyonJson });
    const text = await callGemini(prompt, { opKey: 'senaryo' });
    const json = safeParseJson(text);
    if (!json) return res.status(502).json({ error: 'AI yanıtı işlenemedi.' });

    return res.json({
      bulgular: Array.isArray(json.bulgular) ? json.bulgular.map(String) : [],
      oneri: String(json.oneri || ''),
    });
  } catch (e) {
    console.error('[/gemini/senaryo]', e.message);
    return res.status(500).json({ error: e.message });
  }
});

// ── 4) Tahsilat Mesajı ────────────────────────────────────────────────
router.post('/tahsilat', async (req, res) => {
  try {
    const { musteri, tutar, gecikmeGun, ton = 'profesyonel' } = req.body;
    const prompt = buildTahsilatPrompt({ musteri, tutarStr: fmtTRY(tutar), gecikmeGun, ton });
    const text = await callGemini(prompt, { opKey: 'tahsilat', temperature: 0.6 });
    return res.json({ text: text || 'Mesaj oluşturulamadı.' });
  } catch (e) {
    console.error('[/gemini/tahsilat]', e.message);
    return res.status(500).json({ error: e.message });
  }
});

// ── 5) Doğal Dil → Nakit Olayı ───────────────────────────────────────
router.post('/parse-metin', async (req, res) => {
  try {
    const { metin } = req.body;
    if (!metin) return res.status(400).json({ error: 'metin alanı gereklidir.' });

    const referansTarihi = new Date().toISOString().slice(0, 10);
    const prompt = buildDogalDilOlayPrompt({ metin, referansTarihi });
    const text = await callGemini(prompt, { opKey: 'parseMetin', temperature: 0.3 });
    const json = safeParseJson(text);

    if (!json || !json.baslik || !json.tutar) {
      return res.status(422).json({ error: 'Metin çözümlenemedi. Daha açık bir şekilde yazın.' });
    }

    const VALID_TIP        = new Set(['giris', 'cikis']);
    const VALID_KATEGORI   = new Set(['Kira', 'Maaş', 'Tedarikçi', 'Satış', 'Fatura', 'Diğer']);
    const VALID_DURUM      = new Set(['Kesin', 'Beklenen', 'Gecikmiş']);
    const VALID_TEKRARLAMA = new Set(['Yok', 'Aylık', 'Haftalık']);
    const VALID_GUVEN      = new Set(['Yüksek', 'Orta', 'Düşük']);

    return res.json({
      baslik:      String(json.baslik).slice(0, 100),
      tutar:       Math.abs(Number(json.tutar)) || 0,
      tip:         VALID_TIP.has(json.tip) ? json.tip : 'cikis',
      kategori:    VALID_KATEGORI.has(json.kategori) ? json.kategori : 'Diğer',
      tarih:       /^\d{4}-\d{2}-\d{2}$/.test(json.tarih) ? json.tarih : referansTarihi,
      durum:       VALID_DURUM.has(json.durum) ? json.durum : 'Beklenen',
      tekrarlama:  VALID_TEKRARLAMA.has(json.tekrarlama) ? json.tekrarlama : 'Yok',
      guven:       VALID_GUVEN.has(json.guven) ? json.guven : 'Orta',
      eminlik:     Math.min(1, Math.max(0, Number(json.eminlik) || 0.5)),
      not:         String(json.not || '').slice(0, 200),
    });
  } catch (e) {
    console.error('[/gemini/parse-metin]', e.message);
    return res.status(500).json({ error: e.message });
  }
});

export default router;
