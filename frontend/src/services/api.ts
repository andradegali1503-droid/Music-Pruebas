import type {
  ConcertEvent,
  LyricsResponse,
  PlatformLinks,
  RadioStation,
  SearchResponse,
  Track,
} from '../types';

const API_BASE = '/api';

async function requestJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, { signal });
  if (!res.ok) {
    let message = `Error ${res.status}`;
    try {
      const body = (await res.json()) as { error?: { message?: string } };
      if (body?.error?.message) message = body.error.message;
    } catch {
      // mantener mensaje por defecto
    }
    throw new Error(message);
  }
  return (await res.json()) as T;
}

export function searchTracks(query: string, limit = 15, signal?: AbortSignal): Promise<SearchResponse> {
  return requestJson<SearchResponse>(
    `/search?q=${encodeURIComponent(query)}&limit=${limit}`,
    signal,
  );
}

export function getTrackDetail(id: string, signal?: AbortSignal): Promise<{ track: Track; cached: boolean }> {
  return requestJson<{ track: Track; cached: boolean }>(`/track/${encodeURIComponent(id)}`, signal);
}

export function getLyrics(track: string, artist?: string, signal?: AbortSignal): Promise<LyricsResponse> {
  const params = new URLSearchParams({ track });
  if (artist) params.set('artist', artist);
  return requestJson<LyricsResponse>(`/lyrics?${params.toString()}`, signal);
}

export function getRadioStations(
  filters: { genre?: string; country?: string; limit?: number } = {},
  signal?: AbortSignal,
): Promise<{ total: number; estaciones: RadioStation[]; cached: boolean }> {
  const params = new URLSearchParams();
  if (filters.genre) params.set('genre', filters.genre);
  if (filters.country) params.set('country', filters.country);
  if (filters.limit) params.set('limit', String(filters.limit));
  return requestJson(`/radio?${params.toString()}`, signal);
}

export function getArtistEvents(
  artist: string,
  signal?: AbortSignal,
): Promise<{ artista: string; total: number; eventos: ConcertEvent[]; fuente: string; cached: boolean }> {
  return requestJson(`/events?artist=${encodeURIComponent(artist)}`, signal);
}

export function getPlatformLinks(
  id: string,
  url?: string,
  signal?: AbortSignal,
): Promise<{ links: PlatformLinks; cached: boolean }> {
  const query = url ? `?url=${encodeURIComponent(url)}` : '';
  return requestJson(`/links/${encodeURIComponent(id)}${query}`, signal);
}
