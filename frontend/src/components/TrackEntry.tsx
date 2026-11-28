import React, { useState } from 'react';
import { Bookmark, BookOpen, FolderPlus, ListPlus, Pause, Play } from 'lucide-react';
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

export const TrackEntry: React.FC<TrackEntryProps> = ({
  index,
  track,
  onPlay,
  onOpenArticle,
}) => {
  const {
    activeMedia,
    isPlaying,
    togglePlayPause,
    toggleFavorite,
    isFavorite,
    isUnavailable,
    addToQueue,
    playlists,
    addTrackToPlaylist,
    playCounts,
  } = usePlayer();

  const [menuOpen, setMenuOpen] = useState(false);

  const isCurrent = activeMedia?.kind === 'track' && activeMedia.id === track.id;
  const saved = isFavorite(track.id);
  const outOfService = !track.mejorFuente.audioUrl || isUnavailable(track.id);
  const plays = playCounts[track.id] || 0;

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
    <article className="py-4 sm:py-5 px-3 sm:px-4 -mx-3 sm:-mx-4 rounded-card hover:bg-elevated/85 transition-all duration-300 border-b border-hairline/70 flex flex-col md:grid md:grid-cols-12 gap-4 md:gap-5 items-center group relative">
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
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone={badgeTone} className="!text-[10px]">
              {track.mejorFuente.proveedor} · {audioLabel}
            </Badge>
            {plays > 0 && (
              <span className="font-mono text-[10px] text-muted">· {plays}x</span>
            )}
          </div>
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
      <div className="hidden md:block md:col-span-5 space-y-1 min-w-0 w-full">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={badgeTone}>
            {track.mejorFuente.proveedor} · {audioLabel}
          </Badge>
          {track.duracionSeg && (
            <span className="font-mono text-xs text-muted">
              {formatDuration(track.duracionSeg)}
            </span>
          )}
          {track.anio && <span className="text-xs text-muted">· {track.anio}</span>}
          {plays > 0 && (
            <Badge tone="accent" className="!text-[10px]">
              {plays} {plays === 1 ? 'escucha' : 'escuchas'}
            </Badge>
          )}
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

      {/* Acciones Comerciales: Escuchar, Ficha, Añadir a Playlist/Cola, Favorito */}
      <div className="w-full md:col-span-4 flex items-center md:justify-end gap-2 relative">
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

        {/* Menú para añadir a Playlist o Cola */}
        <div className="relative">
          <Button
            variant="icon"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={`Añadir ${track.titulo} a playlist o cola`}
            aria-expanded={menuOpen}
          >
            <FolderPlus className="w-4 h-4" aria-hidden="true" />
          </Button>

          {menuOpen && (
            <div className="absolute right-0 bottom-12 w-56 rounded-2xl bg-elevated border border-hairline p-2.5 shadow-player z-30 space-y-1">
              <button
                type="button"
                onClick={() => {
                  addToQueue(track);
                  setMenuOpen(false);
                }}
                className="w-full text-left px-3 py-2 rounded-xl text-xs font-medium text-ink hover:bg-surface flex items-center gap-2 cursor-pointer"
              >
                <ListPlus className="w-3.5 h-3.5 text-accent" />
                <span>Añadir a la cola actual</span>
              </button>
              <div className="border-t border-hairline my-1 pt-1 px-2 text-[10px] font-mono uppercase text-muted">
                Guardar en Playlist:
              </div>
              {playlists.map((pl) => (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => {
                    addTrackToPlaylist(pl.id, track);
                    setMenuOpen(false);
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
          variant="icon"
          active={saved}
          onClick={() => toggleFavorite(track)}
          aria-label={
            saved
              ? `Quitar ${track.titulo} de Mi archivo`
              : `Guardar ${track.titulo} en Mi archivo`
          }
          aria-pressed={saved}
        >
          <Bookmark className="w-4 h-4" aria-hidden="true" />
        </Button>
      </div>
    </article>
  );
};
