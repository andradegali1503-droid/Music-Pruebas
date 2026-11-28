import type { IncomingMessage, ServerResponse } from 'node:http';
import { buildApp } from '../backend/dist/server.js';

let appPromise: ReturnType<typeof buildApp> | null = null;

async function getApp() {
  if (!appPromise) {
    appPromise = buildApp()
      .then(async (app) => {
        await app.ready();
        return app;
      })
      .catch((err) => {
        appPromise = null;
        throw err;
      });
  }
  return appPromise;
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  try {
    if (req.url) {
      req.url = req.url.replace(/^\/api(?=\/|$|\?)/, '') || '/';
    }

    const app = await getApp();
    app.server.emit('request', req, res);
  } catch (err) {
    console.error('[API Serverless Error]:', err);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(
        JSON.stringify({
          error: {
            code: 'BACKEND_INIT_ERROR',
            message: 'El servidor backend se está reiniciando. Reintenta en unos segundos.',
          },
        }),
      );
    }
  }
}
