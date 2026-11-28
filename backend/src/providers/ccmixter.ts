import { env } from '../config/env.js';
import { buildInternalTrackId } from '../core/normalizer.js';
import type { ProviderHealth, Track, TrackSource } from '../types/track.js';
import { ProviderResilience, type MusicProvider, type ProviderSearchOptions } from './base.js';

interface CcMixterItem {
  upload_id: number;
  upload_name: string;
  user_name: string;
  user_real_name?: string;
  file_page_url?: string;
  license_url?: string;
  license_name?: string;
  upload_tags?: string;
  files?: Array<{
    download_url?: string;
    file_format_info?: { 'format-name'?: string };
  }>;
}

export class CcMixterProvider implements MusicProvider {
  readonly name = 'ccmixter' as const;
  readonly reliabilityWeight = 0.85;
  readonly timeoutMs = env.PROVIDER_TIMEOUT_MS;

  private readonly resilience = new ProviderResilience('ccmixter', {
    timeoutMs: env.PROVIDER_TIMEOUT_MS,
    minIntervalMs: 300,
  });

  isEnabled(): boolean {
    return true;
  }

  getHealth(): ProviderHealth {
    return this.resilience.getHealth(this.isEnabled());
  }

  async searchTracks(query: string, options: ProviderSearchOptions = {}): Promise<Track[]> {
    const limit = Math.min(options.limit ?? 8, 15);
    const tagQuery = query.trim().toLowerCase().replace(/\s+/g, ',');
    const url = `https://ccmixter.org/api/query?f=json&tags=${encodeURIComponent(tagQuery)}&limit=${limit}`;

    const items = await this.resilience.execute(async (signal) => {
      const res = await fetch(url, {
        signal,
        headers: { 'User-Agent': env.MUSICBRAINZ_USER_AGENT },
      });
      if (!res.ok) throw new Error(`ccMixter HTTP ${res.status}`);
      return (await res.json()) as CcMixterItem[];
    });

    return (Array.isArray(items) ? items : [])
      .filter((item) => Boolean(item.files?.[0]?.download_url))
      .map((item) => {
        const titulo = item.upload_name?.trim() || 'Sin título';
        const artista = (item.user_real_name || item.user_name || 'Artista ccMixter').trim();
        const mp3File =
          item.files?.find((f) => f.download_url?.toLowerCase().endsWith('.mp3')) ??
          item.files?.[0];
        const rawAudioUrl = mp3File?.download_url || '';
        const audioUrl = rawAudioUrl.replace(/^http:\/\//i, 'https://');

        const source: TrackSource = {
          proveedor: 'ccmixter',
          idExterno: String(item.upload_id),
          url:
            item.file_page_url?.replace(/^http:\/\//i, 'https://') ||
            `https://ccmixter.org/files/${item.user_name}/${item.upload_id}`,
          audioUrl,
          tipoAudio: 'full',
          calidad: 80,
          licencia: item.license_name || item.license_url || 'Creative Commons (ccMixter)',
        };

        const generos = (item.upload_tags ?? '')
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
          .slice(0, 4);

        return {
          id: buildInternalTrackId({ titulo, artista }),
          titulo,
          artista,
          generos,
          fuentes: [source],
          mejorFuente: source,
          puntuacion: 0,
        };
      });
  }
}
