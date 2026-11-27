import * as Dialog from '@radix-ui/react-dialog';
import * as Slider from '@radix-ui/react-slider';
import { ArrowDown, ArrowUp, ListMusic, Pause, Play, SkipBack, SkipForward, Trash2, Volume2, X } from 'lucide-react';
import { motion } from 'motion/react';
import React from 'react';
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
    activeTint,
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
    playTrack,
    queue,
    removeFromQueue,
    moveInQueue,
    clearQueue,
  } = usePlayer();

  if (!activeMedia) return null;

  const isRadio = activeMedia.kind === 'radio';
  const maxVal = duration > 0 ? duration : 100;

  return (
    <aside
      aria-label="Reproductor editorial"
      style={{
        backgroundImage: `linear-gradient(to right, ${activeTint}, transparent 60%)`,
      }}
      className="fixed bottom-16 md:bottom-0 inset-x-0 z-40 bg-paper/95 backdrop-blur-md border-t border-hairline shadow-[var(--shadow-player)]"
    >
      {/* Barra de progreso arrastrable accesible (Radix Slider) */}
      {!isRadio && (
        <Slider.Root
          aria-label="Progreso de reproducción"
          min={0}
          max={maxVal}
          step={0.5}
          value={[Math.min(currentTime, maxVal)]}
          onValueChange={([val]: number[]) => {
            if (duration > 0) seek(val);
          }}
          disabled={duration <= 0}
          className="relative flex items-center select-none touch-none w-full h-3 -mt-1.5 cursor-pointer group"
        >
          <Slider.Track className="bg-hairline relative grow h-1 group-hover:h-1.5 transition-all">
            <Slider.Range className="absolute bg-accent h-full" />
          </Slider.Track>
          <Slider.Thumb
            aria-label="Posición de reproducción"
            className="block w-3.5 h-3.5 rounded-full bg-accent shadow-sm opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity"
          />
        </Slider.Root>
      )}

      <div className="max-w-7xl mx-auto px-3 sm:px-8 py-2.5 flex items-center justify-between gap-3">
        {/* Miniatura con respiración sutil + título */}
        <div className="flex items-center gap-3 min-w-0 flex-1">
          {activeMedia.track?.caratula && (
            <motion.button
              type="button"
              onClick={onOpenActiveArticle}
              animate={isPlaying ? { scale: [1, 1.03, 1] } : { scale: 1 }}
              transition={isPlaying ? { repeat: Infinity, duration: 3.2, ease: 'easeInOut' } : { duration: 0.2 }}
              className="w-11 h-11 rounded-lg overflow-hidden border border-hairline shrink-0 cursor-pointer"
            >
              <img
                src={activeMedia.track.caratula}
                alt={activeMedia.title}
                className="w-full h-full object-cover"
              />
            </motion.button>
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

        {/* Controles táctiles >= 44px + Cola editable */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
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

          {/* Diálogo de Cola editable (Radix Dialog) */}
          {queue.length > 0 && (
            <Dialog.Root>
              <Dialog.Trigger asChild>
                <button
                  type="button"
                  aria-label={`Abrir cola de reproducción (${queue.length} pistas)`}
                  className="w-10 h-10 rounded-full border border-hairline flex items-center justify-center text-muted hover:text-ink hover:border-ink transition-colors cursor-pointer relative"
                >
                  <ListMusic className="w-4 h-4" aria-hidden="true" />
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-ink text-paper text-[10px] font-mono flex items-center justify-center">
                    {queue.length}
                  </span>
                </button>
              </Dialog.Trigger>

              <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs" />
                <Dialog.Content className="fixed bottom-4 right-4 left-4 sm:left-auto sm:w-full sm:max-w-md z-50 rounded-2xl border border-hairline bg-paper p-5 shadow-xl max-h-[75vh] flex flex-col">
                  <div className="flex items-center justify-between border-b border-hairline pb-3 mb-3">
                    <div>
                      <Dialog.Title className="font-serif text-xl font-semibold text-ink">
                        Cola de escucha
                      </Dialog.Title>
                      <Dialog.Description className="text-xs text-muted">
                        Reordena o retira obras de la sesión actual.
                      </Dialog.Description>
                    </div>
                    <div className="flex items-center gap-2">
                      {queue.length > 1 && (
                        <button
                          type="button"
                          onClick={clearQueue}
                          className="text-xs text-muted hover:text-accent px-2 py-1 cursor-pointer"
                        >
                          Limpiar
                        </button>
                      )}
                      <Dialog.Close asChild>
                        <button
                          type="button"
                          aria-label="Cerrar cola"
                          className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-surface text-muted hover:text-ink cursor-pointer"
                        >
                          <X className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </Dialog.Close>
                    </div>
                  </div>

                  <ul className="overflow-y-auto divide-y divide-hairline pr-1">
                    {queue.map((t, idx) => {
                      const current = activeMedia.id === t.id;
                      return (
                        <li key={t.id} className="py-2.5 flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => void playTrack(t, queue)}
                            className="min-w-0 flex-1 text-left cursor-pointer group"
                          >
                            <div className={`text-sm font-medium truncate ${current ? 'text-accent' : 'text-ink group-hover:text-accent'}`}>
                              {t.titulo}
                            </div>
                            <div className="text-xs text-muted truncate">{t.artista}</div>
                          </button>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => moveInQueue(idx, idx - 1)}
                              disabled={idx === 0}
                              aria-label={`Subir ${t.titulo}`}
                              className="w-8 h-8 rounded-full flex items-center justify-center text-muted hover:text-ink disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveInQueue(idx, idx + 1)}
                              disabled={idx === queue.length - 1}
                              aria-label={`Bajar ${t.titulo}`}
                              className="w-8 h-8 rounded-full flex items-center justify-center text-muted hover:text-ink disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeFromQueue(t.id)}
                              aria-label={`Quitar ${t.titulo} de la cola`}
                              className="w-8 h-8 rounded-full flex items-center justify-center text-muted hover:text-accent cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </Dialog.Content>
              </Dialog.Portal>
            </Dialog.Root>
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
