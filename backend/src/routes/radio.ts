import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { appCache } from '../cache/memoryCache.js';
import { env } from '../config/env.js';
import type { RadioBrowserProvider } from '../providers/radiobrowser.js';
import type { SomaFmProvider } from '../providers/somafm.js';

const radioQuerySchema = z.object({
  genre: z.string().trim().max(60).optional(),
  country: z.string().trim().max(10).optional(),
  limit: z.coerce.number().int().min(1).max(30).default(18),
});

export function registerRadioRoutes(
  app: FastifyInstance,
  radio: RadioBrowserProvider,
  somafm?: SomaFmProvider,
): void {
  app.get('/radio', async (request, reply) => {
    const parsed = radioQuerySchema.safeParse(request.query);
    if (!parsed.success) {
      return reply.status(400).send({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Parámetros de radio inválidos',
          details: parsed.error.flatten().fieldErrors,
          requestId: request.id,
        },
      });
    }

    const { genre, country, limit } = parsed.data;
    const cacheKey = `radio:v2:${(genre ?? '').toLowerCase()}:${(country ?? '').toUpperCase()}:${limit}`;

    const { data, cached } = await appCache.getOrCompute(cacheKey, env.CACHE_TTL_RADIO_SECONDS, async () => {
      const [rbRes, somaRes] = await Promise.allSettled([
        radio.searchStations({ genre, country, limit }),
        somafm && (!country || country.toUpperCase() === 'US')
          ? somafm.searchStations({ genre, limit: 6 })
          : Promise.resolve([]),
      ]);

      const rbStations = rbRes.status === 'fulfilled' ? rbRes.value : [];
      const somaStations = somaRes.status === 'fulfilled' ? somaRes.value : [];
      const estaciones = [...somaStations, ...rbStations].slice(0, limit);

      return {
        total: estaciones.length,
        estaciones,
      };
    });

    return { ...data, cached };
  });
}
