import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { extractCoverTint } from '../design-tokens/coverColor';
import {
  GENRE_THEMES,
  resolveGenreId,
  type GenreId,
  type GenreTheme,
} from '../design-tokens/genreThemes';
import type { RadioStation, Track } from '../types';
import { EditorialAudioEngine } from './audioEngine';

export interface ActiveMedia {
  kind: 'track' | 'radio';
  id: string;
  title: string;
  subtitle: string;
  sourceLabel: string;
  audioUrl?: string;
  track?: Track;
  station?: RadioStation;
}

export interface UserPlaylist {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  tracks: Track[];
}

export type EqPresetId = 'flat' | 'bass' | 'vocal' | 'vinyl' | 'night';

export interface EqPreset {
  id: EqPresetId;
  label: string;
  subtitle: string;
  bands: [number, number, number, number, number]; // 60Hz, 230Hz, 910Hz, 3.6kHz, 14kHz (-6 to +6 dB)
}

export const EQ_PRESETS: Record<EqPresetId, EqPreset> = {
  flat: {
    id: 'flat',
    label: 'Studio Flat',
    subtitle: 'Respuesta plana de referencia',
    bands: [0, 0, 0, 0, 0],
  },
  bass: {
    id: 'bass',
    label: 'Sub & Bass Boost',
    subtitle: 'Realce de graves y pegada rítmica',
    bands: [5, 3.5, 0, -1, 1.5],
  },
  vocal: {
    id: 'vocal',
    label: 'Vocal Presence',
    subtitle: 'Claridad en voces e instrumentos acústicos',
    bands: [-1.5, 0, 3.5, 4, 2],
  },
  vinyl: {
    id: 'vinyl',
    label: 'Warm Analog Vinyl',
    subtitle: 'Cuerpo cálido y agudos sedosos',
    bands: [3, 2.5, 1, -1.5, -2.5],
  },
  night: {
    id: 'night',
    label: 'Late Night Lounge',
    subtitle: 'Dinámica suave para escucha nocturna',
    bands: [2, 1, -1, 1.5, 3],
  },
};

export interface ToastNotice {
  id: string;
  message: string;
  tone?: 'accent' | 'studio';
}

interface PlayerContextValue {
  activeMedia: ActiveMedia | null;
  activeTint: string;
  activeGenreId: GenreId;
  genreTheme: GenreTheme;
  setActiveGenreId: (genre: GenreId) => void;
  queue: Track[];
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  playbackRate: number;
  setPlaybackRate: (rate: number) => void;
  // A-B Segment Loop (Phone 1 "Better Man" Start time / End time)
  loopStart: number | null;
  loopEnd: number | null;
  setLoopStart: (sec: number | null) => void;
  setLoopEnd: (sec: number | null) => void;
  clearLoop: () => void;
  // Studio EQ & Sleep Timer
  eqPresetId: EqPresetId;
  setEqPresetId: (id: EqPresetId) => void;
  sleepTimerMinutes: number | null;
  setSleepTimer: (minutes: number | null) => void;
  // Commercial Library: Favorites, Custom Playlists, Recently Played, Most Played, Favorite Radio
  favorites: Track[];
  recentlyPlayed: Track[];
  playCounts: Record<string, number>;
  mostPlayedTracks: Track[];
  playlists: UserPlaylist[];
  favoriteStations: RadioStation[];
  createPlaylist: (name: string, description?: string) => UserPlaylist;
  deletePlaylist: (playlistId: string) => void;
  addTrackToPlaylist: (playlistId: string, track: Track) => void;
  removeTrackFromPlaylist: (playlistId: string, trackId: string) => void;
  toggleFavoriteStation: (station: RadioStation) => void;
  isFavoriteStation: (stationId: string) => boolean;
  // Toast Notifications
  toast: ToastNotice | null;
  notify: (message: string, tone?: 'accent' | 'studio') => void;
  // Core state
  audioError: string | null;
  unavailableIds: Set<string>;
  isUnavailable: (id: string) => boolean;
  theme: 'light' | 'dark';
  isOnline: boolean;
  toggleTheme: () => void;
  playTrack: (track: Track, newQueue?: Track[]) => Promise<void>;
  playRadio: (station: RadioStation) => Promise<void>;
  togglePlayPause: () => Promise<void>;
  seek: (seconds: number) => void;
  setVolume: (vol: number) => void;
  playNext: () => Promise<void>;
  playPrev: () => Promise<void>;
  addToQueue: (track: Track) => void;
  removeFromQueue: (trackId: string) => void;
  moveInQueue: (fromIdx: number, toIdx: number) => void;
  clearQueue: () => void;
  toggleFavorite: (track: Track) => void;
  isFavorite: (trackId: string) => boolean;
}

