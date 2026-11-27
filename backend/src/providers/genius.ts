import { env } from '../config/env.js';
import type { LyricsResult, ProviderHealth } from '../types/track.js';
import { ProviderResilience } from './base.js';

interface GeniusHit {
  result?: {
    title?: string;
    primary_artist?: { name?: string };
    url?: string;
  };
}

export class GeniusProvider {
  readonly name = 'genius' as const;
  private readonly resilience = new ProviderResilience('genius', {
    timeoutMs: env.PROVIDER_TIMEOUT_MS,
    minIntervalMs: 250,
  });

  isEnabled(): boolean {
    return Boolean(env.GENIUS_ACCESS_TOKEN);
  }

  getHealth(): ProviderHealth {
    return this.resilience.getHealth(this.isEnabled());
  }

  /**
   * Genius no ofrece letras completas en su API oficial sin scraping;
   * por respeto a sus términos, devuelve solo la referencia oficial (`completaPermitida: false`).
   */
  async getLyricsReference(track: string, artist?: string): Promise<LyricsResult | null> {
    if (!this.isEnabled()) return null;
    const q = artist ? `${artist} ${track}` : track;
    const url = `https://api.genius.com/search?q=${encodeURIComponent(q)}`;

    const data = await this.resilience.execute(async (signal) => {
      const res = await fetch(url, {
        signal,
        headers: { Authorization: `Bearer ${env.GENIUS_ACCESS_TOKEN}` },
      });
      if (!res.ok) throw new Error(`Genius HTTP ${res.status}`);
      return (await res.json()) as { response?: { hits?: GeniusHit[] } };
    });

    const hit = data.response?.hits?.[0]?.result;
    if (!hit?.url) return null;

    return {
      track: hit.title || track,
      artist: hit.primary_artist?.name || artist || 'Artista desconocido',
      plainLyrics: null,
      syncedLyrics: null,
      fuente: 'genius',
      urlFuente: hit.url,
      completaPermitida: false,
    };
  }
}
