import { env } from '../config/env.js';
import { buildInternalTrackId } from '../core/normalizer.js';
import type { ProviderHealth, Track, TrackSource } from '../types/track.js';
import { ProviderResilience, type MusicProvider, type ProviderSearchOptions } from './base.js';

interface ItunesTrackRaw {
  trackId: number;
  trackName: string;
  artistName: string;
  collectionName?: string;
  trackViewUrl?: string;
  previewUrl?: string;
  artworkUrl100?: string;
  releaseDate?: string;
  trackTimeMillis?: number;
  primaryGenreName?: string;
}

export class ItunesProvider implements MusicProvider {
  readonly name = 'itunes' as const;
  readonly reliabilityWeight = 0.91;
  readonly timeoutMs = env.PROVIDER_TIMEOUT_MS;

  private readonly resilience = new ProviderResilience('itunes', {
    timeoutMs: env.PROVIDER_TIMEOUT_MS,
    minIntervalMs: 100,
  });

  isEnabled(): boolean {
    return true; // API pública sin clave
  }

  getHealth(): ProviderHealth {
    return this.resilience.getHealth(this.isEnabled());
  }

  async searchTracks(query: string, options: ProviderSearchOptions = {}): Promise<Track[]> {
    const limit = Math.min(options.limit ?? 15, 25);
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&media=music&entity=song&limit=${limit}`;

    const data = await this.resilience.execute(async (signal) => {
      const res = await fetch(url, { signal });
      if (!res.ok) throw new Error(`iTunes HTTP ${res.status}`);
      return (await res.json()) as { results?: ItunesTrackRaw[] };
    });

    return (data.results ?? []).map((item) => {
      const titulo = item.trackName?.trim() || 'Sin título';
      const artista = item.artistName?.trim() || 'Artista desconocido';
      const hasPreview = Boolean(item.previewUrl);

      const source: TrackSource = {
        proveedor: 'itunes',
        idExterno: String(item.trackId),
        url: item.trackViewUrl || `https://music.apple.com/`,
        audioUrl: item.previewUrl,
        tipoAudio: hasPreview ? 'preview' : 'link',
        calidad: hasPreview ? 74 : 25,
        licencia: 'Preview oficial de 30 s vía Apple Music / iTunes',
      };

      const caratula = item.artworkUrl100?.replace('100x100bb', '600x600bb');
      const anio = item.releaseDate ? Number.parseInt(item.releaseDate.slice(0, 4), 10) : undefined;

      return {
        id: buildInternalTrackId({ titulo, artista }),
        titulo,
        artista,
        album: item.collectionName,
        duracionSeg: item.trackTimeMillis ? Math.round(item.trackTimeMillis / 1000) : undefined,
        anio: Number.isFinite(anio) ? anio : undefined,
        caratula,
        caratulaResolucion: caratula ? 600 : undefined,
        generos: item.primaryGenreName ? [item.primaryGenreName] : [],
        fuentes: [source],
        mejorFuente: source,
        puntuacion: 0,
      };
    });
  }
}
