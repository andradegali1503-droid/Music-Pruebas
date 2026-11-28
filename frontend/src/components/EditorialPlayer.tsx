import * as Dialog from '@radix-ui/react-dialog';
import * as Slider from '@radix-ui/react-slider';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ChevronUp,
  Clock,
  FolderPlus,
  Gauge,
  Heart,
  ListMusic,
  Minus,
  Pause,
  Play,
  Plus,
  PlusCircle,
  Repeat,
  Scissors,
  SkipBack,
  SkipForward,
  Sliders,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  Waves,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import React, { useRef, useState } from 'react';
import {
  EQ_PRESETS,
  type EqPresetId,
  usePlayer,
} from '../state/PlayerContext';
import { Badge, Button } from './ui/Primitives';

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '00:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

const SPECTRUM_SEEDS = [
  0.24, 0.42, 0.65, 0.51, 0.84, 0.72, 0.39, 0.68, 0.94, 0.81, 0.58, 0.76,
  0.98, 0.87, 0.64, 0.49, 0.79, 0.91, 0.67, 0.53, 0.82, 0.71, 0.44, 0.61,
  0.86, 0.55, 0.37, 0.28,
];

const PRISM_COLORS = [
  '#FF2A85',
  '#FF4D6D',
  '#A855F7',
  '#3B82F6',
  '#00E5FF',
  '#00F5D4',
  '#84CC16',
  '#FACC15',
  '#FB923C',
];

const EQ_BAND_LABELS = ['60Hz', '230Hz', '910Hz', '3.6kHz', '14kHz'];
const SPEED_OPTIONS = [0.75, 1.0, 1.25, 1.5];
const SLEEP_OPTIONS: Array<{ label: string; value: number | null }> = [
  { label: 'Off', value: null },
  { label: '15m', value: 15 },
  { label: '30m', value: 30 },
  { label: '45m', value: 45 },
  { label: '60m', value: 60 },
];

interface EditorialPlayerProps {
  onOpenActiveArticle: () => void;
}

