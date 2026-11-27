import { env } from '../config/env.js';
import { buildInternalTrackId } from '../core/normalizer.js';
import type { ProviderHealth, Track, TrackSource } from '../types/track.js';
import { ProviderResilience, type MusicProvider, type ProviderSearchOptions } from './base.js';

interface JamendoTrackRaw {
  id: string;
  name: string;
  duration: number;
  artist_name: string;
  album_name?: string;
  releasedate?: string;
  audio?: string;
  audiodownload_allowed?: boolean;
  shareurl?: string;
  image?: string;
  license_ccurl?: string;
}

export class JamendoProvider implements MusicProvider {
  readonly name = 'jamendo' as const;
  readonly reliabilityWeight = 0.94;
  readonly timeoutMs = env.PROVIDER_TIMEOUT_MS;

  private readonly resilience = new ProviderResilience('jamendo', {
    timeoutMs: env.PROVIDER_TIMEOUT_MS,
    minIntervalMs: 150,
  });

  isEnabled(): boolean {
    return Boolean(env.JAMENDO_CLIENT_ID);
  }

  getHealth(): ProviderHealth {
    return this.resilience.getHealth(this.isEnabled());
  }

  async searchTracks(query: string, options: ProviderSearchOptions = {}): Promise<Track[]> {
    if (!this.isEnabled()) return [];
    const limit = Math.min(options.limit ?? 15, 25);
    const url = `https://api.jamendo.com/v3.0/tracks/?client_id=${encodeURIComponent(env.JAMENDO_CLIENT_ID)}&format=json&limit=${limit}&search=${encodeURIComponent(query)}&audioformat=mp32`;

    const data = await this.resilience.execute(async (signal) => {
      const res = await fetch(url, { signal });
      if (!res.ok) throw new Error(`Jamendo HTTP ${res.status}`);
      return (await res.json()) as { results?: JamendoTrackRaw[] };
    });

    return (data.results ?? []).map((item) => {
      const hasFullAudio = Boolean(item.audio);
      const source: TrackSource = {
        proveedor: 'jamendo',
        idExterno: item.id,
        url: item.shareurl || `https://www.jamendo.com/track/${item.id}`,
        audioUrl: hasFullAudio ? item.audio : undefined,
        tipoAudio: hasFullAudio ? 'full' : 'link',
        calidad: hasFullAudio ? 88 : 30,
        licencia: item.license_ccurl || 'Creative Commons (Jamendo)',
      };

      const anio = item.releasedate ? Number.parseInt(item.releasedate.slice(0, 4), 10) : undefined;

      return {
        id: buildInternalTrackId({ titulo: item.name, artista: item.artist_name }),
        titulo: item.name,
        artista: item.artist_name,
        album: item.album_name || undefined,
        duracionSeg: item.duration || undefined,
        anio: Number.isFinite(anio) ? anio : undefined,
        caratula: item.image || undefined,
        caratulaResolucion: item.image ? 500 : undefined,
        generos: [],
        fuentes: [source],
        mejorFuente: source,
        puntuacion: 0,
      };
    });
  }
}
