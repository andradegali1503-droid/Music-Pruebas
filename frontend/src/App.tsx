import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Disc,
  Flame,
  FolderHeart,
  Grid,
  Heart,
  List,
  MoreVertical,
  Music2,
  Pause,
  Play,
  Radio,
  RotateCcw,
  Shuffle,
  Sparkles,
  User,
} from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { EditorialHeader, type ActiveView } from './components/EditorialHeader';
import { EditorialPlayer } from './components/EditorialPlayer';
import { CoverSkeleton, TrackListSkeleton } from './components/EditorialSkeletons';
import { MobileBottomNav } from './components/MobileBottomNav';
import { SpotifyLeftSidebar } from './components/SpotifyLeftSidebar';
import { SpotifyRightNowPlaying } from './components/SpotifyRightNowPlaying';
import { TrackEntry } from './components/TrackEntry';
import { Badge, Button, Eyebrow, SurfaceCard } from './components/ui/Primitives';
import { GENRE_LIST, type GenreId } from './design-tokens/genreThemes';
import { searchTracks } from './services/api';
import { usePlayer } from './state/PlayerContext';
import type { SearchResponse, Track } from './types';

const ArchivePage = lazy(() =>
  import('./pages/ArchivePage').then((m) => ({ default: m.ArchivePage })),
);
const RadioPage = lazy(() =>
  import('./pages/RadioPage').then((m) => ({ default: m.RadioPage })),
);
const TrackArticlePage = lazy(() =>
  import('./pages/TrackArticlePage').then((m) => ({ default: m.TrackArticlePage })),
);

const RECENT_KEY = 'folio_sonoro_recent_v1';

