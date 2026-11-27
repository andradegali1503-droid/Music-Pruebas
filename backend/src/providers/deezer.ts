import { env } from '../config/env.js';
import { buildInternalTrackId } from '../core/normalizer.js';
import type { ProviderHealth, Track, TrackSource } from '../types/track.js';
import { ProviderResilience, type MusicProvider, type ProviderSearchOptions } from './base.js';

interface DeezerTrackRaw {
  id: number;
  title: string;
  link: string;
  duration: number;
  preview: string;
  isrc?: string;
  artist?: { name?: string };
  album?: {
    title?: string;
    cover_xl?: string;
    cover_big?: string;
    cover_medium?: string;
  };
}

interface DeezerSearchResponse {
  data?: DeezerTrackRaw[];
}

export class DeezerProvider implements MusicProvider {
  readonly name = 'deezer' as const;
  readonly reliabilityWeight = 0.92;
  readonly timeoutMs = env.PROVIDER_TIMEOUT_MS;

  private readonly resilience = new ProviderResilience('deezer', {
    timeoutMs: env.PROVIDER_TIMEOUT_MS,
    minIntervalMs: 120,
  });

  isEnabled(): boolean {
    return true; // API pública sin clave
  }

  getHealth(): ProviderHealth {
    return this.resilience.getHealth(this.isEnabled());
  }

  async searchTracks(query: string, options: ProviderSearchOptions = {}): Promise<Track[]> {
    const limit = Math.min(options.limit ?? 15, 25);
    const url = `https://api.deezer.com/search?q=${encodeURIComponent(query)}&limit=${limit}`;

    const data = await this.resilience.execute(async (signal) => {
      const res = await fetch(url, { signal });
      if (!res.ok) throw new Error(`Deezer HTTP ${res.status}`);
      return (await res.json()) as DeezerSearchResponse;
    });

    return (data.data ?? []).map((item) => this.mapTrack(item));
  }

  async getTrackById(externalId: string): Promise<Track | null> {
    const url = `https://api.deezer.com/track/${encodeURIComponent(externalId)}`;
    const item = await this.resilience.execute(async (signal) => {
      const res = await fetch(url, { signal });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`Deezer HTTP ${res.status}`);
      const json = (await res.json()) as DeezerTrackRaw & { error?: unknown };
      return json.error ? null : json;
    });

    return item ? this.mapTrack(item) : null;
  }

  private mapTrack(item: DeezerTrackRaw): Track {
    const artista = item.artist?.name?.trim() || 'Artista desconocido';
    const titulo = item.title?.trim() || 'Sin título';
    const hasPreview = Boolean(item.preview);

    const source: TrackSource = {
      proveedor: 'deezer',
      idExterno: String(item.id),
      url: item.link,
      audioUrl: hasPreview ? item.preview : undefined,
      tipoAudio: hasPreview ? 'preview' : 'link',
      calidad: hasPreview ? 72 : 30,
      licencia: 'Preview oficial de 30 s vía Deezer',
    };

    const caratula = item.album?.cover_xl || item.album?.cover_big || item.album?.cover_medium;
    const caratulaResolucion = item.album?.cover_xl ? 1000 : item.album?.cover_big ? 500 : 250;

    return {
      id: buildInternalTrackId({ isrc: item.isrc, titulo, artista }),
      titulo,
      artista,
      album: item.album?.title,
      duracionSeg: item.duration || undefined,
      isrc: item.isrc,
      caratula,
      caratulaResolucion,
      generos: [],
      fuentes: [source],
      mejorFuente: source,
      puntuacion: 0,
    };
  }
}
