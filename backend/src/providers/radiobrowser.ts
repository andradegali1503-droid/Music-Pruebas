import { env } from '../config/env.js';
import type { ProviderHealth, RadioStation } from '../types/track.js';
import { ProviderResilience } from './base.js';

interface RadioBrowserStationRaw {
  stationuuid: string;
  name: string;
  url_resolved: string;
  url: string;
  homepage?: string;
  country?: string;
  countrycode?: string;
  language?: string;
  tags?: string;
  codec?: string;
  bitrate?: number;
  favicon?: string;
}

export class RadioBrowserProvider {
  readonly name = 'radiobrowser' as const;
  private readonly resilience = new ProviderResilience('radiobrowser', {
    timeoutMs: env.PROVIDER_TIMEOUT_MS,
    minIntervalMs: 150,
  });

  isEnabled(): boolean {
    return true;
  }

  getHealth(): ProviderHealth {
    return this.resilience.getHealth(this.isEnabled());
  }

  async searchStations(params: {
    genre?: string;
    country?: string;
    limit?: number;
  }): Promise<RadioStation[]> {
    const query = new URLSearchParams({
      hidebroken: 'true',
      order: 'votes',
      reverse: 'true',
      limit: String(Math.min(params.limit ?? 18, 30)),
    });
    if (params.genre) query.set('tag', params.genre.trim().toLowerCase());
    if (params.country) query.set('countrycode', params.country.trim().toUpperCase());

    const hosts = [
      'https://de1.api.radio-browser.info',
      'https://nl1.api.radio-browser.info',
    ];

    const list = await this.resilience.execute(async (signal) => {
      let lastErr: unknown;
      for (const host of hosts) {
        try {
          const res = await fetch(`${host}/json/stations/search?${query.toString()}`, {
            signal,
            headers: { 'User-Agent': env.MUSICBRAINZ_USER_AGENT },
          });
          if (!res.ok) throw new Error(`RadioBrowser HTTP ${res.status}`);
          return (await res.json()) as RadioBrowserStationRaw[];
        } catch (err) {
          lastErr = err;
        }
      }
      throw lastErr ?? new Error('RadioBrowser no disponible');
    });

    return (list ?? [])
      .filter((s) => Boolean(s.url_resolved || s.url))
      .sort((a, b) => {
        const aHttps = (a.url_resolved || a.url).startsWith('https://') ? 1 : 0;
        const bHttps = (b.url_resolved || b.url).startsWith('https://') ? 1 : 0;
        return bHttps - aHttps;
      })
      .map((s) => ({
        id: s.stationuuid,
        nombre: s.name?.trim() || 'Emisora sin nombre',
        streamUrl: s.url_resolved || s.url,
        homepage: s.homepage || undefined,
        pais: s.country || s.countrycode || 'Internacional',
        codigoPais: s.countrycode || undefined,
        idioma: s.language || undefined,
        etiquetas: (s.tags ?? '')
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
          .slice(0, 5),
        codec: s.codec || undefined,
        bitrate: s.bitrate || undefined,
        favicon: s.favicon || undefined,
        fuente: 'radiobrowser' as const,
      }));
  }
}
