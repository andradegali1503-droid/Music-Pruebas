import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Calendar,
  ExternalLink,
  FolderPlus,
  ListPlus,
  Pause,
  Play,
  Share2,
} from 'lucide-react';
import { Badge, Button, Eyebrow, SurfaceCard } from '../components/ui/Primitives';
import { extractCoverTint } from '../design-tokens/coverColor';
import { getArtistEvents, getLyrics, getPlatformLinks } from '../services/api';
import { usePlayer } from '../state/PlayerContext';
import type { ConcertEvent, LyricsResponse, PlatformLinks, Track } from '../types';

interface TrackArticlePageProps {
  track: Track;
  onBack: () => void;
}

interface LrcLine {
  timeSec: number;
  text: string;
}

function parseLrc(synced?: string | null): LrcLine[] {
  if (!synced) return [];
  const lines: LrcLine[] = [];
  for (const raw of synced.split('\n')) {
    const match = raw.match(/^\[(\d{2}):(\d{2})(?:\.(\d{2,3}))?\](.*)$/);
    if (!match) continue;
    const min = Number.parseInt(match[1], 10);
    const sec = Number.parseInt(match[2], 10);
    const frac = match[3] ? Number.parseInt(match[3].padEnd(3, '0'), 10) / 1000 : 0;
    const text = match[4].trim();
    if (text) {
      lines.push({ timeSec: min * 60 + sec + frac, text });
    }
  }
  return lines;
}

