import { env } from '../config/env.js';
import { buildInternalTrackId, normalizeIsrc } from '../core/normalizer.js';
import type { ProviderHealth, Track, TrackSource } from '../types/track.js';
import { ProviderResilience, type MusicProvider, type ProviderSearchOptions } from './base.js';

interface MusicBrainzRecording {
  id: string;
  title: string;
  length?: number;
  isrcs?: string[];
  'first-release-date'?: string;
  'artist-credit'?: Array<{ name?: string; artist?: { name?: string } }>;
  releases?: Array<{ id?: string; title?: string; date?: string }>;
  tags?: Array<{ name: string; count?: number }>;
}

interface MusicBrainzSearchResponse {
  recordings?: MusicBrainzRecording[];
}

export class MusicBrainzProvider implements MusicProvider {
  readonly name = 'musicbrainz' as const;
  readonly reliabilityWeight = 0.88;
  readonly timeoutMs = env.PROVIDER_TIMEOUT_MS;

  // MusicBrainz exige <= 1 req/s y User-Agent descriptivo
  private readonly resilience = new ProviderResilience('musicbrainz', {
    timeoutMs: env.PROVIDER_TIMEOUT_MS,
    minIntervalMs: 1100,
  });

  isEnabled(): boolean {
    return true; // API pública sin clave
  }

  getHealth(): ProviderHealth {
    return this.resilience.getHealth(this.isEnabled());
  }

  async searchTracks(query: string, options: ProviderSearchOptions = {}): Promise<Track[]> {
    const limit = Math.min(options.limit ?? 10, 20);
    const url = `https://musicbrainz.org/ws/2/recording/?query=${encodeURIComponent(query)}&limit=${limit}&fmt=json`;

    const data = await this.resilience.execute(async (signal) => {
      const res = await fetch(url, {
        signal,
        headers: {
          'User-Agent': env.MUSICBRAINZ_USER_AGENT,
          Accept: 'application/json',
        },
      });
      if (!res.ok) throw new Error(`MusicBrainz HTTP ${res.status}`);
      return (await res.json()) as MusicBrainzSearchResponse;
    });

    return (data.recordings ?? []).map((rec) => this.mapRecording(rec));
  }

  private mapRecording(rec: MusicBrainzRecording): Track {
    const artista =
      rec['artist-credit']
        ?.map((ac) => ac.name || ac.artist?.name)
        .filter(Boolean)
        .join(', ') || 'Artista desconocido';
    const titulo = rec.title?.trim() || 'Sin título';
    const isrc = normalizeIsrc(rec.isrcs?.[0]);
    const duracionSeg = rec.length ? Math.round(rec.length / 1000) : undefined;
    const firstDate = rec['first-release-date'] || rec.releases?.[0]?.date;
    const anio = firstDate ? Number.parseInt(firstDate.slice(0, 4), 10) : undefined;

    const source: TrackSource = {
      proveedor: 'musicbrainz',
      idExterno: rec.id,
      url: `https://musicbrainz.org/recording/${rec.id}`,
      tipoAudio: 'link',
      calidad: 25,
      licencia: 'Metadatos abiertos (MusicBrainz)',
    };

    const generos = (rec.tags ?? [])
      .sort((a, b) => (b.count ?? 0) - (a.count ?? 0))
      .slice(0, 3)
      .map((t) => t.name);

    return {
      id: buildInternalTrackId({ isrc, titulo, artista }),
      titulo,
      artista,
      album: rec.releases?.[0]?.title,
      duracionSeg,
      isrc,
      anio: Number.isFinite(anio) ? anio : undefined,
      generos,
      fuentes: [source],
      mejorFuente: source,
      puntuacion: 0,
    };
  }
}
