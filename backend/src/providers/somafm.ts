import { env } from '../config/env.js';
import type { ProviderHealth, RadioStation } from '../types/track.js';
import { ProviderResilience } from './base.js';

interface SomaFmChannelRaw {
  id: string;
  title: string;
  description?: string;
  genre?: string;
  image?: string;
  xlimage?: string;
  playlists?: Array<{
    url?: string;
    format?: string;
    quality?: string;
  }>;
}

export class SomaFmProvider {
  readonly name = 'somafm' as const;
  private readonly resilience = new ProviderResilience('somafm', {
    timeoutMs: env.PROVIDER_TIMEOUT_MS,
    minIntervalMs: 200,
  });

  isEnabled(): boolean {
    return true;
  }

  getHealth(): ProviderHealth {
    return this.resilience.getHealth(this.isEnabled());
  }

  async searchStations(params: { genre?: string; limit?: number } = {}): Promise<RadioStation[]> {
    const data = await this.resilience.execute(async (signal) => {
      const res = await fetch('https://api.somafm.com/channels.json', {
        signal,
        headers: {
          'User-Agent': env.MUSICBRAINZ_USER_AGENT,
          Accept: 'application/json',
        },
      });
      if (!res.ok) throw new Error(`SomaFM HTTP ${res.status}`);
      return (await res.json()) as { channels?: SomaFmChannelRaw[] };
    });

    const genreFilter = params.genre?.trim().toLowerCase();
    const limit = Math.min(params.limit ?? 10, 25);

    const channels = (data.channels ?? []).filter((ch) => {
      if (!genreFilter) return true;
      const hay = `${ch.genre ?? ''} ${ch.title} ${ch.description ?? ''}`.toLowerCase();
      return hay.includes(genreFilter);
    });

    return channels.slice(0, limit).map((ch) => ({
      id: `somafm-${ch.id}`,
      nombre: `SomaFM: ${ch.title}`,
      // Endpoint directo HTTPS MP3 oficial de SomaFM
      streamUrl: `https://ice6.somafm.com/${ch.id}-128-mp3`,
      homepage: `https://somafm.com/${ch.id}/`,
      pais: 'Estados Unidos',
      codigoPais: 'US',
      etiquetas: (ch.genre ?? '')
        .split('|')
        .map((g) => g.trim())
        .filter(Boolean)
        .slice(0, 4),
      codec: 'MP3',
      bitrate: 128,
      favicon: ch.xlimage || ch.image,
      disponible: true,
      fuente: 'somafm' as const,
    }));
  }
}
