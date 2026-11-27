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

  private cachedHosts: string[] | null = null;

  private async discoverHosts(signal: AbortSignal): Promise<string[]> {
    if (this.cachedHosts && this.cachedHosts.length > 0) return this.cachedHosts;
    try {
      const res = await fetch('https://all.api.radio-browser.info/json/servers', {
        signal,
        headers: { 'User-Agent': env.MUSICBRAINZ_USER_AGENT },
      });
      if (res.ok) {
        const servers = (await res.json()) as Array<{ name?: string }>;
        const unique = Array.from(
          new Set(
            servers
              .map((s) => s.name?.trim())
              .filter((n): n is string => Boolean(n))
              .map((n) => `https://${n}`),
          ),
        ).slice(0, 4);
        if (unique.length > 0) {
          this.cachedHosts = unique;
          return unique;
        }
      }
    } catch {
      // Fallback a nodos conocidos si el descubrimiento falla
    }
    return ['https://de1.api.radio-browser.info', 'https://nl1.api.radio-browser.info'];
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

    const list = await this.resilience.execute(async (signal) => {
      const hosts = await this.discoverHosts(signal);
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

    const candidates = (list ?? []).filter((s) => Boolean(s.url_resolved || s.url));

    // Verificar rápidamente qué streams HTTPS responden de verdad para marcar los caídos como fuera de servicio
    const checked = await Promise.all(
      candidates.map(async (s) => {
        const streamUrl = s.url_resolved || s.url;
        const disponible = await this.probeStream(streamUrl, s.codec);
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
    // Algunos navegadores/sistemas tienen problemas con OGG/Opus en stream directo si no es MP3/AAC
    if (codec && /opus/i.test(codec)) return false;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1600);
    try {
      const res = await fetch(streamUrl, {
        method: 'GET',
        signal: controller.signal,
        redirect: 'follow',
      });
      const ok = res.ok;
      await res.body?.cancel();
      return ok;
    } catch {
      return false;
    } finally {
      clearTimeout(timer);
    }
  }
}
