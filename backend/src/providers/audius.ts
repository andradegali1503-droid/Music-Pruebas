import { env } from '../config/env.js';
import { buildInternalTrackId } from '../core/normalizer.js';
import type { ProviderHealth, Track, TrackSource } from '../types/track.js';
import { ProviderResilience, type MusicProvider, type ProviderSearchOptions } from './base.js';

interface AudiusTrackRaw {
  id: string;
  title: string;
  duration?: number;
  genre?: string;
  permalink?: string;
  release_date?: string;
  artwork?: {
    '1000x1000'?: string;
    '480x480'?: string;
    '150x150'?: string;
  };
  user?: {
    name?: string;
  };
}

export class AudiusProvider implements MusicProvider {
  readonly name = 'audius' as const;
  readonly reliabilityWeight = 0.9;
  readonly timeoutMs = env.PROVIDER_TIMEOUT_MS;

  private cachedHost: string | null = null;
  private readonly resilience = new ProviderResilience('audius', {
    timeoutMs: env.PROVIDER_TIMEOUT_MS,
    minIntervalMs: 120,
  });

  isEnabled(): boolean {
    return true; // API pública sin clave con pistas completas legales
  }

  getHealth(): ProviderHealth {
    return this.resilience.getHealth(this.isEnabled());
  }

  private async getDiscoveryHost(signal: AbortSignal): Promise<string> {
    if (this.cachedHost) return this.cachedHost;
    const res = await fetch('https://api.audius.co', { signal });
    if (!res.ok) throw new Error(`Audius discovery HTTP ${res.status}`);
    const json = (await res.json()) as { data?: string[] };
    const host = json.data?.[0];
    if (!host) throw new Error('Sin nodos Audius disponibles');
    this.cachedHost = host;
    return host;
  }

  async searchTracks(query: string, options: ProviderSearchOptions = {}): Promise<Track[]> {
    const limit = Math.min(options.limit ?? 12, 20);

    const { host, tracks } = await this.resilience.execute(async (signal) => {
      const discoveryHost = await this.getDiscoveryHost(signal);
      const url = `${discoveryHost}/v1/tracks/search?query=${encodeURIComponent(query)}&app_name=FolioSonoro&limit=${limit}`;
      const res = await fetch(url, { signal });
      if (!res.ok) {
        this.cachedHost = null;
        throw new Error(`Audius HTTP ${res.status}`);
      }
      const json = (await res.json()) as { data?: AudiusTrackRaw[] };
      return { host: discoveryHost, tracks: json.data ?? [] };
    });

    return tracks.map((item) => {
      const titulo = item.title?.trim() || 'Sin título';
      const artista = item.user?.name?.trim() || 'Artista independiente';
      const streamUrl = `${host}/v1/tracks/${encodeURIComponent(item.id)}/stream?app_name=FolioSonoro`;
      const webUrl = item.permalink
        ? `https://audius.co${item.permalink}`
        : `https://audius.co/tracks/${item.id}`;

      const source: TrackSource = {
        proveedor: 'audius',
        idExterno: item.id,
        url: webUrl,
        audioUrl: streamUrl,
        tipoAudio: 'full',
        calidad: 86,
        licencia: 'Streaming completo abierto (Audius)',
      };

      const caratula =
        item.artwork?.['1000x1000'] ||
        item.artwork?.['480x480'] ||
        item.artwork?.['150x150'];
      const caratulaResolucion = item.artwork?.['1000x1000']
        ? 1000
        : item.artwork?.['480x480']
          ? 480
          : 150;

      const anio = item.release_date ? Number.parseInt(item.release_date.slice(0, 4), 10) : undefined;

      return {
        id: buildInternalTrackId({ titulo, artista }),
        titulo,
        artista,
        duracionSeg: item.duration || undefined,
        anio: Number.isFinite(anio) ? anio : undefined,
        caratula,
        caratulaResolucion,
        generos: item.genre ? [item.genre] : [],
        fuentes: [source],
        mejorFuente: source,
        puntuacion: 0,
      };
    });
  }
}
