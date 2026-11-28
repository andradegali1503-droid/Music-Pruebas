import React, { useState } from 'react';
import { BookOpen, FolderPlus, Heart, ListPlus, Pause, Play } from 'lucide-react';
import { usePlayer } from '../state/PlayerContext';
import type { Track } from '../types';
import { Badge } from './ui/Primitives';

interface TrackEntryProps {
  index: number;
  track: Track;
  onPlay: (track: Track) => void;
  onOpenArticle: (track: Track) => void;
}

function formatDuration(sec?: number): string {
  if (!sec) return '00:30';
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
    genreTheme,
  } = usePlayer();

  const [menuOpen, setMenuOpen] = useState(false);

  const isCurrent = activeMedia?.kind === 'track' && activeMedia.id === track.id;
  const saved = isFavorite(track.id);
  const outOfService = !track.mejorFuente.audioUrl || isUnavailable(track.id);
  const plays = playCounts[track.id] || 0;

  const audioLabel = outOfService
    ? 'Sin audio'
    : track.mejorFuente.tipoAudio === 'full'
      ? 'Master Completo'
      : 'Preview 30s';

  const handlePlayToggle = () => {
    if (outOfService) return;
    if (isCurrent) {
      void togglePlayPause();
    } else {
      onPlay(track);
    }
  };

  return (
    <article
      onDoubleClick={handlePlayToggle}
      className={`px-3 py-2.5 rounded-xl transition-colors duration-200 flex items-center justify-between md:grid md:grid-cols-12 gap-3 md:gap-4 group relative ${
        isCurrent ? 'bg-surface/90' : 'hover:bg-surface/70'
      }`}
    >
      {/* Columna 1: Índice / Play on hover + Carátula + Título y Artista */}
      <div className="min-w-0 flex-1 md:col-span-6 flex items-center gap-3.5">
        <button
          type="button"
          onClick={handlePlayToggle}
          disabled={outOfService}
          aria-label={isCurrent && isPlaying ? `Pausar ${track.titulo}` : `Reproducir ${track.titulo}`}
          className="w-6 h-6 flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-40"
        >
          {isCurrent && isPlaying ? (
            <span className="flex items-end gap-0.5 h-3.5" aria-hidden="true">
              <span
                style={{ backgroundColor: genreTheme.accentHex }}
                className="w-0.5 h-3.5 rounded-full animate-pulse"
              />
              <span
                style={{ backgroundColor: genreTheme.accentHex }}
                className="w-0.5 h-2 rounded-full animate-pulse"
              />
              <span
                style={{ backgroundColor: genreTheme.accentHex }}
                className="w-0.5 h-3 rounded-full animate-pulse"
              />
            </span>
          ) : (
            <>
              <span
                style={isCurrent ? { color: genreTheme.accentHex } : undefined}
                className="font-mono text-xs text-muted group-hover:hidden"
              >
                {index + 1}
              </span>
              <span className="hidden group-hover:flex items-center justify-center text-ink">
                {isCurrent && isPlaying ? (
                  <Pause className="w-3.5 h-3.5 fill-current" />
                ) : (
                  <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                )}
              </span>
            </>
          )}
        </button>

        {/* Miniatura cuadrada estilo Spotify */}
        <button
          type="button"
          onClick={handlePlayToggle}
          className="relative w-11 h-11 rounded-lg overflow-hidden bg-surface border border-hairline shrink-0 cursor-pointer"
        >
          {track.caratula ? (
            <img
              src={track.caratula}
              alt={`Portada de ${track.titulo}`}
              loading="lazy"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-[10px] text-muted">
              ♪
            </div>
          )}
        </button>

        {/* Título + Artista */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenArticle(track)}
              style={isCurrent ? { color: genreTheme.accentHex } : undefined}
              className="text-sm font-semibold text-ink hover:underline truncate text-left cursor-pointer"
            >
              {track.titulo}
            </button>
            {track.mejorFuente.tipoAudio === 'full' && (
              <span className="hidden sm:inline-block px-1.5 py-0.5 rounded text-[9px] font-mono uppercase bg-studio/15 text-studio border border-studio/30 shrink-0">
                HD
              </span>
            )}
          </div>
          <div className="text-xs text-muted truncate flex items-center gap-1.5">
            <span className="truncate">{track.artista}</span>
            {plays > 0 && (
              <span className="font-mono text-[10px] text-muted/80 shrink-0">· {plays}x</span>
            )}
          </div>
        </div>
      </div>

      {/* Columna 2: Álbum / Fuente (Escritorio) */}
      <div className="hidden md:flex md:col-span-3 items-center gap-2 min-w-0">
        <span className="text-xs text-muted truncate">
          {track.album || track.mejorFuente.proveedor}
        </span>
        <Badge tone={track.mejorFuente.tipoAudio === 'full' ? 'studio' : 'neutral'} className="!text-[9px] shrink-0">
          {audioLabel}
        </Badge>
      </div>

      {/* Columna 3: Favorito + Ficha + Añadir a Playlist + Duración */}
      <div className="md:col-span-3 flex items-center justify-end gap-1 sm:gap-2 shrink-0 relative">
        <button
          type="button"
          onClick={() => toggleFavorite(track)}
          aria-label={
            saved
              ? `Quitar ${track.titulo} de Canciones que te gustan`
              : `Guardar ${track.titulo} en Canciones que te gustan`
          }
          aria-pressed={saved}
          className={`w-8 h-8 rounded-full flex items-center justify-center transition-all cursor-pointer ${
            saved
              ? 'opacity-100'
              : 'opacity-70 md:opacity-0 group-hover:opacity-100 text-muted hover:text-ink'
          }`}
        >
          <Heart
            style={saved ? { color: genreTheme.accentHex, fill: genreTheme.accentHex } : undefined}
            className="w-4 h-4"
          />
        </button>

        <button
          type="button"
          onClick={() => onOpenArticle(track)}
          title="Ver letra y ficha editorial"
          aria-label={`Abrir letra y ficha de ${track.titulo}`}
          className="w-8 h-8 rounded-full flex items-center justify-center text-muted hover:text-ink hover:bg-elevated transition-colors cursor-pointer"
        >
          <BookOpen className="w-3.5 h-3.5" />
        </button>

        {/* Menú para añadir a Playlist o Cola */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            title="Añadir a playlist o cola"
            aria-label={`Añadir ${track.titulo} a playlist o cola`}
            aria-expanded={menuOpen}
            className="w-8 h-8 rounded-full flex items-center justify-center text-muted hover:text-ink hover:bg-elevated transition-colors cursor-pointer"
          >
            <FolderPlus className="w-3.5 h-3.5" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 bottom-10 w-56 rounded-2xl bg-elevated border border-hairline p-2 shadow-player z-30 space-y-1">
              <button
                type="button"
                onClick={() => {
                  addToQueue(track);
                  setMenuOpen(false);
                }}
                className="w-full text-left px-3 py-2 rounded-xl text-xs font-medium text-ink hover:bg-surface flex items-center gap-2 cursor-pointer"
              >
                <ListPlus className="w-3.5 h-3.5" style={{ color: genreTheme.accentHex }} />
                <span>Añadir a la cola</span>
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

        <span className="font-mono text-xs text-muted w-11 text-right tabular-nums">
          {formatDuration(track.duracionSeg)}
        </span>
      </div>
    </article>
  );
};
