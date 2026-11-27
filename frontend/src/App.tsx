import React, { useCallback, useEffect, useState } from 'react';
import { ArrowUpRight, Pause, Play, Radio, RotateCcw } from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { EditorialHeader, type ActiveView } from './components/EditorialHeader';
import { EditorialPlayer } from './components/EditorialPlayer';
import { CoverSkeleton, TrackListSkeleton } from './components/EditorialSkeletons';
import { MobileBottomNav } from './components/MobileBottomNav';
import { TrackEntry } from './components/TrackEntry';
import { Badge, Button, Eyebrow, SurfaceCard } from './components/ui/Primitives';
import { extractCoverTint } from './design-tokens/coverColor';
import { ArchivePage } from './pages/ArchivePage';
import { RadioPage } from './pages/RadioPage';
import { TrackArticlePage } from './pages/TrackArticlePage';
import { searchTracks } from './services/api';
import { usePlayer } from './state/PlayerContext';
import type { SearchResponse, Track } from './types';

const CURATED_QUERIES = [
  { id: 'electrónica', label: 'Electrónica de estudio', subtitle: 'Sintetizadores y groove francés', query: 'Daft Punk Instant Crush' },
  { id: 'jazz', label: 'Jazz contemporáneo', subtitle: 'Metales y arreglos orquestales', query: 'Kamasi Washington' },
  { id: 'alt', label: 'Rock alternativo', subtitle: 'Capas rítmicas y texturas', query: 'Radiohead Reckoner' },
  { id: 'autor', label: 'Canción de autor', subtitle: 'Raíz acústica latinoamericana', query: 'Natalia Lafourcade' },
];

const RECENT_KEY = 'folio_sonoro_recent_v1';

