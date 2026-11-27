export type ProviderName =
  | 'deezer'
  | 'itunes'
  | 'audius'
  | 'internetarchive'
  | 'ccmixter'
  | 'musicbrainz'
  | 'coverartarchive'
  | 'lrclib'
  | 'radiobrowser'
  | 'somafm'
  | 'songlink'
  | 'jamendo'
  | 'lastfm'
  | 'genius'
  | 'musixmatch'
  | 'discogs'
  | 'bandsintown'
  | 'ticketmaster';

export type AudioType = 'full' | 'preview' | 'stream' | 'link';

export interface TrackSource {
  proveedor: ProviderName;
  idExterno: string;
  url: string;
  audioUrl?: string;
  tipoAudio: AudioType;
  calidad: number; // 0-100 estimación de calidad de audio/recurso
  licencia?: string;
}

export interface Track {
  id: string; // ID interno determinista
  titulo: string;
  artista: string;
  album?: string;
  duracionSeg?: number;
  isrc?: string;
  anio?: number;
  caratula?: string;
  caratulaResolucion?: number; // px aproximados (ancho) para scorer
  generos: string[];
  fuentes: TrackSource[];
  mejorFuente: TrackSource;
  puntuacion: number;
}

export interface LyricsResult {
  track: string;
  artist: string;
  album?: string;
  duracionSeg?: number;
  syncedLyrics?: string | null;
  plainLyrics?: string | null;
  instrumental?: boolean;
  fuente: ProviderName;
  urlFuente?: string;
  completaPermitida: boolean;
}

export interface RadioStation {
  id: string;
  nombre: string;
  streamUrl: string;
  homepage?: string;
  pais: string;
  codigoPais?: string;
  idioma?: string;
  etiquetas: string[];
  codec?: string;
  bitrate?: number;
  favicon?: string;
  disponible: boolean;
  fuente: 'radiobrowser' | 'somafm';
}

export interface ConcertEvent {
  id: string;
  artista: string;
  titulo: string;
  fecha: string;
  recinto: string;
  ciudad: string;
  pais: string;
  url?: string;
  fuente: ProviderName;
}

export interface PlatformLinks {
  urlConsultada: string;
  titulo?: string;
  artista?: string;
  enlaces: Record<string, { url: string; entityUniqueId?: string }>;
  fuente: 'songlink';
}

export interface ProviderHealth {
  nombre: ProviderName;
  habilitado: boolean;
  estado: 'closed' | 'open' | 'half-open';
  fallosConsecutivos: number;
  ultimoError?: string;
}