export const TrackArticlePage: React.FC<TrackArticlePageProps> = ({ track, onBack }) => {
  const {
    playTrack,
    togglePlayPause,
    seek,
    currentTime,
    addToQueue,
    toggleFavorite,
    isFavorite,
    playlists,
    addTrackToPlaylist,
    notify,
    activeMedia,
    isPlaying,
    isUnavailable,
    genreTheme,
  } = usePlayer();

  const outOfService = !track.mejorFuente.audioUrl || isUnavailable(track.id);
  const [tint, setTint] = useState('rgba(201, 51, 20, 0.08)');
  const [playlistMenuOpen, setPlaylistMenuOpen] = useState(false);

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
      .catch(() => {});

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
  const syncedLines = useMemo(() => parseLrc(lyrics?.syncedLyrics), [lyrics?.syncedLyrics]);

  const activeLineIdx = useMemo(() => {
    if (!isCurrent || syncedLines.length === 0) return -1;
    let idx = -1;
    for (let i = 0; i < syncedLines.length; i++) {
      if (currentTime >= syncedLines[i].timeSec) idx = i;
      else break;
    }
    return idx;
  }, [isCurrent, currentTime, syncedLines]);

  const handleShareTrack = async () => {
    const shareUrl = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${track.titulo} — ${track.artista}`,
          url: shareUrl,
        });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      notify('Enlace de la ficha copiado al portapapeles', 'studio');
    } catch {
      notify('Enlace listo en la barra de direcciones');
    }
  };

  return (
    <section
      aria-labelledby="article-title"
      className="max-w-7xl mx-auto px-4 sm:px-8 py-6 sm:py-8"
    >
      <div className="mb-6 flex items-center justify-between border-b border-hairline pb-4">
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Volver</span>
        </Button>

        <div className="flex items-center gap-2">
          <Eyebrow tone="muted">Ficha de obra · {genreTheme.label}</Eyebrow>
          <Button variant="icon" onClick={() => void handleShareTrack()} aria-label="Compartir obra">
            <Share2 className="w-4 h-4" aria-hidden="true" />
          </Button>
        </div>
      </div>

      {/* Cabecera de artículo con tinte suave de carátula y género */}
      <SurfaceCard
        style={{
          backgroundImage: `linear-gradient(135deg, ${genreTheme.surfaceTint}, ${tint}, transparent 75%)`,
          borderColor: genreTheme.cardBorder,
        }}
        className="grid grid-cols-1 lg:grid-cols-12 gap-8 p-5 sm:p-8 genre-smooth-bg"
      >
        <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                tone={
                  outOfService
                    ? 'muted'
                    : track.mejorFuente.tipoAudio === 'full'
                      ? 'studio'
                      : 'accent'
                }
              >
                {track.mejorFuente.proveedor} ·{' '}
                {outOfService
                  ? 'Fuera de servicio'
                  : track.mejorFuente.tipoAudio === 'full'
                    ? 'Obra completa'
                    : 'Muestra 30 s'}
              </Badge>
              {track.anio && <span className="text-xs text-muted">· {track.anio}</span>}
            </div>

            <h2
              id="article-title"
              className="font-display text-h2 sm:text-display font-bold text-ink"
            >
              {track.titulo}
            </h2>

            <p className="text-lg sm:text-2xl text-ink/85">
              {track.artista}
              {track.album ? <span className="text-muted"> — {track.album}</span> : null}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-2 relative">
            {!outOfService ? (
              <Button
                variant="primary"
                size="lg"
                active={isCurrent && isPlaying}
                onClick={() => (isCurrent ? void togglePlayPause() : void playTrack(track))}
              >
                {isCurrent && isPlaying ? (
                  <Pause className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Play className="w-4 h-4" aria-hidden="true" />
                )}
                <span>{isCurrent && isPlaying ? 'Sonando ahora' : 'Escuchar obra'}</span>
              </Button>
            ) : (
              <Button variant="secondary" size="lg" disabled>
                Audio fuera de servicio
              </Button>
            )}

            {!outOfService && (
              <Button variant="secondary" size="lg" onClick={() => addToQueue(track)}>
                <ListPlus className="w-4 h-4" aria-hidden="true" />
                <span>A la cola</span>
              </Button>
            )}

            <div className="relative">
              <Button
                variant="secondary"
                size="lg"
                onClick={() => setPlaylistMenuOpen((v) => !v)}
              >
                <FolderPlus className="w-4 h-4" aria-hidden="true" />
                <span>A Playlist</span>
              </Button>

              {playlistMenuOpen && (
                <div className="absolute left-0 top-14 w-56 rounded-2xl bg-elevated border border-hairline p-2.5 shadow-player z-30 space-y-1">
                  <div className="px-2 py-1 text-[10px] font-mono uppercase text-muted">
                    Elegir Playlist:
                  </div>
                  {playlists.map((pl) => (
                    <button
                      key={pl.id}
                      type="button"
                      onClick={() => {
                        addTrackToPlaylist(pl.id, track);
                        setPlaylistMenuOpen(false);
                      }}
                      className="w-full text-left px-3 py-1.5 rounded-xl text-xs text-ink hover:bg-surface truncate cursor-pointer"
                    >
                      {pl.name} ({pl.tracks.length})
                    </button>
                  ))}
                </div>
              )}
            </div>

            <Button
              variant="secondary"
              size="lg"
              active={saved}
              onClick={() => toggleFavorite(track)}
            >
              <Bookmark className="w-4 h-4" aria-hidden="true" />
              <span>{saved ? 'En Favoritos' : 'Guardar'}</span>
            </Button>
          </div>

          {/* Créditos y fuentes */}
          <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-hairline text-xs">
            <div>
              <dt className="text-muted font-medium">ISRC</dt>
              <dd className="text-ink font-mono mt-0.5">{track.isrc || 'No asignado'}</dd>
            </div>
            <div>
              <dt className="text-muted font-medium">Audio</dt>
              <dd className="text-ink mt-0.5">
                {outOfService
                  ? 'Fuera de servicio'
                  : track.mejorFuente.tipoAudio === 'full'
                    ? 'Obra completa'
                    : 'Muestra 30 s'}
              </dd>
            </div>
            <div>
              <dt className="text-muted font-medium">Fuentes</dt>
              <dd className="text-ink mt-0.5">{track.fuentes.map((f) => f.proveedor).join(', ')}</dd>
            </div>
            <div>
              <dt className="text-muted font-medium">Licencia</dt>
              <dd className="text-ink mt-0.5">{track.mejorFuente.licencia || 'Estándar'}</dd>
            </div>
          </dl>
        </div>

        {/* Carátula grande */}
        <figure className="lg:col-span-5">
          {track.caratula ? (
            <div className="border border-hairline rounded-media overflow-hidden bg-surface aspect-[4/3] shadow-sm">
              <img
                src={track.caratula}
                alt={`Carátula oficial de ${track.titulo}`}
                className="w-full h-full object-cover"
              />
            </div>
          ) : (
            <div className="border border-hairline rounded-media bg-surface aspect-[4/3] flex items-center justify-center text-xs text-muted">
              Sin carátula disponible
            </div>
          )}
          <figcaption className="mt-2 text-xs text-muted flex justify-between">
            <span>{track.album || track.titulo}</span>
            <span>Fuente: {track.mejorFuente.proveedor}</span>
          </figcaption>
        </figure>
      </SurfaceCard>

      {/* Cuerpo del artículo: Letra sincronizada / doble columna + Notas al margen */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pt-10">
        <div className="lg:col-span-8">
          <div className="flex items-baseline justify-between border-b border-hairline pb-3 mb-6">
            <Eyebrow tone="muted">Letra y transcripción</Eyebrow>
            {lyrics && (
              <span className="text-xs text-muted">
                Fuente: {lyrics.fuente} {syncedLines.length > 0 ? '· Sincronizada' : ''}
              </span>
            )}
          </div>

          {lyricsLoading ? (
            <p className="text-xs text-muted py-6">Consultando archivo de letras…</p>
          ) : lyricsError ? (
            <p className="text-sm text-muted italic py-4">
              {lyricsError}. No se dispone de transcripción verificada para esta obra.
            </p>
          ) : lyrics?.instrumental ? (
            <p className="font-sans italic text-lg text-muted py-4">
              Pieza catalogada como instrumental.
            </p>
          ) : lyrics && !lyrics.completaPermitida ? (
            <SurfaceCard className="p-5 rounded-media space-y-2">
              <p className="text-sm text-ink">
                Por restricciones de licencia del proveedor ({lyrics.fuente}), la letra completa no
                se reproduce aquí.
              </p>
              {lyrics.urlFuente && (
                <a
                  href={lyrics.urlFuente}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline"
                >
                  <span>Leer en {lyrics.fuente}</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              )}
            </SurfaceCard>
          ) : syncedLines.length > 0 ? (
            <div className="space-y-1.5 max-w-2xl">
              {syncedLines.map((line, i) => {
                const isActive = i === activeLineIdx;
                if (outOfService) {
                  return (
                    <p
                      key={`${line.timeSec}-${i}`}
                      className="px-3 py-1.5 text-ink/85 text-sm sm:text-base"
                    >
                      {line.text}
                    </p>
                  );
                }
                return (
                  <button
                    key={`${line.timeSec}-${i}`}
                    type="button"
                    onClick={() => {
                      if (isCurrent) {
                        seek(line.timeSec);
                      } else {
                        void playTrack(track).then(() => seek(line.timeSec));
                      }
                    }}
                    className={`block w-full text-left px-3 py-1.5 rounded-media transition-colors cursor-pointer hover:bg-surface/70 ${
                      isActive
                        ? 'bg-accent/15 text-accent font-semibold text-base sm:text-lg'
                        : 'text-ink/85 text-sm sm:text-base'
                    }`}
                  >
                    {line.text}
                  </button>
                );
              })}
            </div>
          ) : lyrics?.plainLyrics ? (
            <div className="md:columns-2 md:gap-10 text-sm sm:text-base leading-relaxed whitespace-pre-line text-ink/90">
              {lyrics.plainLyrics}
            </div>
          ) : (
            <p className="text-sm text-muted italic">Sin texto disponible.</p>
          )}
        </div>

        <aside className="lg:col-span-4 space-y-8 border-t lg:border-t-0 lg:border-l border-hairline pt-8 lg:pt-0 lg:pl-8">
          <div>
            <Eyebrow tone="muted" className="mb-4">
              Notas al margen (Enlaces)
            </Eyebrow>
            <ul className="space-y-2 text-xs font-medium mt-3">
              {track.fuentes.map((f) => (
                <li key={`${f.proveedor}-${f.idExterno}`}>
                  <a
                    href={f.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between py-2 border-b border-hairline/60 hover:text-accent transition-colors"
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
                        className="flex items-center justify-between py-2 border-b border-hairline/60 hover:text-accent transition-colors"
                      >
                        <span className="uppercase">{platform}</span>
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    </li>
                  ))}
            </ul>
          </div>

          <div>
            <div className="border-b border-hairline pb-2 mb-4 flex items-center gap-2">
              <Calendar className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
              <Eyebrow tone="muted">Agenda de directos</Eyebrow>
            </div>
            {eventsLoading ? (
              <p className="text-xs text-muted">Consultando agenda…</p>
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
                    <div className="font-semibold text-ink">{ev.recinto}</div>
                    <div className="text-muted">
                      {ev.ciudad}
                      {ev.pais ? `, ${ev.pais}` : ''}
                    </div>
                    {ev.url && (
                      <a
                        href={ev.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-ink hover:text-accent"
                      >
                        <span>Ver ficha</span>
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
