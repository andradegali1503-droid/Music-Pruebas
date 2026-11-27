import React, { useEffect, useState } from 'react';
import { ArrowLeft, Bookmark, Calendar, ExternalLink, ListPlus } from 'lucide-react';
import { extractCoverTint } from '../design-tokens/coverColor';
import { getArtistEvents, getLyrics, getPlatformLinks } from '../services/api';
import { usePlayer } from '../state/PlayerContext';
import type { ConcertEvent, LyricsResponse, PlatformLinks, Track } from '../types';

interface TrackArticlePageProps {
  track: Track;
  onBack: () => void;
}

function cleanLrc(synced?: string | null): string | null {
  if (!synced) return null;
  return synced
    .split('\n')
    .map((line) => line.replace(/\[\d{2}:\d{2}(?:\.\d{2,3})?\]/g, '').trim())
    .filter(Boolean)
    .join('\n');
}

export const TrackArticlePage: React.FC<TrackArticlePageProps> = ({ track, onBack }) => {
  const { playTrack, addToQueue, toggleFavorite, isFavorite, activeMedia, isPlaying, isUnavailable } = usePlayer();
  const outOfService = !track.mejorFuente.audioUrl || isUnavailable(track.id);
  const [tint, setTint] = useState('rgba(192, 57, 32, 0.06)');
  const [queuedFeedback, setQueuedFeedback] = useState(false);

  useEffect(() => {
    let cancelled = false;
    extractCoverTint(track.caratula, track.titulo).then((t) => {
      if (!cancelled) setTint(t);
    });
    return () => {
      cancelled = true;
    };
  }, [track.caratula, track.titulo]);

  const [lyrics, setLyrics] = useState<LyricsResponse | null>(null);
  const [lyricsLoading, setLyricsLoading] = useState(true);
  const [lyricsError, setLyricsError] = useState<string | null>(null);

  const [links, setLinks] = useState<PlatformLinks | null>(null);
  const [events, setEvents] = useState<ConcertEvent[]>([]);
  const [eventsLoading, setEventsLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    setLyricsLoading(true);
    setLyricsError(null);

    getLyrics(track.titulo, track.artista, controller.signal)
      .then((res) => setLyrics(res))
      .catch((err) => {
        if (!controller.signal.aborted) {
          setLyricsError(err instanceof Error ? err.message : 'Letra no disponible');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLyricsLoading(false);
      });

    getPlatformLinks(track.id, track.mejorFuente.url, controller.signal)
      .then((res) => setLinks(res.links))
      .catch(() => {
        // Las notas al margen son opcionales si Songlink no indexa la pista
      });

    setEventsLoading(true);
    getArtistEvents(track.artista, controller.signal)
      .then((res) => setEvents(res.eventos))
      .catch(() => {
        if (!controller.signal.aborted) setEvents([]);
      })
      .finally(() => {
        if (!controller.signal.aborted) setEventsLoading(false);
      });

    return () => controller.abort();
  }, [track]);

  const saved = isFavorite(track.id);
  const isCurrent = activeMedia?.kind === 'track' && activeMedia.id === track.id;
  const displayLyrics = lyrics?.plainLyrics || cleanLrc(lyrics?.syncedLyrics);

  return (
    <section aria-labelledby="article-title" className="max-w-7xl mx-auto px-4 sm:px-8 py-6 sm:py-8">
      {/* Navegación de regreso */}
      <div className="mb-6 flex items-center justify-between border-b border-hairline pb-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.15em] text-muted hover:text-ink transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Volver al índice</span>
        </button>

        <span className="font-mono text-[11px] uppercase tracking-[0.15em] text-muted">
          ARTÍCULO · FICHA EDITORIAL
        </span>
      </div>

      {/* Cabecera de artículo con tinte suave de carátula */}
      <header
        style={{ backgroundImage: `linear-gradient(135deg, ${tint}, transparent 70%)` }}
        className="grid grid-cols-1 lg:grid-cols-12 gap-8 p-5 sm:p-8 rounded-2xl border border-hairline"
      >
        <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
              <span>{track.mejorFuente.proveedor}</span>
              <span>·</span>
              <span>{track.mejorFuente.tipoAudio === 'full' ? 'Audio completo' : track.mejorFuente.tipoAudio === 'preview' ? 'Preview 30 s' : 'Referencia externa'}</span>
              {track.anio && <span>· {track.anio}</span>}
            </div>

            <h2 id="article-title" className="font-serif text-4xl sm:text-6xl font-bold tracking-tight leading-[1.03] text-ink">
              {track.titulo}
            </h2>

            <p className="text-xl sm:text-2xl text-ink/85 font-light">
              {track.artista}
              {track.album ? <span className="text-muted"> — {track.album}</span> : null}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2 font-mono text-xs uppercase tracking-[0.14em]">
            {!outOfService ? (
              <button
                type="button"
                onClick={() => void playTrack(track)}
                className="px-5 py-2.5 bg-ink text-paper hover:bg-accent hover:text-white transition-colors cursor-pointer"
              >
                {isCurrent && isPlaying ? 'SONANDO AHORA' : 'REPRODUCIR PIEZA'}
              </button>
            ) : (
              <span className="px-5 py-2.5 border border-hairline bg-surface text-muted cursor-not-allowed">
                AUDIO FUERA DE SERVICIO
              </span>
            )}

            {!outOfService && (
              <button
                type="button"
                onClick={() => {
                  addToQueue(track);
                  setQueuedFeedback(true);
                  setTimeout(() => setQueuedFeedback(false), 1800);
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-hairline text-ink hover:border-ink transition-colors cursor-pointer"
              >
                <ListPlus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{queuedFeedback ? 'AÑADIDA A LA COLA' : 'A LA COLA'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => toggleFavorite(track)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 border transition-colors cursor-pointer ${
                saved
                  ? 'border-accent text-accent bg-surface'
                  : 'border-ink text-ink hover:bg-surface'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{saved ? 'EN MI ARCHIVO' : 'GUARDAR EN ARCHIVO'}</span>
            </button>
          </div>

          {/* Créditos y fuentes */}
          <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-hairline font-mono text-[11px]">
            <div>
              <dt className="text-muted uppercase">ISRC</dt>
              <dd className="text-ink mt-0.5">{track.isrc || 'No asignado'}</dd>
            </div>
            <div>
              <dt className="text-muted uppercase">Audio</dt>
              <dd className="text-ink mt-0.5">
                {outOfService
                  ? 'Fuera de servicio'
                  : track.mejorFuente.tipoAudio === 'full'
                    ? 'Obra completa'
                    : 'Muestra 30 s'}
              </dd>
            </div>
            <div>
              <dt className="text-muted uppercase">Fuentes</dt>
              <dd className="text-ink mt-0.5">{track.fuentes.map((f) => f.proveedor).join(', ')}</dd>
            </div>
            <div>
              <dt className="text-muted uppercase">Licencia</dt>
              <dd className="text-ink mt-0.5">{track.mejorFuente.licencia || 'Estándar'}</dd>
            </div>
          </dl>
        </div>

        {/* Carátula grande recortada con pie de foto */}
        <figure className="lg:col-span-5">
          {track.caratula ? (
            <div className="border border-hairline overflow-hidden bg-surface aspect-[4/3]">
              <img
                src={track.caratula}
                alt={`Carátula oficial de ${track.titulo}`}
                className="w-full h-full object-cover"
              />
            </div>
          ) : (
            <div className="border border-hairline bg-surface aspect-[4/3] flex items-center justify-center font-mono text-xs uppercase tracking-widest text-muted">
              SIN ARCHIVO GRÁFICO
            </div>
          )}
          <figcaption className="mt-2 font-mono text-[11px] text-muted flex justify-between">
            <span>FIG. 01 — {track.album || track.titulo}</span>
            <span>FUENTE: {track.mejorFuente.proveedor.toUpperCase()}</span>
          </figcaption>
        </figure>
      </header>

      {/* Cuerpo del artículo: Letra a doble columna + Notas al margen */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pt-10">
        {/* Columna principal: Letra */}
        <div className="lg:col-span-8">
          <div className="flex items-baseline justify-between border-b border-hairline pb-3 mb-6">
            <h3 className="font-mono text-xs uppercase tracking-[0.18em] text-ink">
              01 · Letra &amp; Transcripción
            </h3>
            {lyrics && (
              <span className="font-mono text-[11px] text-muted uppercase">
                Fuente: {lyrics.fuente}
              </span>
            )}
          </div>

          {lyricsLoading ? (
            <p className="font-mono text-xs text-muted py-6">Consultando archivo de letras…</p>
          ) : lyricsError ? (
            <p className="text-sm text-muted italic py-4">
              {lyricsError}. No se dispone de transcripción verificada para esta obra.
            </p>
          ) : lyrics?.instrumental ? (
            <p className="font-serif italic text-lg text-muted py-4">
              Pieza catalogada como instrumental.
            </p>
          ) : lyrics && !lyrics.completaPermitida ? (
            <div className="p-5 border border-hairline bg-surface space-y-2">
              <p className="text-sm text-ink">
                Por restricciones de licencia del proveedor ({lyrics.fuente}), la letra completa no se reproduce en este archivo.
              </p>
              {lyrics.urlFuente && (
                <a
                  href={lyrics.urlFuente}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-accent hover:underline"
                >
                  <span>Leer en {lyrics.fuente}</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              )}
            </div>
          ) : displayLyrics ? (
            <div className="md:columns-2 md:gap-10 text-sm sm:text-base leading-relaxed whitespace-pre-line text-ink/90">
              {displayLyrics}
            </div>
          ) : (
            <p className="text-sm text-muted italic">Sin texto disponible.</p>
          )}
        </div>

        {/* Notas al margen: Otras plataformas + Agenda de conciertos */}
        <aside className="lg:col-span-4 space-y-8 border-t lg:border-t-0 lg:border-l border-hairline pt-8 lg:pt-0 lg:pl-8">
          {/* Notas al margen: Plataformas */}
          <div>
            <h3 className="font-mono text-xs uppercase tracking-[0.18em] text-ink border-b border-hairline pb-2 mb-4">
              02 · Notas al margen (Enlaces)
            </h3>
            <ul className="space-y-2 font-mono text-xs">
              {track.fuentes.map((f) => (
                <li key={`${f.proveedor}-${f.idExterno}`}>
                  <a
                    href={f.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between py-1.5 border-b border-hairline/60 hover:text-accent transition-colors"
                  >
                    <span className="uppercase">{f.proveedor}</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </li>
              ))}
              {links &&
                Object.entries(links.enlaces)
                  .slice(0, 6)
                  .map(([platform, info]) => (
                    <li key={platform}>
                      <a
                        href={info.url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-between py-1.5 border-b border-hairline/60 hover:text-accent transition-colors"
                      >
                        <span className="uppercase">{platform}</span>
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    </li>
                  ))}
            </ul>
          </div>

          {/* Agenda de conciertos */}
          <div>
            <h3 className="font-mono text-xs uppercase tracking-[0.18em] text-ink border-b border-hairline pb-2 mb-4 flex items-center gap-2">
              <Calendar className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
              <span>03 · Agenda de directos</span>
            </h3>
            {eventsLoading ? (
              <p className="font-mono text-xs text-muted">Consultando agenda…</p>
            ) : events.length === 0 ? (
              <p className="text-xs text-muted italic">
                Sin fechas próximas registradas para {track.artista}.
              </p>
            ) : (
              <ul className="space-y-3">
                {events.slice(0, 5).map((ev) => (
                  <li key={ev.id} className="pb-3 border-b border-hairline/60 text-xs space-y-1">
                    <div className="font-mono text-[10px] uppercase text-accent">
                      {ev.fecha} · {ev.fuente}
                    </div>
                    <div className="font-medium text-ink">{ev.recinto}</div>
                    <div className="text-muted">
                      {ev.ciudad}, {ev.pais}
                    </div>
                    {ev.url && (
                      <a
                        href={ev.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-mono text-[10px] uppercase text-ink hover:text-accent"
                      >
                        <span>Ficha</span>
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
};
