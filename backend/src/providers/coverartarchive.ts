import { env } from '../config/env.js';
import type { ProviderHealth } from '../types/track.js';
import { ProviderResilience } from './base.js';

interface CoverArtResponse {
  images?: Array<{
    front?: boolean;
    approved?: boolean;
    image?: string;
    thumbnails?: {
      large?: string;
      '1200'?: string;
      '500'?: string;
    };
  }>;
}

export class CoverArtArchiveProvider {
  readonly name = 'coverartarchive' as const;
  private readonly resilience = new ProviderResilience('coverartarchive', {
    timeoutMs: env.PROVIDER_TIMEOUT_MS,
    minIntervalMs: 150,
  });

  isEnabled(): boolean {
    return true;
  }

  getHealth(): ProviderHealth {
    return this.resilience.getHealth(this.isEnabled());
  }

  async getReleaseCover(releaseMbid: string): Promise<{ url: string; resolution: number } | null> {
    if (!releaseMbid) return null;
    try {
      const data = await this.resilience.execute(async (signal) => {
        const res = await fetch(`https://coverartarchive.org/release/${encodeURIComponent(releaseMbid)}`, {
          signal,
          headers: { 'User-Agent': env.MUSICBRAINZ_USER_AGENT, Accept: 'application/json' },
        });
        if (res.status === 404) return null;
        if (!res.ok) throw new Error(`CoverArtArchive HTTP ${res.status}`);
        return (await res.json()) as CoverArtResponse;
      });

      const front = data?.images?.find((img) => img.front) ?? data?.images?.[0];
      if (!front) return null;

      const url = front.thumbnails?.['1200'] || front.thumbnails?.large || front.image;
      if (!url) return null;

      const resolution = front.thumbnails?.['1200'] ? 1200 : front.thumbnails?.large ? 500 : 800;
      return { url: url.replace(/^http:\/\//i, 'https://'), resolution };
    } catch {
      return null;
    }
  }
}
