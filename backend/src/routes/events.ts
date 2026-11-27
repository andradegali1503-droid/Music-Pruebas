import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { appCache } from '../cache/memoryCache.js';
import { env } from '../config/env.js';
import type { EventsProvider } from '../providers/events.js';

const eventsQuerySchema = z.object({
  artist: z.string().trim().min(1, 'El parámetro artist es obligatorio').max(120),
});

export function registerEventsRoutes(app: FastifyInstance, eventsProvider: EventsProvider): void {
  app.get('/events', async (request, reply) => {
    const parsed = eventsQuerySchema.safeParse(request.query);
    if (!parsed.success) {
      return reply.status(400).send({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Debes indicar un artista válido',
          details: parsed.error.flatten().fieldErrors,
          requestId: request.id,
        },
      });
    }

    const { artist } = parsed.data;
    const cacheKey = `events:${artist.toLowerCase()}`;

    const { data, cached } = await appCache.getOrCompute(cacheKey, env.CACHE_TTL_EVENTS_SECONDS, async () => {
      const result = await eventsProvider.getArtistEvents(artist);
      return {
        artista: artist,
        total: result.eventos.length,
        eventos: result.eventos,
        fuente: result.fuente,
      };
    });

    return { ...data, cached };
  });
}
