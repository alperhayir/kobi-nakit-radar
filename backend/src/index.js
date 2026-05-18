import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { initFirebaseAdmin } from './firebaseAdmin.js';
import otpRouter from './routes/otp.js';
import geminiRouter from './routes/gemini.js';

// Firebase Admin'i sunucu başlarken init et (credentials varsa)
initFirebaseAdmin();

const app = express();
const PORT = process.env.PORT || 3001;

// CORS — birden fazla origin virgülle ayrılabilir (ör. "http://localhost:5173,https://app.example.com")
const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim());

app.use(
  cors({
    origin: (origin, cb) => {
      // origin yoksa (Postman, curl) veya izin verilen listede varsa izin ver
      if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
      cb(new Error(`CORS: ${origin} adresine izin verilmiyor.`));
    },
    methods: ['GET', 'POST'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(express.json({ limit: '1mb' }));

// ── Rotalar ──
app.use('/api/otp', otpRouter);
app.use('/api/gemini', geminiRouter);

// ── Sağlık kontrolü ──
app.get('/api/health', (_, res) => res.json({ ok: true, timestamp: Date.now() }));

app.listen(PORT, () => {
  console.log(`✅ Backend http://localhost:${PORT} adresinde çalışıyor`);
});
