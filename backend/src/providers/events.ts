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

interface TicketmasterEventRaw {
  id: string;
  name?: string;
  url?: string;
  dates?: { start?: { localDate?: string } };
  _embedded?: {
    venues?: Array<{
      name?: string;
      city?: { name?: string };
      country?: { name?: string };
    }>;
  };
}

export class EventsProvider {
  readonly name = 'bandsintown' as const;
  private readonly bandsintownResilience = new ProviderResilience('bandsintown', {
    timeoutMs: env.PROVIDER_TIMEOUT_MS,
    minIntervalMs: 250,
  });
  private readonly ticketmasterResilience = new ProviderResilience('ticketmaster', {
    timeoutMs: env.PROVIDER_TIMEOUT_MS,
    minIntervalMs: 250,
  });
  private readonly mbEventsResilience = new ProviderResilience('musicbrainz', {
    timeoutMs: env.PROVIDER_TIMEOUT_MS,
    minIntervalMs: 1100,
  });

  hasApiKey(): boolean {
    return Boolean(env.BANDSINTOWN_APP_ID || env.TICKETMASTER_API_KEY);
  }

  getHealth(): ProviderHealth {
    return this.bandsintownResilience.getHealth(this.hasApiKey());
  }

  async getArtistEvents(artist: string): Promise<{ eventos: ConcertEvent[]; fuente: string }> {
    if (env.TICKETMASTER_API_KEY) {
      const tmUrl = `https://app.ticketmaster.com/discovery/v2/events.json?keyword=${encodeURIComponent(artist)}&classificationName=music&size=10&apikey=${encodeURIComponent(env.TICKETMASTER_API_KEY)}`;
      const data = await this.ticketmasterResilience.execute(async (signal) => {
        const res = await fetch(tmUrl, { signal });
        if (!res.ok) throw new Error(`Ticketmaster HTTP ${res.status}`);
        return (await res.json()) as { _embedded?: { events?: TicketmasterEventRaw[] } };
      });
      const eventos: ConcertEvent[] = (data._embedded?.events ?? []).map((ev) => {
        const venue = ev._embedded?.venues?.[0];
        return {
          id: ev.id,
          artista: artist,
          titulo: ev.name || `${artist} en directo`,
          fecha: ev.dates?.start?.localDate || 'Fecha por confirmar',
          recinto: venue?.name || 'Recinto por confirmar',
          ciudad: venue?.city?.name || '',
          pais: venue?.country?.name || '',
          url: ev.url,
          fuente: 'ticketmaster',
        };
      });
      return { eventos, fuente: 'ticketmaster' };
    }

    if (env.BANDSINTOWN_APP_ID) {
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
    try {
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
    } catch {
      return { eventos: [], fuente: 'musicbrainz' };
    }
  }
}