function readHashView(): ActiveView {
  const h = window.location.hash.replace(/^#/, '').split('/')[0];
  if (h === 'resultados' || h === 'radio' || h === 'archivo') return h;
  return 'portada';
}

export const App: React.FC = () => {
  const { playTrack, togglePlayPause, favorites, activeMedia, isPlaying } = usePlayer();

  const [view, setView] = useState<ActiveView>(() =>
    typeof window !== 'undefined' ? readHashView() : 'portada',
  );
  const [selectedTrack, setSelectedTrack] = useState<Track | null>(null);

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

  // Sincronización bidireccional (Back & Forward) con historial del navegador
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
    searchTracks('Daft Punk Instant Crush', 5, controller.signal)
      .then((res) => setFeatured(res.resultados))
      .catch(() => {})
      .finally(() => {
        if (!controller.signal.aborted) setFeaturedLoading(false);
      });
    return () => controller.abort();
  }, []);

  const leadTrack = featured[0];
  const secondaryFeatured = featured.slice(1, 5);

  // Tinte propio de la carátula de portada (independiente de la pista activa en el reproductor)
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
      const next = [q, ...prev.filter((item) => item.toLowerCase() !== q.toLowerCase())].slice(0, 6);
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

  const isLeadPlaying = Boolean(leadTrack && activeMedia?.id === leadTrack.id && isPlaying);
  const isLeadCurrent = Boolean(leadTrack && activeMedia?.id === leadTrack.id);
  const mainBottomPadding = activeMedia ? 'pb-44 lg:pb-32' : 'pb-24 lg:pb-16';

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col bg-paper text-ink">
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
          <AnimatePresence mode="wait">
            {selectedTrack ? (
              <motion.div
                key={`article-${selectedTrack.id}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
              >
                <TrackArticlePage track={selectedTrack} onBack={closeArticle} />
              </motion.div>
            ) : view === 'portada' ? (
              <motion.div
                key="view-portada"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
                className="max-w-7xl mx-auto px-4 sm:px-8 py-6 sm:py-10 space-y-12 sm:space-y-16"
              >
                {featuredLoading && !leadTrack ? (
                  <CoverSkeleton />
                ) : (
                  <SurfaceCard
                    style={{ backgroundImage: `linear-gradient(125deg, ${heroTint}, transparent 65%)` }}
                    className="p-5 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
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
                            {leadTrack.anio && <span className="font-mono">{leadTrack.anio}</span>}
                          </figcaption>
                        </figure>
                      ) : (
                        <div className="rounded-media border border-hairline bg-surface aspect-[4/3] p-6 flex flex-col justify-between">
                          <Badge tone="accent" className="self-start">Edición abierta</Badge>
                          <p className="font-display text-2xl leading-snug text-ink">
                            Música, letras sincronizadas y radio en directo en un solo lugar.
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="lg:col-span-7 lg:order-1 space-y-5">
                      <div className="flex items-center gap-2">
                        <Badge tone="accent">Escucha destacada</Badge>
                        {leadTrack?.mejorFuente.tipoAudio === 'full' && (
                          <Badge tone="studio">Obra completa</Badge>
                        )}
                      </div>

                      <h2
                        id="cover-heading"
                        className="font-display text-display font-bold text-ink"
                      >
                        {leadTrack ? leadTrack.titulo : 'Descubre, lee y escucha música sin ruido.'}
                      </h2>
                      <p className="text-base sm:text-lg text-muted max-w-2xl leading-relaxed">
                        {leadTrack
                          ? `${leadTrack.artista}${leadTrack.album ? ` — ${leadTrack.album}` : ''}. Ficha editorial con escucha directa, letra sincronizada y agenda de directos.`
                          : 'Explora catálogos abiertos, letras sincronizadas, radio en directo y agenda de conciertos.'}
                      </p>

                      {leadTrack && (
                        <div className="flex flex-wrap items-center gap-3 pt-1">
                          {leadTrack.mejorFuente.audioUrl && (
                            <Button
                              variant="primary"
                              size="lg"
                              active={isLeadPlaying}
                              onClick={() => (isLeadCurrent ? void togglePlayPause() : void playTrack(leadTrack, featured))}
                            >
                              {isLeadPlaying ? <Pause className="w-4 h-4" aria-hidden="true" /> : <Play className="w-4 h-4" aria-hidden="true" />}
                              <span>{isLeadPlaying ? 'Pausar portada' : 'Escuchar ahora'}</span>
                            </Button>
                          )}
                          <Button variant="secondary" size="lg" onClick={() => openArticle(leadTrack)}>
                            Leer ficha completa
                          </Button>
                        </div>
                      )}
                    </div>
                  </SurfaceCard>
                )}

                {/* Rutas de escucha + acceso directo a radio */}
                <section aria-labelledby="sections-heading" className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                  <div className="lg:col-span-4 space-y-4">
                    <Eyebrow>Selección editorial</Eyebrow>
                    <h3 id="sections-heading" className="font-display text-h2 font-bold">
                      Rutas de escucha
                    </h3>
                    <p className="text-sm text-muted leading-relaxed">
                      Recorridos temáticos por electrónica, jazz, rock y canción de autor para descubrir nuevas piezas y leer sus letras.
                    </p>
                    <Button variant="secondary" size="md" onClick={() => handleNavigate('radio')}>
                      <Radio className="w-4 h-4 text-studio" aria-hidden="true" />
                      <span>Sintonizar radio en vivo</span>
                    </Button>
                  </div>

                  <div className="lg:col-span-8 divide-y divide-hairline border-t border-b border-hairline">
                    {CURATED_QUERIES.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleQuickSearch(item.query)}
                        className="w-full py-4 px-2 flex items-center justify-between text-left group cursor-pointer hover:bg-elevated/75 rounded-media transition-colors"
                      >
                        <div className="space-y-0.5">
                          <div className="font-display text-lg sm:text-xl font-semibold text-ink group-hover:text-accent transition-colors">
                            {item.label}
                          </div>
                          <p className="text-xs sm:text-sm text-muted">{item.subtitle}</p>
                        </div>
                        <ArrowUpRight className="w-4 h-4 text-muted group-hover:text-accent transition-colors shrink-0" aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                </section>

                {/* Otras entradas de esta edición */}
                {secondaryFeatured.length > 0 && (
                  <section aria-labelledby="editions-heading">
                    <div className="border-b border-hairline pb-3 mb-2 flex items-baseline justify-between">
                      <h3 id="editions-heading" className="font-display text-h3 font-bold text-ink">
                        En esta edición
                      </h3>
                      <button
                        type="button"
                        onClick={() => handleNavigate('radio')}
                        className="text-xs font-semibold text-accent hover:underline cursor-pointer"
                      >
                        Ir a En el aire →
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
                transition={{ duration: 0.18 }}
                aria-labelledby="results-heading"
                className="max-w-7xl mx-auto px-4 sm:px-8 py-8 sm:py-10"
              >
                <div className="border-b border-hairline pb-5 mb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                  <div>
                    <Eyebrow>Explorar catálogo</Eyebrow>
                    <h2 id="results-heading" className="font-display text-h2 font-bold mt-1">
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
                    <span role="alert" className="text-sm text-ink">{searchError}</span>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => void executeSearch(searchQuery || searchData?.query || '', false)}
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Reintentar</span>
                    </Button>
                  </SurfaceCard>
                ) : !searchData || searchData.resultados.length === 0 ? (
                  <div className="py-12 space-y-5">
                    <p className="font-display text-2xl text-ink/85">Explora cualquier artista o canción.</p>
                    <p className="text-sm text-muted">
                      Escribe un título en el buscador superior o elige una de las selecciones rápidas:
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {CURATED_QUERIES.map((item) => (
                        <Button key={item.id} variant="secondary" size="sm" onClick={() => handleQuickSearch(item.query)}>
                          {item.query}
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
                transition={{ duration: 0.18 }}
              >
                <RadioPage />
              </motion.div>
            ) : (
              <motion.div
                key="view-archivo"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
              >
                <ArchivePage onOpenArticle={openArticle} />
              </motion.div>
            )}
          </AnimatePresence>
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
