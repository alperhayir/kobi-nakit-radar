import { initFirebaseAdmin } from '../firebaseAdmin.js';
import admin from '../firebaseAdmin.js';

/**
 * Gelen isteğin Authorization: Bearer <idToken> başlığını doğrular.
 * Geçerliyse req.user'a decoded token bilgisini ekler.
 */
export async function requireAuth(req, res, next) {
  initFirebaseAdmin(); // lazy init

  if (!admin.apps.length) {
    return res.status(503).json({ error: 'Firebase Admin yapılandırılmamış. backend/.env dosyasını doldurun.' });
  }

  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Yetkilendirme başlığı eksik.' });
  }
  const token = header.slice(7);
  try {
    req.user = await admin.auth().verifyIdToken(token);
    next();
  } catch {
    return res.status(401).json({ error: 'Geçersiz veya süresi dolmuş oturum.' });
  }
}