const PlayerContext = createContext<PlayerContextValue | null>(null);

const FAVORITES_KEY = 'folio_sonoro_archive_v1';
const RECENT_TRACKS_KEY = 'folio_sonoro_recent_tracks_v1';
const PLAY_COUNTS_KEY = 'folio_sonoro_play_counts_v1';
const PLAYLISTS_KEY = 'folio_sonoro_playlists_v1';
const FAV_RADIO_KEY = 'folio_sonoro_fav_radio_v1';
const THEME_KEY = 'folio_sonoro_theme_v1';
const VOLUME_KEY = 'folio_sonoro_volume_v1';
const LAST_TRACK_KEY = 'folio_sonoro_last_track_v1';
const GENRE_KEY = 'folio_sonoro_genre_v1';
const EQ_KEY = 'folio_sonoro_eq_v1';

const DEFAULT_PLAYLISTS: UserPlaylist[] = [
  {
    id: 'pl-late-night',
    name: 'Sesión de Medianoche',
    description: 'Electrónica analógica, sintetizadores y jazz nocturno',
    createdAt: '2026-11-28',
    tracks: [],
  },
  {
    id: 'pl-hi-fi-test',
    name: 'Referencia Audiófila HD',
    description: 'Pistas seleccionadas para probar rango dinámico y escena sonora',
    createdAt: '2026-11-28',
    tracks: [],
  },
];

