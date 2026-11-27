import React from 'react';
import { Bookmark, ExternalLink } from 'lucide-react';
import { usePlayer } from '../state/PlayerContext';
import type { Track } from '../types';

interface TrackEntryProps {
  index: number;
  track: Track;
  onPlay: (track: Track) => void;
  onOpenArticle: (track: Track) => void;
}

function formatDuration(sec?: number): string {
  if (!sec) return '—';
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const TrackEntry: React.FC<TrackEntryProps> = ({ index, track, onPlay, onOpenArticle }) => {
  const { activeMedia, isPlaying, toggleFavorite, isFavorite } = usePlayer();
  const isCurrent = activeMedia?.kind === 'track' && activeMedia.id === track.id;
  const saved = isFavorite(track.id);

  const audioBadge =
    track.mejorFuente.tipoAudio === 'full'
      ? 'AUDIO COMPLETO'
      : track.mejorFuente.tipoAudio === 'preview'
        ? 'PREVIEW 30S'
        : 'ENLACE EXTERNO';

  return (
    <article className="py-6 border-b border-hairline grid grid-cols-1 md:grid-cols-12 gap-5 items-start group">
      {/* Columna índice + carátula recortada */}
      <div className="md:col-span-3 flex items-start gap-4">
        <span className="font-mono text-xs text-muted pt-1 w-6 shrink-0">
          {String(index + 1).padStart(2, '0')}
        </span>
        {track.caratula ? (
          <button
            type="button"
            onClick={() => onOpenArticle(track)}
            className="block overflow-hidden border border-hairline w-24 h-24 sm:w-28 sm:h-28 shrink-0 cursor-pointer"
          >
            <img
              src={track.caratula}
              alt={`Portada de ${track.titulo} — ${track.artista}`}
              loading="lazy"
              className="w-full h-full object-cover grayscale-[15%] group-hover:grayscale-0 group-hover:scale-[1.03] transition-all duration-300"
            />
          </button>
        ) : (
          <div className="w-24 h-24 sm:w-28 sm:h-28 border border-hairline bg-surface flex items-center justify-center font-mono text-[10px] uppercase tracking-widest text-muted shrink-0">
            SIN CARÁTULA
          </div>
        )}
      </div>

      {/* Columna titular editorial */}
      <div className="md:col-span-6 space-y-2">
        <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-[0.15em] text-muted">
          <span className="px-1.5 py-0.5 border border-hairline bg-surface text-ink">
            {track.mejorFuente.proveedor} · {audioBadge}
          </span>
          {track.fuentes.length > 1 && (
            <span>+{track.fuentes.length - 1} fuentes fusionadas</span>
          )}
          {track.anio && <span>· {track.anio}</span>}
        </div>

        <h3 className="font-serif text-2xl sm:text-3xl font-semibold leading-tight text-ink">
          <button
            type="button"
            onClick={() => onOpenArticle(track)}
            className="text-left hover:text-accent transition-colors cursor-pointer"
          >
            {track.titulo}
          </button>
        </h3>

        <p className="text-sm sm:text-base text-ink/90">
          {track.artista}
          {track.album ? <span className="text-muted"> — {track.album}</span> : null}
        </p>

        {track.generos.length > 0 && (
          <p className="font-mono text-[11px] text-muted">
            Etiquetas: {track.generos.slice(0, 3).join(' · ')}
          </p>
        )}
      </div>

      {/* Columna metadatos + acciones tipográficas */}
      <div className="md:col-span-3 flex flex-col md:items-end justify-between gap-3">
        <div className="font-mono text-[11px] text-muted md:text-right space-y-0.5">
          <div>DURACIÓN: {formatDuration(track.duracionSeg)}</div>
          <div>ÍNDICE: {track.puntuacion.toFixed(1)} PTS</div>
          {track.isrc && <div>ISRC: {track.isrc}</div>}
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-[0.12em]">
          {track.mejorFuente.audioUrl ? (
            <button
              type="button"
              onClick={() => onPlay(track)}
              className={`px-3 py-1.5 border transition-colors cursor-pointer ${
                isCurrent && isPlaying
                  ? 'border-accent bg-accent text-white'
                  : 'border-ink text-ink hover:bg-ink hover:text-paper'
              }`}
            >
              {isCurrent && isPlaying ? 'SONANDO' : 'ESCUCHAR'}
            </button>
          ) : (
            <a
              href={track.mejorFuente.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 px-3 py-1.5 border border-hairline text-ink hover:border-ink transition-colors"
            >
              <span>FUENTE</span>
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>
          )}

          <button
            type="button"
            onClick={() => onOpenArticle(track)}
            className="px-2.5 py-1.5 border border-hairline text-muted hover:text-ink hover:border-ink transition-colors cursor-pointer"
          >
            ARTÍCULO
          </button>

          <button
            type="button"
            onClick={() => toggleFavorite(track)}
            aria-label={saved ? `Quitar ${track.titulo} de Mi archivo` : `Guardar ${track.titulo} en Mi archivo`}
            aria-pressed={saved}
            className={`p-1.5 border transition-colors cursor-pointer ${
              saved
                ? 'border-accent text-accent bg-surface'
                : 'border-hairline text-muted hover:text-ink hover:border-ink'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </article>
  );
};