function readHashView(): ActiveView {
  const h = window.location.hash.replace(/^#/, '').split('/')[0];
  if (h === 'resultados' || h === 'radio' || h === 'archivo') return h;
  return 'portada';
}

export const App: React.FC = () => {
  const {
    playTrack,
    togglePlayPause,
    favorites,
    recentlyPlayed,
    mostPlayedTracks,
    playlists,
    toggleFavorite,
    isFavorite,
    activeMedia,
    isPlaying,
    activeGenreId,
    genreTheme,
    setActiveGenreId,
    toast,
  } = usePlayer();

  const [view, setView] = useState<ActiveView>(() =>
    typeof window !== 'undefined' ? readHashView() : 'portada',
  );
  const [selectedTrack, setSelectedTrack] = useState<Track | null>(null);
  const [mobileDisplayMode, setMobileDisplayMode] = useState<'list' | 'albums'>('list');

  const [searchQuery, setSearchQuery] = useState('');
  const [searchData, setSearchData] = useState<SearchResponse | null>(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(RECENT_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [featured, setFeatured] = useState<Track[]>([]);
  const [featuredLoading, setFeaturedLoading] = useState(true);

  useEffect(() => {
    const onPopState = () => {
      const hash = window.location.hash;
      const fichaMatch = hash.match(/\/ficha\/([^/]+)$/);
      if (fichaMatch) {
        const trackId = fichaMatch[1];
        const pool = [
          ...featured,
          ...(searchData?.resultados ?? []),
          ...favorites,
          ...(activeMedia?.track ? [activeMedia.track] : []),
        ];
        const found = pool.find((t) => t.id === trackId) ?? null;
        setSelectedTrack(found);
      } else {
        setSelectedTrack(null);
      }
      setView(readHashView());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [featured, searchData?.resultados, favorites, activeMedia?.track]);

  useEffect(() => {
    const controller = new AbortController();
    setFeaturedLoading(true);
    searchTracks(genreTheme.defaultQuery, 8, controller.signal)
      .then((res) => setFeatured(res.resultados))
      .catch(() => {})
      .finally(() => {
        if (!controller.signal.aborted) setFeaturedLoading(false);
      });
    return () => controller.abort();
  }, [genreTheme.defaultQuery]);

  const leadTrack = featured[0];

  const saveRecentSearch = useCallback((q: string) => {
    setRecentSearches((prev) => {
      const next = [q, ...prev.filter((item) => item.toLowerCase() !== q.toLowerCase())].slice(
        0,
        6,
      );
      try {
        localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      } catch {
        // ignorar
      }
      return next;
    });
  }, []);

  const openArticle = useCallback(
    (track: Track) => {
      setSelectedTrack(track);
      window.history.pushState(null, '', `#${view}/ficha/${track.id}`);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [view],
  );

  const closeArticle = useCallback(() => {
    setSelectedTrack(null);
    window.history.pushState(null, '', `#${view}`);
  }, [view]);

  const executeSearch = useCallback(
    async (query: string, recordHistory = true) => {
      const trimmed = query.trim();
      if (!trimmed) return;
      setSelectedTrack(null);
      setView('resultados');
      window.history.pushState(null, '', '#resultados');
      setSearchLoading(true);
      setSearchError(null);
      if (recordHistory) saveRecentSearch(trimmed);
      try {
        const res = await searchTracks(trimmed, 15);
        setSearchData(res);
      } catch (err) {
        setSearchError(err instanceof Error ? err.message : 'No se pudo completar la búsqueda');
      } finally {
        setSearchLoading(false);
      }
    },
    [saveRecentSearch],
  );

  useEffect(() => {
    if (view !== 'resultados') return;
    const trimmed = searchQuery.trim();
    if (trimmed.length < 3 || trimmed === searchData?.query) return;

    const timer = window.setTimeout(() => {
      void executeSearch(trimmed, false);
    }, 450);
    return () => window.clearTimeout(timer);
  }, [searchQuery, view, searchData?.query, executeSearch]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void executeSearch(searchQuery, true);
  };

  const handleQuickSearch = (q: string) => {
    setSearchQuery(q);
    void executeSearch(q, true);
  };

  const handleNavigate = (next: ActiveView) => {
    setSelectedTrack(null);
    setView(next);
    window.history.pushState(null, '', `#${next}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectGenreAtmosphere = (gId: GenreId) => {
    setActiveGenreId(gId);
  };

  const handleShufflePlay = () => {
    const pool =
      view === 'resultados' && searchData?.resultados.length
        ? searchData.resultados
        : featured.length
          ? featured
          : favorites;
    if (pool.length === 0) return;
    const randomTrack = pool[Math.floor(Math.random() * pool.length)];
    void playTrack(randomTrack, pool);
  };

  const isLeadPlaying = Boolean(leadTrack && activeMedia?.id === leadTrack.id && isPlaying);
  const isLeadCurrent = Boolean(leadTrack && activeMedia?.id === leadTrack.id);
  const mainBottomPadding = activeMedia ? 'pb-44 lg:pb-28' : 'pb-24 lg:pb-12';

  const activeTrackPool =
    view === 'resultados' && searchData?.resultados.length ? searchData.resultados : featured;
  const uniqueAlbumsCount = new Set(activeTrackPool.map((t) => t.album || t.titulo)).size;
  const uniqueArtistsCount = new Set(activeTrackPool.map((t) => t.artista)).size;

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col bg-paper text-ink genre-smooth-bg relative">
        {/* Global Commercial Toast Notification */}
        <AnimatePresence>
          {toast && (
            <motion.div
              key={toast.id}
              role="status"
              aria-live="polite"
              initial={{ opacity: 0, y: -16, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.95 }}
              transition={{ duration: 0.25, ease: [0.32, 0.72, 0, 1] }}
              style={{
                borderColor: genreTheme.accentHex,
              }}
              className="fixed top-16 right-4 left-4 sm:left-auto sm:w-auto z-50 px-4 py-2.5 rounded-full bg-elevated/95 backdrop-blur-xl border shadow-player flex items-center gap-2.5 text-xs font-semibold text-ink"
            >
              <CheckCircle2
                className="w-4 h-4 shrink-0"
                style={{ color: genreTheme.accentHex }}
              />
              <span>{toast.message}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Top Navigation Bar with Expandable Toggle Drawer */}
        <EditorialHeader
          activeView={view}
          onNavigate={handleNavigate}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onSearchSubmit={handleSearchSubmit}
          onQuickSearch={handleQuickSearch}
          recentSearches={recentSearches}
          resultsCount={searchData?.resultados.length ?? 0}
          favoritesCount={favorites.length}
        />

        {/* ===========================================================================
            SPOTIFY 3-PANE DESKTOP SHELL (Left Library | Center Feed | Right Now Playing)
           =========================================================================== */}
        <div
          className={`flex-1 max-w-[1680px] w-full mx-auto px-2 sm:px-4 pt-3 flex gap-2.5 items-start ${mainBottomPadding}`}
        >
          {/* PANEL IZQUIERDO ESTILO SPOTIFY: Tu Biblioteca, Playlists, Radio y Géneros */}
          <SpotifyLeftSidebar
            activeView={view}
            onNavigate={handleNavigate}
            onQuickSearch={handleQuickSearch}
          />

          {/* PANEL CENTRAL PRINCIPAL ESTILO SPOTIFY CON CABECERA DE GRADIENTE DINÁMICO */}
          <main
            role="main"
            className="flex-1 min-w-0 rounded-2xl bg-elevated/85 border border-hairline overflow-hidden shadow-card relative"
          >
            {/* Dynamic Top Bleed Atmospheric Gradient (Spotify Album/Genre Header Bleed) */}
            <div
              aria-hidden="true"
              style={{
                backgroundImage: genreTheme.bgGradient,
              }}
              className="pointer-events-none absolute inset-x-0 top-0 h-80 opacity-45 mask-b-fade genre-smooth-bg"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-gradient-to-b from-transparent via-elevated/70 to-elevated"
            />

            <div className="relative z-10">
              <Suspense fallback={<TrackListSkeleton count={4} />}>
                <AnimatePresence mode="wait">
                  {selectedTrack ? (
                    <motion.div
                      key={`article-${selectedTrack.id}`}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.24 }}
                    >
                      <TrackArticlePage track={selectedTrack} onBack={closeArticle} />
                    </motion.div>
                  ) : view === 'portada' ? (
                    <motion.div
                      key="view-portada"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.24 }}
                      className="p-4 sm:p-6 lg:p-8 space-y-8"
                    >
                      {/* =========================================================================
                          MOBILE HD-AUDIO PLAYER EXPERIENCE (Reference Image Phone 3 & Phone 4)
                         ========================================================================= */}
                      <div
                        style={{
                          backgroundImage: genreTheme.bgGradient,
                          borderColor: genreTheme.cardBorder,
                          boxShadow: `0 20px 44px -12px ${genreTheme.glowColor}`,
                        }}
                        className="md:hidden relative rounded-3xl border p-5 text-white overflow-hidden genre-smooth-bg space-y-5"
                      >
                        <div
                          aria-hidden="true"
                          style={{ background: genreTheme.glowColor }}
                          className="pointer-events-none absolute -top-16 -right-16 w-56 h-56 rounded-full blur-3xl opacity-60 transition-all duration-700"
                        />

                        {/* Genre Switcher Pills */}
                        <div className="relative z-10 flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                          {GENRE_LIST.map((g) => {
                            const active = activeGenreId === g.id;
                            return (
                              <button
                                key={g.id}
                                type="button"
                                onClick={() => handleSelectGenreAtmosphere(g.id)}
                                style={
                                  active
                                    ? {
                                        backgroundColor: g.accentHex,
                                        color: '#0f172a',
                                      }
                                    : undefined
                                }
                                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all duration-500 cursor-pointer flex items-center gap-1.5 ${
                                  active
                                    ? 'shadow-md scale-105'
                                    : 'bg-white/10 text-white/80 hover:bg-white/20'
                                }`}
                              >
                                <span
                                  style={{ backgroundColor: active ? '#0f172a' : g.accentHex }}
                                  className="w-2 h-2 rounded-full"
                                />
                                <span>{g.label}</span>
                              </button>
                            );
                          })}
                        </div>

                        {/* 4 Top Icon Category Columns (Center Phone 3: TRACKS, ALBUMS, ARTISTS, FOLDER) */}
                        <div className="relative z-10 grid grid-cols-4 gap-2 pt-1 text-center">
                          <button
                            type="button"
                            onClick={() => setMobileDisplayMode('list')}
                            className={`p-2.5 rounded-2xl transition-all cursor-pointer flex flex-col items-center gap-1.5 ${
                              mobileDisplayMode === 'list' ? 'bg-white/15' : 'hover:bg-white/10'
                            }`}
                          >
                            <Music2
                              className="w-7 h-7"
                              style={{ color: genreTheme.accentHex }}
                              aria-hidden="true"
                            />
                            <span className="font-mono text-[11px] font-bold tracking-wider uppercase">
                              TRACKS
                            </span>
                            <span className="text-[11px] text-white/75">
                              ({activeTrackPool.length})
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setMobileDisplayMode('albums')}
                            className={`p-2.5 rounded-2xl transition-all cursor-pointer flex flex-col items-center gap-1.5 ${
                              mobileDisplayMode === 'albums' ? 'bg-white/15' : 'hover:bg-white/10'
                            }`}
                          >
                            <Disc
                              className="w-7 h-7"
                              style={{ color: genreTheme.accentHex }}
                              aria-hidden="true"
                            />
                            <span className="font-mono text-[11px] font-bold tracking-wider uppercase">
                              ALBUMS
                            </span>
                            <span className="text-[11px] text-white/75">({uniqueAlbumsCount})</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleNavigate('resultados')}
                            className="p-2.5 rounded-2xl hover:bg-white/10 transition-all cursor-pointer flex flex-col items-center gap-1.5"
                          >
                            <User
                              className="w-7 h-7"
                              style={{ color: genreTheme.accentHex }}
                              aria-hidden="true"
                            />
                            <span className="font-mono text-[11px] font-bold tracking-wider uppercase">
                              ARTISTS
                            </span>
                            <span className="text-[11px] text-white/75">({uniqueArtistsCount})</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleNavigate('archivo')}
                            className="p-2.5 rounded-2xl hover:bg-white/10 transition-all cursor-pointer flex flex-col items-center gap-1.5"
                          >
                            <FolderHeart
                              className="w-7 h-7"
                              style={{ color: genreTheme.accentHex }}
                              aria-hidden="true"
                            />
                            <span className="font-mono text-[11px] font-bold tracking-wider uppercase">
                              FOLDER
                            </span>
                            <span className="text-[11px] text-white/75">({playlists.length})</span>
                          </button>
                        </div>

                        {/* Playlists / View Header Row */}
                        <div className="relative z-10 flex items-center justify-between pt-2 border-t border-white/15">
                          <span className="text-sm font-semibold text-white/90">
                            {mobileDisplayMode === 'albums'
                              ? `Albums · ${genreTheme.label}`
                              : `Playlists (${playlists.length + 3})`}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setMobileDisplayMode('list')}
                              aria-label="Vista de lista"
                              className={`w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer ${
                                mobileDisplayMode === 'list'
                                  ? 'bg-white/20 text-white'
                                  : 'text-white/60'
                              }`}
                            >
                              <List className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setMobileDisplayMode('albums')}
                              aria-label="Vista de cuadrícula de álbumes"
                              className={`w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer ${
                                mobileDisplayMode === 'albums'
                                  ? 'bg-white/20 text-white'
                                  : 'text-white/60'
                              }`}
                            >
                              <Grid className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {/* Smart Playlists matching Center Phone 3: Favorite, Recent play, Most play, Radio FM */}
                        {mobileDisplayMode === 'list' && (
                          <div className="relative z-10 space-y-2">
                            <button
                              type="button"
                              onClick={() => handleNavigate('archivo')}
                              className="w-full p-2.5 rounded-xl bg-white/10 hover:bg-white/15 flex items-center justify-between transition-colors cursor-pointer"
                            >
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center">
                                  <Heart
                                    className="w-5 h-5"
                                    style={{ color: genreTheme.accentHex }}
                                  />
                                </div>
                                <div className="text-left">
                                  <div className="text-sm font-semibold text-white">Favorite</div>
                                  <div className="text-xs text-white/70">
                                    {favorites.length} songs
                                  </div>
                                </div>
                              </div>
                              <MoreVertical className="w-4 h-4 text-white/60" />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleNavigate('archivo')}
                              className="w-full p-2.5 rounded-xl bg-white/10 hover:bg-white/15 flex items-center justify-between transition-colors cursor-pointer"
                            >
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center">
                                  <Clock
                                    className="w-5 h-5"
                                    style={{ color: genreTheme.accentHex }}
                                  />
                                </div>
                                <div className="text-left">
                                  <div className="text-sm font-semibold text-white">
                                    Recent play
                                  </div>
                                  <div className="text-xs text-white/70">
                                    {recentlyPlayed.length} songs
                                  </div>
                                </div>
                              </div>
                              <MoreVertical className="w-4 h-4 text-white/60" />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleNavigate('archivo')}
                              className="w-full p-2.5 rounded-xl bg-white/10 hover:bg-white/15 flex items-center justify-between transition-colors cursor-pointer"
                            >
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center">
                                  <Flame
                                    className="w-5 h-5"
                                    style={{ color: genreTheme.accentHex }}
                                  />
                                </div>
                                <div className="text-left">
                                  <div className="text-sm font-semibold text-white">Most play</div>
                                  <div className="text-xs text-white/70">
                                    {mostPlayedTracks.length} songs
                                  </div>
                                </div>
                              </div>
                              <MoreVertical className="w-4 h-4 text-white/60" />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleNavigate('radio')}
                              className="w-full p-2.5 rounded-xl bg-white/10 hover:bg-white/15 flex items-center justify-between transition-colors cursor-pointer"
                            >
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center">
                                  <Radio
                                    className="w-5 h-5"
                                    style={{ color: genreTheme.accentHex }}
                                  />
                                </div>
                                <div className="text-left">
                                  <div className="text-sm font-semibold text-white">
                                    Radiofrecuencia FM En Vivo
                                  </div>
                                  <div className="text-xs text-white/70">
                                    {genreTheme.freqMhz} · {genreTheme.label}
                                  </div>
                                </div>
                              </div>
                              <MoreVertical className="w-4 h-4 text-white/60" />
                            </button>
                          </div>
                        )}

                        {/* Track List OR 2-Column Album Grid */}
                        {mobileDisplayMode === 'albums' ? (
                          <div className="relative z-10 grid grid-cols-2 gap-3 pt-1">
                            {activeTrackPool.map((track) => {
                              const isCurr = activeMedia?.id === track.id && isPlaying;
                              return (
                                <div
                                  key={track.id}
                                  className="rounded-xl overflow-hidden bg-black/30 border border-white/15 flex flex-col justify-between group"
                                >
                                  <button
                                    type="button"
                                    onClick={() => void playTrack(track, activeTrackPool)}
                                    className="relative aspect-square w-full overflow-hidden cursor-pointer"
                                  >
                                    {track.caratula ? (
                                      <img
                                        src={track.caratula}
                                        alt={track.titulo}
                                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                      />
                                    ) : (
                                      <div className="w-full h-full bg-white/10 flex items-center justify-center text-xs">
                                        Sin portada
                                      </div>
                                    )}
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                                    <span
                                      style={{ backgroundColor: genreTheme.accentHex }}
                                      className="absolute bottom-2 right-2 w-8 h-8 rounded-full text-slate-950 flex items-center justify-center shadow-md"
                                    >
                                      {isCurr ? (
                                        <Pause className="w-4 h-4 fill-current" />
                                      ) : (
                                        <Play className="w-4 h-4 fill-current ml-0.5" />
                                      )}
                                    </span>
                                  </button>

                                  <div className="p-2.5 flex items-center justify-between gap-1">
                                    <button
                                      type="button"
                                      onClick={() => openArticle(track)}
                                      className="min-w-0 text-left flex-1 cursor-pointer"
                                    >
                                      <div className="text-xs font-semibold text-white truncate">
                                        {track.titulo}
                                      </div>
                                      <div className="text-[11px] text-white/70 truncate">
                                        {track.artista}
                                      </div>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => toggleFavorite(track)}
                                      aria-label="Favorito"
                                      className="p-1 text-white/70 hover:text-white cursor-pointer"
                                    >
                                      <Heart
                                        className={`w-3.5 h-3.5 ${
                                          isFavorite(track.id)
                                            ? 'fill-amber-400 text-amber-400'
                                            : ''
                                        }`}
                                      />
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="relative z-10 space-y-2 pt-1">
                            {activeTrackPool.slice(0, 6).map((track) => {
                              const isCurr = activeMedia?.id === track.id && isPlaying;
                              return (
                                <div
                                  key={track.id}
                                  className="p-2 rounded-xl bg-black/25 hover:bg-black/35 border border-white/10 flex items-center justify-between gap-3 transition-colors"
                                >
                                  <button
                                    type="button"
                                    onClick={() => void playTrack(track, activeTrackPool)}
                                    className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                                  >
                                    {track.caratula ? (
                                      <img
                                        src={track.caratula}
                                        alt={track.titulo}
                                        className="w-11 h-11 rounded-lg object-cover shrink-0"
                                      />
                                    ) : (
                                      <div className="w-11 h-11 rounded-lg bg-white/10 shrink-0" />
                                    )}
                                    <div className="min-w-0 flex-1">
                                      <div className="text-sm font-semibold text-white truncate">
                                        {track.titulo}
                                      </div>
                                      <div className="text-xs text-white/70 truncate">
                                        {track.artista}
                                      </div>
                                    </div>
                                  </button>

                                  <div className="flex items-center gap-1 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => void playTrack(track, activeTrackPool)}
                                      aria-label={isCurr ? 'Pausar' : 'Reproducir'}
                                      style={{
                                        color: isCurr ? genreTheme.accentHex : '#ffffff',
                                      }}
                                      className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center cursor-pointer"
                                    >
                                      {isCurr ? (
                                        <Pause className="w-4 h-4 fill-current" />
                                      ) : (
                                        <Play className="w-4 h-4 fill-current ml-0.5" />
                                      )}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => openArticle(track)}
                                      aria-label="Abrir ficha"
                                      className="w-8 h-8 rounded-full flex items-center justify-center text-white/70 hover:text-white cursor-pointer"
                                    >
                                      <MoreVertical className="w-4 h-4" />
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {/* Floating Golden Circular Shuffle Action Button */}
                        <div className="relative z-10 flex justify-end pt-2">
                          <button
                            type="button"
                            onClick={handleShufflePlay}
                            aria-label="Reproducción aleatoria de este género"
                            style={{ backgroundColor: genreTheme.accentHex }}
                            className="w-14 h-14 rounded-full text-slate-950 shadow-xl flex items-center justify-center transition-transform active:scale-90 cursor-pointer"
                          >
                            <Shuffle className="w-6 h-6" />
                          </button>
                        </div>
                      </div>

                      {/* =========================================================================
                          SPOTIFY DESKTOP FILTER PILLS + 6-TILE QUICK ACCESS GREETING GRID
                         ========================================================================= */}
                      <div className="hidden md:block space-y-5">
                        {/* Filter Pills Row (Todo / Géneros con transición de color) */}
                        <div className="flex items-center justify-between gap-4 flex-wrap">
                          <div className="flex items-center gap-2 flex-wrap">
                            {GENRE_LIST.map((g) => {
                              const active = activeGenreId === g.id;
                              return (
                                <button
                                  key={g.id}
                                  type="button"
                                  onClick={() => handleSelectGenreAtmosphere(g.id)}
                                  style={
                                    active
                                      ? {
                                          backgroundColor: g.accentHex,
                                          color: '#090a0f',
                                        }
                                      : undefined
                                  }
                                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all duration-300 cursor-pointer flex items-center gap-1.5 ${
                                    active
                                      ? 'shadow-md scale-[1.02]'
                                      : 'bg-surface/85 text-ink/85 hover:bg-surface hover:text-ink border border-hairline'
                                  }`}
                                >
                                  <span
                                    style={{
                                      backgroundColor: active ? '#090a0f' : g.accentHex,
                                    }}
                                    className="w-2 h-2 rounded-full"
                                  />
                                  <span>{g.label}</span>
                                </button>
                              );
                            })}
                          </div>

                          <button
                            type="button"
                            onClick={handleShufflePlay}
                            className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-surface/80 hover:bg-surface border border-hairline text-ink flex items-center gap-1.5 cursor-pointer transition-colors"
                          >
                            <Shuffle className="w-3.5 h-3.5" style={{ color: genreTheme.accentHex }} />
                            <span>Aleatorio · {genreTheme.freqMhz}</span>
                          </button>
                        </div>

                        {/* Spotify 6-Tile Quick Greeting Grid */}
                        <div className="grid grid-cols-2 xl:grid-cols-3 gap-2.5">
                          {/* Tile 1: Canciones que te gustan */}
                          <div
                            onClick={() => handleNavigate('archivo')}
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') handleNavigate('archivo');
                            }}
                            className="group relative h-14 rounded-xl bg-surface/75 hover:bg-surface border border-hairline overflow-hidden flex items-center justify-between pr-3 transition-all cursor-pointer"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-14 h-14 bg-gradient-to-br from-indigo-600 via-purple-600 to-emerald-400 flex items-center justify-center shrink-0">
                                <Heart className="w-5 h-5 text-white fill-white" />
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-ink truncate">
                                  Canciones que te gustan
                                </div>
                                <div className="text-[11px] text-muted truncate">
                                  {favorites.length} guardadas
                                </div>
                              </div>
                            </div>
                            {favorites.length > 0 && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  void playTrack(favorites[0], favorites);
                                }}
                                aria-label="Reproducir favoritos"
                                style={{ backgroundColor: genreTheme.accentHex }}
                                className="w-9 h-9 rounded-full text-slate-950 shadow-lg flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all hover:scale-105 cursor-pointer shrink-0"
                              >
                                <Play className="w-4 h-4 fill-current ml-0.5" />
                              </button>
                            )}
                          </div>

                          {/* Tile 2: Radiofrecuencia FM En Vivo */}
                          <div
                            onClick={() => handleNavigate('radio')}
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') handleNavigate('radio');
                            }}
                            className="group relative h-14 rounded-xl bg-surface/75 hover:bg-surface border border-hairline overflow-hidden flex items-center justify-between pr-3 transition-all cursor-pointer"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div
                                style={{ backgroundImage: genreTheme.bgGradient }}
                                className="w-14 h-14 flex items-center justify-center shrink-0"
                              >
                                <Radio
                                  className="w-5 h-5"
                                  style={{ color: genreTheme.accentHex }}
                                />
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-ink truncate">
                                  Radiofrecuencia FM
                                </div>
                                <div className="text-[11px] text-muted truncate">
                                  Dial {genreTheme.freqMhz} en vivo
                                </div>
                              </div>
                            </div>
                            <span
                              style={{ backgroundColor: genreTheme.accentHex }}
                              className="w-9 h-9 rounded-full text-slate-950 shadow-lg flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all shrink-0"
                            >
                              <Play className="w-4 h-4 fill-current ml-0.5" />
                            </span>
                          </div>

                          {/* Tile 3: Escuchadas recientemente */}
                          <div
                            onClick={() => handleNavigate('archivo')}
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') handleNavigate('archivo');
                            }}
                            className="group relative h-14 rounded-xl bg-surface/75 hover:bg-surface border border-hairline overflow-hidden flex items-center justify-between pr-3 transition-all cursor-pointer"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-14 h-14 bg-gradient-to-br from-emerald-600 to-teal-900 flex items-center justify-center shrink-0">
                                <Clock className="w-5 h-5 text-white" />
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-ink truncate">
                                  Escuchadas recientemente
                                </div>
                                <div className="text-[11px] text-muted truncate">
                                  {recentlyPlayed.length} pistas en historial
                                </div>
                              </div>
                            </div>
                            {recentlyPlayed.length > 0 && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  void playTrack(recentlyPlayed[0], recentlyPlayed);
                                }}
                                aria-label="Reproducir recientes"
                                style={{ backgroundColor: genreTheme.accentHex }}
                                className="w-9 h-9 rounded-full text-slate-950 shadow-lg flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all hover:scale-105 cursor-pointer shrink-0"
                              >
                                <Play className="w-4 h-4 fill-current ml-0.5" />
                              </button>
                            )}
                          </div>

                          {/* Tiles 4, 5, 6: Top 3 Featured Tracks for quick 1-click launch */}
                          {featured.slice(0, 3).map((item) => {
                            const isItemPlaying =
                              activeMedia?.id === item.id && isPlaying;
                            return (
                              <div
                                key={item.id}
                                onClick={() => openArticle(item)}
                                role="button"
                                tabIndex={0}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' || e.key === ' ') openArticle(item);
                                }}
                                className="group relative h-14 rounded-xl bg-surface/75 hover:bg-surface border border-hairline overflow-hidden flex items-center justify-between pr-3 transition-all cursor-pointer"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  {item.caratula ? (
                                    <img
                                      src={item.caratula}
                                      alt={item.titulo}
                                      className="w-14 h-14 object-cover shrink-0"
                                    />
                                  ) : (
                                    <div className="w-14 h-14 bg-elevated shrink-0" />
                                  )}
                                  <div className="min-w-0">
                                    <div className="text-xs font-bold text-ink truncate">
                                      {item.titulo}
                                    </div>
                                    <div className="text-[11px] text-muted truncate">
                                      {item.artista}
                                    </div>
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    void playTrack(item, featured);
                                  }}
                                  aria-label={`Reproducir ${item.titulo}`}
                                  style={{ backgroundColor: genreTheme.accentHex }}
                                  className={`w-9 h-9 rounded-full text-slate-950 shadow-lg flex items-center justify-center transition-all hover:scale-105 cursor-pointer shrink-0 ${
                                    isItemPlaying
                                      ? 'opacity-100'
                                      : 'opacity-0 group-hover:opacity-100'
                                  }`}
                                >
                                  {isItemPlaying ? (
                                    <Pause className="w-4 h-4 fill-current" />
                                  ) : (
                                    <Play className="w-4 h-4 fill-current ml-0.5" />
                                  )}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* =========================================================================
                          SPOTIFY FEATURED HERO BANNER
                         ========================================================================= */}
                      {featuredLoading && !leadTrack ? (
                        <CoverSkeleton />
                      ) : (
                        leadTrack && (
                          <div
                            style={{
                              backgroundImage: genreTheme.bgGradient,
                              borderColor: genreTheme.cardBorder,
                            }}
                            className="rounded-2xl border p-5 sm:p-6 lg:p-7 flex flex-col md:flex-row items-center gap-6 genre-smooth-bg relative overflow-hidden"
                          >
                            <div
                              aria-hidden="true"
                              style={{ background: genreTheme.glowColor }}
                              className="pointer-events-none absolute -right-12 -bottom-12 w-64 h-64 rounded-full blur-3xl opacity-50"
                            />
                            {leadTrack.caratula && (
                              <button
                                type="button"
                                onClick={() => openArticle(leadTrack)}
                                className="w-36 h-36 sm:w-44 sm:h-44 rounded-xl overflow-hidden shadow-2xl border border-white/15 shrink-0 group cursor-pointer"
                              >
                                <img
                                  src={leadTrack.caratula}
                                  alt={leadTrack.titulo}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                />
                              </button>
                            )}

                            <div className="flex-1 min-w-0 space-y-3 text-center md:text-left relative z-10">
                              <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-wider bg-black/35 text-white border border-white/15 flex items-center gap-1.5">
                                  <Sparkles
                                    className="w-3 h-3"
                                    style={{ color: genreTheme.accentHex }}
                                  />
                                  <span>Selección Principal · {genreTheme.label}</span>
                                </span>
                                {leadTrack.mejorFuente.tipoAudio === 'full' && (
                                  <Badge tone="studio">Obra Completa HD</Badge>
                                )}
                              </div>

                              <h2 className="font-display text-2xl sm:text-4xl font-bold text-white leading-tight truncate">
                                {leadTrack.titulo}
                              </h2>

                              <p className="text-sm text-white/80 max-w-xl">
                                <span className="font-semibold text-white">
                                  {leadTrack.artista}
                                </span>
                                {leadTrack.album ? ` · ${leadTrack.album}` : ''} — Escucha directa
                                con ecualizador DSP, recortador de bucle A–B y letra sincronizada.
                              </p>

                              <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 pt-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    isLeadCurrent
                                      ? void togglePlayPause()
                                      : void playTrack(leadTrack, featured)
                                  }
                                  style={{ backgroundColor: genreTheme.accentHex }}
                                  className="px-6 py-2.5 rounded-full text-slate-950 font-bold text-xs uppercase tracking-wider shadow-lg hover:scale-105 transition-transform flex items-center gap-2 cursor-pointer"
                                >
                                  {isLeadPlaying ? (
                                    <Pause className="w-4 h-4 fill-current" />
                                  ) : (
                                    <Play className="w-4 h-4 fill-current" />
                                  )}
                                  <span>{isLeadPlaying ? 'Pausar' : 'Reproducir'}</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => openArticle(leadTrack)}
                                  className="px-5 py-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white font-semibold text-xs border border-white/15 transition-colors cursor-pointer"
                                >
                                  Ver letra y créditos
                                </button>
                              </div>
                            </div>
                          </div>
                        )
                      )}

                      {/* =========================================================================
                          SPOTIFY CARD SHELF: "Hecho para ti" (Tarjetas con botón Play flotante)
                         ========================================================================= */}
                      {featured.length > 0 && (
                        <section aria-labelledby="made-for-you-heading" className="space-y-4">
                          <div className="flex items-baseline justify-between">
                            <div>
                              <h3
                                id="made-for-you-heading"
                                className="font-display text-xl sm:text-2xl font-bold text-ink"
                              >
                                Hecho para ti · {genreTheme.label}
                              </h3>
                              <p className="text-xs text-muted">
                                Pasa el cursor sobre cualquier portada para reproducir al instante
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleQuickSearch(genreTheme.defaultQuery)}
                              className="text-xs font-bold text-muted hover:text-ink cursor-pointer"
                            >
                              Mostrar todos
                            </button>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-4">
                            {featured.slice(0, 8).map((track) => {
                              const isCardPlaying =
                                activeMedia?.id === track.id && isPlaying;
                              return (
                                <div
                                  key={track.id}
                                  onClick={() => openArticle(track)}
                                  role="button"
                                  tabIndex={0}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === ' ') openArticle(track);
                                  }}
                                  className="group p-3.5 rounded-2xl bg-surface/55 hover:bg-surface border border-hairline/70 transition-all duration-300 cursor-pointer flex flex-col justify-between"
                                >
                                  <div>
                                    <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-elevated mb-3 shadow-md">
                                      {track.caratula ? (
                                        <img
                                          src={track.caratula}
                                          alt={track.titulo}
                                          loading="lazy"
                                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                        />
                                      ) : (
                                        <div className="w-full h-full flex items-center justify-center text-xs text-muted">
                                          Sin portada
                                        </div>
                                      )}

                                      {/* Botón circular Play flotante estilo Spotify */}
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          void playTrack(track, featured);
                                        }}
                                        aria-label={`Reproducir ${track.titulo}`}
                                        style={{ backgroundColor: genreTheme.accentHex }}
                                        className={`absolute bottom-2.5 right-2.5 w-11 h-11 rounded-full text-slate-950 shadow-xl flex items-center justify-center transition-all duration-300 hover:scale-105 cursor-pointer ${
                                          isCardPlaying
                                            ? 'opacity-100 translate-y-0'
                                            : 'opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0'
                                        }`}
                                      >
                                        {isCardPlaying ? (
                                          <Pause className="w-5 h-5 fill-current" />
                                        ) : (
                                          <Play className="w-5 h-5 fill-current ml-0.5" />
                                        )}
                                      </button>
                                    </div>

                                    <h4 className="text-sm font-bold text-ink truncate">
                                      {track.titulo}
                                    </h4>
                                    <p className="text-xs text-muted line-clamp-2 mt-0.5">
                                      {track.artista}
                                      {track.album ? ` · ${track.album}` : ''}
                                    </p>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </section>
                      )}

                      {/* =========================================================================
                          SPOTIFY BROWSE GENRE CARDS (Colores y fondos distintos por género)
                         ========================================================================= */}
                      <section aria-labelledby="browse-genres-heading" className="space-y-4">
                        <div className="flex items-baseline justify-between">
                          <div>
                            <h3
                              id="browse-genres-heading"
                              className="font-display text-xl sm:text-2xl font-bold text-ink"
                            >
                              Explorar universos por género
                            </h3>
                            <p className="text-xs text-muted">
                              Cada tarjeta cambia la atmósfera cromática y el ecualizador de la app
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleNavigate('radio')}
                            className="text-xs font-bold hover:underline cursor-pointer"
                            style={{ color: genreTheme.accentHex }}
                          >
                            Sintonizar Radio FM →
                          </button>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3.5">
                          {GENRE_LIST.map((item) => {
                            const isSelected = activeGenreId === item.id;
                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => {
                                  handleSelectGenreAtmosphere(item.id);
                                }}
                                style={{
                                  backgroundImage: item.bgGradient,
                                  borderColor: isSelected ? item.accentHex : item.cardBorder,
                                }}
                                className={`relative h-28 rounded-2xl p-4 text-left overflow-hidden border transition-all duration-500 cursor-pointer group ${
                                  isSelected
                                    ? 'ring-2 ring-white/40 scale-[1.02] shadow-lg'
                                    : 'hover:scale-[1.02]'
                                }`}
                              >
                                <div className="relative z-10 flex flex-col justify-between h-full">
                                  <div>
                                    <span className="text-base font-bold text-white block truncate">
                                      {item.label}
                                    </span>
                                    <span className="text-[11px] text-white/75 line-clamp-1">
                                      {item.subtitle}
                                    </span>
                                  </div>
                                  <span
                                    style={{ color: item.accentHex }}
                                    className="font-mono text-[10px] font-bold uppercase tracking-wider"
                                  >
                                    {item.freqMhz}
                                  </span>
                                </div>

                                {/* Decorative rotated vinyl disc in corner (Spotify Browse Card signature) */}
                                <div
                                  style={{ backgroundColor: item.accentHex }}
                                  className="w-16 h-16 rounded-xl absolute -bottom-3 -right-3 rotate-[25deg] opacity-30 group-hover:rotate-[35deg] group-hover:scale-110 transition-transform duration-500 flex items-center justify-center"
                                >
                                  <Disc className="w-10 h-10 text-slate-950" />
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </section>

                      {/* =========================================================================
                          SPOTIFY TRACKLIST TABLE (# | TÍTULO | ÁLBUM / FUENTE | DURACIÓN)
                         ========================================================================= */}
                      {featured.length > 0 && (
                        <section aria-labelledby="editions-heading" className="space-y-2">
                          <div className="flex items-baseline justify-between pb-2">
                            <h3
                              id="editions-heading"
                              className="font-display text-xl font-bold text-ink"
                            >
                              Lista de pistas · {genreTheme.label}
                            </h3>
                            <span className="font-mono text-xs text-muted">
                              {featured.length} canciones
                            </span>
                          </div>

                          {/* Cabecera de Tabla estilo Spotify */}
                          <div className="hidden md:grid md:grid-cols-12 gap-4 px-3 py-2 border-b border-hairline text-[11px] font-mono uppercase tracking-wider text-muted">
                            <div className="col-span-6 flex items-center gap-3.5">
                              <span className="w-6 text-center">#</span>
                              <span>Título</span>
                            </div>
                            <div className="col-span-3">Álbum / Fuente</div>
                            <div className="col-span-3 flex justify-end pr-2">
                              <Clock className="w-3.5 h-3.5" />
                            </div>
                          </div>

                          <div className="divide-y divide-hairline/30">
                            {featured.map((track, idx) => (
                              <TrackEntry
                                key={track.id}
                                index={idx}
                                track={track}
                                onPlay={(t) => void playTrack(t, featured)}
                                onOpenArticle={openArticle}
                              />
                            ))}
                          </div>
                        </section>
                      )}
                    </motion.div>
                  ) : view === 'resultados' ? (
                    <motion.section
                      key="view-resultados"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.24 }}
                      aria-labelledby="results-heading"
                      className="p-4 sm:p-6 lg:p-8"
                    >
                      <div className="border-b border-hairline pb-5 mb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                        <div>
                          <Eyebrow>Explorar catálogo · {genreTheme.label}</Eyebrow>
                          <h2 id="results-heading" className="font-display text-h2 font-bold mt-2">
                            {searchData ? `«${searchData.query}»` : 'Explorar y Buscar'}
                          </h2>
                        </div>
                        {searchData && (
                          <div className="text-xs font-medium text-muted">
                            {searchData.total} obras encontradas
                          </div>
                        )}
                      </div>

                      {searchLoading ? (
                        <TrackListSkeleton count={5} />
                      ) : searchError ? (
                        <SurfaceCard className="p-5 border-accent/40 my-6 flex flex-wrap items-center justify-between gap-4">
                          <span role="alert" className="text-sm text-ink">
                            {searchError}
                          </span>
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() =>
                              void executeSearch(searchQuery || searchData?.query || '', false)
                            }
                          >
                            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Reintentar</span>
                          </Button>
                        </SurfaceCard>
                      ) : !searchData || searchData.resultados.length === 0 ? (
                        <div className="py-6 space-y-6">
                          <div>
                            <p className="font-display text-xl font-bold text-ink">
                              Explorar todo por género
                            </p>
                            <p className="text-xs text-muted mt-1">
                              Selecciona una tarjeta para cargar su repertorio y atmósfera visual:
                            </p>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                            {GENRE_LIST.map((item) => (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => {
                                  handleSelectGenreAtmosphere(item.id);
                                  handleQuickSearch(item.defaultQuery);
                                }}
                                style={{
                                  backgroundImage: item.bgGradient,
                                  borderColor: item.cardBorder,
                                }}
                                className="relative h-28 rounded-2xl p-4 text-left overflow-hidden border hover:scale-[1.02] transition-transform cursor-pointer"
                              >
                                <span className="text-base font-bold text-white block">
                                  {item.label}
                                </span>
                                <span className="text-xs text-white/75 block mt-0.5">
                                  {item.defaultQuery}
                                </span>
                                <span
                                  style={{ color: item.accentHex }}
                                  className="font-mono text-[10px] font-bold uppercase tracking-wider absolute bottom-3 left-4"
                                >
                                  {item.freqMhz}
                                </span>
                              </button>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div>
                          {/* Cabecera de Tabla estilo Spotify */}
                          <div className="hidden md:grid md:grid-cols-12 gap-4 px-3 py-2 border-b border-hairline text-[11px] font-mono uppercase tracking-wider text-muted mb-1">
                            <div className="col-span-6 flex items-center gap-3.5">
                              <span className="w-6 text-center">#</span>
                              <span>Título</span>
                            </div>
                            <div className="col-span-3">Álbum / Fuente</div>
                            <div className="col-span-3 flex justify-end pr-2">
                              <Clock className="w-3.5 h-3.5" />
                            </div>
                          </div>

                          <div className="divide-y divide-hairline/30">
                            {searchData.resultados.map((track, idx) => (
                              <TrackEntry
                                key={track.id}
                                index={idx}
                                track={track}
                                onPlay={(t) => void playTrack(t, searchData.resultados)}
                                onOpenArticle={openArticle}
                              />
                            ))}
                          </div>
                        </div>
                      )}
                    </motion.section>
                  ) : view === 'radio' ? (
                    <motion.div
                      key="view-radio"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.24 }}
                    >
                      <RadioPage />
                    </motion.div>
                  ) : (
                    <motion.div
                      key="view-archivo"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.24 }}
                    >
                      <ArchivePage onOpenArticle={openArticle} />
                    </motion.div>
                  )}
                </AnimatePresence>
              </Suspense>
            </div>
          </main>

          {/* PANEL DERECHO ESTILO SPOTIFY: Vista "Sonando Ahora", Créditos, DSP y Cola */}
          <SpotifyRightNowPlaying onOpenArticle={openArticle} />
        </div>

        <EditorialPlayer
          onOpenActiveArticle={() => {
            if (activeMedia?.track) openArticle(activeMedia.track);
          }}
        />

        <MobileBottomNav
          activeView={view}
          onNavigate={handleNavigate}
          resultsCount={searchData?.resultados.length ?? 0}
          favoritesCount={favorites.length}
        />
      </div>
    </MotionConfig>
  );
};

export default App;
