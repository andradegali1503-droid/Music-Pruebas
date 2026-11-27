import type { FastifyInstance } from 'fastify';
import { appCache } from '../cache/memoryCache.js';
import type { ProviderHealth } from '../types/track.js';

export interface HealthContext {
  getProvidersHealth: () => ProviderHealth[];
}

export function registerHealthRoutes(app: FastifyInstance, ctx: HealthContext): void {
  app.get('/health', async () => {
    return {
      status: 'ok',
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
      cache: appCache.stats(),
      providers: ctx.getProvidersHealth(),
    };
  });
}
