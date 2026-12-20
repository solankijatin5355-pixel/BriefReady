import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env, isAiConfigured } from './config/env.js';
import { initDatabase } from './config/db.js';
import { generalLimiter } from './middleware/rateLimiter.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import analyzeRoutes from './routes/analyzeRoutes.js';
import projectRoutes from './routes/projectRoutes.js';
import statusRoutes from './routes/statusRoutes.js';

export function createApp() {
  const app = express();

  app.use(helmet());

  const allowedOrigins = env.frontendOrigin
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        if (allowedOrigins.includes(origin) || env.nodeEnv !== 'production') {
          return callback(null, true);
        }
        return callback(new Error('CORS origin not allowed'));
      },
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use('/api', generalLimiter);

  app.use('/api/status', statusRoutes);
  app.use('/api/analyze', analyzeRoutes);
  app.use('/api/projects', projectRoutes);

  app.get('/api/health', (_req, res) => {
    res.json({ success: true, status: 'ok' });
  });

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

import path from 'node:path';
import { pathToFileURL } from 'node:url';

const isDirectRun =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isDirectRun) {
  initDatabase();
  const app = createApp();
  app.listen(env.port, () => {
    console.log(`BriefReady API running at http://localhost:${env.port}`);
    console.log(
      isAiConfigured()
        ? `AI Mode: LIVE (${env.openaiModel})`
        : 'AI Mode: DEMO (no OPENAI_API_KEY configured — Demo Mode clearly labeled)'
    );
  });
}
