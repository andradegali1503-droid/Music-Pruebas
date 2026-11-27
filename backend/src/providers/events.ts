import { env } from '../config/env.js';
import type { ConcertEvent, ProviderHealth } from '../types/track.js';
import { ProviderResilience } from './base.js';

interface MusicBrainzEventRaw {
  id: string;
  name?: string;
  type?: string;
  'life-span'?: { begin?: string };
  relations?: Array<{
    place?: {
      name?: string;
      area?: { name?: string };
    };
  }>;
}

interface BandsintownEventRaw {
  id: string;
  title?: string;
  datetime: string;
  url?: string;
  venue?: {
    name?: string;
    city?: string;
    country?: string;
  };
}

export class EventsProvider {
  readonly name = 'bandsintown' as const;
  private readonly bandsintownResilience = new ProviderResilience('bandsintown', {
    timeoutMs: env.PROVIDER_TIMEOUT_MS,
    minIntervalMs: 250,
  });
  private readonly mbEventsResilience = new ProviderResilience('musicbrainz', {
    timeoutMs: env.PROVIDER_TIMEOUT_MS,
    minIntervalMs: 1100,
  });

  hasApiKey(): boolean {
    return Boolean(env.BANDSINTOWN_APP_ID);
  }

  getHealth(): ProviderHealth {
    return this.bandsintownResilience.getHealth(this.hasApiKey());
  }

  async getArtistEvents(artist: string): Promise<{ eventos: ConcertEvent[]; fuente: string }> {
    if (this.hasApiKey()) {
      const url = `https://rest.bandsintown.com/artists/${encodeURIComponent(artist)}/events?app_id=${encodeURIComponent(env.BANDSINTOWN_APP_ID)}`;
      const raw = await this.bandsintownResilience.execute(async (signal) => {
        const res = await fetch(url, { signal });
        if (!res.ok) throw new Error(`Bandsintown HTTP ${res.status}`);
        return (await res.json()) as BandsintownEventRaw[];
      });

      const eventos: ConcertEvent[] = (Array.isArray(raw) ? raw : []).slice(0, 10).map((ev) => ({
        id: String(ev.id),
        artista: artist,
        titulo: ev.title || `${artist} en directo`,
        fecha: ev.datetime?.slice(0, 10) || 'Fecha por confirmar',
        recinto: ev.venue?.name || 'Recinto por confirmar',
        ciudad: ev.venue?.city || '',
        pais: ev.venue?.country || '',
        url: ev.url,
        fuente: 'bandsintown',
      }));

      return { eventos, fuente: 'bandsintown' };
    }

    // Fallback público sin clave usando eventos registrados en MusicBrainz
    const mbUrl = `https://musicbrainz.org/ws/2/event/?query=artist:${encodeURIComponent(artist)}&limit=8&fmt=json`;
    const data = await this.mbEventsResilience.execute(async (signal) => {
      const res = await fetch(mbUrl, {
        signal,
        headers: {
          'User-Agent': env.MUSICBRAINZ_USER_AGENT,
          Accept: 'application/json',
        },
      });
      if (!res.ok) throw new Error(`MusicBrainz Events HTTP ${res.status}`);
      return (await res.json()) as { events?: MusicBrainzEventRaw[] };
    });

    const eventos: ConcertEvent[] = (data.events ?? []).slice(0, 8).map((ev) => {
      const place = ev.relations?.find((r) => r.place)?.place;
      return {
        id: ev.id,
        artista: artist,
        titulo: ev.name || `${artist} (${ev.type ?? 'Directo'})`,
        fecha: ev['life-span']?.begin || 'Archivo histórico',
        recinto: place?.name || 'Recinto no especificado',
        ciudad: place?.area?.name || '',
        pais: '',
        url: `https://musicbrainz.org/event/${ev.id}`,
        fuente: 'musicbrainz',
      };
    });

    return { eventos, fuente: 'musicbrainz' };
  }
}
