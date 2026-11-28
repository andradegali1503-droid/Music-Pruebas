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
  lastcheckok?: number;
}

const STREAM_PROBE_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

export class RadioBrowserProvider {
  readonly name = 'radiobrowser' as const;
  private readonly resilience = new ProviderResilience('radiobrowser', {
    timeoutMs: env.PROVIDER_TIMEOUT_MS,
    minIntervalMs: 120,
  });

  isEnabled(): boolean {
    return true;
  }

  getHealth(): ProviderHealth {
    return this.resilience.getHealth(this.isEnabled());
  }

  private cachedHosts = [
    'https://de1.api.radio-browser.info',
    'https://nl1.api.radio-browser.info',
    'https://at1.api.radio-browser.info',
  ];

  async searchStations(params: {
    genre?: string;
    country?: string;
    limit?: number;
  }): Promise<RadioStation[]> {
    const query = new URLSearchParams({
      hidebroken: 'true',
      is_https: 'true',
      order: 'votes',
      reverse: 'true',
      limit: String(Math.min(params.limit ?? 18, 30)),
    });
    if (params.genre) query.set('tag', params.genre.trim().toLowerCase());
    if (params.country) query.set('countrycode', params.country.trim().toUpperCase());

    const list = await this.resilience.execute(async (signal) => {
      let lastErr: unknown;
      for (const host of this.cachedHosts) {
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

    const candidates = (list ?? []).filter((s) => Boolean(s.url_resolved || s.url));

    // Sondeamos con User-Agent de navegador solo las primeras 4 emisoras para no saturar sockets ni agotar timeouts
    const checked = await Promise.all(
      candidates.map(async (s, index) => {
        const streamUrl = s.url_resolved || s.url;
        const isHttpsAndValidCodec =
          streamUrl.startsWith('https://') && !(s.codec && /opus/i.test(s.codec));
        const disponible =
          index < 4
            ? await this.probeStream(streamUrl, s.codec)
            : isHttpsAndValidCodec && s.lastcheckok !== 0;

        return {
          id: s.stationuuid,
          nombre: s.name?.trim() || 'Emisora sin nombre',
          streamUrl,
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
          disponible,
          fuente: 'radiobrowser' as const,
        };
      }),
    );

    return checked.sort((a, b) => Number(b.disponible) - Number(a.disponible));
  }

  private async probeStream(streamUrl: string, codec?: string): Promise<boolean> {
    if (!streamUrl.startsWith('https://')) return false;
    if (codec && /opus/i.test(codec)) return false;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1400);
    try {
      const res = await fetch(streamUrl, {
        method: 'GET',
        signal: controller.signal,
        redirect: 'follow',
        headers: {
          'User-Agent': STREAM_PROBE_UA,
          Accept: 'audio/*,*/*;q=0.8',
        },
      });
      const ok = res.ok || res.status === 206;
      await res.body?.cancel();
      return ok;
    } catch {
      return false;
    } finally {
      clearTimeout(timer);
    }
  }
}
