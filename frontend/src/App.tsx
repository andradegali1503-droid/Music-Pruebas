import React, { useCallback, useEffect, useState } from 'react';
import { ArrowUpRight, Play, RotateCcw } from 'lucide-react';
import { MotionConfig, motion } from 'motion/react';
import { EditorialHeader, type ActiveView } from './components/EditorialHeader';
import { EditorialPlayer } from './components/EditorialPlayer';
import { CoverSkeleton, TrackListSkeleton } from './components/EditorialSkeletons';
import { MobileBottomNav } from './components/MobileBottomNav';
import { TrackEntry } from './components/TrackEntry';
import { ArchivePage } from './pages/ArchivePage';
import { RadioPage } from './pages/RadioPage';
import { TrackArticlePage } from './pages/TrackArticlePage';
import { searchTracks } from './services/api';
import { usePlayer } from './state/PlayerContext';
import type { SearchResponse, Track } from './types';

const CURATED_QUERIES = [
  { id: '01', label: 'Electrónica de archivo', subtitle: 'Sintetizadores y groove francés', query: 'Daft Punk Instant Crush' },
  { id: '02', label: 'Jazz contemporáneo', subtitle: 'Saxofón espiritual y arreglos orquestales', query: 'Kamasi Washington' },
  { id: '03', label: 'Rock alternativo', subtitle: 'Capas rítmicas y texturas de estudio', query: 'Radiohead Reckoner' },
  { id: '04', label: 'Canción de autor', subtitle: 'Raíz acústica latinoamericana', query: 'Natalia Lafourcade' },
];

const RECENT_KEY = 'folio_sonoro_recent_v1';

