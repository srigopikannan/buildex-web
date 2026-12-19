import express from 'express';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { WebSocketServer, WebSocket } from 'ws';
import { ENV } from './config/env.js';
import { createApp, attachErrorHandler } from './app.js';
import { MainOrchestrator } from './services/orchestrator.service.js';

const app = createApp();

// Serve built production frontend when dist/ exists
const distDir = path.resolve(process.cwd(), 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/ws')) return next();
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

attachErrorHandler(app);

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });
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
