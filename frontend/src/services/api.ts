import type {
  ConcertEvent,
  LyricsResponse,
  PlatformLinks,
  RadioStation,
  SearchResponse,
  Track,
} from '../types';

const API_BASE = '/api';

interface ItunesSearchItem {
  trackId: number;
  trackName?: string;
  artistName?: string;
  collectionName?: string;
  trackViewUrl?: string;
  previewUrl?: string;
  artworkUrl100?: string;
  releaseDate?: string;
  trackTimeMillis?: number;
  primaryGenreName?: string;
}

const CURATED_FALLBACK_STATIONS: RadioStation[] = [
  {
    id: 'somafm-groovesalad',
    nombre: 'SomaFM: Groove Salad',
    streamUrl: 'https://ice2.somafm.com/groovesalad-128-mp3',
    homepage: 'https://somafm.com/groovesalad/',
    pais: 'Estados Unidos',
    codigoPais: 'US',
    etiquetas: ['ambient', 'chillout', 'electronic', 'downtempo'],
    codec: 'MP3',
    bitrate: 128,
    disponible: true,
    fuente: 'somafm',
  },
  {
    id: 'somafm-sonicuniverse',
    nombre: 'SomaFM: Sonic Universe',
    streamUrl: 'https://ice2.somafm.com/sonicuniverse-128-mp3',
    homepage: 'https://somafm.com/sonicuniverse/',
    pais: 'Estados Unidos',
    codigoPais: 'US',
    etiquetas: ['jazz', 'nu-jazz', 'fusion', 'avant-garde'],
    codec: 'MP3',
    bitrate: 128,
    disponible: true,
    fuente: 'somafm',
  },
  {
    id: 'somafm-indiepop',
    nombre: 'SomaFM: Indie Pop Rocks!',
    streamUrl: 'https://ice2.somafm.com/indiepop-128-mp3',
    homepage: 'https://somafm.com/indiepop/',
    pais: 'Estados Unidos',
    codigoPais: 'US',
    etiquetas: ['indie', 'alternative', 'rock', 'dream-pop'],
    codec: 'MP3',
    bitrate: 128,
    disponible: true,
    fuente: 'somafm',
  },
  {
    id: 'somafm-defcon',
    nombre: 'SomaFM: DEF CON Radio',
    streamUrl: 'https://ice2.somafm.com/defcon-128-mp3',
    homepage: 'https://somafm.com/defcon/',
    pais: 'Estados Unidos',
    codigoPais: 'US',
    etiquetas: ['electronic', 'synth', 'techno', 'IDM'],
    codec: 'MP3',
    bitrate: 128,
    disponible: true,
    fuente: 'somafm',
  },
  {
    id: 'somafm-DroneZone',
    nombre: 'SomaFM: Drone Zone',
    streamUrl: 'https://ice2.somafm.com/dronezone-128-mp3',
    homepage: 'https://somafm.com/dronezone/',
    pais: 'Estados Unidos',
    codigoPais: 'US',
    etiquetas: ['ambient', 'atmospheric', 'space', 'classical'],
    codec: 'MP3',
    bitrate: 128,
    disponible: true,
    fuente: 'somafm',
  },
  {
    id: 'somafm-lush',
    nombre: 'SomaFM: Lush',
    streamUrl: 'https://ice2.somafm.com/lush-128-mp3',
    homepage: 'https://somafm.com/lush/',
    pais: 'Estados Unidos',
    codigoPais: 'US',
    etiquetas: ['soul', 'vocals', 'chill', 'electronic'],
    codec: 'MP3',
    bitrate: 128,
    disponible: true,
    fuente: 'somafm',
  },
];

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

/**
 * Respaldo directo en navegador vía iTunes CORS API cuando el backend local (puerto 3001)
 * está apagado o reiniciándose, garantizando disponibilidad 100% sin caída visual.
 */
