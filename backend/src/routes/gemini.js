import { Router } from 'express';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { requireAuth } from '../middleware/auth.js';
import {
  buildNakitInsightPrompt,
  buildChatPrompt,
  buildSenaryoPrompt,
  buildTahsilatPrompt,
  buildDogalDilOlayPrompt,
  buildDonemselAnalizPrompt,
  buildGenelDurumAnalizPrompt,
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

async function callGemini(prompt, { temperature = 0.4, opKey = 'default', timeoutMs = 35000, maxOutputTokens = 2048 } = {}) {
  const client = getClient();
  let lastErr = null;

  for (const model of modelCandidates) {
    try {
      const genModel = client.getGenerativeModel({
        model,
        generationConfig: { temperature, maxOutputTokens },
      });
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
    const {
      totalGelir = 0, totalGider = 0, netBakiye = 0, riskScore = 0, olaylar = [],
      insightBaglam = {},
    } = req.body;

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
      gecikmisAlacakSayisi: Number(insightBaglam.gecikmisAlacakSayisi) || 0,
      gecikmisAlacakTutar: String(insightBaglam.gecikmisAlacakTutar || '0 ₺'),
      bugunVadesiGelenSayisi: Number(insightBaglam.bugunVadesiGelenSayisi) || 0,
      bugunVadesiGelenTutar: String(insightBaglam.bugunVadesiGelenTutar || '0 ₺'),
      yarinVadesiGelenSayisi: Number(insightBaglam.yarinVadesiGelenSayisi) || 0,
      yarinVadesiGelenTutar: String(insightBaglam.yarinVadesiGelenTutar || '0 ₺'),
      projeksiyonMinKasa: insightBaglam.projeksiyonMinKasa ?? null,
      projeksiyonMinKasaTarih: insightBaglam.projeksiyonMinKasaTarih || null,
      enYogunGiderKategorisi: insightBaglam.enYogunGiderKategorisi || null,
      enYogunGiderYuzde: insightBaglam.enYogunGiderYuzde ?? null,
      mevcutKasa: String(insightBaglam.mevcutKasa || '0 ₺'),
      beklenenGelirToplam: String(insightBaglam.beklenenGelirToplam || '0 ₺'),
      beklenenGiderToplam: String(insightBaglam.beklenenGiderToplam || '0 ₺'),
      gunSaati: String(insightBaglam.gunSaati || 'gunduz'),
      sonGosterilenMesaj: String(insightBaglam.sonGosterilenMesaj || ''),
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
    const text = await callGemini(prompt, { opKey: 'chat', temperature: 0.35, timeoutMs: 45000, maxOutputTokens: 4096 });
    return res.json({ text: text || 'Yanıt alınamadı.' });
  } catch (e) {
    console.error('[/gemini/chat]', e.message);
    return res.status(500).json({ error: e.message });
  }
});

// ── 3) Senaryo Analizi ────────────────────────────────────────────────
router.post('/senaryo', async (req, res) => {
  try {
    const {
      senaryoAciklamasi,
      isletmeBaglami,
      nakitAkisiOzeti,
      yaklasanIslemler,
      tahsilatlar,
      hesaplananSenaryoSonucu,
    } = req.body;

    const prompt = buildSenaryoPrompt({
      senaryoAciklamasi,
      isletmeBaglami,
      nakitAkisiOzeti,
      yaklasanIslemler,
      tahsilatlar,
      hesaplananSenaryoSonucu,
    });
    const text = await callGemini(prompt, { opKey: 'senaryo', temperature: 0.4 });
    const json = safeParseJson(text);
    if (!json) return res.status(502).json({ error: 'AI yanıtı işlenemedi.' });

    const aksiyonlar = Array.isArray(json.aksiyonlar)
      ? json.aksiyonlar.map(String).slice(0, 4)
      : [];

    return res.json({
      senaryoYorumu: String(json.senaryoYorumu || ''),
      nakitEtkisi: String(json.nakitEtkisi || ''),
      kritikNokta: String(json.kritikNokta || ''),
      aksiyonlar,
      kisaSonuc: String(json.kisaSonuc || ''),
      bulgular: [
        json.senaryoYorumu,
        json.nakitEtkisi,
        json.kritikNokta,
      ].filter(Boolean).map(String),
      oneri: [aksiyonlar.join(' '), json.kisaSonuc].filter(Boolean).join(' '),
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

// ── 6) Dönemsel Analiz (günlük / haftalık / aylık) ──────────────────
router.post('/donemsel-analiz', async (req, res) => {
  try {
    const { donem = 'aylik', finansBaglami, projeksiyonOzet } = req.body || {};
    if (!finansBaglami) {
      return res.status(400).json({ error: 'finansBaglami alanı gereklidir.' });
    }
    const VALID_DONEM = new Set(['gunluk', 'haftalik', 'aylik']);
    const safeDonem = VALID_DONEM.has(donem) ? donem : 'aylik';

    const finansBaglamiJson = typeof finansBaglami === 'string'
      ? finansBaglami
      : JSON.stringify(finansBaglami, null, 2);
    const projeksiyonJson = projeksiyonOzet == null
      ? '{}'
      : typeof projeksiyonOzet === 'string'
        ? projeksiyonOzet
        : JSON.stringify(projeksiyonOzet, null, 2);

    const prompt = buildDonemselAnalizPrompt({
      donem: safeDonem,
      finansBaglamiJson,
      projeksiyonJson,
    });

    const text = await callGemini(prompt, {
      opKey: `donemselAnaliz:${safeDonem}`,
      temperature: 0.4,
      timeoutMs: 35000,
    });

    const json = safeParseJson(text);
    if (!json) return res.status(502).json({ error: 'AI yanıtı işlenemedi.' });

    const VALID_SEVIYE = new Set(['iyi', 'uyari', 'kritik']);

    const arr = (v, max = 8) =>
      Array.isArray(v) ? v.slice(0, max).map((x) => String(x || '').slice(0, 240)).filter(Boolean) : [];

    const sa = (json.sistemAnalizi && typeof json.sistemAnalizi === 'object') ? json.sistemAnalizi : {};
    const kritik = arr(sa.kritikKategoriler, 5);

    return res.json({
      donem: safeDonem,
      baslik: String(json.baslik || 'Dönemsel Analiz').slice(0, 80),
      seviye: VALID_SEVIYE.has(json.seviye) ? json.seviye : 'uyari',
      ozet: String(json.ozet || '').slice(0, 480),
      bulgular: arr(json.bulgular, 8),
      oneriler: arr(json.oneriler, 6),
      sistemAnalizi: {
        donem: String(sa.donem || '').slice(0, 60),
        toplamGelir: String(sa.toplamGelir || '').slice(0, 32),
        toplamGider: String(sa.toplamGider || '').slice(0, 32),
        netNakit: String(sa.netNakit || '').slice(0, 32),
        riskSkoru: Number.isFinite(Number(sa.riskSkoru)) ? Number(sa.riskSkoru) : null,
        riskSeviyesi: String(sa.riskSeviyesi || '').slice(0, 16),
        kritikKategoriler: kritik,
      },
      sonrakiSoru: String(json.sonrakiSoru || '').slice(0, 160),
    });
  } catch (e) {
    console.error('[/gemini/donemsel-analiz]', e.message);
    return res.status(500).json({ error: e.message });
  }
});

// ── 7) Genel Durum Analizi (holistik / SWOT / yol haritası) ─────────
router.post('/genel-durum', async (req, res) => {
  try {
    const { finansBaglami, projeksiyonOzet } = req.body || {};
    if (!finansBaglami) {
      return res.status(400).json({ error: 'finansBaglami alanı gereklidir.' });
    }

    const finansBaglamiJson = typeof finansBaglami === 'string'
      ? finansBaglami
      : JSON.stringify(finansBaglami, null, 2);
    const projeksiyonJson = projeksiyonOzet == null
      ? '{}'
      : typeof projeksiyonOzet === 'string'
        ? projeksiyonOzet
        : JSON.stringify(projeksiyonOzet, null, 2);

    const prompt = buildGenelDurumAnalizPrompt({ finansBaglamiJson, projeksiyonJson });

    const text = await callGemini(prompt, {
      opKey: 'genelDurumAnaliz',
      temperature: 0.45,
      timeoutMs: 40000,
    });

    const json = safeParseJson(text);
    if (!json) return res.status(502).json({ error: 'AI yanıtı işlenemedi.' });

    const VALID_SEVIYE = new Set(['iyi', 'uyari', 'kritik']);
    const arr = (v, max = 6) =>
      Array.isArray(v) ? v.slice(0, max).map((x) => String(x || '').slice(0, 260)).filter(Boolean) : [];

    const strat = Array.isArray(json.stratejik)
      ? json.stratejik.slice(0, 5).map((s) => ({
          alan: String(s?.alan || '').slice(0, 32),
          aksiyon: String(s?.aksiyon || '').slice(0, 280),
          etki: String(s?.etki || '').slice(0, 200),
        }))
      : [];

    const yol = (json.yolHaritasi && typeof json.yolHaritasi === 'object') ? json.yolHaritasi : {};
    const kpi = (json.kpi && typeof json.kpi === 'object') ? json.kpi : {};

    const skor = Math.max(0, Math.min(100, Math.round(Number(json.saglikSkoru) || 0)));

    return res.json({
      baslik: String(json.baslik || 'Genel Nakit Sağlığı').slice(0, 80),
      saglikSkoru: skor,
      saglikSeviyesi: VALID_SEVIYE.has(json.saglikSeviyesi) ? json.saglikSeviyesi : 'uyari',
      genelOzet: String(json.genelOzet || '').slice(0, 600),
      guclu: arr(json.guclu, 6),
      zayif: arr(json.zayif, 6),
      firsat: arr(json.firsat, 6),
      tehdit: arr(json.tehdit, 6),
      stratejik: strat,
      yolHaritasi: {
        k30: arr(yol.k30, 5),
        k60: arr(yol.k60, 5),
        k90: arr(yol.k90, 5),
      },
      kpi: {
        likidite: String(kpi.likidite || '').slice(0, 200),
        karlilik: String(kpi.karlilik || '').slice(0, 200),
        tahsilatHizi: String(kpi.tahsilatHizi || '').slice(0, 200),
        giderEsneklik: String(kpi.giderEsneklik || '').slice(0, 200),
      },
      kapanis: String(json.kapanis || '').slice(0, 240),
    });
  } catch (e) {
    console.error('[/gemini/genel-durum]', e.message);
    return res.status(500).json({ error: e.message });
  }
});

export default router;
