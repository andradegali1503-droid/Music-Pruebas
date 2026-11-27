import { env } from '../config/env.js';
import { buildInternalTrackId } from '../core/normalizer.js';
import type { ProviderHealth, Track, TrackSource } from '../types/track.js';
import { ProviderResilience, type MusicProvider, type ProviderSearchOptions } from './base.js';

interface IaDoc {
  identifier: string;
  title?: string;
  creator?: string | string[];
  year?: string;
}

interface IaMetadataFile {
  name: string;
  format?: string;
  length?: string;
}

export class InternetArchiveProvider implements MusicProvider {
  readonly name = 'internetarchive' as const;
  readonly reliabilityWeight = 0.87;
  readonly timeoutMs = Math.max(env.PROVIDER_TIMEOUT_MS, 6000);

  private readonly resilience = new ProviderResilience('internetarchive', {
    timeoutMs: Math.max(env.PROVIDER_TIMEOUT_MS, 6000),
    minIntervalMs: 250,
  });

  isEnabled(): boolean {
    return true;
  }

  getHealth(): ProviderHealth {
    return this.resilience.getHealth(this.isEnabled());
  }

  async searchTracks(query: string, options: ProviderSearchOptions = {}): Promise<Track[]> {
    const limit = Math.min(options.limit ?? 5, 8);
    const q = `(${query}) AND mediatype:audio AND (collection:etree OR collection:audio_music OR format:MP3)`;
    const url = `https://archive.org/advancedsearch.php?q=${encodeURIComponent(q)}&fl[]=identifier,title,creator,year&rows=${limit}&output=json`;

    const docs = await this.resilience.execute(async (signal) => {
      const res = await fetch(url, {
        signal,
        headers: { 'User-Agent': env.MUSICBRAINZ_USER_AGENT },
      });
      if (!res.ok) throw new Error(`Internet Archive HTTP ${res.status}`);
      const json = (await res.json()) as { response?: { docs?: IaDoc[] } };
      return json.response?.docs ?? [];
    });

    const tracks = await Promise.all(
      docs.slice(0, 4).map((doc) => this.resolveItemTrack(doc)),
    );

    return tracks.filter((t): t is Track => t !== null);
  }

  private async resolveItemTrack(doc: IaDoc): Promise<Track | null> {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 3500);
    try {
      const res = await fetch(`https://archive.org/metadata/${encodeURIComponent(doc.identifier)}`, {
        signal: ctrl.signal,
        headers: { 'User-Agent': env.MUSICBRAINZ_USER_AGENT },
      });
      if (!res.ok) return null;
      const meta = (await res.json()) as {
        metadata?: { licenseurl?: string; title?: string; creator?: string | string[] };
        files?: IaMetadataFile[];
      };

      const audioFile = (meta.files ?? []).find(
        (f) => f.name.endsWith('.mp3') || f.name.endsWith('.ogg'),
      );
      if (!audioFile) return null;

      const titulo = (meta.metadata?.title || doc.title || doc.identifier).trim();
      const rawCreator = meta.metadata?.creator || doc.creator;
      const artista = Array.isArray(rawCreator)
        ? rawCreator[0] || 'Archivo Abierto'
        : rawCreator || 'Archivo Abierto';

      const audioUrl = `https://archive.org/download/${encodeURIComponent(doc.identifier)}/${encodeURIComponent(audioFile.name)}`;
      const dur = audioFile.length ? Math.round(Number.parseFloat(audioFile.length)) : undefined;
      const anio = doc.year ? Number.parseInt(doc.year, 10) : undefined;

      const source: TrackSource = {
        proveedor: 'internetarchive',
        idExterno: doc.identifier,
        url: `https://archive.org/details/${encodeURIComponent(doc.identifier)}`,
        audioUrl,
        tipoAudio: 'full',
        calidad: audioFile.name.endsWith('.mp3') ? 82 : 76,
        licencia: meta.metadata?.licenseurl || 'Dominio público / Creative Commons (Internet Archive)',
      };

      return {
        id: buildInternalTrackId({ titulo, artista }),
        titulo,
        artista,
        duracionSeg: Number.isFinite(dur) ? dur : undefined,
        anio: Number.isFinite(anio) ? anio : undefined,
        caratula: `https://archive.org/services/img/${encodeURIComponent(doc.identifier)}`,
        caratulaResolucion: 400,
        generos: ['archive'],
        fuentes: [source],
        mejorFuente: source,
        puntuacion: 0,
      };
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }
}
