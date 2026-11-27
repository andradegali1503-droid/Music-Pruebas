import React from 'react';
import { Volume2 } from 'lucide-react';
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
      className="fixed bottom-0 inset-x-0 z-40 bg-paper/95 backdrop-blur-md border-t border-ink/20"
    >
      {/* Línea de progreso fina superior */}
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
        className={`h-1 w-full bg-hairline ${isRadio ? '' : 'cursor-pointer group'}`}
      >
        <div
          className="h-full bg-accent transition-all duration-150"
          style={{ width: isRadio ? '100%' : `${progressPct}%` }}
        />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-2.5 flex flex-wrap items-center justify-between gap-4">
        {/* Identidad tipográfica de la obra en curso */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
            <span className="text-accent font-medium">{activeMedia.sourceLabel}</span>
            {!isRadio && duration > 0 && (
              <span>
                · {formatTime(currentTime)} / {formatTime(duration)}
              </span>
            )}
          </div>
          <div className="flex items-baseline gap-2.5 truncate">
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
            <span className="text-xs sm:text-sm text-muted truncate">— {activeMedia.subtitle}</span>
          </div>
          {audioError && (
            <p role="status" aria-live="polite" className="font-mono text-[11px] text-accent mt-0.5">
              {audioError}
            </p>
          )}
        </div>

        {/* Controles tipográficos minimalistas */}
        <div className="flex items-center gap-3 sm:gap-4 font-mono text-xs uppercase tracking-[0.14em]">
          {!isRadio && queue.length > 1 && (
            <button
              type="button"
              onClick={() => void playPrev()}
              className="px-2 py-1 text-muted hover:text-ink transition-colors cursor-pointer"
            >
              ANT.
            </button>
          )}

          <button
            type="button"
            onClick={() => void togglePlayPause()}
            disabled={!activeMedia.audioUrl}
            className="px-3 py-1.5 border border-ink text-ink hover:bg-ink hover:text-paper disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer font-medium"
          >
            {isPlaying ? 'PAUSA' : 'REPRODUCIR'}
          </button>

          {!isRadio && queue.length > 1 && (
            <button
              type="button"
              onClick={() => void playNext()}
              className="px-2 py-1 text-muted hover:text-ink transition-colors cursor-pointer"
            >
              SIG.
            </button>
          )}

          <div className="hidden md:flex items-center gap-2 pl-2 border-l border-hairline">
            <Volume2 className="w-3.5 h-3.5 text-muted" aria-hidden="true" />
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
