import React from 'react';
import {
  BookOpen,
  Heart,
  ListMusic,
  Pause,
  Play,
  Radio,
  Sliders,
  Sparkles,
} from 'lucide-react';
import { motion } from 'motion/react';
import { EQ_PRESETS, usePlayer } from '../state/PlayerContext';
import type { Track } from '../types';

interface SpotifyRightNowPlayingProps {
  onOpenArticle: (track: Track) => void;
}

const MINI_BARS = [0.35, 0.72, 0.54, 0.92, 0.61, 0.85, 0.44, 0.95, 0.68, 0.5, 0.82, 0.48, 0.76, 0.4];

export const SpotifyRightNowPlaying: React.FC<SpotifyRightNowPlayingProps> = ({
  onOpenArticle,
}) => {
  const {
    activeMedia,
    isPlaying,
    togglePlayPause,
    playTrack,
    queue,
    genreTheme,
    eqPresetId,
    toggleFavorite,
    isFavorite,
  } = usePlayer();

  if (!activeMedia) return null;

  const isRadio = activeMedia.kind === 'radio';
  const saved = activeMedia.track ? isFavorite(activeMedia.track.id) : false;
  const currentEq = EQ_PRESETS[eqPresetId] || EQ_PRESETS.flat;
  const nextTracks = queue.filter((t) => t.id !== activeMedia.id).slice(0, 4);

  return (
    <aside
      aria-label="Vista Sonando Ahora"
      className="hidden xl:flex flex-col w-[300px] 2xl:w-[330px] shrink-0 rounded-card bg-elevated border border-hairline/70 overflow-hidden select-none"
    >
      {/* Top Genre Gradient Header */}
      <div
        style={{ backgroundImage: genreTheme.bgGradient }}
        className="p-4 text-white space-y-3 genre-smooth-bg"
      >
        <div className="flex items-center justify-between">
          <span className="font-mono text-[10px] uppercase tracking-widest text-white/80 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" style={{ color: genreTheme.accentHex }} />
            <span>{isRadio ? 'RADIO FM EN VIVO' : genreTheme.label}</span>
          </span>
          <span
            style={{ color: genreTheme.accentHex }}
            className="font-mono text-xs font-bold"
          >
            {genreTheme.freqMhz}
          </span>
        </div>

        {/* Large Cover Artwork */}
        <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-black/40 border border-white/15 shadow-lg group">
          {activeMedia.track?.caratula ? (
            <img
              src={activeMedia.track.caratula}
              alt={activeMedia.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-white/80">
              <Radio className="w-12 h-12" style={{ color: genreTheme.accentHex }} />
              <span className="font-mono text-xs">{genreTheme.freqMhz}</span>
            </div>
          )}

          {/* Floating Play/Pause Overlay */}
          <button
            type="button"
            onClick={() => void togglePlayPause()}
            aria-label={isPlaying ? 'Pausar' : 'Reproducir'}
            style={{ backgroundColor: genreTheme.accentHex }}
            className="absolute bottom-3 right-3 w-12 h-12 rounded-full text-slate-950 shadow-xl flex items-center justify-center transition-transform hover:scale-105 active:scale-95 cursor-pointer"
          >
            {isPlaying ? (
              <Pause className="w-5 h-5 fill-current" />
            ) : (
              <Play className="w-5 h-5 fill-current ml-0.5" />
            )}
          </button>
        </div>

        {/* Title, Artist & Favorite Heart */}
        <div className="flex items-start justify-between gap-2 pt-1">
          <div className="min-w-0">
            <h3 className="font-display text-lg font-bold text-white leading-snug truncate">
              {activeMedia.title}
            </h3>
            <p className="text-xs text-white/75 truncate">{activeMedia.subtitle}</p>
          </div>
          {activeMedia.track && (
            <button
              type="button"
              onClick={() => toggleFavorite(activeMedia.track!)}
              aria-label={saved ? 'Quitar de favoritos' : 'Guardar en favoritos'}
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer shrink-0"
            >
              <Heart
                className={`w-4 h-4 ${saved ? 'fill-rose-500 text-rose-500' : ''}`}
              />
            </button>
          )}
        </div>

        {/* Mini Live Reflected Spectrum Strip */}
        <div className="p-2.5 rounded-xl bg-black/30 border border-white/10">
          <div className="flex items-end justify-between gap-1 h-10">
            {MINI_BARS.map((seed, i) => (
              <motion.span
                key={i}
                animate={
                  isPlaying
                    ? {
                        height: [
                          `${Math.round(seed * 35)}%`,
                          `${Math.round(seed * 100)}%`,
                          `${Math.round(seed * 55)}%`,
                        ],
                      }
                    : { height: '20%' }
                }
                transition={{
                  repeat: Infinity,
                  duration: 0.62 + (i % 5) * 0.12,
                  ease: 'easeInOut',
                }}
                style={{
                  backgroundImage: `linear-gradient(to top, ${genreTheme.spectrumLow}, ${genreTheme.spectrumHigh})`,
                }}
                className="flex-1 rounded-t-sm"
              />
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Cards: Credits / Lyrics Button, Active DSP & Next in Queue */}
      <div className="p-4 space-y-4 flex-1 overflow-y-auto">
        {activeMedia.track && (
          <div className="p-3.5 rounded-xl bg-surface/80 border border-hairline space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-ink">Créditos &amp; Letra</span>
              <span className="font-mono text-[10px] text-muted uppercase">
                {activeMedia.track.mejorFuente.proveedor}
              </span>
            </div>
            <p className="text-xs text-muted">
              {activeMedia.track.artista}
              {activeMedia.track.album ? ` · ${activeMedia.track.album}` : ''}
            </p>
            <button
              type="button"
              onClick={() => onOpenArticle(activeMedia.track!)}
              style={{ borderColor: genreTheme.accentHex }}
              className="w-full py-2 px-3 rounded-full border text-xs font-semibold text-ink hover:bg-elevated flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" style={{ color: genreTheme.accentHex }} />
              <span>Abrir letra sincronizada y ficha</span>
            </button>
          </div>
        )}

        {/* Active Acoustic DSP Card */}
        <div className="p-3.5 rounded-xl bg-surface/80 border border-hairline space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-ink flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5" style={{ color: genreTheme.accentHex }} />
              <span>Perfil Acústico DSP</span>
            </span>
            <span className="font-mono text-[10px] text-muted">24-BIT</span>
          </div>
          <div className="text-xs font-medium" style={{ color: genreTheme.accentHex }}>
            {currentEq.label}
          </div>
          <p className="text-[11px] text-muted">{currentEq.subtitle}</p>
        </div>

        {/* Next in Queue Card (Spotify "Siguiente en la cola") */}
        {nextTracks.length > 0 && (
          <div className="p-3.5 rounded-xl bg-surface/80 border border-hairline space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-ink flex items-center gap-1.5">
                <ListMusic className="w-3.5 h-3.5" />
                <span>Siguiente en la cola</span>
              </span>
            </div>
            <div className="space-y-2">
              {nextTracks.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => void playTrack(t, queue)}
                  className="w-full flex items-center gap-2.5 text-left p-1.5 rounded-lg hover:bg-elevated transition-colors cursor-pointer group"
                >
                  {t.caratula ? (
                    <img
                      src={t.caratula}
                      alt={t.titulo}
                      className="w-9 h-9 rounded-md object-cover shrink-0"
                    />
                  ) : (
                    <div className="w-9 h-9 rounded-md bg-elevated shrink-0" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-ink group-hover:text-accent truncate">
                      {t.titulo}
                    </div>
                    <div className="text-[11px] text-muted truncate">{t.artista}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};

