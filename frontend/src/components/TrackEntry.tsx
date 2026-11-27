import React from 'react';
import { Bookmark, BookOpen, Pause, Play } from 'lucide-react';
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
  const { activeMedia, isPlaying, toggleFavorite, isFavorite, isUnavailable } = usePlayer();
  const isCurrent = activeMedia?.kind === 'track' && activeMedia.id === track.id;
  const saved = isFavorite(track.id);
  const outOfService = !track.mejorFuente.audioUrl || isUnavailable(track.id);

  const audioBadge = outOfService
    ? 'Fuera de servicio'
    : track.mejorFuente.tipoAudio === 'full'
      ? 'Obra completa'
      : 'Muestra 30 s';

  return (
    <article className="py-5 border-b border-hairline flex flex-col md:grid md:grid-cols-12 gap-4 md:gap-6 items-start group">
      {/* Carátula + índice */}
      <div className="w-full md:col-span-3 flex items-center gap-3.5">
        <span className="font-mono text-xs text-muted w-6 shrink-0">
          {String(index + 1).padStart(2, '0')}
        </span>
        {track.caratula ? (
          <button
            type="button"
            onClick={() => onOpenArticle(track)}
            className="block overflow-hidden rounded-xl border border-hairline w-20 h-20 sm:w-24 sm:h-24 shrink-0 cursor-pointer bg-surface"
          >
            <img
              src={track.caratula}
              alt={`Portada de ${track.titulo} — ${track.artista}`}
              loading="lazy"
              className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300"
            />
          </button>
        ) : (
          <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl border border-hairline bg-surface flex items-center justify-center font-mono text-[10px] uppercase text-muted shrink-0">
            Sin portada
          </div>
        )}

        {/* Título en móvil junto a la carátula */}
        <div className="md:hidden min-w-0 flex-1">
          <span className="inline-block font-mono text-[10px] uppercase tracking-wider text-accent mb-0.5">
            {track.mejorFuente.proveedor} · {audioBadge}
          </span>
          <h3 className="font-serif text-xl font-semibold leading-snug text-ink truncate">
            <button
              type="button"
              onClick={() => onOpenArticle(track)}
              className="text-left hover:text-accent transition-colors cursor-pointer"
            >
              {track.titulo}
            </button>
          </h3>
          <p className="text-sm text-muted truncate">{track.artista}</p>
        </div>
      </div>

      {/* Columna titular editorial en escritorio */}
      <div className="hidden md:block md:col-span-6 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-muted">
          <span className="px-2.5 py-0.5 rounded-full bg-surface border border-hairline text-ink">
            {track.mejorFuente.proveedor.toUpperCase()} · {audioBadge}
          </span>
          {track.anio && <span>· {track.anio}</span>}
          <span>· {formatDuration(track.duracionSeg)}</span>
        </div>

        <h3 className="font-serif text-2xl lg:text-[28px] font-semibold leading-tight text-ink">
          <button
            type="button"
            onClick={() => onOpenArticle(track)}
            className="text-left hover:text-accent transition-colors cursor-pointer"
          >
            {track.titulo}
          </button>
        </h3>

        <p className="text-sm sm:text-base text-ink/85">
          {track.artista}
          {track.album ? <span className="text-muted"> — {track.album}</span> : null}
        </p>
      </div>

      {/* Acciones táctiles */}
      <div className="w-full md:col-span-3 flex items-center md:justify-end gap-2.5">
        {!outOfService ? (
          <button
            type="button"
            onClick={() => onPlay(track)}
            className={`flex-1 md:flex-none inline-flex items-center justify-center gap-2 min-h-[42px] px-4 rounded-full text-xs font-medium transition-colors cursor-pointer ${
              isCurrent && isPlaying
                ? 'bg-accent text-white'
                : 'bg-ink text-paper hover:bg-accent hover:text-white'
            }`}
          >
            {isCurrent && isPlaying ? (
              <Pause className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>{isCurrent && isPlaying ? 'Sonando' : 'Escuchar'}</span>
          </button>
        ) : (
          <span className="flex-1 md:flex-none inline-flex items-center justify-center min-h-[42px] px-4 rounded-full border border-hairline bg-surface text-xs text-muted cursor-not-allowed">
            Fuera de servicio
          </span>
        )}

        <button
          type="button"
          onClick={() => onOpenArticle(track)}
          className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3.5 rounded-full border border-hairline text-xs font-medium text-ink hover:border-ink hover:bg-surface transition-colors cursor-pointer"
        >
          <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Ficha</span>
        </button>

        <button
          type="button"
          onClick={() => toggleFavorite(track)}
          aria-label={saved ? `Quitar ${track.titulo} de Mi archivo` : `Guardar ${track.titulo} en Mi archivo`}
          aria-pressed={saved}
          className={`w-[42px] h-[42px] rounded-full border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
            saved
              ? 'border-accent text-accent bg-surface'
              : 'border-hairline text-muted hover:text-ink hover:border-ink'
          }`}
        >
          <Bookmark className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </article>
  );
};
