import React from 'react';
import { Pause, Play, SkipBack, SkipForward, Volume2 } from 'lucide-react';
import { usePlayer } from '../state/PlayerContext';

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '00:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

interface EditorialPlayerProps {
  onOpenActiveArticle: () => void;
}

export const EditorialPlayer: React.FC<EditorialPlayerProps> = ({ onOpenActiveArticle }) => {
  const {
    activeMedia,
    isPlaying,
    currentTime,
    duration,
    volume,
    audioError,
    togglePlayPause,
    seek,
    setVolume,
    playNext,
    playPrev,
    queue,
  } = usePlayer();

  if (!activeMedia) return null;

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const isRadio = activeMedia.kind === 'radio';

  const handleSeekClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isRadio || duration <= 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    seek(ratio * duration);
  };

  return (
    <aside
      aria-label="Reproductor editorial"
      className="fixed bottom-16 md:bottom-0 inset-x-0 z-40 bg-paper/95 backdrop-blur-md border-t border-hairline shadow-lg md:shadow-none"
    >
      {/* Línea de progreso táctil superior */}
      <div
        role={isRadio ? undefined : 'slider'}
        aria-label={isRadio ? undefined : 'Progreso de reproducción'}
        aria-valuemin={0}
        aria-valuemax={Math.round(duration)}
        aria-valuenow={Math.round(currentTime)}
        tabIndex={isRadio ? -1 : 0}
        onClick={handleSeekClick}
        onKeyDown={(e) => {
          if (isRadio || duration <= 0) return;
          if (e.key === 'ArrowRight') seek(currentTime + 5);
          if (e.key === 'ArrowLeft') seek(currentTime - 5);
        }}
        className={`h-1.5 w-full bg-hairline ${isRadio ? '' : 'cursor-pointer'}`}
      >
        <div
          className="h-full bg-accent transition-all duration-150"
          style={{ width: isRadio ? '100%' : `${progressPct}%` }}
        />
      </div>

      <div className="max-w-7xl mx-auto px-3 sm:px-8 py-2.5 flex items-center justify-between gap-3">
        {/* Miniatura + título */}
        <div className="flex items-center gap-3 min-w-0 flex-1">
          {activeMedia.track?.caratula && (
            <button
              type="button"
              onClick={onOpenActiveArticle}
              className="w-11 h-11 rounded-lg overflow-hidden border border-hairline shrink-0 cursor-pointer"
            >
              <img
                src={activeMedia.track.caratula}
                alt={activeMedia.title}
                className="w-full h-full object-cover"
              />
            </button>
          )}

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-muted truncate">
              <span className="text-accent font-medium">{activeMedia.sourceLabel}</span>
              {!isRadio && duration > 0 && (
                <span className="hidden sm:inline">
                  · {formatTime(currentTime)} / {formatTime(duration)}
                </span>
              )}
            </div>
            <div className="flex items-baseline gap-2 truncate">
              {activeMedia.track ? (
                <button
                  type="button"
                  onClick={onOpenActiveArticle}
                  className="font-serif text-base sm:text-lg font-semibold text-ink hover:text-accent transition-colors truncate cursor-pointer text-left"
                >
                  {activeMedia.title}
                </button>
              ) : (
                <span className="font-serif text-base sm:text-lg font-semibold text-ink truncate">
                  {activeMedia.title}
                </span>
              )}
              <span className="hidden sm:inline text-xs text-muted truncate">
                — {activeMedia.subtitle}
              </span>
            </div>
            <p className="sm:hidden text-xs text-muted truncate">{activeMedia.subtitle}</p>
            {audioError && (
              <p role="status" aria-live="polite" className="text-[11px] text-accent truncate mt-0.5">
                {audioError}
              </p>
            )}
          </div>
        </div>

        {/* Controles táctiles >= 44px */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {!isRadio && queue.length > 1 && (
            <button
              type="button"
              onClick={() => void playPrev()}
              aria-label="Pista anterior"
              className="w-10 h-10 rounded-full flex items-center justify-center text-muted hover:text-ink hover:bg-surface transition-colors cursor-pointer"
            >
              <SkipBack className="w-4 h-4" aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            onClick={() => void togglePlayPause()}
            disabled={!activeMedia.audioUrl}
            aria-label={isPlaying ? 'Pausar' : 'Reproducir'}
            className="h-11 px-4 rounded-full bg-ink text-paper hover:bg-accent hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer inline-flex items-center gap-2 text-xs font-medium"
          >
            {isPlaying ? (
              <Pause className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Play className="w-4 h-4" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">{isPlaying ? 'Pausar' : 'Escuchar'}</span>
          </button>

          {!isRadio && queue.length > 1 && (
            <button
              type="button"
              onClick={() => void playNext()}
              aria-label="Siguiente pista"
              className="w-10 h-10 rounded-full flex items-center justify-center text-muted hover:text-ink hover:bg-surface transition-colors cursor-pointer"
            >
              <SkipForward className="w-4 h-4" aria-hidden="true" />
            </button>
          )}

          <div className="hidden lg:flex items-center gap-2 pl-3 ml-1 border-l border-hairline">
            <Volume2 className="w-4 h-4 text-muted" aria-hidden="true" />
            <label htmlFor="editorial-volume" className="sr-only">
              Volumen
            </label>
            <input
              id="editorial-volume"
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              className="w-20 accent-[var(--accent-ink)] cursor-pointer"
            />
          </div>
        </div>
      </div>
    </aside>
  );
};
