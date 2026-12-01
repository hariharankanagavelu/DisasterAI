
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import apiRoutes from './routes/apiRoutes.js';
import { AppError } from './utils/validation.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load project-local environment variables.
// Local server/.env values override inherited environment variables.
const envResult = dotenv.config({
  path: path.join(__dirname, '.env'),
  override: true,
});

if (envResult.error) {
  console.error(
    '[DisasterAI Server] Failed to load server/.env:',
    envResult.error.message
  );
}

const app = express();

const PORT = Number(process.env.PORT) || 5000;
const CLIENT_ORIGIN =
  process.env.CLIENT_ORIGIN || 'http://localhost:5173';

// Security headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
});

// CORS configuration
app.use(
  cors({
    origin: [CLIENT_ORIGIN, 'http://127.0.0.1:5173'],
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type'],
  })
);

// JSON body parser
app.use(express.json({ limit: '5mb' }));

// API routes
app.use('/api', apiRoutes);

// Serve built frontend (dist/) in production when available
const DIST_DIR = path.resolve(__dirname, '../dist');
if (fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
  app.use(express.static(DIST_DIR));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
} else {
  app.get('/', (_req, res) => {
    res.json({
      name: 'DisasterAI Backend Server',
      status: 'running',
      healthCheck: '/api/health',
    });
  });
}

// Handle unknown endpoints
app.use((_req, _res, next) => {
  next(new AppError('API endpoint not found.', 404, 'NOT_FOUND'));
});

// Central error handler
app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? `Uploaded image exceeds the ${
            process.env.MAX_UPLOAD_MB || 10
          } MB file size limit.`
        : err.message;

    return res.status(400).json({
      success: false,
      code: err.code || 'UPLOAD_ERROR',
      message,
    });
  }

  const statusCode =
    err instanceof AppError ? err.statusCode : 500;

  res.status(statusCode).json({
    success: false,
    code: err.code || 'INTERNAL_SERVER_ERROR',
    message:
      statusCode >= 500 && !(err instanceof AppError)
        ? 'An unexpected server error occurred.'
        : err.message || 'Request failed.',
    details:
      err instanceof AppError && err.details
        ? err.details
        : undefined,
  });
});

export { app };

// Start server only when not running under test
if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
  const hasKey = Boolean(
    process.env.GEMINI_API_KEY?.trim() &&
      process.env.GEMINI_API_KEY.trim() !==
        'your_gemini_api_key_here'
  );

  console.log(
    `[DisasterAI Server] Listening on http://localhost:${PORT}`
  );

  console.log(
    `[DisasterAI Server] Gemini API key configured: ${
      hasKey ? 'YES' : 'NO (set GEMINI_API_KEY in server/.env)'
    }`
  );

  console.log(
    `[DisasterAI Server] Gemini model: ${
      process.env.GEMINI_MODEL || 'gemini-2.5-flash (fallback)'
    }`
  );
  });
}
