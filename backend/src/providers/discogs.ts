import { env } from '../config/env.js';
import { buildInternalTrackId } from '../core/normalizer.js';
import type { ProviderHealth, Track, TrackSource } from '../types/track.js';
import { ProviderResilience, type MusicProvider, type ProviderSearchOptions } from './base.js';

interface DiscogsResultRaw {
  id: number;
  title: string;
  year?: string;
  genre?: string[];
  style?: string[];
  cover_image?: string;
  uri?: string;
}

export class DiscogsProvider implements MusicProvider {
  readonly name = 'discogs' as const;
  readonly reliabilityWeight = 0.87;
  readonly timeoutMs = env.PROVIDER_TIMEOUT_MS;

  private readonly resilience = new ProviderResilience('discogs', {
    timeoutMs: env.PROVIDER_TIMEOUT_MS,
    minIntervalMs: 1000,
  });

  isEnabled(): boolean {
    return Boolean(env.DISCOGS_TOKEN);
  }

  getHealth(): ProviderHealth {
    return this.resilience.getHealth(this.isEnabled());
  }

  async searchTracks(query: string, options: ProviderSearchOptions = {}): Promise<Track[]> {
    if (!this.isEnabled()) return [];
    const limit = Math.min(options.limit ?? 10, 15);
    const url = `https://api.discogs.com/database/search?q=${encodeURIComponent(query)}&type=release&per_page=${limit}`;

    const data = await this.resilience.execute(async (signal) => {
      const res = await fetch(url, {
        signal,
        headers: {
          Authorization: `Discogs token=${env.DISCOGS_TOKEN}`,
          'User-Agent': env.MUSICBRAINZ_USER_AGENT,
        },
      });
      if (!res.ok) throw new Error(`Discogs HTTP ${res.status}`);
      return (await res.json()) as { results?: DiscogsResultRaw[] };
    });

    return (data.results ?? []).map((item) => {
      const parts = item.title.split(' - ');
      const artista = parts.length > 1 ? parts[0].trim() : 'Varios artistas';
      const titulo = parts.length > 1 ? parts.slice(1).join(' - ').trim() : item.title;

      const source: TrackSource = {
        proveedor: 'discogs',
        idExterno: String(item.id),
        url: item.uri ? `https://www.discogs.com${item.uri}` : `https://www.discogs.com/release/${item.id}`,
        tipoAudio: 'link',
        calidad: 25,
        licencia: 'Catálogo Discogs',
      };

      const anio = item.year ? Number.parseInt(item.year, 10) : undefined;

      return {
        id: buildInternalTrackId({ titulo, artista }),
        titulo,
        artista,
        album: titulo,
        anio: Number.isFinite(anio) ? anio : undefined,
        caratula: item.cover_image || undefined,
        caratulaResolucion: item.cover_image ? 600 : undefined,
        generos: [...(item.genre ?? []), ...(item.style ?? [])].slice(0, 4),
        fuentes: [source],
        mejorFuente: source,
        puntuacion: 0,
      };
    });
  }
}
