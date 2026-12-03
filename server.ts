import './server/load-env.js';
import http from 'node:http';
import express from 'express';
import path from 'node:path';
import app from './api/index.js';
import { attachMessagingWebSocket } from './server/messaging.js';

const port = Number(process.env.PORT || 3000);

app.use('/api', (_req, res) => res.status(404).json({ error: 'API route not found' }));

if (process.env.NODE_ENV === 'production' || process.argv[1]?.endsWith('server.mjs')) {
  const dist = path.resolve('dist');
  app.use('/assets', express.static(path.join(dist, 'assets'), { maxAge: '1y', immutable: true }));
  app.use(express.static(dist, { maxAge: 0 }));
  app.get('*', (req, res) =>
    res.sendFile(path.join(dist, req.path === '/host' || req.path.startsWith('/host/') ? 'host.html' : 'index.html'))
  );
} else {
  const { createServer } = await import('vite');
  const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom' });
  app.use(vite.middlewares);
  app.get('*', async (req, res, next) => {
    try {
      const fs = await import('node:fs/promises');
      const name = req.path === '/host' || req.path.startsWith('/host/') ? 'host.html' : 'index.html';
      res.type('html').send(await vite.transformIndexHtml(req.originalUrl, await fs.readFile(name, 'utf8')));
    } catch (e) {
      next(e);
    }
  });
}

const httpServer = http.createServer(app);
attachMessagingWebSocket(httpServer);

httpServer.listen(port, process.env.HOST || '0.0.0.0', () =>
  console.log('7even Homes: http://localhost:' + port)
);
