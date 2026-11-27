import { appCache } from '../cache/memoryCache.js';
import { env } from '../config/env.js';
import type { MusicProvider } from '../providers/base.js';
import type { ProviderName, Track } from '../types/track.js';
import { deduplicateTracks } from './deduplicator.js';
import { normalizeText } from './normalizer.js';

export interface SearchAggregateResult {
  query: string;
  total: number;
  fuentesConsultadas: ProviderName[];
  advertencias: Array<{ proveedor: ProviderName; error: string }>;
  resultados: Track[];
}

function textRelevanceBonus(track: Track, query: string): number {
  const q = normalizeText(query);
  if (!q) return 0;
  const title = normalizeText(track.titulo);
  const artist = normalizeText(track.artista);

  let bonus = 0;
  if (title === q) bonus += 20;
  else if (title.includes(q)) bonus += 10;

  if (artist === q) bonus += 15;
  else if (artist.includes(q)) bonus += 8;

  const tokens = q.split(' ').filter(Boolean);
  const combined = `${title} ${artist}`;
  const matched = tokens.filter((tok) => combined.includes(tok)).length;
  bonus += (matched / Math.max(1, tokens.length)) * 10;

  return bonus;
}

export class TrackAggregator {
  constructor(private readonly providers: MusicProvider[]) {}

  async search(query: string, limit = 15): Promise<{ data: SearchAggregateResult; cached: boolean }> {
    const cacheKey = `search:v2:${query.toLowerCase()}:${limit}`;

    return appCache.getOrCompute(cacheKey, env.CACHE_TTL_SEARCH_SECONDS, async () => {
      const active = this.providers.filter((p) => p.isEnabled());
      const settled = await Promise.allSettled(active.map((p) => p.searchTracks(query, { limit })));

      const rawTracks: Track[] = [];
      const advertencias: Array<{ proveedor: ProviderName; error: string }> = [];

      settled.forEach((result, idx) => {
        const provider = active[idx];
        if (result.status === 'fulfilled') {
          rawTracks.push(...result.value);
        } else {
          advertencias.push({
            proveedor: provider.name,
            error: result.reason instanceof Error ? result.reason.message : 'Error desconocido',
          });
        }
      });

      const deduplicated = deduplicateTracks(rawTracks);

      const ordered = deduplicated
        .sort((a, b) => {
          const scoreA = a.puntuacion + textRelevanceBonus(a, query);
          const scoreB = b.puntuacion + textRelevanceBonus(b, query);
          return scoreB - scoreA;
        })
        .slice(0, limit);

      // Indexar cada pista en caché por su ID interno para GET /track/:id
      for (const track of ordered) {
        appCache.set(`track:${track.id}`, track, env.CACHE_TTL_TRACK_SECONDS);
      }

      return {
        query,
        total: ordered.length,
        fuentesConsultadas: active.map((p) => p.name),
        advertencias,
        resultados: ordered,
      };
    });
  }

  async getTrackById(id: string): Promise<{ track: Track | null; cached: boolean }> {
    const cached = appCache.get<Track>(`track:${id}`);
    if (cached) {
      return { track: cached, cached: true };
    }

    // Fallback si llega un id compuesto tipo "deezer:12345"
    const [providerName, externalId] = id.includes(':') ? id.split(':', 2) : [undefined, undefined];
    if (providerName && externalId) {
      const provider = this.providers.find((p) => p.name === providerName && p.isEnabled());
      if (provider?.getTrackById) {
        const found = await provider.getTrackById(externalId);
        if (found) {
          const [scored] = deduplicateTracks([found]);
          appCache.set(`track:${scored.id}`, scored, env.CACHE_TTL_TRACK_SECONDS);
          return { track: scored, cached: false };
        }
      }
    }

    return { track: null, cached: false };
  }
}
