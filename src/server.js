import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { initializeDatabase } from './db/init.js';
import { authRouter } from './routes/auth.js';
import { clientsRouter } from './routes/clients.js';
import { inquiriesRouter } from './routes/inquiries.js';
import { reviewsRouter } from './routes/reviews.js';
import { tripsRouter } from './routes/trips.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
dotenv.config({ path: path.resolve(rootDir, '.env') });

const app = express();
const port = Number(process.env.PORT || 5000);
const frontendDist = path.resolve(rootDir, '..', 'frontend', 'dist');
let databaseReady = false;
let databaseError = null;

if (!process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET is required. Copy .env.example to .env and change the secret.');
}

app.use(helmet({
  crossOriginResourcePolicy: false,
}));
app.use(cors({
  origin(origin, callback) {
    const allowed = [
      process.env.APP_URL,
      'http://localhost:5180',
      'http://127.0.0.1:5180',
    ].filter(Boolean);
    if (!origin || allowed.includes(origin)) return callback(null, true);
    return callback(new Error('Origin not allowed by CORS'));
  },
  credentials: true,
}));
app.use(express.json({ limit: '7mb' }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use('/uploads', express.static(path.resolve(rootDir, 'uploads')));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    databaseReady,
    databaseError: databaseError?.code || null,
    name: 'Voyageurs Hub 2 API',
  });
});
app.use('/api/auth', authRouter);
app.use('/api/trips', tripsRouter);
app.use('/api/clients', clientsRouter);
app.use('/api/inquiries', inquiriesRouter);
app.use('/api/reviews', reviewsRouter);

app.use(express.static(frontendDist));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) return next();
  return res.sendFile(path.join(frontendDist, 'index.html'), (error) => {
    if (error) return next();
    return undefined;
  });
});

app.use((error, _req, res, _next) => {
  console.error(error);
  const status = error.message === 'Origin not allowed by CORS' ? 403 : 500;
  res.status(status).json({ message: status === 500 ? 'Erreur serveur.' : error.message });
});

async function start() {
  try {
    await initializeDatabase();
    databaseReady = true;
    databaseError = null;
  } catch (error) {
    console.error('Database initialization failed:', error);
    databaseError = {
      code: error.code || null,
      errno: error.errno || null,
      sqlState: error.sqlState || null,
      message: error.message || 'Database initialization failed',
    };
  }

  app.listen(port, () => {
    console.log(`Voyageurs Hub 2 API running on http://localhost:${port}`);
  });
}

start().catch((error) => {
  console.error(error);
  process.exit(1);
});
