import { env } from '../config/env.js';
import { buildInternalTrackId } from '../core/normalizer.js';
import type { LyricsResult, ProviderHealth, Track, TrackSource } from '../types/track.js';
import { ProviderResilience, type MusicProvider, type ProviderSearchOptions } from './base.js';

interface LrclibRecord {
  id: number;
  trackName: string;
  artistName: string;
  albumName?: string;
  duration?: number;
  instrumental?: boolean;
  plainLyrics?: string | null;
  syncedLyrics?: string | null;
}

export class LrclibProvider implements MusicProvider {
  readonly name = 'lrclib' as const;
  readonly reliabilityWeight = 0.85;
  readonly timeoutMs = env.PROVIDER_TIMEOUT_MS;

  private readonly resilience = new ProviderResilience('lrclib', {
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
    const url = `https://lrclib.net/api/search?q=${encodeURIComponent(query)}`;
    const items = await this.resilience.execute(async (signal) => {
      const res = await fetch(url, { signal });
      if (!res.ok) throw new Error(`LRCLIB HTTP ${res.status}`);
      return (await res.json()) as LrclibRecord[];
    });

    const limit = Math.min(options.limit ?? 10, 20);
    return (items ?? []).slice(0, limit).map((item) => this.mapTrack(item));
  }

  async getLyrics(track: string, artist?: string): Promise<LyricsResult | null> {
    if (artist) {
      const exactUrl = `https://lrclib.net/api/get?track_name=${encodeURIComponent(track)}&artist_name=${encodeURIComponent(artist)}`;
      try {
        const record = await this.resilience.execute(async (signal) => {
          const res = await fetch(exactUrl, { signal });
          if (res.status === 404) return null;
          if (!res.ok) throw new Error(`LRCLIB HTTP ${res.status}`);
          return (await res.json()) as LrclibRecord;
        });
        if (record) return this.mapLyrics(record);
      } catch {
        // Fallback a búsqueda textual en LRCLIB
      }
    }

    const q = artist ? `${artist} ${track}` : track;
    const searchUrl = `https://lrclib.net/api/search?q=${encodeURIComponent(q)}`;
    const list = await this.resilience.execute(async (signal) => {
      const res = await fetch(searchUrl, { signal });
      if (!res.ok) throw new Error(`LRCLIB HTTP ${res.status}`);
      return (await res.json()) as LrclibRecord[];
    });

    const first = list.find((item) => item.syncedLyrics || item.plainLyrics || item.instrumental);
    return first ? this.mapLyrics(first) : null;
  }

  private mapTrack(item: LrclibRecord): Track {
    const titulo = item.trackName?.trim() || 'Sin título';
    const artista = item.artistName?.trim() || 'Artista desconocido';

    const source: TrackSource = {
      proveedor: 'lrclib',
      idExterno: String(item.id),
      url: `https://lrclib.net/`,
      tipoAudio: 'link',
      calidad: 20,
      licencia: 'Letras sincronizadas (LRCLIB)',
    };

    return {
      id: buildInternalTrackId({ titulo, artista }),
      titulo,
      artista,
      album: item.albumName || undefined,
      duracionSeg: item.duration ? Math.round(item.duration) : undefined,
      generos: [],
      fuentes: [source],
      mejorFuente: source,
      puntuacion: 0,
    };
  }

  private mapLyrics(item: LrclibRecord): LyricsResult {
    return {
      track: item.trackName,
      artist: item.artistName,
      album: item.albumName,
      duracionSeg: item.duration ? Math.round(item.duration) : undefined,
      syncedLyrics: item.syncedLyrics ?? null,
      plainLyrics: item.plainLyrics ?? null,
      instrumental: Boolean(item.instrumental),
      fuente: 'lrclib',
      urlFuente: 'https://lrclib.net/',
      completaPermitida: true,
    };
  }
}
