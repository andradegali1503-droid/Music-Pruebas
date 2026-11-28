import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import {
  ArrowUpRight,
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
  User,
} from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { EditorialHeader, type ActiveView } from './components/EditorialHeader';
import { EditorialPlayer } from './components/EditorialPlayer';
import { CoverSkeleton, TrackListSkeleton } from './components/EditorialSkeletons';
import { MobileBottomNav } from './components/MobileBottomNav';
import { TrackEntry } from './components/TrackEntry';
import { Badge, Button, Eyebrow, SurfaceCard } from './components/ui/Primitives';
import { extractCoverTint } from './design-tokens/coverColor';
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
  const [heroTint, setHeroTint] = useState('rgba(201, 51, 20, 0.08)');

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
  const secondaryFeatured = featured.slice(1);

  useEffect(() => {
    let cancelled = false;
    extractCoverTint(leadTrack?.caratula, leadTrack?.titulo).then((t) => {
      if (!cancelled) setHeroTint(t);
    });
    return () => {
      cancelled = true;
    };
  }, [leadTrack?.caratula, leadTrack?.titulo]);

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
  const mainBottomPadding = activeMedia ? 'pb-44 lg:pb-32' : 'pb-24 lg:pb-16';

  const activeTrackPool =
    view === 'resultados' && searchData?.resultados.length ? searchData.resultados : featured;
  const uniqueAlbumsCount = new Set(activeTrackPool.map((t) => t.album || t.titulo)).size;
  const uniqueArtistsCount = new Set(activeTrackPool.map((t) => t.artista)).size;

  return (
    <MotionConfig reducedMotion="user">
      <div
        style={{
          backgroundImage: `radial-gradient(circle at 50% 0%, ${genreTheme.surfaceTint} 0%, transparent 65%)`,
        }}
        className="min-h-screen flex flex-col bg-paper text-ink genre-smooth-bg relative"
      >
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

        <main role="main" className={`flex-1 ${mainBottomPadding}`}>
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
                  className="max-w-7xl mx-auto px-4 sm:px-8 py-5 sm:py-10 space-y-8 sm:space-y-14"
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
                            mobileDisplayMode === 'list' ? 'bg-white/20 text-white' : 'text-white/60'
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
                              <Heart className="w-5 h-5" style={{ color: genreTheme.accentHex }} />
                            </div>
                            <div className="text-left">
                              <div className="text-sm font-semibold text-white">Favorite</div>
                              <div className="text-xs text-white/70">{favorites.length} songs</div>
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
                              <Clock className="w-5 h-5" style={{ color: genreTheme.accentHex }} />
                            </div>
                            <div className="text-left">
                              <div className="text-sm font-semibold text-white">Recent play</div>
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
                              <Flame className="w-5 h-5" style={{ color: genreTheme.accentHex }} />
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
                              <Radio className="w-5 h-5" style={{ color: genreTheme.accentHex }} />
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
                                      isFavorite(track.id) ? 'fill-amber-400 text-amber-400' : ''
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
                      DESKTOP & TABLET EDITORIAL PORTADA + GENRE ATMOSPHERE SELECTOR
                     ========================================================================= */}
                  <div className="hidden md:flex items-center justify-between gap-4 flex-wrap pb-2 border-b border-hairline">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs uppercase tracking-wider text-muted">
                        Atmósfera por género:
                      </span>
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
                                    backgroundImage: g.bgGradient,
                                    borderColor: g.accentHex,
                                  }
                                : undefined
                            }
                            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all duration-500 cursor-pointer flex items-center gap-1.5 ${
                              active
                                ? 'text-white shadow-sm'
                                : 'border-hairline bg-elevated text-muted hover:text-ink'
                            }`}
                          >
                            <span
                              style={{ backgroundColor: g.accentHex }}
                              className="w-2 h-2 rounded-full"
                            />
                            <span>{g.label}</span>
                          </button>
                        );
                      })}
                    </div>
                    <span className="font-mono text-xs text-muted">{genreTheme.freqMhz}</span>
                  </div>

                  {featuredLoading && !leadTrack ? (
                    <CoverSkeleton />
                  ) : (
                    <SurfaceCard
                      style={{
                        backgroundImage: `linear-gradient(125deg, ${genreTheme.surfaceTint}, ${heroTint}, transparent 70%)`,
                        borderColor: genreTheme.cardBorder,
                      }}
                      className="p-5 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center genre-smooth-bg"
                    >
                      <div className="lg:col-span-5 lg:order-2">
                        {leadTrack?.caratula ? (
                          <figure>
                            <button
                              type="button"
                              onClick={() => openArticle(leadTrack)}
                              className="block w-full rounded-media border border-hairline overflow-hidden aspect-[4/3] cursor-pointer group bg-surface shadow-sm"
                            >
                              <img
                                src={leadTrack.caratula}
                                alt={`Portada destacada: ${leadTrack.titulo}`}
                                className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                              />
                            </button>
                            <figcaption className="mt-2.5 text-xs text-muted flex justify-between px-1">
                              <span>{leadTrack.album || leadTrack.artista}</span>
                              {leadTrack.anio && (
                                <span className="font-mono">{leadTrack.anio}</span>
                              )}
                            </figcaption>
                          </figure>
                        ) : (
                          <div className="rounded-media border border-hairline bg-surface aspect-[4/3] p-6 flex flex-col justify-between">
                            <Badge tone="accent" className="self-start">
                              Edición abierta
                            </Badge>
                            <p className="font-display text-2xl leading-snug text-ink">
                              Música, letras sincronizadas y radio en directo en un solo lugar.
                            </p>
                          </div>
                        )}
                      </div>

                      <div className="lg:col-span-7 lg:order-1 space-y-5">
                        <div className="flex items-center gap-2">
                          <Badge tone="accent">Escucha destacada · {genreTheme.label}</Badge>
                          {leadTrack?.mejorFuente.tipoAudio === 'full' && (
                            <Badge tone="studio">Obra completa</Badge>
                          )}
                        </div>

                        <h2
                          id="cover-heading"
                          className="font-display text-display font-bold text-ink"
                        >
                          {leadTrack
                            ? leadTrack.titulo
                            : 'Descubre, lee y escucha música sin ruido.'}
                        </h2>
                        <p className="text-base sm:text-lg text-muted max-w-2xl leading-relaxed">
                          {leadTrack
                            ? `${leadTrack.artista}${
                                leadTrack.album ? ` — ${leadTrack.album}` : ''
                              }. Ficha editorial con escucha directa, letra sincronizada y agenda de directos.`
                            : 'Explora catálogos abiertos, letras sincronizadas, radio en directo y agenda de conciertos.'}
                        </p>

                        {leadTrack && (
                          <div className="flex flex-wrap items-center gap-3 pt-1">
                            {leadTrack.mejorFuente.audioUrl && (
                              <Button
                                variant="primary"
                                size="lg"
                                active={isLeadPlaying}
                                onClick={() =>
                                  isLeadCurrent
                                    ? void togglePlayPause()
                                    : void playTrack(leadTrack, featured)
                                }
                              >
                                {isLeadPlaying ? (
                                  <Pause className="w-4 h-4" aria-hidden="true" />
                                ) : (
                                  <Play className="w-4 h-4" aria-hidden="true" />
                                )}
                                <span>{isLeadPlaying ? 'Pausar portada' : 'Escuchar ahora'}</span>
                              </Button>
                            )}
                            <Button
                              variant="secondary"
                              size="lg"
                              onClick={() => openArticle(leadTrack)}
                            >
                              Leer ficha completa
                            </Button>
                          </div>
                        )}
                      </div>
                    </SurfaceCard>
                  )}

                  {/* Rutas de escucha por género con colores distintos */}
                  <section
                    aria-labelledby="sections-heading"
                    className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
                  >
                    <div className="lg:col-span-4 space-y-4">
                      <Eyebrow>Selección por género</Eyebrow>
                      <h3 id="sections-heading" className="font-display text-h2 font-bold">
                        Rutas de escucha
                      </h3>
                      <p className="text-sm text-muted leading-relaxed">
                        Cada género transforma la paleta y el fondo con transiciones suaves. Elige
                        un universo sonoro o sintoniza la radiofrecuencia en vivo.
                      </p>
                      <Button
                        variant="secondary"
                        size="md"
                        onClick={() => handleNavigate('radio')}
                      >
                        <Radio className="w-4 h-4 text-studio" aria-hidden="true" />
                        <span>Sintonizar radiofrecuencia en vivo</span>
                      </Button>
                    </div>

                    <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      {GENRE_LIST.slice(0, 6).map((item) => {
                        const isSelected = activeGenreId === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              handleSelectGenreAtmosphere(item.id);
                              handleQuickSearch(item.defaultQuery);
                            }}
                            style={{
                              backgroundImage: isSelected
                                ? item.bgGradient
                                : `linear-gradient(135deg, ${item.surfaceTint}, transparent 80%)`,
                              borderColor: isSelected ? item.accentHex : item.cardBorder,
                            }}
                            className={`p-4 rounded-2xl border text-left group cursor-pointer genre-smooth-bg flex items-center justify-between gap-3 ${
                              isSelected ? 'text-white shadow-md' : 'text-ink hover:scale-[1.01]'
                            }`}
                          >
                            <div className="space-y-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <span
                                  style={{ backgroundColor: item.accentHex }}
                                  className="w-2.5 h-2.5 rounded-full shrink-0"
                                />
                                <span className="font-display text-lg font-semibold truncate">
                                  {item.label}
                                </span>
                              </div>
                              <p
                                className={`text-xs truncate ${
                                  isSelected ? 'text-white/80' : 'text-muted'
                                }`}
                              >
                                {item.subtitle}
                              </p>
                            </div>
                            <ArrowUpRight
                              className={`w-4 h-4 shrink-0 ${
                                isSelected ? 'text-white' : 'text-muted group-hover:text-ink'
                              }`}
                              aria-hidden="true"
                            />
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  {/* Otras entradas de esta edición */}
                  {secondaryFeatured.length > 0 && (
                    <section aria-labelledby="editions-heading">
                      <div className="border-b border-hairline pb-3 mb-2 flex items-baseline justify-between">
                        <h3 id="editions-heading" className="font-display text-h3 font-bold text-ink">
                          En esta edición · {genreTheme.label}
                        </h3>
                        <button
                          type="button"
                          onClick={() => handleNavigate('radio')}
                          className="text-xs font-semibold text-accent hover:underline cursor-pointer"
                        >
                          Ir a Radiofrecuencia →
                        </button>
                      </div>
                      <div>
                        {secondaryFeatured.map((track, idx) => (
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
                  className="max-w-7xl mx-auto px-4 sm:px-8 py-8 sm:py-10"
                >
                  <div className="border-b border-hairline pb-5 mb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                    <div>
                      <Eyebrow>Explorar catálogo · {genreTheme.label}</Eyebrow>
                      <h2 id="results-heading" className="font-display text-h2 font-bold mt-2">
                        {searchData ? `«${searchData.query}»` : 'Resultados'}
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
                    <div className="py-12 space-y-5">
                      <p className="font-display text-2xl text-ink/85">
                        Explora cualquier artista o canción.
                      </p>
                      <p className="text-sm text-muted">
                        Escribe un título en el buscador superior o elige un género:
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {GENRE_LIST.map((item) => (
                          <Button
                            key={item.id}
                            variant="secondary"
                            size="sm"
                            onClick={() => {
                              handleSelectGenreAtmosphere(item.id);
                              handleQuickSearch(item.defaultQuery);
                            }}
                          >
                            {item.label}: {item.defaultQuery}
                          </Button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div>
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
        </main>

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
