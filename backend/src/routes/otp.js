import { Router } from 'express';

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

export default router;
