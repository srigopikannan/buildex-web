import express from 'express';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import cors from 'cors';
import { WebSocketServer, WebSocket } from 'ws';
import { ENV } from './config/env';
import { initDatabase } from './db/client';
import { authRouter } from './routes/auth.routes';
import { projectRouter } from './routes/project.routes';
import { creatorRouter } from './routes/creator.routes';
import { studioRouter } from './routes/studio.routes';
import { MainOrchestrator } from './services/orchestrator.service';
import { errorHandler } from './middleware/auth.middleware';

initDatabase();

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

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

// Serve built production frontend when dist/ exists
const distDir = path.resolve(process.cwd(), 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/ws')) return next();
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.use(errorHandler);

const orchestrator = MainOrchestrator.getInstance();

wss.on('connection', (ws: WebSocket) => {
  ws.send(
    JSON.stringify({
      type: 'system_ready',
      capability: 'Main AI Orchestrator',
      progress: 100,
      message: 'BUILDEX Live Orchestrator stream connected.',
      timestamp: new Date().toISOString()
    })
  );
});

orchestrator.subscribe((event) => {
  const payload = JSON.stringify(event);
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  });
});

server.listen(ENV.PORT, () => {
  console.log(`========================================================`);
  console.log(`BUILDEX Platform Engine active on http://localhost:${ENV.PORT}`);
  console.log(`WebSocket Telemetry: ws://localhost:${ENV.PORT}/ws`);
  console.log(`========================================================`);
});

export { app, server };
