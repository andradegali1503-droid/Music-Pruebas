import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { appCache } from '../cache/memoryCache.js';
import { env } from '../config/env.js';
import type { GeniusProvider } from '../providers/genius.js';
import type { LrclibProvider } from '../providers/lrclib.js';
import type { MusixmatchProvider } from '../providers/musixmatch.js';

const lyricsQuerySchema = z.object({
  track: z.string().trim().min(1, 'El parámetro track es obligatorio').max(150),
  artist: z.string().trim().max(120).optional(),
});

export function registerLyricsRoutes(
  app: FastifyInstance,
  providers: {
    lrclib: LrclibProvider;
    musixmatch?: MusixmatchProvider;
    genius?: GeniusProvider;
  },
): void {
  app.get('/lyrics', async (request, reply) => {
    const parsed = lyricsQuerySchema.safeParse(request.query);
    if (!parsed.success) {
      return reply.status(400).send({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Parámetros de letra inválidos',
          details: parsed.error.flatten().fieldErrors,
          requestId: request.id,
        },
      });
    }

    const { track, artist } = parsed.data;
    const cacheKey = `lyrics:${track.toLowerCase()}::${(artist ?? '').toLowerCase()}`;

    const { data, cached } = await appCache.getOrCompute(cacheKey, env.CACHE_TTL_LYRICS_SECONDS, async () => {
      // 1. LRCLIB primero
      try {
        const primary = await providers.lrclib.getLyrics(track, artist);
        if (primary) return primary;
      } catch {
        // Continuar a respaldo si LRCLIB falla
      }

      // 2. Respaldo (sin mezclar fuentes)
      if (providers.musixmatch?.isEnabled()) {
        try {
          const mx = await providers.musixmatch.getLyricsReference(track, artist);
          if (mx) return mx;
        } catch {
          // Continuar
        }
      }

      if (providers.genius?.isEnabled()) {
        try {
          const gn = await providers.genius.getLyricsReference(track, artist);
          if (gn) return gn;
        } catch {
          // Continuar
        }
      }

      return null;
    });

    if (!data) {
      return reply.status(404).send({
        error: {
          code: 'LYRICS_NOT_FOUND',
          message: 'No se encontraron letras para esta pista',
          requestId: request.id,
        },
      });
    }

    return { ...data, cached };
  });
}
