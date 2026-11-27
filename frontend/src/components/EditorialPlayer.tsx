import * as Dialog from '@radix-ui/react-dialog';
import * as Slider from '@radix-ui/react-slider';
import {
  ArrowDown,
  ArrowUp,
  ListMusic,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import React, { useRef } from 'react';
import { usePlayer } from '../state/PlayerContext';
import { Badge, Button } from './ui/Primitives';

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

  const lastVolRef = useRef(0.8);

  if (!activeMedia) return null;

  const isRadio = activeMedia.kind === 'radio';
  const maxVal = duration > 0 ? duration : 100;

  const handleToggleMute = () => {
    if (volume > 0) {
      lastVolRef.current = volume;
      setVolume(0);
    } else {
      setVolume(lastVolRef.current || 0.8);
    }
  };

  return (
    <aside
      aria-label="Consola de reproducción"
      className="fixed bottom-[calc(4rem+env(safe-area-inset-bottom,0px))] lg:bottom-4 inset-x-0 lg:inset-x-4 z-40 pointer-events-none"
    >
      <div
        style={{
          backgroundImage: `linear-gradient(120deg, ${activeTint}, transparent 60%)`,
        }}
        className="pointer-events-auto max-w-5xl mx-auto lg:rounded-card bg-elevated/95 backdrop-blur-lg border-t lg:border border-hairline shadow-player overflow-hidden"
      >
        {/* Barra de progreso táctil (24px hit area) */}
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
            className="relative flex items-center select-none touch-none w-full h-5 px-0 cursor-pointer group"
          >
            <Slider.Track className="bg-hairline relative grow h-[3px] group-hover:h-1 transition-all">
              <Slider.Range className="absolute bg-accent h-full" />
            </Slider.Track>
            <Slider.Thumb
              aria-label="Posición de reproducción"
              className="block w-4 h-4 rounded-full bg-accent border-2 border-elevated shadow-sm opacity-90 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 transition-opacity"
            />
          </Slider.Root>
        )}

        <div className={`px-3.5 sm:px-5 flex items-center justify-between gap-3 ${isRadio ? 'py-3' : 'pb-2.5 pt-1'}`}>
          {/* Carátula estable + indicador de nivel + info */}
          <div className="flex items-center gap-3 min-w-0 flex-1">
            {activeMedia.track?.caratula ? (
              <button
                type="button"
                onClick={onOpenActiveArticle}
                className={`w-12 h-12 rounded-media overflow-hidden border shrink-0 cursor-pointer relative shadow-sm transition-colors ${
                  isPlaying ? 'border-accent' : 'border-hairline'
                }`}
              >
                <img
                  src={activeMedia.track.caratula}
                  alt={activeMedia.title}
                  className="w-full h-full object-cover"
                />
              </button>
            ) : (
              <div className="w-12 h-12 rounded-media bg-surface border border-hairline flex items-center justify-center shrink-0">
                <div className="flex items-end gap-0.5 h-4" aria-hidden="true">
                  {[0.4, 0.9, 0.6].map((h, i) => (
                    <motion.span
                      key={i}
                      animate={isPlaying ? { scaleY: [h, 1, 0.35, h] } : { scaleY: 0.35 }}
                      transition={isPlaying ? { repeat: Infinity, duration: 0.9 + i * 0.15 } : { duration: 0.2 }}
                      className="w-1 h-full bg-accent rounded-full origin-bottom"
                    />
                  ))}
                </div>
              </div>
            )}

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 mb-0.5">
                <Badge tone={isRadio ? 'studio' : 'accent'} className="!text-[10px] !py-0">
                  {isPlaying && (
                    <span className="inline-flex items-end gap-[2px] h-2.5 mr-0.5" aria-hidden="true">
                      {[0.5, 1, 0.65].map((h, i) => (
                        <motion.span
                          key={i}
                          animate={{ scaleY: [h, 1, 0.3, h] }}
                          transition={{ repeat: Infinity, duration: 0.8 + i * 0.14 }}
                          className={`w-[2px] h-full rounded-full origin-bottom ${isRadio ? 'bg-studio' : 'bg-accent'}`}
                        />
                      ))}
                    </span>
                  )}
                  <span>{activeMedia.sourceLabel}</span>
                </Badge>
                {!isRadio && duration > 0 && (
                  <span className="font-mono text-[10px] sm:text-[11px] text-muted shrink-0">
                    {formatTime(currentTime)} / {formatTime(duration)}
                  </span>
                )}
              </div>

              <div className="flex items-baseline gap-2 truncate">
                {activeMedia.track ? (
                  <button
                    type="button"
                    onClick={onOpenActiveArticle}
                    className="font-display text-base sm:text-lg font-semibold text-ink hover:text-accent transition-colors truncate cursor-pointer text-left"
                  >
                    {activeMedia.title}
                  </button>
                ) : (
                  <span className="font-display text-base sm:text-lg font-semibold text-ink truncate">
                    {activeMedia.title}
                  </span>
                )}
                <span className="hidden sm:inline text-xs text-muted truncate">
                  {activeMedia.subtitle}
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

          {/* Controles táctiles */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            {!isRadio && queue.length > 1 && (
              <Button variant="icon" onClick={() => void playPrev()} aria-label="Pista anterior" className="!border-transparent !bg-transparent">
                <SkipBack className="w-4 h-4" aria-hidden="true" />
              </Button>
            )}

            <Button
              variant="primary"
              size="md"
              active={isPlaying}
              onClick={() => void togglePlayPause()}
              disabled={!activeMedia.audioUrl}
              aria-label={isPlaying ? 'Pausar' : 'Reproducir'}
              className="min-h-[44px] px-4 sm:px-5"
            >
              {isPlaying ? <Pause className="w-4 h-4" aria-hidden="true" /> : <Play className="w-4 h-4" aria-hidden="true" />}
              <span className="hidden sm:inline">{isPlaying ? 'Pausar' : 'Escuchar'}</span>
            </Button>

            {!isRadio && queue.length > 1 && (
              <Button variant="icon" onClick={() => void playNext()} aria-label="Siguiente pista" className="!border-transparent !bg-transparent">
                <SkipForward className="w-4 h-4" aria-hidden="true" />
              </Button>
            )}

            {queue.length > 0 && (
              <Dialog.Root>
                <Dialog.Trigger asChild>
                  <Button
                    variant="icon"
                    aria-label={`Abrir cola de reproducción (${queue.length} pistas)`}
                    className="relative"
                  >
                    <ListMusic className="w-4 h-4" aria-hidden="true" />
                    <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-accent text-on-accent text-[10px] font-mono font-medium flex items-center justify-center">
                      {queue.length}
                    </span>
                  </Button>
                </Dialog.Trigger>

                <Dialog.Portal>
                  <Dialog.Overlay className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm" />
                  <Dialog.Content className="fixed bottom-4 right-4 left-4 sm:left-auto sm:w-full sm:max-w-md z-50 rounded-card border border-hairline bg-elevated p-5 shadow-player max-h-[75vh] flex flex-col">
                    <div className="flex items-center justify-between border-b border-hairline pb-3 mb-3">
                      <div>
                        <Dialog.Title className="font-display text-xl font-semibold text-ink">
                          Cola de escucha
                        </Dialog.Title>
                        <Dialog.Description className="text-xs text-muted">
                          Reordena o retira pistas de esta sesión.
                        </Dialog.Description>
                      </div>
                      <div className="flex items-center gap-2">
                        {queue.length > 1 && (
                          <button
                            type="button"
                            onClick={clearQueue}
                            className="text-xs font-medium text-muted hover:text-accent px-2 py-1 cursor-pointer"
                          >
                            Limpiar
                          </button>
                        )}
                        <Dialog.Close asChild>
                          <Button variant="icon" aria-label="Cerrar cola" className="!w-10 !h-10">
                            <X className="w-4 h-4" aria-hidden="true" />
                          </Button>
                        </Dialog.Close>
                      </div>
                    </div>

                    <ul className="overflow-y-auto divide-y divide-hairline pr-1">
                      {queue.map((t, idx) => {
                        const current = activeMedia.id === t.id;
                        return (
                          <li key={t.id} className="py-2 flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => void playTrack(t, queue)}
                              className="min-w-0 flex-1 text-left cursor-pointer group py-1"
                            >
                              <div className={`text-sm font-medium truncate ${current ? 'text-accent' : 'text-ink group-hover:text-accent'}`}>
                                {t.titulo}
                              </div>
                              <div className="text-xs text-muted truncate">{t.artista}</div>
                            </button>

                            <div className="flex items-center gap-0.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => moveInQueue(idx, idx - 1)}
                                disabled={idx === 0}
                                aria-label={`Subir ${t.titulo}`}
                                className="w-10 h-10 rounded-full flex items-center justify-center text-muted hover:text-ink hover:bg-surface disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowUp className="w-4 h-4" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                onClick={() => moveInQueue(idx, idx + 1)}
                                disabled={idx === queue.length - 1}
                                aria-label={`Bajar ${t.titulo}`}
                                className="w-10 h-10 rounded-full flex items-center justify-center text-muted hover:text-ink hover:bg-surface disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowDown className="w-4 h-4" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                onClick={() => removeFromQueue(t.id)}
                                aria-label={`Quitar ${t.titulo} de la cola`}
                                className="w-10 h-10 rounded-full flex items-center justify-center text-muted hover:text-accent hover:bg-surface cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" aria-hidden="true" />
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

            {/* Volumen con Radix Slider + Mute */}
            <div className="hidden lg:flex items-center gap-2 pl-2 ml-1 border-l border-hairline">
              <button
                type="button"
                onClick={handleToggleMute}
                aria-label={volume === 0 ? 'Activar sonido' : 'Silenciar'}
                className="w-8 h-8 rounded-full flex items-center justify-center text-muted hover:text-ink cursor-pointer"
              >
                {volume === 0 ? <VolumeX className="w-4 h-4" aria-hidden="true" /> : <Volume2 className="w-4 h-4" aria-hidden="true" />}
              </button>
              <Slider.Root
                aria-label="Volumen"
                min={0}
                max={1}
                step={0.02}
                value={[volume]}
                onValueChange={([v]: number[]) => setVolume(v)}
                className="relative flex items-center select-none touch-none w-20 h-5 cursor-pointer"
              >
                <Slider.Track className="bg-hairline relative grow rounded-full h-1.5">
                  <Slider.Range className="absolute bg-ink rounded-full h-full" />
                </Slider.Track>
                <Slider.Thumb
                  aria-label="Nivel de volumen"
                  className="block w-3.5 h-3.5 rounded-full bg-ink border-2 border-elevated shadow-sm"
                />
              </Slider.Root>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
};