export const App: React.FC = () => {
  const { playTrack, favorites, activeMedia } = usePlayer();

  const [view, setView] = useState<ActiveView>('portada');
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

  const executeSearch = useCallback(
    async (query: string, recordHistory = true) => {
      const trimmed = query.trim();
      if (!trimmed) return;
      setSelectedTrack(null);
      setView('resultados');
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

  // Debounce en vivo cuando se edita la búsqueda estando en Explorar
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
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const leadTrack = featured[0];
  const secondaryFeatured = featured.slice(1, 5);
  const mainBottomPadding = activeMedia ? 'pb-44 md:pb-28' : 'pb-24 md:pb-16';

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
          {selectedTrack ? (
            <motion.div
              key={`article-${selectedTrack.id}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
            >
              <TrackArticlePage track={selectedTrack} onBack={() => setSelectedTrack(null)} />
            </motion.div>
          ) : view === 'portada' ? (
            <div className="max-w-7xl mx-auto px-4 sm:px-8 py-6 sm:py-10 space-y-12 sm:space-y-16">
              {featuredLoading && !leadTrack ? (
                <CoverSkeleton />
              ) : (
                <section
                  aria-labelledby="cover-heading"
                  className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 pb-10 border-b border-hairline items-center"
                >
                  <div className="lg:col-span-5 lg:order-2">
                    {leadTrack?.caratula ? (
                      <figure>
                        <button
                          type="button"
                          onClick={() => setSelectedTrack(leadTrack)}
                          className="block w-full rounded-2xl border border-hairline overflow-hidden aspect-[4/3] cursor-pointer group bg-surface shadow-[var(--shadow-subtle)]"
                        >
                          <img
                            src={leadTrack.caratula}
                            alt={`Portada destacada: ${leadTrack.titulo}`}
                            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                          />
                        </button>
                        <figcaption className="mt-2.5 font-mono text-[11px] text-muted flex justify-between px-1">
                          <span>EDICIÓN ACTUAL · {leadTrack.mejorFuente.proveedor.toUpperCase()}</span>
                          <span>{leadTrack.isrc || 'ARCHIVO ABIERTO'}</span>
                        </figcaption>
                      </figure>
                    ) : (
                      <div className="rounded-2xl border border-hairline bg-surface aspect-[4/3] p-6 flex flex-col justify-between">
                        <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
                          Manifiesto editorial
                        </span>
                        <p className="font-serif text-2xl leading-snug text-ink">
                          Música, letras y radio en directo en una edición limpia, cálida y sin ruido visual.
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="lg:col-span-7 lg:order-1 space-y-5">
                    <span className="inline-block font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
                      01 · Pieza destacada
                    </span>
                    <h2
                      id="cover-heading"
                      className="font-serif text-3xl sm:text-5xl lg:text-6xl font-semibold tracking-tight leading-[1.06]"
                    >
                      {leadTrack ? leadTrack.titulo : 'Un índice vivo de música para leer y escuchar.'}
                    </h2>
                    <p className="text-base sm:text-lg text-muted max-w-2xl leading-relaxed">
                      {leadTrack
                        ? `${leadTrack.artista}${leadTrack.album ? ` — ${leadTrack.album}` : ''}. Ficha editorial consolidada con audio directo, letra y enlaces oficiales.`
                        : 'Descubre música, letras sincronizadas, radio en directo y agenda de conciertos en una edición digital sin ruido visual.'}
                    </p>

                    {leadTrack && (
                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        {leadTrack.mejorFuente.audioUrl && (
                          <button
                            type="button"
                            onClick={() => void playTrack(leadTrack, featured)}
                            className="inline-flex items-center justify-center gap-2 min-h-[46px] px-6 rounded-full bg-ink text-paper hover:bg-accent hover:text-white transition-colors cursor-pointer text-sm font-medium"
                          >
                            <Play className="w-4 h-4" aria-hidden="true" />
                            <span>Escuchar portada</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setSelectedTrack(leadTrack)}
                          className="inline-flex items-center justify-center min-h-[46px] px-6 rounded-full border border-ink text-ink hover:bg-surface transition-colors cursor-pointer text-sm font-medium"
                        >
                          Leer ficha completa
                        </button>
                      </div>
                    )}
                  </div>
                </section>
              )}

              {/* 02 · Índice temático */}
              <section aria-labelledby="sections-heading" className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
                <div className="lg:col-span-4 space-y-3">
                  <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
                    02 · Índice temático
                  </span>
                  <h3 id="sections-heading" className="font-serif text-3xl font-semibold">
                    Selecciones curadas
                  </h3>
                  <p className="text-sm text-muted leading-relaxed">
                    Explora estas rutas rápidas para escuchar piezas al instante, leer sus letras a doble columna y descubrir fuentes.
                  </p>
                </div>

                <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {CURATED_QUERIES.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleQuickSearch(item.query)}
                      className="p-5 rounded-2xl border border-hairline bg-surface/50 hover:bg-surface hover:border-ink/40 transition-all text-left group cursor-pointer flex items-start justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <span className="font-mono text-[11px] text-accent">{item.id}</span>
                        <div className="font-serif text-xl font-semibold text-ink group-hover:text-accent transition-colors">
                          {item.label}
                        </div>
                        <p className="text-xs text-muted">{item.subtitle}</p>
                      </div>
                      <ArrowUpRight className="w-4 h-4 text-muted group-hover:text-accent transition-colors shrink-0 mt-1" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              </section>

              {/* 03 · Otras entradas */}
              {secondaryFeatured.length > 0 && (
                <section aria-labelledby="editions-heading">
                  <div className="border-b border-hairline pb-3 mb-2 flex items-baseline justify-between">
                    <h3 id="editions-heading" className="font-mono text-xs uppercase tracking-[0.16em] text-ink">
                      03 · En esta edición
                    </h3>
                    <button
                      type="button"
                      onClick={() => handleNavigate('radio')}
                      className="font-mono text-xs text-accent hover:underline cursor-pointer"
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
                        onOpenArticle={(t) => setSelectedTrack(t)}
                      />
                    ))}
                  </div>
                </section>
              )}
            </div>
          ) : view === 'resultados' ? (
            <section aria-labelledby="results-heading" className="max-w-7xl mx-auto px-4 sm:px-8 py-8 sm:py-10">
              <div className="border-b border-hairline pb-5 mb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div>
                  <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
                    02 · Explorar catálogo
                  </span>
                  <h2 id="results-heading" className="font-serif text-3xl sm:text-5xl font-semibold mt-1">
                    {searchData ? `«${searchData.query}»` : 'Resultados'}
                  </h2>
                </div>
                {searchData && (
                  <div className="font-mono text-[11px] text-muted uppercase">
                    {searchData.total} obras encontradas
                  </div>
                )}
              </div>

              {searchLoading ? (
                <TrackListSkeleton count={5} />
              ) : searchError ? (
                <div role="alert" className="p-5 rounded-2xl border border-accent bg-surface text-sm text-ink my-6 flex flex-wrap items-center justify-between gap-4">
                  <span>{searchError}</span>
                  <button
                    type="button"
                    onClick={() => void executeSearch(searchQuery || searchData?.query || '', false)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-ink text-paper text-xs font-medium hover:bg-accent transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Reintentar</span>
                  </button>
                </div>
              ) : !searchData || searchData.resultados.length === 0 ? (
                <div className="py-12 space-y-5">
                  <p className="font-serif text-2xl text-ink/85">Explora cualquier artista o canción.</p>
                  <p className="text-sm text-muted">
                    Escribe un título en el buscador superior o elige una de las selecciones rápidas:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {CURATED_QUERIES.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleQuickSearch(item.query)}
                        className="px-4 py-2 rounded-full border border-hairline bg-surface/60 text-xs font-medium text-ink hover:border-ink cursor-pointer"
                      >
                        {item.query}
                      </button>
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
                      onOpenArticle={(t) => setSelectedTrack(t)}
                    />
                  ))}
                </div>
              )}
            </section>
          ) : view === 'radio' ? (
            <RadioPage />
          ) : (
            <ArchivePage onOpenArticle={(t) => setSelectedTrack(t)} />
          )}
        </main>

        <EditorialPlayer
          onOpenActiveArticle={() => {
            if (activeMedia?.track) setSelectedTrack(activeMedia.track);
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
