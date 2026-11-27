import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { TrackAggregator } from '../core/aggregator.js';

const searchQuerySchema = z.object({
  q: z.string().trim().min(1, 'El parámetro q es obligatorio').max(120),
  limit: z.coerce.number().int().min(1).max(30).default(15),
});

export function registerSearchRoutes(app: FastifyInstance, aggregator: TrackAggregator): void {
  app.get('/search', async (request, reply) => {
    const parsed = searchQuerySchema.safeParse(request.query);
    if (!parsed.success) {
      return reply.status(400).send({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Parámetros de búsqueda inválidos',
          details: parsed.error.flatten().fieldErrors,
          requestId: request.id,
        },
      });
    }

    const { q, limit } = parsed.data;
    const { data, cached } = await aggregator.search(q, limit);
    return { ...data, cached };
  });
}