export const PlayerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const engineRef = useRef<EditorialAudioEngine | null>(null);
  if (!engineRef.current) {
    engineRef.current = new EditorialAudioEngine();
  }

  const [toast, setToast] = useState<ToastNotice | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const notify = useCallback((message: string, tone: 'accent' | 'studio' = 'accent') => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ id: String(Date.now()), message, tone });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2800);
  }, []);

  const [activeGenreId, setActiveGenreIdState] = useState<GenreId>(() => {
    try {
      const saved = localStorage.getItem(GENRE_KEY) as GenreId | null;
      return saved && GENRE_THEMES[saved] ? saved : 'electronic';
    } catch {
      return 'electronic';
    }
  });

  const setActiveGenreId = useCallback((genre: GenreId) => {
    setActiveGenreIdState(genre);
    try {
      localStorage.setItem(GENRE_KEY, genre);
    } catch {
      // ignorar
    }
  }, []);

  const genreTheme = GENRE_THEMES[activeGenreId] || GENRE_THEMES.electronic;

  const [volume, setVolumeState] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(VOLUME_KEY));
      return Number.isFinite(saved) && saved >= 0 && saved <= 1 ? saved : 0.8;
    } catch {
      return 0.8;
    }
  });

  const [playbackRate, setPlaybackRateState] = useState<number>(1.0);
  const [loopStart, setLoopStart] = useState<number | null>(null);
  const [loopEnd, setLoopEnd] = useState<number | null>(null);

  const clearLoop = useCallback(() => {
    setLoopStart(null);
    setLoopEnd(null);
  }, []);

  const [eqPresetId, setEqPresetIdState] = useState<EqPresetId>(() => {
    try {
      const saved = localStorage.getItem(EQ_KEY) as EqPresetId | null;
      return saved && EQ_PRESETS[saved] ? saved : 'flat';
    } catch {
      return 'flat';
    }
  });

  const setEqPresetId = useCallback(
    (id: EqPresetId) => {
      setEqPresetIdState(id);
      try {
        localStorage.setItem(EQ_KEY, id);
      } catch {
        // ignorar
      }
      notify(`Perfil acústico: ${EQ_PRESETS[id].label}`);
    },
    [notify],
  );

  const [sleepTimerMinutes, setSleepTimerMinutes] = useState<number | null>(null);
  const sleepTimeoutRef = useRef<number | null>(null);

  const setSleepTimer = useCallback(
    (minutes: number | null) => {
      if (sleepTimeoutRef.current) {
        window.clearTimeout(sleepTimeoutRef.current);
        sleepTimeoutRef.current = null;
      }
      setSleepTimerMinutes(minutes);
      if (minutes && minutes > 0) {
        notify(`Temporizador activado: ${minutes} min`, 'studio');
        sleepTimeoutRef.current = window.setTimeout(() => {
          engineRef.current?.pause();
          setIsPlaying(false);
          setSleepTimerMinutes(null);
          notify('Reproducción pausada por temporizador de descanso', 'studio');
        }, minutes * 60 * 1000);
      } else if (minutes === null) {
        notify('Temporizador desactivado');
      }
    },
    [notify],
  );

  const [activeMedia, setActiveMedia] = useState<ActiveMedia | null>(() => {
    try {
      const raw = localStorage.getItem(LAST_TRACK_KEY);
      if (!raw) return null;
      const track = JSON.parse(raw) as Track;
      if (!track?.id || !track?.mejorFuente) return null;
      return {
        kind: 'track',
        id: track.id,
        title: track.titulo,
        subtitle: track.artista,
        sourceLabel: `${track.mejorFuente.proveedor.toUpperCase()} · ${
          track.mejorFuente.tipoAudio === 'full' ? 'OBRA COMPLETA' : 'MUESTRA 30S'
        }`,
        audioUrl: track.mejorFuente.audioUrl,
        track,
      };
    } catch {
      return null;
    }
  });

  const [activeTint, setActiveTint] = useState<string>('rgba(201, 51, 20, 0.08)');
  const [queue, setQueue] = useState<Track[]>(() => (activeMedia?.track ? [activeMedia.track] : []));
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [unavailableIds, setUnavailableIds] = useState<Set<string>>(() => new Set());
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  const [favorites, setFavorites] = useState<Track[]>(() => {
    try {
      const raw = localStorage.getItem(FAVORITES_KEY);
      return raw ? (JSON.parse(raw) as Track[]) : [];
    } catch {
      return [];
    }
  });

  const [recentlyPlayed, setRecentlyPlayed] = useState<Track[]>(() => {
    try {
      const raw = localStorage.getItem(RECENT_TRACKS_KEY);
      return raw ? (JSON.parse(raw) as Track[]) : [];
    } catch {
      return [];
    }
  });

  const [playCounts, setPlayCounts] = useState<Record<string, number>>(() => {
    try {
      const raw = localStorage.getItem(PLAY_COUNTS_KEY);
      return raw ? (JSON.parse(raw) as Record<string, number>) : {};
    } catch {
      return {};
    }
  });

  const [playlists, setPlaylists] = useState<UserPlaylist[]>(() => {
    try {
      const raw = localStorage.getItem(PLAYLISTS_KEY);
      return raw ? (JSON.parse(raw) as UserPlaylist[]) : DEFAULT_PLAYLISTS;
    } catch {
      return DEFAULT_PLAYLISTS;
    }
  });

  const [favoriteStations, setFavoriteStations] = useState<RadioStation[]>(() => {
    try {
      const raw = localStorage.getItem(FAV_RADIO_KEY);
      return raw ? (JSON.parse(raw) as RadioStation[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
    } catch {
      // ignorar
    }
  }, [favorites]);

  useEffect(() => {
    try {
      localStorage.setItem(RECENT_TRACKS_KEY, JSON.stringify(recentlyPlayed));
    } catch {
      // ignorar
    }
  }, [recentlyPlayed]);

  useEffect(() => {
    try {
      localStorage.setItem(PLAY_COUNTS_KEY, JSON.stringify(playCounts));
    } catch {
      // ignorar
    }
  }, [playCounts]);

  useEffect(() => {
    try {
      localStorage.setItem(PLAYLISTS_KEY, JSON.stringify(playlists));
    } catch {
      // ignorar
    }
  }, [playlists]);

  useEffect(() => {
    try {
      localStorage.setItem(FAV_RADIO_KEY, JSON.stringify(favoriteStations));
    } catch {
      // ignorar
    }
  }, [favoriteStations]);

  const mostPlayedTracks = useMemo(() => {
    const poolMap = new Map<string, Track>();
    for (const t of [...recentlyPlayed, ...favorites]) {
      poolMap.set(t.id, t);
    }
    return Array.from(poolMap.values()).sort(
      (a, b) => (playCounts[b.id] || 0) - (playCounts[a.id] || 0),
    );
  }, [recentlyPlayed, favorites, playCounts]);

  useEffect(() => {
    engineRef.current?.setVolume(volume);
  }, [volume]);

  const setPlaybackRate = useCallback(
    (rate: number) => {
      setPlaybackRateState(rate);
      engineRef.current?.setPlaybackRate(rate);
      notify(`Velocidad: ${rate}x`);
    },
    [notify],
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const markUnavailable = useCallback((id: string) => {
    setUnavailableIds((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  }, []);

  const isUnavailable = useCallback((id: string) => unavailableIds.has(id), [unavailableIds]);

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    } catch {
      return 'dark';
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    localStorage.setItem(THEME_KEY, theme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#0d0f1a' : '#fbf9f5');
    }
  }, [theme]);

  useEffect(() => {
    let cancelled = false;
    extractCoverTint(activeMedia?.track?.caratula, activeMedia?.title).then((tint) => {
      if (!cancelled) setActiveTint(tint);
    });
    return () => {
      cancelled = true;
    };
  }, [activeMedia?.track?.caratula, activeMedia?.title]);

  const playTrack = useCallback(
    async (track: Track, newQueue?: Track[]) => {
      const engine = engineRef.current!;
      setAudioError(null);
      clearLoop();
      const activeQueue = newQueue && newQueue.length > 0 ? newQueue : [track];
      setQueue(activeQueue);

      const hint = `${track.generos?.join(' ') || ''} ${track.artista} ${track.titulo}`;
      setActiveGenreId(resolveGenreId(hint));

      setRecentlyPlayed((prev) => [track, ...prev.filter((item) => item.id !== track.id)].slice(0, 25));
      setPlayCounts((prev) => ({ ...prev, [track.id]: (prev[track.id] || 0) + 1 }));

      try {
        localStorage.setItem(LAST_TRACK_KEY, JSON.stringify(track));
      } catch {
        // ignorar
      }

      const playableUrl = track.mejorFuente.audioUrl;
      const sourceTag = `${track.mejorFuente.proveedor.toUpperCase()} · ${
        track.mejorFuente.tipoAudio === 'full'
          ? 'OBRA COMPLETA'
          : track.mejorFuente.tipoAudio === 'preview'
            ? 'MUESTRA 30S'
            : 'FUERA DE SERVICIO'
      }`;

      setActiveMedia({
        kind: 'track',
        id: track.id,
        title: track.titulo,
        subtitle: track.artista,
        sourceLabel: sourceTag,
        audioUrl: playableUrl,
        track,
      });

      const idx = activeQueue.findIndex((t) => t.id === track.id);
      if (idx >= 0 && idx + 1 < activeQueue.length) {
        engine.preloadNext(activeQueue[idx + 1].mejorFuente.audioUrl);
      }

      if (!playableUrl) {
        engine.pause();
        setIsPlaying(false);
        setCurrentTime(0);
        setDuration(0);
        markUnavailable(track.id);
        setAudioError('Audio temporalmente fuera de servicio para esta entrada.');
        return;
      }

      try {
        await engine.playUrl(playableUrl, false);
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
        markUnavailable(track.id);
        setAudioError('Audio temporalmente fuera de servicio para esta entrada.');
      }
    },
    [clearLoop, markUnavailable, setActiveGenreId],
  );

  const playRadio = useCallback(
    async (station: RadioStation) => {
      const engine = engineRef.current!;
      setAudioError(null);
      clearLoop();
      if (station.disponible === false) {
        markUnavailable(station.id);
        setAudioError('Esta emisora se encuentra temporalmente fuera de servicio.');
        return;
      }

      if (station.etiquetas?.length) {
        setActiveGenreId(resolveGenreId(station.etiquetas.join(' ')));
      }

      setActiveMedia({
        kind: 'radio',
        id: station.id,
        title: station.nombre,
        subtitle: `${station.pais}${station.bitrate ? ` · ${station.bitrate} kbps` : ''}`,
        sourceLabel: 'EN EL AIRE · DIRECTO',
        audioUrl: station.streamUrl,
        station,
      });

      try {
        await engine.playUrl(station.streamUrl, true);
        setIsPlaying(true);
        setCurrentTime(0);
        setDuration(0);
      } catch {
        setIsPlaying(false);
        markUnavailable(station.id);
        setAudioError('Esta emisora se encuentra temporalmente fuera de servicio.');
      }
    },
    [clearLoop, markUnavailable, setActiveGenreId],
  );

  const playNext = useCallback(async () => {
    if (!activeMedia || activeMedia.kind !== 'track' || queue.length === 0) return;
    const idx = queue.findIndex((t) => t.id === activeMedia.id);
    const next = queue[(idx + 1) % queue.length];
    if (next) await playTrack(next, queue);
  }, [activeMedia, queue, playTrack]);

  const playPrev = useCallback(async () => {
    if (!activeMedia || activeMedia.kind !== 'track' || queue.length === 0) return;
    const idx = queue.findIndex((t) => t.id === activeMedia.id);
    const prevIdx = idx <= 0 ? queue.length - 1 : idx - 1;
    const prev = queue[prevIdx];
    if (prev) await playTrack(prev, queue);
  }, [activeMedia, queue, playTrack]);

  const togglePlayPause = useCallback(async () => {
    const engine = engineRef.current!;
    if (!activeMedia?.audioUrl) return;
    if (isPlaying) {
      engine.pause();
    } else {
      if (engine.element.src !== activeMedia.audioUrl) {
        await engine.playUrl(activeMedia.audioUrl, activeMedia.kind === 'radio');
      } else {
        await engine.resume();
      }
    }
  }, [activeMedia, isPlaying]);

  const seek = useCallback((seconds: number) => {
    engineRef.current?.seek(seconds);
  }, []);

  const setVolume = useCallback((vol: number) => {
    setVolumeState(vol);
    engineRef.current?.setVolume(vol);
    try {
      localStorage.setItem(VOLUME_KEY, String(vol));
    } catch {
      // ignorar
    }
  }, []);

  // A-B Segment Loop enforcement during playback
  useEffect(() => {
    if (
      activeMedia?.kind === 'track' &&
      loopStart !== null &&
      loopEnd !== null &&
      loopEnd > loopStart + 0.8 &&
      currentTime >= loopEnd
    ) {
      seek(loopStart);
    }
  }, [activeMedia?.kind, currentTime, loopStart, loopEnd, seek]);

  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator) || !activeMedia) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: activeMedia.title,
      artist: activeMedia.subtitle,
      album: activeMedia.track?.album || 'Folio Sonoro Studio Pro',
      artwork: activeMedia.track?.caratula
        ? [{ src: activeMedia.track.caratula, sizes: '512x512', type: 'image/jpeg' }]
        : [],
    });
    navigator.mediaSession.setActionHandler('play', () => void togglePlayPause());
    navigator.mediaSession.setActionHandler('pause', () => void togglePlayPause());
    navigator.mediaSession.setActionHandler('nexttrack', () => void playNext());
    navigator.mediaSession.setActionHandler('previoustrack', () => void playPrev());
  }, [activeMedia, togglePlayPause, playNext, playPrev]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (!activeMedia) return;
      if (e.code === 'Space') {
        e.preventDefault();
        void togglePlayPause();
      } else if (e.code === 'ArrowRight' && activeMedia.kind === 'track') {
        seek(currentTime + 5);
      } else if (e.code === 'ArrowLeft' && activeMedia.kind === 'track') {
        seek(Math.max(0, currentTime - 5));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeMedia, currentTime, seek, togglePlayPause]);

  useEffect(() => {
    const engine = engineRef.current!;
    const audio = engine.element;

    const onTime = () => setCurrentTime(audio.currentTime || 0);
    const onMeta = () => setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onEnded = () => {
      setIsPlaying(false);
      void playNext();
    };
    const onError = () => {
      setIsPlaying(false);
      setAudioError('Flujo de audio temporalmente fuera de servicio.');
    };

    audio.addEventListener('timeupdate', onTime);
    audio.addEventListener('loadedmetadata', onMeta);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('error', onError);

    return () => {
      audio.removeEventListener('timeupdate', onTime);
      audio.removeEventListener('loadedmetadata', onMeta);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('error', onError);
    };
  }, [playNext]);

  const addToQueue = useCallback(
    (track: Track) => {
      setQueue((prev) => (prev.some((t) => t.id === track.id) ? prev : [...prev, track]));
      notify(`Añadida a la cola: ${track.titulo}`);
    },
    [notify],
  );

  const removeFromQueue = useCallback((trackId: string) => {
    setQueue((prev) => prev.filter((t) => t.id !== trackId));
  }, []);

  const moveInQueue = useCallback((fromIdx: number, toIdx: number) => {
    setQueue((prev) => {
      if (toIdx < 0 || toIdx >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(fromIdx, 1);
      copy.splice(toIdx, 0, item);
      return copy;
    });
  }, []);

  const clearQueue = useCallback(() => {
    setQueue((prev) => (activeMedia?.track ? prev.filter((t) => t.id === activeMedia.id) : []));
  }, [activeMedia]);

  const toggleFavorite = useCallback(
    (track: Track) => {
      setFavorites((prev) => {
        const exists = prev.some((f) => f.id === track.id);
        notify(
          exists
            ? `Eliminada de Favoritos: ${track.titulo}`
            : `Guardada en Favoritos: ${track.titulo}`,
        );
        return exists ? prev.filter((f) => f.id !== track.id) : [track, ...prev];
      });
    },
    [notify],
  );

  const isFavorite = useCallback(
    (trackId: string) => favorites.some((f) => f.id === trackId),
    [favorites],
  );

  const createPlaylist = useCallback(
    (name: string, description = 'Colección personalizada'): UserPlaylist => {
      const newPl: UserPlaylist = {
        id: `pl-${Date.now()}`,
        name: name.trim() || 'Nueva Playlist',
        description: description.trim() || 'Colección personalizada',
        createdAt: new Date().toISOString().slice(0, 10),
        tracks: [],
      };
      setPlaylists((prev) => [newPl, ...prev]);
      notify(`Playlist creada: ${newPl.name}`, 'studio');
      return newPl;
    },
    [notify],
  );

  const deletePlaylist = useCallback(
    (playlistId: string) => {
      setPlaylists((prev) => prev.filter((p) => p.id !== playlistId));
      notify('Playlist eliminada');
    },
    [notify],
  );

  const addTrackToPlaylist = useCallback(
    (playlistId: string, track: Track) => {
      setPlaylists((prev) =>
        prev.map((p) => {
          if (p.id !== playlistId) return p;
          if (p.tracks.some((t) => t.id === track.id)) return p;
          return { ...p, tracks: [track, ...p.tracks] };
        }),
      );
      const target = playlists.find((p) => p.id === playlistId);
      notify(`Añadida a ${target ? target.name : 'Playlist'}: ${track.titulo}`, 'studio');
    },
    [notify, playlists],
  );

  const removeTrackFromPlaylist = useCallback((playlistId: string, trackId: string) => {
    setPlaylists((prev) =>
      prev.map((p) =>
        p.id === playlistId ? { ...p, tracks: p.tracks.filter((t) => t.id !== trackId) } : p,
      ),
    );
  }, []);

  const toggleFavoriteStation = useCallback(
    (station: RadioStation) => {
      setFavoriteStations((prev) => {
        const exists = prev.some((s) => s.id === station.id);
        notify(
          exists
            ? `Emisora retirada: ${station.nombre}`
            : `Emisora fijada en tu dial: ${station.nombre}`,
          'studio',
        );
        return exists ? prev.filter((s) => s.id !== station.id) : [station, ...prev];
      });
    },
    [notify],
  );

  const isFavoriteStation = useCallback(
    (stationId: string) => favoriteStations.some((s) => s.id === stationId),
    [favoriteStations],
  );

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const value = useMemo<PlayerContextValue>(
    () => ({
      activeMedia,
      activeTint,
      activeGenreId,
      genreTheme,
      setActiveGenreId,
      queue,
      isPlaying,
      currentTime,
      duration,
      volume,
      playbackRate,
      setPlaybackRate,
      loopStart,
      loopEnd,
      setLoopStart,
      setLoopEnd,
      clearLoop,
      eqPresetId,
      setEqPresetId,
      sleepTimerMinutes,
      setSleepTimer,
      favorites,
      recentlyPlayed,
      playCounts,
      mostPlayedTracks,
      playlists,
      favoriteStations,
      createPlaylist,
      deletePlaylist,
      addTrackToPlaylist,
      removeTrackFromPlaylist,
      toggleFavoriteStation,
      isFavoriteStation,
      toast,
      notify,
      audioError,
      unavailableIds,
      isUnavailable,
      theme,
      isOnline,
      toggleTheme,
      playTrack,
      playRadio,
      togglePlayPause,
      seek,
      setVolume,
      playNext,
      playPrev,
      addToQueue,
      removeFromQueue,
      moveInQueue,
      clearQueue,
      toggleFavorite,
      isFavorite,
    }),
    [
      activeMedia,
      activeTint,
      activeGenreId,
      genreTheme,
      setActiveGenreId,
      queue,
      isPlaying,
      currentTime,
      duration,
      volume,
      playbackRate,
      setPlaybackRate,
      loopStart,
      loopEnd,
      clearLoop,
      eqPresetId,
      setEqPresetId,
      sleepTimerMinutes,
      setSleepTimer,
      favorites,
      recentlyPlayed,
      playCounts,
      mostPlayedTracks,
      playlists,
      favoriteStations,
      createPlaylist,
      deletePlaylist,
      addTrackToPlaylist,
      removeTrackFromPlaylist,
      toggleFavoriteStation,
      isFavoriteStation,
      toast,
      notify,
      audioError,
      unavailableIds,
      isUnavailable,
      theme,
      isOnline,
      toggleTheme,
      playTrack,
      playRadio,
      togglePlayPause,
      seek,
      setVolume,
      playNext,
      playPrev,
      addToQueue,
      removeFromQueue,
      moveInQueue,
      clearQueue,
      toggleFavorite,
      isFavorite,
    ],
  );

  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>;
};

export function usePlayer(): PlayerContextValue {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error('usePlayer debe usarse dentro de PlayerProvider');
  return ctx;
}
