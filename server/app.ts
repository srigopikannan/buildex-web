import express from 'express';
import cors from 'cors';
import { ENV } from './config/env.js';
import { initDatabase } from './db/client.js';
import { authRouter } from './routes/auth.routes.js';
import { projectRouter } from './routes/project.routes.js';
import { creatorRouter } from './routes/creator.routes.js';
import { studioRouter } from './routes/studio.routes.js';
import { errorHandler } from './middleware/auth.middleware.js';

export function createApp() {
  initDatabase();

  const app = express();
  app.set('trust proxy', 1);

  app.use(
    cors({
      origin: ENV.APP_ORIGIN,
      credentials: true
    })
  );
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ extended: true, limit: '50mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'online',
      platform: 'BUILDEX Creation Platform',
      tagline: 'Imagine It. Build It. Launch It.',
      architecture: 'Centralized AI Orchestrator (7 Coordinated Capabilities)',
      version: '1.0.0',
      timestamp: new Date().toISOString()
    });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/projects', projectRouter);
  app.use('/api/creator', creatorRouter);
  app.use('/api/studio', studioRouter);

  return app;
}

export function attachErrorHandler(app: express.Express) {
  app.use(errorHandler);
  return app;
}
