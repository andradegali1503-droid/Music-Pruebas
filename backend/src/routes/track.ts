import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { TrackAggregator } from '../core/aggregator.js';

const trackParamsSchema = z.object({
  id: z.string().trim().min(1).max(120),
});

export function registerTrackRoutes(app: FastifyInstance, aggregator: TrackAggregator): void {
  app.get('/track/:id', async (request, reply) => {
    const parsed = trackParamsSchema.safeParse(request.params);
    if (!parsed.success) {
      return reply.status(400).send({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Identificador de pista inválido',
          requestId: request.id,
        },
      });
    }

    const { track, cached } = await aggregator.getTrackById(parsed.data.id);
    if (!track) {
      return reply.status(404).send({
        error: {
          code: 'TRACK_NOT_FOUND',
          message: 'Pista no encontrada en caché o proveedor',
          requestId: request.id,
        },
      });
    }

    return { track, cached };
  });
}
