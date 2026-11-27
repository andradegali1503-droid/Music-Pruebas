import React, { useEffect, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { EditorialHeader, type ActiveView } from './components/EditorialHeader';
import { EditorialPlayer } from './components/EditorialPlayer';
import { TrackEntry } from './components/TrackEntry';
import { ArchivePage } from './pages/ArchivePage';
import { RadioPage } from './pages/RadioPage';
import { TrackArticlePage } from './pages/TrackArticlePage';
import { searchTracks } from './services/api';
import { usePlayer } from './state/PlayerContext';
import type { SearchResponse, Track } from './types';

const CURATED_QUERIES = [
  { id: '01', label: 'Electrónica de archivo', query: 'Daft Punk Instant Crush' },
  { id: '02', label: 'Jazz contemporáneo', query: 'Kamasi Washington' },
  { id: '03', label: 'Rock alternativo', query: 'Radiohead Reckoner' },
  { id: '04', label: 'Canción de autor', query: 'Natalia Lafourcade' },
];

export const App: React.FC = () => {
  const { playTrack, favorites, activeMedia } = usePlayer();

  const [view, setView] = useState<ActiveView>('portada');
  const [selectedTrack, setSelectedTrack] = useState<Track | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchData, setSearchData] = useState<SearchResponse | null>(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  // Pieza destacada inicial en Portada
  const [featured, setFeatured] = useState<Track[]>([]);
  const [featuredLoading, setFeaturedLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    setFeaturedLoading(true);
    searchTracks('Daft Punk Instant Crush', 5, controller.signal)
      .then((res) => setFeatured(res.resultados))
      .catch(() => {
        // Silencioso en portada si el backend aún no arrancó
      })
      .finally(() => {
        if (!controller.signal.aborted) setFeaturedLoading(false);
      });
    return () => controller.abort();
  }, []);

  const executeSearch = async (query: string) => {
    const trimmed = query.trim();
    if (!trimmed) return;
    setSelectedTrack(null);
    setView('resultados');
    setSearchLoading(true);
    setSearchError(null);
    try {
      const res = await searchTracks(trimmed, 15);
      setSearchData(res);
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : 'No se pudo completar la búsqueda');
    } finally {
      setSearchLoading(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void executeSearch(searchQuery);
  };

  const handleCuratedClick = (q: string) => {
    setSearchQuery(q);
    void executeSearch(q);
  };

  const handleNavigate = (next: ActiveView) => {
    setSelectedTrack(null);
    setView(next);
  };

  const leadTrack = featured[0];
  const secondaryFeatured = featured.slice(1, 5);

  return (
    <div className="min-h-screen flex flex-col bg-paper text-ink">
      <EditorialHeader
        activeView={view}
        onNavigate={handleNavigate}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchSubmit={handleSearchSubmit}
        resultsCount={searchData?.resultados.length ?? 0}
        favoritesCount={favorites.length}
      />

      <main role="main" className="flex-1">
        {selectedTrack ? (
          <TrackArticlePage track={selectedTrack} onBack={() => setSelectedTrack(null)} />
        ) : view === 'portada' ? (
          <div className="max-w-7xl mx-auto px-4 sm:px-8 py-10 pb-32 space-y-16">
            {/* 01 · Portada con pieza destacada asimétrica */}
            <section aria-labelledby="cover-heading" className="grid grid-cols-1 lg:grid-cols-12 gap-10 border-b border-hairline pb-12">
              <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
                <div className="space-y-4">
                  <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-accent">
                    01 · PIEZA DE PORTADA
                  </span>
                  <h2 id="cover-heading" className="font-serif text-4xl sm:text-6xl font-bold tracking-tight leading-[1.02]">
                    {leadTrack ? leadTrack.titulo : 'Un índice vivo de música sin duplicados.'}
                  </h2>
                  <p className="text-base sm:text-lg text-muted max-w-2xl leading-relaxed">
                    {leadTrack
                      ? `${leadTrack.artista}${leadTrack.album ? ` — ${leadTrack.album}` : ''}. Consolidado automáticamente desde ${leadTrack.fuentes.map((f) => f.proveedor).join(', ')} con puntuación editorial ${leadTrack.puntuacion.toFixed(1)}.`
                      : 'Consulta múltiples archivos abiertos de audio, letras sincronizadas, radio en directo y agenda de conciertos desde una sola edición.'}
                  </p>
                </div>

                {leadTrack ? (
                  <div className="flex flex-wrap items-center gap-3 font-mono text-xs uppercase tracking-[0.14em]">
                    {leadTrack.mejorFuente.audioUrl && (
                      <button
                        type="button"
                        onClick={() => void playTrack(leadTrack, featured)}
                        className="px-5 py-2.5 bg-ink text-paper hover:bg-accent hover:text-white transition-colors cursor-pointer"
                      >
                        ESCUCHAR PORTADA
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setSelectedTrack(leadTrack)}
                      className="px-5 py-2.5 border border-ink text-ink hover:bg-surface transition-colors cursor-pointer"
                    >
                      LEER ARTÍCULO COMPLETO
                    </button>
                  </div>
                ) : featuredLoading ? (
                  <p className="font-mono text-xs text-muted">Componiendo portada…</p>
                ) : null}
              </div>

              {/* Carátula recortada */}
              <div className="lg:col-span-5">
                {leadTrack?.caratula ? (
                  <figure>
                    <button
                      type="button"
                      onClick={() => setSelectedTrack(leadTrack)}
                      className="block w-full border border-hairline overflow-hidden aspect-[4/3] cursor-pointer group"
                    >
                      <img
                        src={leadTrack.caratula}
                        alt={`Portada destacada: ${leadTrack.titulo}`}
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                      />
                    </button>
                    <figcaption className="mt-2 font-mono text-[10px] uppercase tracking-[0.14em] text-muted flex justify-between">
                      <span>EDICIÓN ACTUAL · {leadTrack.mejorFuente.proveedor}</span>
                      <span>{leadTrack.isrc || 'ARCHIVO ABIERTO'}</span>
                    </figcaption>
                  </figure>
                ) : (
                  <div className="border border-hairline bg-surface aspect-[4/3] p-6 flex flex-col justify-between">
                    <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
                      MANIFIESTO EDITORIAL
                    </span>
                    <p className="font-serif text-2xl leading-snug text-ink">
                      Sin algoritmos opacos, sin duplicados, sin ruido visual. Solo la mejor fuente verificada para cada obra.
                    </p>
                  </div>
                )}
              </div>
            </section>

            {/* 02 · Secciones temáticas + Índice rápido */}
            <section aria-labelledby="sections-heading" className="grid grid-cols-1 lg:grid-cols-12 gap-10">
              <div className="lg:col-span-4 space-y-4">
                <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-accent">
                  02 · ÍNDICE TEMÁTICO
                </span>
                <h3 id="sections-heading" className="font-serif text-3xl font-bold">
                  Lecturas y escuchas sugeridas
                </h3>
                <p className="text-sm text-muted leading-relaxed">
                  Explora búsquedas curadas para comprobar la fusión de fuentes, letras a doble columna y carátulas en alta resolución.
                </p>
              </div>

              <div className="lg:col-span-8 divide-y divide-hairline border-t border-b border-hairline">
                {CURATED_QUERIES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleCuratedClick(item.query)}
                    className="w-full py-4 flex items-center justify-between text-left group cursor-pointer"
                  >
                    <div className="flex items-baseline gap-4">
                      <span className="font-mono text-xs text-muted">{item.id}</span>
                      <div>
                        <span className="font-serif text-xl sm:text-2xl font-medium group-hover:text-accent transition-colors">
                          {item.label}
                        </span>
                        <span className="block font-mono text-[11px] text-muted uppercase mt-0.5">
                          Consulta: {item.query}
                        </span>
                      </div>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-muted group-hover:text-accent transition-colors shrink-0" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </section>

            {/* 03 · Entradas recientes de la edición */}
            {secondaryFeatured.length > 0 && (
              <section aria-labelledby="editions-heading">
                <div className="border-b border-hairline pb-3 mb-2 flex items-baseline justify-between">
                  <h3 id="editions-heading" className="font-mono text-xs uppercase tracking-[0.18em] text-ink">
                    03 · Otras entradas de esta edición
                  </h3>
                  <button
                    type="button"
                    onClick={() => setView('radio')}
                    className="font-mono text-[11px] uppercase tracking-[0.14em] text-accent hover:underline cursor-pointer"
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
          <section aria-labelledby="results-heading" className="max-w-7xl mx-auto px-4 sm:px-8 py-10 pb-32">
            <div className="border-b border-hairline pb-6 mb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-accent">
                  02 · RESULTADOS UNIFICADOS
                </span>
                <h2 id="results-heading" className="font-serif text-3xl sm:text-5xl font-bold mt-1">
                  {searchData ? `«${searchData.query}»` : 'Búsqueda editorial'}
                </h2>
              </div>
              {searchData && (
                <div className="font-mono text-[11px] text-muted uppercase space-y-0.5 sm:text-right">
                  <div>{searchData.total} entradas deduplicadas</div>
                  <div>Fuentes: {searchData.fuentesConsultadas.join(' · ')}</div>
                </div>
              )}
            </div>

            {searchLoading ? (
              <p className="font-mono text-xs text-muted py-12">
                Consultando proveedores en paralelo, normalizando y eliminando duplicados…
              </p>
            ) : searchError ? (
              <div role="alert" className="p-6 border border-accent bg-surface text-sm text-ink my-6">
                {searchError}
              </div>
            ) : !searchData || searchData.resultados.length === 0 ? (
              <div className="py-16 border-b border-hairline">
                <p className="font-serif text-2xl text-ink/80">Sin coincidencias en el índice.</p>
                <p className="text-sm text-muted mt-2">
                  Prueba con otro título, artista o código ISRC en el buscador del encabezado.
                </p>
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
    </div>
  );
};
export default App;
