import React from 'react';
import { Bookmark, BookOpen, Pause, Play } from 'lucide-react';
import { usePlayer } from '../state/PlayerContext';
import type { Track } from '../types';
import { Badge, Button } from './ui/Primitives';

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
  const { activeMedia, isPlaying, togglePlayPause, toggleFavorite, isFavorite, isUnavailable } = usePlayer();
  const isCurrent = activeMedia?.kind === 'track' && activeMedia.id === track.id;
  const saved = isFavorite(track.id);
  const outOfService = !track.mejorFuente.audioUrl || isUnavailable(track.id);

  const badgeTone = outOfService
    ? 'muted'
    : track.mejorFuente.tipoAudio === 'full'
      ? 'studio'
      : 'neutral';

  const audioLabel = outOfService
    ? 'Fuera de servicio'
    : track.mejorFuente.tipoAudio === 'full'
      ? 'Obra completa'
      : 'Muestra 30 s';

  const handlePlayToggle = () => {
    if (isCurrent) {
      void togglePlayPause();
    } else {
      onPlay(track);
    }
  };

  return (
    <article className="py-4 sm:py-5 px-3 sm:px-4 -mx-3 sm:-mx-4 rounded-card hover:bg-elevated/85 transition-colors border-b border-hairline/70 flex flex-col md:grid md:grid-cols-12 gap-4 md:gap-5 items-center group">
      {/* Carátula + índice */}
      <div className="w-full md:col-span-3 flex items-center gap-3.5">
        <span className="font-mono text-xs text-muted w-6 shrink-0">
          {String(index + 1).padStart(2, '0')}
        </span>
        {track.caratula ? (
          <button
            type="button"
            onClick={() => onOpenArticle(track)}
            className="block overflow-hidden rounded-media border border-hairline w-[72px] h-[72px] sm:w-20 sm:h-20 shrink-0 cursor-pointer bg-surface shadow-sm"
          >
            <img
              src={track.caratula}
              alt={`Portada de ${track.titulo} — ${track.artista}`}
              loading="lazy"
              className="w-full h-full object-cover group-hover:scale-[1.05] transition-transform duration-300"
            />
          </button>
        ) : (
          <div className="w-[72px] h-[72px] sm:w-20 sm:h-20 rounded-media border border-hairline bg-surface flex items-center justify-center text-[11px] text-muted shrink-0">
            Sin portada
          </div>
        )}

        {/* Info móvil */}
        <div className="md:hidden min-w-0 flex-1 space-y-1">
          <Badge tone={badgeTone} className="!text-[10px]">
            {track.mejorFuente.proveedor} · {audioLabel}
          </Badge>
          <h3 className="font-display text-lg font-semibold leading-snug text-ink truncate">
            <button
              type="button"
              onClick={() => onOpenArticle(track)}
              className="text-left hover:text-accent transition-colors cursor-pointer"
            >
              {track.titulo}
            </button>
          </h3>
          <p className="text-xs text-muted truncate">{track.artista}</p>
        </div>
      </div>

      {/* Info escritorio */}
      <div className="hidden md:block md:col-span-6 space-y-1 min-w-0 w-full">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={badgeTone}>
            {track.mejorFuente.proveedor} · {audioLabel}
          </Badge>
          {track.duracionSeg && (
            <span className="font-mono text-xs text-muted">{formatDuration(track.duracionSeg)}</span>
          )}
          {track.anio && <span className="text-xs text-muted">· {track.anio}</span>}
        </div>

        <h3 className="font-display text-xl lg:text-2xl font-semibold leading-tight text-ink truncate">
          <button
            type="button"
            onClick={() => onOpenArticle(track)}
            className="text-left hover:text-accent transition-colors cursor-pointer"
          >
            {track.titulo}
          </button>
        </h3>

        <p className="text-sm text-muted truncate">
          <span className="text-ink/85 font-medium">{track.artista}</span>
          {track.album ? <span> — {track.album}</span> : null}
        </p>
      </div>

      {/* Acciones */}
      <div className="w-full md:col-span-3 flex items-center md:justify-end gap-2">
        {!outOfService ? (
          <Button
            variant="primary"
            size="md"
            active={isCurrent && isPlaying}
            onClick={handlePlayToggle}
            className="flex-1 md:flex-none"
          >
            {isCurrent && isPlaying ? (
              <Pause className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>{isCurrent && isPlaying ? 'Sonando' : 'Escuchar'}</span>
          </Button>
        ) : (
          <Button variant="secondary" size="md" disabled className="flex-1 md:flex-none">
            Fuera de servicio
          </Button>
        )}

        <Button variant="secondary" size="md" onClick={() => onOpenArticle(track)}>
          <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Ficha</span>
        </Button>

        <Button
          variant="icon"
          active={saved}
          onClick={() => toggleFavorite(track)}
          aria-label={saved ? `Quitar ${track.titulo} de Mi archivo` : `Guardar ${track.titulo} en Mi archivo`}
          aria-pressed={saved}
        >
          <Bookmark className="w-4 h-4" aria-hidden="true" />
        </Button>
      </div>
    </article>
  );
};
