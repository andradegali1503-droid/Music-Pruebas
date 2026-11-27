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

  async getLinksByUrl(targetUrl: string): Promise<PlatformLinks> {
    const apiUrl = `https://api.song.link/v1-alpha.1/links?url=${encodeURIComponent(targetUrl)}`;

    const json = await this.resilience.execute(async (signal) => {
      const res = await fetch(apiUrl, { signal });
      if (!res.ok) throw new Error(`Songlink HTTP ${res.status}`);
      return (await res.json()) as SonglinkApiResponse;
    });

    const mainEntity = json.entityUniqueId
      ? json.entitiesByUniqueId?.[json.entityUniqueId]
      : undefined;

    const enlaces: Record<string, { url: string; entityUniqueId?: string }> = {};
    for (const [platform, data] of Object.entries(json.linksByPlatform ?? {})) {
      if (data.url) {
        enlaces[platform] = { url: data.url, entityUniqueId: data.entityUniqueId };
      }
    }

    return {
      urlConsultada: targetUrl,
      titulo: mainEntity?.title,
      artista: mainEntity?.artistName,
      enlaces,
      fuente: 'songlink',
    };
  }
}
