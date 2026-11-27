import type { IncomingMessage, ServerResponse } from 'node:http';
import { buildApp } from '../backend/dist/server.js';

let appPromise: ReturnType<typeof buildApp> | null = null;

async function getApp() {
  if (!appPromise) {
    appPromise = buildApp().then(async (app) => {
      await app.ready();
      return app;
    });
  }
  return appPromise;
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  // Elimina el prefijo /api para coincidir con las rutas de Fastify (/search, /health, etc.)
  if (req.url) {
    req.url = req.url.replace(/^\/api(?=\/|$|\?)/, '') || '/';
  }

  const app = await getApp();
  app.server.emit('request', req, res);
}
