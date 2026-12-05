// =====================================================================
//  ТОЧКА ВХОДУ СЕРВЕРА (Студент 3 — Backend)
//  Node.js + Express:
//   • /api/...  — REST API (JSON);
//   • усе інше  — зібраний React-клієнт із папки client/dist
//     (так сайт і API живуть на одному домені — зручно для хостингу).
// =====================================================================
import express from 'express';
import compression from 'compression';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { authRouter } from './auth.js';
import { gameRouter } from './routes/game.js';
import { publicRouter } from './routes/public.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CLIENT_DIST = path.join(__dirname, '..', '..', 'client', 'dist');
const PORT = process.env.PORT || 3000;

const app = express();
app.set('trust proxy', 1); // хостинги (Render, Railway) стоять за проксі
app.disable('x-powered-by');

// gzip для всього, крім SSE-потоку (його не можна буферизувати)
app.use(compression({ filter: (req, res) => !req.path.endsWith('/stream') && compression.filter(req, res) }));
app.use(express.json({ limit: '50kb' }));

app.use((req, res, next) => {
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('Referrer-Policy', 'no-referrer'); // щоб картинки Steam CDN завантажувались без referrer
  next();
});

app.get('/api/health', (req, res) => res.json({ ok: true, time: new Date().toISOString() }));
app.use('/api/auth', authRouter);
app.use('/api', publicRouter);
app.use('/api', gameRouter);
app.use('/api', (req, res) => res.status(404).json({ error: 'Невідомий маршрут API' }));

// ---- React-клієнт ----
if (fs.existsSync(CLIENT_DIST)) {
  app.use(express.static(CLIENT_DIST, { maxAge: '7d', index: false }));
  // SPA: будь-який інший шлях віддає index.html, а маршрутизацію робить React Router
  app.get('*', (req, res) => res.sendFile(path.join(CLIENT_DIST, 'index.html')));
} else {
  app.get('/', (req, res) => res.send('API працює. Зберіть клієнт: npm run build (у корені проєкту).'));
}

// Централізований обробник помилок
app.use((err, req, res, next) => {
  console.error(err);
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Некоректний JSON' });
  res.status(500).json({ error: 'Внутрішня помилка сервера' });
});

app.listen(PORT, () => console.log(`🚀 CS2 CASE DROP запущено: http://localhost:${PORT}`));
