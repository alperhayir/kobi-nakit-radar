import admin from 'firebase-admin';

let initialized = false;

export function initFirebaseAdmin() {
  if (initialized || admin.apps.length) return;

  const { FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY } = process.env;

  if (!FIREBASE_PROJECT_ID || !FIREBASE_CLIENT_EMAIL || !FIREBASE_PRIVATE_KEY || FIREBASE_PRIVATE_KEY.includes('BURAYA')) {
    console.warn('⚠️  Firebase Admin credentials eksik. backend/.env dosyasını doldurun (FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY).');
    return;
  }

  try {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: FIREBASE_PROJECT_ID,
        clientEmail: FIREBASE_CLIENT_EMAIL,
        privateKey: FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
      }),
    });
    initialized = true;
    console.log('✅ Firebase Admin başlatıldı.');
  } catch (e) {
    console.error('❌ Firebase Admin başlatma hatası:', e.message);
  }
}

export default admin;