async function fallbackSearchDirect(
  query: string,
  limit = 15,
  signal?: AbortSignal,
): Promise<SearchResponse> {
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&media=music&entity=song&limit=${limit}`;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`No se pudo conectar al catálogo musical (${res.status})`);
  const data = (await res.json()) as { results?: ItunesSearchItem[] };

  const resultados: Track[] = (data.results ?? []).map((item, idx) => {
    const titulo = item.trackName?.trim() || 'Sin título';
    const artista = item.artistName?.trim() || 'Artista desconocido';
    const caratula = item.artworkUrl100?.replace('100x100bb', '600x600bb');
    const anio = item.releaseDate ? Number.parseInt(item.releaseDate.slice(0, 4), 10) : undefined;
    const source = {
      proveedor: 'itunes' as const,
      idExterno: String(item.trackId || idx),
      url: item.trackViewUrl || 'https://music.apple.com/',
      audioUrl: item.previewUrl,
      tipoAudio: (item.previewUrl ? 'preview' : 'link') as 'preview' | 'link',
      calidad: item.previewUrl ? 76 : 30,
      licencia: 'Preview oficial de 30 s vía Apple Music / iTunes',
    };

    return {
      id: `itunes-${item.trackId || idx}`,
      titulo,
      artista,
      album: item.collectionName,
      duracionSeg: item.trackTimeMillis ? Math.round(item.trackTimeMillis / 1000) : 30,
      anio: Number.isFinite(anio) ? anio : undefined,
      caratula,
      caratulaResolucion: caratula ? 600 : undefined,
      generos: item.primaryGenreName ? [item.primaryGenreName] : [],
      fuentes: [source],
      mejorFuente: source,
      puntuacion: 88 - idx,
    };
  });

  return {
    query,
    total: resultados.length,
    fuentesConsultadas: ['itunes'],
    advertencias: [],
    resultados,
    cached: false,
  };
}

export async function searchTracks(
  query: string,
  limit = 15,
  signal?: AbortSignal,
): Promise<SearchResponse> {
  try {
    return await requestJson<SearchResponse>(
      `/search?q=${encodeURIComponent(query)}&limit=${limit}`,
      signal,
    );
  } catch (err) {
    if (signal?.aborted) throw err;
    return fallbackSearchDirect(query, limit, signal);
  }
}

export async function getTrackDetail(
  id: string,
  signal?: AbortSignal,
): Promise<{ track: Track; cached: boolean }> {
  return requestJson<{ track: Track; cached: boolean }>(`/track/${encodeURIComponent(id)}`, signal);
}

export async function getLyrics(
  track: string,
  artist?: string,
  signal?: AbortSignal,
): Promise<LyricsResponse> {
  try {
    const params = new URLSearchParams({ track });
    if (artist) params.set('artist', artist);
    return await requestJson<LyricsResponse>(`/lyrics?${params.toString()}`, signal);
  } catch (err) {
    if (signal?.aborted) throw err;
    // Fallback directo a LRCLIB (CORS abierto) si el backend local está caído
    const q = new URLSearchParams({ track_name: track });
    if (artist) q.set('artist_name', artist);
    const res = await fetch(`https://lrclib.net/api/search?${q.toString()}`, { signal });
    if (!res.ok) throw err;
    const list = (await res.json()) as Array<{
      trackName?: string;
      artistName?: string;
      plainLyrics?: string;
      syncedLyrics?: string;
      instrumental?: boolean;
    }>;
    const best = list.find((item) => item.syncedLyrics || item.plainLyrics);
    if (!best) throw new Error('No se encontraron letras para esta pista');
    return {
      track: best.trackName || track,
      artist: best.artistName || artist || '',
      plainLyrics: best.plainLyrics ?? null,
      syncedLyrics: best.syncedLyrics ?? null,
      instrumental: Boolean(best.instrumental),
      fuente: 'lrclib',
      completaPermitida: true,
      cached: false,
    };
  }
}

export async function getRadioStations(
  filters: { genre?: string; country?: string; limit?: number } = {},
  signal?: AbortSignal,
): Promise<{ total: number; estaciones: RadioStation[]; cached: boolean }> {
  try {
    const params = new URLSearchParams();
    if (filters.genre) params.set('genre', filters.genre);
    if (filters.country) params.set('country', filters.country);
    if (filters.limit) params.set('limit', String(filters.limit));
    return await requestJson(`/radio?${params.toString()}`, signal);
  } catch (err) {
    if (signal?.aborted) throw err;
    const g = (filters.genre ?? '').toLowerCase();
    const filtered = g
      ? CURATED_FALLBACK_STATIONS.filter((st) =>
          st.etiquetas.some((tag) => tag.toLowerCase().includes(g)),
        )
      : CURATED_FALLBACK_STATIONS;
    const estaciones = filtered.length > 0 ? filtered : CURATED_FALLBACK_STATIONS;
    return {
      total: estaciones.length,
      estaciones,
      cached: false,
    };
  }
}

export async function getArtistEvents(
  artist: string,
  signal?: AbortSignal,
): Promise<{
  artista: string;
  total: number;
  eventos: ConcertEvent[];
  fuente: string;
  cached: boolean;
}> {
  try {
    return await requestJson(`/events?artist=${encodeURIComponent(artist)}`, signal);
  } catch (err) {
    if (signal?.aborted) throw err;
    return {
      artista: artist,
      total: 0,
      eventos: [],
      fuente: 'ninguna',
      cached: false,
    };
  }
}

export async function getPlatformLinks(
  id: string,
  url?: string,
  signal?: AbortSignal,
): Promise<{ links: PlatformLinks; cached: boolean }> {
  try {
    const query = url ? `?url=${encodeURIComponent(url)}` : '';
    return await requestJson(`/links/${encodeURIComponent(id)}${query}`, signal);
  } catch (err) {
    if (signal?.aborted) throw err;
    const target = url || id;
    const encoded = encodeURIComponent(target);
    return {
      links: {
        urlConsultada: target,
        enlaces: {
          spotify: { url: `https://open.spotify.com/search/${encoded}` },
          appleMusic: { url: `https://music.apple.com/es/search?term=${encoded}` },
          youtubeMusic: { url: `https://music.youtube.com/search?q=${encoded}` },
          deezer: { url: `https://www.deezer.com/search/${encoded}` },
        },
        fuente: 'songlink',
      },
      cached: false,
    };
  }
}
