import { env } from '../config/env.js';
import type { LyricsResult, ProviderHealth } from '../types/track.js';
import { ProviderResilience } from './base.js';

interface MusixmatchResponse {
  message?: {
    body?: {
      lyrics?: {
        lyrics_body?: string;
        lyrics_copyright?: string;
      };
    };
  };
}

export class MusixmatchProvider {
  readonly name = 'musixmatch' as const;
  private readonly resilience = new ProviderResilience('musixmatch', {
    timeoutMs: env.PROVIDER_TIMEOUT_MS,
    minIntervalMs: 250,
  });

  isEnabled(): boolean {
    return Boolean(env.MUSIXMATCH_API_KEY);
  }

  getHealth(): ProviderHealth {
    return this.resilience.getHealth(this.isEnabled());
  }

  /**
   * El plan gratuito de Musixmatch solo permite un extracto (30%), no la letra completa.
   * Marcamos `completaPermitida: false` para respetar estrictamente sus términos.
   */
  async getLyricsReference(track: string, artist?: string): Promise<LyricsResult | null> {
    if (!this.isEnabled()) return null;
    const url = `https://api.musixmatch.com/ws/1.1/matcher.lyrics.get?q_track=${encodeURIComponent(track)}&q_artist=${encodeURIComponent(artist ?? '')}&apikey=${encodeURIComponent(env.MUSIXMATCH_API_KEY)}`;

    const data = await this.resilience.execute(async (signal) => {
      const res = await fetch(url, { signal });
      if (!res.ok) throw new Error(`Musixmatch HTTP ${res.status}`);
      return (await res.json()) as MusixmatchResponse;
    });

    const body = data.message?.body?.lyrics;
    if (!body?.lyrics_body) return null;

    return {
      track,
      artist: artist || 'Artista desconocido',
      plainLyrics: null,
      syncedLyrics: null,
      fuente: 'musixmatch',
      urlFuente: 'https://www.musixmatch.com/',
      completaPermitida: false,
    };
  }
}
