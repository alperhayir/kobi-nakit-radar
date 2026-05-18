import { Router } from 'express';
import admin from '../firebaseAdmin.js';

const router = Router();

// Bellek içi OTP deposu: email → { code, expiry }
// Not: Sunucu yeniden başlayınca temizlenir (tek sunucu için yeterli)
const otpStore = new Map();

// ── POST /api/otp/send ──
router.post('/send', async (req, res) => {
  const { email } = req.body ?? {};

  if (!email || typeof email !== 'string' || !email.includes('@')) {
    return res.status(400).json({ error: 'Geçerli bir e-posta adresi gereklidir.' });
  }

  const code = String(Math.floor(100000 + Math.random() * 900000));
  const expiry = Date.now() + 5 * 60 * 1000; // 5 dakika
  otpStore.set(email, { code, expiry });

  try {
    const response = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        service_id: process.env.EMAILJS_SERVICE_ID,
        template_id: process.env.EMAILJS_TEMPLATE_ID,
        user_id: process.env.EMAILJS_PUBLIC_KEY,
        accessToken: process.env.EMAILJS_PRIVATE_KEY,
        template_params: { email, passcode: code },
      }),
    });

    if (!response.ok) {
      const body = await response.text();
      console.error('EmailJS hatası:', response.status, body);
      otpStore.delete(email); // başarısız olursa temizle
      return res.status(502).json({ error: 'Doğrulama kodu gönderilemedi. EmailJS yapılandırmasını kontrol edin.' });
    }

    return res.json({ success: true });
  } catch (err) {
    console.error('OTP gönderme hatası:', err);
    otpStore.delete(email);
    return res.status(500).json({ error: 'Sunucu hatası. Lütfen tekrar deneyin.' });
  }
});

// ── POST /api/otp/verify ──
router.post('/verify', (req, res) => {
  const { email, code } = req.body ?? {};

  if (!email || !code) {
    return res.status(400).json({ error: 'E-posta ve kod gereklidir.' });
  }

  const entry = otpStore.get(email);

  if (!entry) {
    return res.status(400).json({ error: 'Kod bulunamadı. Yeniden kod isteyin.' });
  }
  if (Date.now() > entry.expiry) {
    otpStore.delete(email);
    return res.status(400).json({ error: 'Kodun süresi dolmuş. Yeniden kod isteyin.' });
  }
  if (String(code).trim() !== entry.code) {
    return res.status(400).json({ error: 'Hatalı kod. Tekrar deneyin.' });
  }

  otpStore.delete(email); // tek kullanımlık
  return res.json({ success: true });
});

// ── Şifre sıfırlama için ayrı OTP deposu ──
const resetOtpStore = new Map();

// ── POST /api/otp/send-reset ──
router.post('/send-reset', async (req, res) => {
  const { email } = req.body ?? {};
  if (!email || typeof email !== 'string' || !email.includes('@')) {
    return res.status(400).json({ error: 'Geçerli bir e-posta adresi gereklidir.' });
  }

  // Firebase Admin kullanılabiliyorsa email kontrolü yap
  if (admin.apps.length) {
    try {
      await admin.auth().getUserByEmail(email);
    } catch (e) {
      if (e.code === 'auth/user-not-found') {
        return res.status(404).json({ error: 'Bu e-posta ile kayıtlı hesap bulunamadı.' });
      }
    }
  }

  const code = String(Math.floor(100000 + Math.random() * 900000));
  const expiry = Date.now() + 5 * 60 * 1000;
  resetOtpStore.set(email, { code, expiry });

  try {
    const response = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        service_id: process.env.EMAILJS_SERVICE_ID,
        template_id: process.env.EMAILJS_TEMPLATE_ID,
        user_id: process.env.EMAILJS_PUBLIC_KEY,
        accessToken: process.env.EMAILJS_PRIVATE_KEY,
        template_params: { email, passcode: code },
      }),
    });

    if (!response.ok) {
      const body = await response.text();
      console.error('EmailJS reset hatası:', response.status, body);
      resetOtpStore.delete(email);
      return res.status(502).json({ error: 'Doğrulama kodu gönderilemedi.' });
    }
    return res.json({ success: true });
  } catch (err) {
    console.error('Reset OTP gönderme hatası:', err);
    resetOtpStore.delete(email);
    return res.status(500).json({ error: 'Sunucu hatası. Lütfen tekrar deneyin.' });
  }
});

// ── POST /api/otp/reset-password ──
router.post('/reset-password', async (req, res) => {
  const { email, code, newPassword } = req.body ?? {};

  if (!email || !code || !newPassword) {
    return res.status(400).json({ error: 'Tüm alanlar gereklidir.' });
  }
  if (newPassword.length < 6) {
    return res.status(400).json({ error: 'Şifre en az 6 karakter olmalıdır.' });
  }

  const entry = resetOtpStore.get(email);
  if (!entry) return res.status(400).json({ error: 'Kod bulunamadı. Yeniden kod isteyin.' });
  if (Date.now() > entry.expiry) {
    resetOtpStore.delete(email);
    return res.status(400).json({ error: 'Kodun süresi dolmuş. Yeniden kod isteyin.' });
  }
  if (String(code).trim() !== entry.code) {
    return res.status(400).json({ error: 'Hatalı kod. Tekrar deneyin.' });
  }

  resetOtpStore.delete(email);

  if (!admin.apps.length) {
    return res.status(503).json({ error: 'Sunucu yapılandırması eksik (Firebase Admin).' });
  }

  try {
    const user = await admin.auth().getUserByEmail(email);
    await admin.auth().updateUser(user.uid, { password: newPassword });
    return res.json({ success: true });
  } catch (e) {
    if (e.code === 'auth/user-not-found') {
      return res.status(404).json({ error: 'Bu e-posta ile kayıtlı kullanıcı bulunamadı.' });
    }
    console.error('Şifre güncelleme hatası:', e);
    return res.status(500).json({ error: 'Şifre güncellenemedi. Lütfen tekrar deneyin.' });
  }
});

export default router;
