import { env } from '../config/env.js';
import { buildInternalTrackId } from '../core/normalizer.js';
import type { ProviderHealth, Track, TrackSource } from '../types/track.js';
import { ProviderResilience, type MusicProvider, type ProviderSearchOptions } from './base.js';

interface LastfmTrackRaw {
  name: string;
  artist: string;
  url: string;
  mbid?: string;
  image?: Array<{ '#text': string; size: string }>;
}

export class LastfmProvider implements MusicProvider {
  readonly name = 'lastfm' as const;
  readonly reliabilityWeight = 0.84;
  readonly timeoutMs = env.PROVIDER_TIMEOUT_MS;

  private readonly resilience = new ProviderResilience('lastfm', {
    timeoutMs: env.PROVIDER_TIMEOUT_MS,
    minIntervalMs: 200,
  });

  isEnabled(): boolean {
    return Boolean(env.LASTFM_API_KEY);
  }

  getHealth(): ProviderHealth {
    return this.resilience.getHealth(this.isEnabled());
  }

  async searchTracks(query: string, options: ProviderSearchOptions = {}): Promise<Track[]> {
    if (!this.isEnabled()) return [];
    const limit = Math.min(options.limit ?? 10, 20);
    const url = `https://ws.audioscrobbler.com/2.0/?method=track.search&track=${encodeURIComponent(query)}&api_key=${encodeURIComponent(env.LASTFM_API_KEY)}&format=json&limit=${limit}`;

    const data = await this.resilience.execute(async (signal) => {
      const res = await fetch(url, { signal });
      if (!res.ok) throw new Error(`Last.fm HTTP ${res.status}`);
      return (await res.json()) as { results?: { trackmatches?: { track?: LastfmTrackRaw[] } } };
    });

    return (data.results?.trackmatches?.track ?? []).map((item) => {
      const source: TrackSource = {
        proveedor: 'lastfm',
        idExterno: item.mbid || item.url,
        url: item.url,
        tipoAudio: 'link',
        calidad: 25,
        licencia: 'Metadatos Last.fm',
      };
      const img = item.image?.find((i) => i.size === 'extralarge')?.['#text'];

      return {
        id: buildInternalTrackId({ titulo: item.name, artista: item.artist }),
        titulo: item.name,
        artista: item.artist,
        caratula: img || undefined,
        caratulaResolucion: img ? 300 : undefined,
        generos: [],
        fuentes: [source],
        mejorFuente: source,
        puntuacion: 0,
      };
    });
  }
}
