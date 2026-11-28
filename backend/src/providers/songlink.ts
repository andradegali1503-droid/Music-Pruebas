import { env } from '../config/env.js';
import type { PlatformLinks, ProviderHealth } from '../types/track.js';
import { ProviderResilience } from './base.js';

interface SonglinkApiResponse {
  entityUniqueId?: string;
  entitiesByUniqueId?: Record<
    string,
    {
      title?: string;
      artistName?: string;
    }
  >;
  linksByPlatform?: Record<
    string,
    {
      url?: string;
      entityUniqueId?: string;
    }
  >;
}

export class SonglinkProvider {
  readonly name = 'songlink' as const;
  private readonly resilience = new ProviderResilience('songlink', {
    timeoutMs: env.PROVIDER_TIMEOUT_MS,
    minIntervalMs: 300,
  });

  isEnabled(): boolean {
    return true;
  }

  getHealth(): ProviderHealth {
    return this.resilience.getHealth(this.isEnabled());
  }

  private buildFallbackLinks(targetUrl: string): PlatformLinks {
    const encoded = encodeURIComponent(targetUrl);
    return {
      urlConsultada: targetUrl,
      enlaces: {
        spotify: { url: `https://open.spotify.com/search/${encoded}` },
        appleMusic: { url: `https://music.apple.com/es/search?term=${encoded}` },
        youtubeMusic: { url: `https://music.youtube.com/search?q=${encoded}` },
        deezer: { url: targetUrl.includes('deezer.com') ? targetUrl : `https://www.deezer.com/search/${encoded}` },
        soundcloud: { url: `https://soundcloud.com/search?q=${encoded}` },
      },
      fuente: 'songlink',
    };
  }

  async getLinksByUrl(targetUrl: string): Promise<PlatformLinks> {
    const keyParam = env.SONGLINK_API_KEY
      ? `&key=${encodeURIComponent(env.SONGLINK_API_KEY)}`
      : '';
    const apiUrl = `https://api.song.link/v1-alpha.1/links?url=${encodeURIComponent(targetUrl)}${keyParam}`;

    try {
      const json = await this.resilience.execute(async (signal) => {
        const res = await fetch(apiUrl, {
          signal,
          headers: {
            'User-Agent': env.MUSICBRAINZ_USER_AGENT,
            Accept: 'application/json',
          },
        });
        if (res.status === 401 || res.status === 403 || res.status === 429) {
          // Devolver estructura de respaldo sin abrir el circuit breaker si Songlink exige API key
          return null;
        }
        if (!res.ok) throw new Error(`Songlink HTTP ${res.status}`);
        return (await res.json()) as SonglinkApiResponse;
      });

      if (!json) {
        return this.buildFallbackLinks(targetUrl);
      }

      const mainEntity = json.entityUniqueId
        ? json.entitiesByUniqueId?.[json.entityUniqueId]
        : undefined;

      const enlaces: Record<string, { url: string; entityUniqueId?: string }> = {};
      for (const [platform, data] of Object.entries(json.linksByPlatform ?? {})) {
        if (data.url) {
          enlaces[platform] = { url: data.url, entityUniqueId: data.entityUniqueId };
        }
      }

      if (Object.keys(enlaces).length === 0) {
        return this.buildFallbackLinks(targetUrl);
      }

      return {
        urlConsultada: targetUrl,
        titulo: mainEntity?.title,
        artista: mainEntity?.artistName,
        enlaces,
        fuente: 'songlink',
      };
    } catch {
      return this.buildFallbackLinks(targetUrl);
    }
  }
}
