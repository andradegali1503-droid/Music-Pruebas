import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { appCache } from '../cache/memoryCache.js';
import { env } from '../config/env.js';
import type { TrackAggregator } from '../core/aggregator.js';
import type { SonglinkProvider } from '../providers/songlink.js';

const linksParamsSchema = z.object({
  id: z.string().trim().min(1).max(120),
});

const linksQuerySchema = z.object({
  url: z.string().url().optional(),
});

export function registerLinksRoutes(
  app: FastifyInstance,
  songlink: SonglinkProvider,
  aggregator: TrackAggregator,
): void {
  app.get('/links/:id', async (request, reply) => {
    const paramsParsed = linksParamsSchema.safeParse(request.params);
    const queryParsed = linksQuerySchema.safeParse(request.query);

    if (!paramsParsed.success || !queryParsed.success) {
      return reply.status(400).send({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Parámetros de enlaces inválidos',
          requestId: request.id,
        },
      });
    }

    let targetUrl = queryParsed.data.url;
    if (!targetUrl) {
      const { track } = await aggregator.getTrackById(paramsParsed.data.id);
      targetUrl = track?.mejorFuente.url;
    }

    if (!targetUrl) {
      return reply.status(404).send({
        error: {
          code: 'LINK_SOURCE_NOT_FOUND',
          message: 'No hay URL de referencia para consultar plataformas cruzadas',
          requestId: request.id,
        },
      });
    }

    const cacheKey = `links:${targetUrl}`;
    const { data, cached } = await appCache.getOrCompute(cacheKey, env.CACHE_TTL_LINKS_SECONDS, async () => {
      try {
        return await songlink.getLinksByUrl(targetUrl);
      } catch {
        return {
          urlConsultada: targetUrl,
          enlaces: {},
          fuente: 'songlink' as const,
        };
      }
    });

    return { links: data, cached };
  });
}