export const EditorialPlayer: React.FC<EditorialPlayerProps> = ({ onOpenActiveArticle }) => {
  const {
    activeMedia,
    activeTint,
    genreTheme,
    isPlaying,
    currentTime,
    duration,
    volume,
    playbackRate,
    setPlaybackRate,
    loopStart,
    loopEnd,
    setLoopStart,
    setLoopEnd,
    clearLoop,
    eqPresetId,
    setEqPresetId,
    sleepTimerMinutes,
    setSleepTimer,
    playlists,
    addTrackToPlaylist,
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
    toggleFavorite,
    isFavorite,
  } = usePlayer();

  const lastVolRef = useRef(0.8);
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const [visualizerMode, setVisualizerMode] = useState<'spectrum' | 'waveform' | 'dsp'>('spectrum');
  const [showPlaylistPicker, setShowPlaylistPicker] = useState(false);

  if (!activeMedia) return null;

  const isRadio = activeMedia.kind === 'radio';
  const maxVal = duration > 0 ? duration : 30;
  const saved = activeMedia.track ? isFavorite(activeMedia.track.id) : false;
  const currentEq = EQ_PRESETS[eqPresetId] || EQ_PRESETS.flat;
  const hasActiveLoop = loopStart !== null && loopEnd !== null && loopEnd > loopStart;
  const loopLength = hasActiveLoop ? Math.max(0, (loopEnd ?? 0) - (loopStart ?? 0)) : duration;

  const handleToggleMute = () => {
    if (volume > 0) {
      lastVolRef.current = volume;
      setVolume(0);
    } else {
      setVolume(lastVolRef.current || 0.8);
    }
  };

  return (
    <>
      {/* FULL-SCREEN HD-AUDIO STUDIO PLAYER DRAWER (Phone 1 Prism Wave + A-B Loop | Phone 2 Reflected EQ | Studio DSP) */}
      <AnimatePresence>
        {mobileExpanded && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Consola HD-Audio a pantalla completa"
            initial={{ opacity: 0, y: '100%' }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: '100%' }}
            transition={{ duration: 0.42, ease: [0.32, 0.72, 0, 1] }}
            style={{ backgroundImage: genreTheme.bgGradient }}
            className="fixed inset-0 z-50 flex flex-col justify-between p-5 sm:p-8 text-white overflow-y-auto genre-smooth-bg"
          >
            {/* Ambient Genre Glow */}
            <div
              aria-hidden="true"
              style={{ background: genreTheme.glowColor }}
              className="pointer-events-none absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full blur-3xl opacity-50 transition-all duration-700"
            />

            {/* Top Header Row */}
            <div className="relative z-10 flex items-center justify-between gap-3 pt-1 max-w-2xl mx-auto w-full">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileExpanded(false)}
                  aria-label="Minimizar reproductor"
                  className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-white transition-colors cursor-pointer shrink-0"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div className="min-w-0">
                  <h2 className="font-display text-lg sm:text-xl font-bold text-white truncate">
                    {activeMedia.title}
                  </h2>
                  <p className="text-xs text-white/75 truncate">{activeMedia.subtitle}</p>
                </div>
              </div>

              {/* 3 Mode Switcher Pills: EQ Reflect (Phone 2) | Prism Cut (Phone 1) | Studio DSP */}
              <div className="flex items-center gap-1.5 bg-black/35 p-1 rounded-full border border-white/15 shrink-0">
                <button
                  type="button"
                  onClick={() => setVisualizerMode('spectrum')}
                  style={
                    visualizerMode === 'spectrum'
                      ? { backgroundColor: genreTheme.accentHex, color: '#0f172a' }
                      : undefined
                  }
                  className={`px-2.5 py-1 rounded-full text-[11px] font-mono font-bold transition-all cursor-pointer flex items-center gap-1 ${
                    visualizerMode === 'spectrum' ? 'shadow-sm' : 'text-white/75 hover:text-white'
                  }`}
                >
                  <Waves className="w-3 h-3" />
                  <span>EQ</span>
                </button>
                <button
                  type="button"
                  onClick={() => setVisualizerMode('waveform')}
                  style={
                    visualizerMode === 'waveform'
                      ? { backgroundColor: genreTheme.accentHex, color: '#0f172a' }
                      : undefined
                  }
                  className={`px-2.5 py-1 rounded-full text-[11px] font-mono font-bold transition-all cursor-pointer flex items-center gap-1 ${
                    visualizerMode === 'waveform' ? 'shadow-sm' : 'text-white/75 hover:text-white'
                  }`}
                >
                  <Scissors className="w-3 h-3" />
                  <span>PRISM</span>
                </button>
                <button
                  type="button"
                  onClick={() => setVisualizerMode('dsp')}
                  style={
                    visualizerMode === 'dsp'
                      ? { backgroundColor: genreTheme.accentHex, color: '#0f172a' }
                      : undefined
                  }
                  className={`px-2.5 py-1 rounded-full text-[11px] font-mono font-bold transition-all cursor-pointer flex items-center gap-1 ${
                    visualizerMode === 'dsp' ? 'shadow-sm' : 'text-white/75 hover:text-white'
                  }`}
                >
                  <Sliders className="w-3 h-3" />
                  <span>DSP</span>
                </button>
              </div>
            </div>

            {/* Center HD-Audio Visualizer Canvas */}
            <div className="relative z-10 my-auto py-4 flex flex-col items-center justify-center max-w-xl mx-auto w-full">
              {visualizerMode === 'spectrum' ? (
                /* MODE 1 — PHONE 2 ("Love Story"): Multi-Band Equalizer with Floating Peak Dots & Mirror Reflection */
                <div className="w-full px-2">
                  <div className="flex items-end justify-between gap-1.5 h-44 px-2">
                    {SPECTRUM_SEEDS.map((seed, idx) => {
                      const targetH = isPlaying ? Math.max(20, Math.round(seed * 100)) : 18;
                      return (
                        <div
                          key={idx}
                          className="flex-1 flex flex-col items-center justify-end h-full gap-1.5"
                        >
                          <motion.span
                            animate={
                              isPlaying
                                ? { y: [0, -10, 0], opacity: [0.7, 1, 0.7] }
                                : { y: 0, opacity: 0.45 }
                            }
                            transition={{
                              repeat: Infinity,
                              duration: 0.7 + (idx % 5) * 0.15,
                              ease: 'easeInOut',
                            }}
                            style={{ backgroundColor: genreTheme.accentHex }}
                            className="w-1.5 h-1.5 rounded-full shrink-0"
                          />
                          <motion.span
                            animate={
                              isPlaying
                                ? {
                                    height: [
                                      `${Math.max(15, targetH * 0.38)}%`,
                                      `${targetH}%`,
                                      `${Math.max(22, targetH * 0.62)}%`,
                                    ],
                                  }
                                : { height: `${14 + (idx % 4) * 5}%` }
                            }
                            transition={{
                              repeat: Infinity,
                              duration: 0.62 + (idx % 6) * 0.12,
                              ease: 'easeInOut',
                            }}
                            style={{
                              backgroundImage: `linear-gradient(to top, ${genreTheme.spectrumLow}, ${genreTheme.spectrumMid}, ${genreTheme.spectrumHigh})`,
                            }}
                            className="w-full rounded-t-sm shadow-sm"
                          />
                        </div>
                      );
                    })}
                  </div>

                  {/* Mirror Reflection Horizon */}
                  <div
                    style={{ backgroundColor: genreTheme.accentHex }}
                    className="h-[1.5px] w-full opacity-55 my-1"
                  />

                  {/* Reflected Lower Spectrum */}
                  <div
                    aria-hidden="true"
                    className="flex items-start justify-between gap-1.5 h-16 px-2 opacity-35"
                  >
                    {SPECTRUM_SEEDS.map((seed, idx) => {
                      const targetH = isPlaying ? Math.max(18, Math.round(seed * 85)) : 16;
                      return (
                        <motion.span
                          key={idx}
                          animate={
                            isPlaying
                              ? {
                                  height: [
                                    `${Math.max(14, targetH * 0.35)}%`,
                                    `${targetH}%`,
                                    `${Math.max(18, targetH * 0.55)}%`,
                                  ],
                                }
                              : { height: '18%' }
                          }
                          transition={{
                            repeat: Infinity,
                            duration: 0.62 + (idx % 6) * 0.12,
                            ease: 'easeInOut',
                          }}
                          style={{
                            backgroundImage: `linear-gradient(to bottom, ${genreTheme.spectrumMid}, transparent)`,
                          }}
                          className="flex-1 rounded-b-sm"
                        />
                      );
                    })}
                  </div>
                </div>
              ) : visualizerMode === 'waveform' ? (
                /* MODE 2 — PHONE 1 ("Better Man"): Rainbow Prism Waveform + Start time / End time A-B Loop Cutter */
                <div className="w-full px-2 space-y-4">
                  {/* Time Ruler Header */}
                  <div className="flex justify-between font-mono text-[10px] text-white/60 px-1">
                    <span>00:00</span>
                    <span>{formatTime(maxVal * 0.33)}</span>
                    <span>{formatTime(maxVal * 0.66)}</span>
                    <span>{formatTime(maxVal)}</span>
                  </div>

                  <div className="relative h-44 bg-black/35 rounded-2xl border border-white/15 px-3 flex items-center justify-between gap-[3px] overflow-hidden">
                    <div
                      aria-hidden="true"
                      className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-3 bg-white/30 blur-md pointer-events-none"
                    />
                    {SPECTRUM_SEEDS.map((seed, idx) => {
                      const barColor = PRISM_COLORS[idx % PRISM_COLORS.length];
                      const targetH = isPlaying ? Math.max(24, Math.round(seed * 95)) : 22;
                      return (
                        <motion.span
                          key={idx}
                          animate={
                            isPlaying
                              ? {
                                  height: [
                                    `${Math.max(20, targetH * 0.45)}%`,
                                    `${targetH}%`,
                                    `${Math.max(25, targetH * 0.65)}%`,
                                  ],
                                }
                              : { height: `${18 + (idx % 5) * 6}%` }
                          }
                          transition={{
                            repeat: Infinity,
                            duration: 0.58 + (idx % 5) * 0.13,
                            ease: 'easeInOut',
                          }}
                          style={{
                            backgroundColor: barColor,
                            boxShadow: `0 0 10px ${barColor}`,
                          }}
                          className="flex-1 rounded-full"
                        />
                      );
                    })}
                  </div>

                  {/* A-B Segment Loop Controls (Directly inspired by Phone 1 "Better Man": Start time / Length / End time) */}
                  {!isRadio && (
                    <div className="p-3.5 rounded-2xl bg-black/30 border border-white/15 space-y-3">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-1.5 font-mono text-white/80">
                          <button
                            type="button"
                            onClick={() => seek(Math.max(0, currentTime - 0.5))}
                            aria-label="Retroceder 0.5 segundos"
                            className="w-6 h-6 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-2 font-bold text-white">
                            {currentTime.toFixed(1)}s
                          </span>
                          <button
                            type="button"
                            onClick={() => seek(Math.min(maxVal, currentTime + 0.5))}
                            aria-label="Avanzar 0.5 segundos"
                            className="w-6 h-6 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        {hasActiveLoop && (
                          <button
                            type="button"
                            onClick={clearLoop}
                            className="text-[11px] font-mono text-amber-300 underline cursor-pointer"
                          >
                            Limpiar bucle A-B
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-3 gap-2 items-center text-center">
                        <button
                          type="button"
                          onClick={() => setLoopStart(Number(currentTime.toFixed(1)))}
                          style={{
                            backgroundColor:
                              loopStart !== null ? genreTheme.accentHex : 'rgba(255,255,255,0.12)',
                            color: loopStart !== null ? '#0f172a' : '#ffffff',
                          }}
                          className="py-2 px-3 rounded-xl font-mono text-xs font-bold transition-all cursor-pointer"
                        >
                          Start time
                          <span className="block text-[10px] opacity-80">
                            {loopStart !== null ? `${loopStart.toFixed(1)}s` : 'Marcar A'}
                          </span>
                        </button>

                        <div className="font-mono text-xs text-white/85">
                          <span className="block font-bold text-sm">
                            {formatTime(loopLength)}
                          </span>
                          <span className="text-[10px] text-white/60">Length</span>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            setLoopEnd(
                              Number(
                                Math.max((loopStart ?? 0) + 1.5, currentTime).toFixed(1),
                              ),
                            )
                          }
                          style={{
                            backgroundColor:
                              loopEnd !== null ? genreTheme.accentHex : 'rgba(255,255,255,0.12)',
                            color: loopEnd !== null ? '#0f172a' : '#ffffff',
                          }}
                          className="py-2 px-3 rounded-xl font-mono text-xs font-bold transition-all cursor-pointer"
                        >
                          End time
                          <span className="block text-[10px] opacity-80">
                            {loopEnd !== null ? `${loopEnd.toFixed(1)}s` : 'Marcar B'}
                          </span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                /* MODE 3 — STUDIO DSP, EQUALIZER PRESETS, PLAYBACK SPEED & SLEEP TIMER */
                <div className="w-full px-2 space-y-4">
                  {/* 5-Band EQ Curve Visualizer */}
                  <div className="p-4 rounded-2xl bg-black/35 border border-white/15 space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="font-mono text-[10px] uppercase tracking-widest text-white/65">
                          STUDIO ACOUSTIC DSP
                        </span>
                        <h3 className="font-display text-lg font-bold text-white">
                          {currentEq.label}
                        </h3>
                        <p className="text-xs text-white/70">{currentEq.subtitle}</p>
                      </div>
                      <span
                        style={{ color: genreTheme.accentHex }}
                        className="font-mono text-xs font-bold"
                      >
                        24-BIT / HD
                      </span>
                    </div>

                    {/* 5 Band Sliders Visual */}
                    <div className="grid grid-cols-5 gap-3 pt-2 pb-1 text-center">
                      {currentEq.bands.map((dbVal, i) => {
                        const pct = Math.round(((dbVal + 6) / 12) * 100);
                        return (
                          <div key={EQ_BAND_LABELS[i]} className="flex flex-col items-center gap-2">
                            <span className="font-mono text-[10px] text-white/80">
                              {dbVal > 0 ? `+${dbVal}` : dbVal}dB
                            </span>
                            <div className="w-2.5 h-24 rounded-full bg-white/15 relative overflow-hidden flex items-end">
                              <motion.div
                                animate={{ height: `${pct}%` }}
                                transition={{ duration: 0.35 }}
                                style={{ backgroundColor: genreTheme.accentHex }}
                                className="w-full rounded-full"
                              />
                            </div>
                            <span className="font-mono text-[10px] text-white/65">
                              {EQ_BAND_LABELS[i]}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {/* EQ Preset Chips */}
                    <div className="flex flex-wrap gap-1.5 pt-2 border-t border-white/10">
                      {(Object.keys(EQ_PRESETS) as EqPresetId[]).map((id) => {
                        const p = EQ_PRESETS[id];
                        const active = eqPresetId === id;
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={() => setEqPresetId(id)}
                            style={
                              active
                                ? { backgroundColor: genreTheme.accentHex, color: '#0f172a' }
                                : undefined
                            }
                            className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                              active
                                ? 'shadow-sm'
                                : 'bg-white/10 text-white/80 hover:bg-white/20'
                            }`}
                          >
                            {p.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Playback Speed & Sleep Timer Row */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-3.5 rounded-2xl bg-black/30 border border-white/15 space-y-2">
                      <div className="flex items-center gap-1.5 font-mono text-[11px] text-white/75 uppercase">
                        <Gauge className="w-3.5 h-3.5" style={{ color: genreTheme.accentHex }} />
                        <span>Velocidad / Pitch</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {SPEED_OPTIONS.map((spd) => (
                          <button
                            key={spd}
                            type="button"
                            onClick={() => setPlaybackRate(spd)}
                            style={
                              playbackRate === spd
                                ? { backgroundColor: genreTheme.accentHex, color: '#0f172a' }
                                : undefined
                            }
                            className={`flex-1 py-1.5 rounded-lg font-mono text-xs font-bold cursor-pointer ${
                              playbackRate === spd ? '' : 'bg-white/10 text-white/80'
                            }`}
                          >
                            {spd}x
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-black/30 border border-white/15 space-y-2">
                      <div className="flex items-center gap-1.5 font-mono text-[11px] text-white/75 uppercase">
                        <Clock className="w-3.5 h-3.5" style={{ color: genreTheme.accentHex }} />
                        <span>Sleep Timer</span>
                      </div>
                      <div className="flex items-center gap-1">
                        {SLEEP_OPTIONS.map((opt) => (
                          <button
                            key={opt.label}
                            type="button"
                            onClick={() => setSleepTimer(opt.value)}
                            style={
                              sleepTimerMinutes === opt.value
                                ? { backgroundColor: genreTheme.accentHex, color: '#0f172a' }
                                : undefined
                            }
                            className={`flex-1 py-1.5 rounded-lg font-mono text-[11px] font-bold cursor-pointer ${
                              sleepTimerMinutes === opt.value ? '' : 'bg-white/10 text-white/80'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Active Metadata Pill */}
              <div className="mt-4 inline-flex flex-wrap items-center justify-center gap-2 px-4 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-mono">
                <Sparkles className="w-3.5 h-3.5" style={{ color: genreTheme.accentHex }} />
                <span>{genreTheme.label.toUpperCase()}</span>
                <span>·</span>
                <span>{currentEq.label}</span>
                {playbackRate !== 1 && (
                  <>
                    <span>·</span>
                    <span style={{ color: genreTheme.accentHex }}>{playbackRate}x</span>
                  </>
                )}
                {sleepTimerMinutes && (
                  <>
                    <span>·</span>
                    <span className="text-amber-300">⏱ {sleepTimerMinutes}m</span>
                  </>
                )}
              </div>
            </div>

            {/* Bottom Controls Section */}
            <div className="relative z-10 space-y-4 pb-2 max-w-md mx-auto w-full">
              <div className="flex items-center justify-between px-1 relative">
                <div className="flex items-center gap-2.5">
                  {activeMedia.track && (
                    <button
                      type="button"
                      onClick={() => toggleFavorite(activeMedia.track!)}
                      aria-label={saved ? 'Quitar de favoritos' : 'Añadir a favoritos'}
                      className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center cursor-pointer transition-transform active:scale-90"
                    >
                      <Heart
                        className={`w-5 h-5 ${
                          saved ? 'fill-rose-500 text-rose-500' : 'text-white/80'
                        }`}
                      />
                    </button>
                  )}

                  {activeMedia.track && (
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setShowPlaylistPicker((v) => !v)}
                        aria-label="Guardar en una playlist"
                        className="h-10 px-3.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-medium text-white flex items-center gap-1.5 cursor-pointer"
                      >
                        <FolderPlus className="w-4 h-4" />
                        <span>A Playlist</span>
                      </button>

                      {showPlaylistPicker && (
                        <div className="absolute bottom-12 left-0 w-56 rounded-2xl bg-slate-950/95 border border-white/20 p-2.5 shadow-2xl z-30 space-y-1">
                          <div className="text-[10px] font-mono uppercase text-white/60 px-2 py-1">
                            Guardar en playlist:
                          </div>
                          {playlists.map((pl) => (
                            <button
                              key={pl.id}
                              type="button"
                              onClick={() => {
                                addTrackToPlaylist(pl.id, activeMedia.track!);
                                setShowPlaylistPicker(false);
                              }}
                              className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs text-white hover:bg-white/15 truncate cursor-pointer"
                            >
                              {pl.name} ({pl.tracks.length})
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {activeMedia.track && (
                    <button
                      type="button"
                      onClick={() => {
                        setMobileExpanded(false);
                        onOpenActiveArticle();
                      }}
                      className="h-10 px-3.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-medium text-white flex items-center gap-1.5 cursor-pointer"
                    >
                      <PlusCircle className="w-4 h-4" />
                      <span>Letra y Ficha</span>
                    </button>
                  )}
                </div>

                <span className="font-mono text-xs text-white/75">{genreTheme.freqMhz}</span>
              </div>

              {/* Golden Scrubber Bar */}
              {!isRadio && (
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs text-white/80 w-11">
                    {formatTime(currentTime)}
                  </span>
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
                    className="relative flex items-center select-none touch-none flex-1 h-6 cursor-pointer"
                  >
                    <Slider.Track className="bg-white/25 relative grow rounded-full h-1">
                      <Slider.Range
                        style={{ backgroundColor: genreTheme.accentHex }}
                        className="absolute h-full rounded-full"
                      />
                    </Slider.Track>
                    <Slider.Thumb
                      aria-label="Posición de reproducción"
                      style={{ backgroundColor: genreTheme.accentHex }}
                      className="block w-4 h-4 rounded-full shadow-md border-2 border-white"
                    />
                  </Slider.Root>
                  <span className="font-mono text-xs text-white/80 w-11 text-right">
                    {formatTime(duration)}
                  </span>
                </div>
              )}

              {/* Transport Buttons Row */}
              <div className="flex items-center justify-between px-2 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    setVisualizerMode((m) =>
                      m === 'spectrum' ? 'waveform' : m === 'waveform' ? 'dsp' : 'spectrum',
                    )
                  }
                  aria-label="Cambiar vista del reproductor"
                  className="w-10 h-10 rounded-full flex items-center justify-center text-white/75 hover:text-white cursor-pointer"
                >
                  <Repeat className="w-5 h-5" />
                </button>

                <button
                  type="button"
                  onClick={() => void playPrev()}
                  disabled={isRadio || queue.length <= 1}
                  aria-label="Pista anterior"
                  className="w-12 h-12 rounded-full flex items-center justify-center text-white disabled:opacity-35 cursor-pointer"
                >
                  <SkipBack className="w-6 h-6 fill-current" />
                </button>

                <button
                  type="button"
                  onClick={() => void togglePlayPause()}
                  aria-label={isPlaying ? 'Pausar' : 'Reproducir'}
                  style={{ backgroundColor: genreTheme.accentHex }}
                  className="w-16 h-16 rounded-full text-slate-950 flex items-center justify-center shadow-xl transition-transform active:scale-95 cursor-pointer"
                >
                  {isPlaying ? (
                    <Pause className="w-7 h-7 fill-current" />
                  ) : (
                    <Play className="w-7 h-7 fill-current ml-0.5" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => void playNext()}
                  disabled={isRadio || queue.length <= 1}
                  aria-label="Siguiente pista"
                  className="w-12 h-12 rounded-full flex items-center justify-center text-white disabled:opacity-35 cursor-pointer"
                >
                  <SkipForward className="w-6 h-6 fill-current" />
                </button>

                <button
                  type="button"
                  onClick={() => setMobileExpanded(false)}
                  aria-label="Cerrar vista expandida"
                  className="w-10 h-10 rounded-full flex items-center justify-center text-white/75 hover:text-white cursor-pointer"
                >
                  <ListMusic className="w-5 h-5" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* DOCKED BOTTOM MINI-PLAYER BAR */}
      <aside
        aria-label="Consola de reproducción"
        className="fixed bottom-[calc(4rem+env(safe-area-inset-bottom,0px))] lg:bottom-4 inset-x-0 lg:inset-x-4 z-40 pointer-events-none"
      >
        <div
          style={{
            backgroundImage: `linear-gradient(120deg, ${genreTheme.surfaceTint}, ${activeTint}, transparent 75%)`,
            borderColor: genreTheme.cardBorder,
          }}
          className="pointer-events-auto max-w-5xl mx-auto lg:rounded-card bg-elevated/95 backdrop-blur-xl border-t lg:border shadow-player overflow-hidden genre-smooth-bg"
        >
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
                <Slider.Range
                  style={{ backgroundColor: genreTheme.accentHex }}
                  className="absolute h-full transition-colors duration-500"
                />
              </Slider.Track>
              <Slider.Thumb
                aria-label="Posición de reproducción"
                style={{ backgroundColor: genreTheme.accentHex }}
                className="block w-4 h-4 rounded-full border-2 border-elevated shadow-sm opacity-90 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 transition-opacity"
              />
            </Slider.Root>
          )}

          <div
            className={`px-3.5 sm:px-5 flex items-center justify-between gap-3 ${
              isRadio ? 'py-3' : 'pb-2.5 pt-1'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0 flex-1">
              {activeMedia.track?.caratula ? (
                <button
                  type="button"
                  onClick={() => setMobileExpanded(true)}
                  aria-label="Abrir consola HD-Audio"
                  className="w-12 h-12 rounded-media overflow-hidden border shrink-0 cursor-pointer relative shadow-sm transition-colors"
                  style={{
                    borderColor: isPlaying ? genreTheme.accentHex : undefined,
                  }}
                >
                  <img
                    src={activeMedia.track.caratula}
                    alt={activeMedia.title}
                    className="w-full h-full object-cover"
                  />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setMobileExpanded(true)}
                  aria-label="Abrir consola HD-Audio"
                  className="w-12 h-12 rounded-media bg-surface border border-hairline flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <div className="flex items-end gap-0.5 h-4" aria-hidden="true">
                    {[0.4, 0.9, 0.6].map((h, i) => (
                      <motion.span
                        key={i}
                        animate={isPlaying ? { scaleY: [h, 1, 0.35, h] } : { scaleY: 0.35 }}
                        transition={
                          isPlaying ? { repeat: Infinity, duration: 0.9 + i * 0.15 } : { duration: 0.2 }
                        }
                        style={{ backgroundColor: genreTheme.accentHex }}
                        className="w-1 h-full rounded-full origin-bottom"
                      />
                    ))}
                  </div>
                </button>
              )}

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 mb-0.5">
                  <Badge tone={isRadio ? 'studio' : 'accent'} className="!text-[10px] !py-0">
                    {isPlaying && (
                      <span
                        className="inline-flex items-end gap-[2px] h-2.5 mr-0.5"
                        aria-hidden="true"
                      >
                        {[0.5, 1, 0.65].map((h, i) => (
                          <motion.span
                            key={i}
                            animate={{ scaleY: [h, 1, 0.3, h] }}
                            transition={{ repeat: Infinity, duration: 0.8 + i * 0.14 }}
                            style={{ backgroundColor: genreTheme.accentHex }}
                            className="w-[2px] h-full rounded-full origin-bottom"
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
                  {hasActiveLoop && (
                    <span className="font-mono text-[10px] text-accent font-bold">
                      LOOP A-B
                    </span>
                  )}
                </div>

                <div className="flex items-baseline gap-2 truncate">
                  <button
                    type="button"
                    onClick={() => setMobileExpanded(true)}
                    className="font-display text-base sm:text-lg font-semibold text-ink hover:text-accent transition-colors truncate cursor-pointer text-left"
                  >
                    {activeMedia.title}
                  </button>
                  <span className="hidden sm:inline text-xs text-muted truncate">
                    {activeMedia.subtitle}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileExpanded(true)}
                  className="sm:hidden text-[11px] text-muted truncate flex items-center gap-1 cursor-pointer"
                >
                  <span className="truncate">{activeMedia.subtitle} · Consola HD &amp; DSP</span>
                  <ChevronUp className="w-3 h-3 shrink-0" />
                </button>
                {audioError && (
                  <p role="status" aria-live="polite" className="text-[11px] text-accent truncate mt-0.5">
                    {audioError}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1 sm:gap-2 shrink-0">
              <Button
                variant="icon"
                onClick={() => setMobileExpanded(true)}
                aria-label="Abrir espectro HD-Audio y DSP"
                className="!border-transparent !bg-transparent"
              >
                <Waves className="w-4 h-4" style={{ color: genreTheme.accentHex }} />
              </Button>

              {!isRadio && queue.length > 1 && (
                <Button
                  variant="icon"
                  onClick={() => void playPrev()}
                  aria-label="Pista anterior"
                  className="hidden sm:inline-flex !border-transparent !bg-transparent"
                >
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
                {isPlaying ? (
                  <Pause className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Play className="w-4 h-4" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">{isPlaying ? 'Pausar' : 'Escuchar'}</span>
              </Button>

              {!isRadio && queue.length > 1 && (
                <Button
                  variant="icon"
                  onClick={() => void playNext()}
                  aria-label="Siguiente pista"
                  className="!border-transparent !bg-transparent"
                >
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
                                <div
                                  className={`text-sm font-medium truncate ${
                                    current ? 'text-accent' : 'text-ink group-hover:text-accent'
                                  }`}
                                >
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
                  {volume === 0 ? (
                    <VolumeX className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Volume2 className="w-4 h-4" aria-hidden="true" />
                  )}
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
    </>
  );
};
