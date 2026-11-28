import React from 'react';
import { Radio as RadioIcon, Signal, Sparkles, Wifi } from 'lucide-react';
import { motion } from 'motion/react';
import type { GenreTheme } from '../design-tokens/genreThemes';

interface RadioFrequencyVisualizerProps {
  genreTheme: GenreTheme;
  stationName?: string;
  countryLabel?: string;
  bitrate?: number;
  isPlaying: boolean;
  isTuning?: boolean;
}

const RF_BAR_SEEDS = [
  0.32, 0.55, 0.78, 0.45, 0.92, 0.64, 0.38, 0.85, 0.96, 0.71, 0.48, 0.89,
  0.62, 0.94, 0.52, 0.76, 0.88, 0.41, 0.69, 0.95, 0.58, 0.82, 0.47, 0.73,
  0.91, 0.61, 0.36, 0.79, 0.66, 0.44,
];

const DIAL_TICKS = Array.from({ length: 41 }, (_, i) => 88 + i * 0.5);

export const RadioFrequencyVisualizer: React.FC<RadioFrequencyVisualizerProps> = ({
  genreTheme,
  stationName,
  countryLabel,
  bitrate,
  isPlaying,
  isTuning = false,
}) => {
  const numericFreq = Number.parseFloat(genreTheme.freqMhz) || 98.5;
  const dialPercentage = Math.max(4, Math.min(96, ((numericFreq - 88) / 20) * 100));

  return (
    <div
      style={{
        backgroundImage: genreTheme.bgGradient,
        borderColor: genreTheme.cardBorder,
        boxShadow: `0 18px 42px -10px ${genreTheme.glowColor}`,
      }}
      className="relative rounded-2xl border p-5 sm:p-6 text-white overflow-hidden transition-all duration-700"
    >
      {/* Ambient RF Halo */}
      <div
        aria-hidden="true"
        style={{ background: genreTheme.glowColor }}
        className="pointer-events-none absolute -top-20 -right-20 w-72 h-72 rounded-full blur-3xl opacity-60 transition-all duration-700"
      />

      {/* Top Telemetry Bar */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/15">
        <div className="flex items-center gap-2.5">
          <div
            style={{ backgroundColor: genreTheme.accentHex }}
            className="w-9 h-9 rounded-xl text-slate-950 flex items-center justify-center shadow-md transition-colors duration-500"
          >
            <RadioIcon className={`w-5 h-5 ${isPlaying ? 'animate-pulse' : ''}`} aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-white/80">
              <span>RF SPECTRUM TUNER</span>
              <span>·</span>
              <span style={{ color: genreTheme.accentHex }} className="font-bold">
                {genreTheme.freqMhz} FM
              </span>
            </div>
            <div className="font-display text-lg sm:text-xl font-bold tracking-tight text-white truncate max-w-[260px] sm:max-w-md">
              {stationName || `Banda ${genreTheme.label} · En el aire`}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span
            style={{
              borderColor: genreTheme.accentHex,
              backgroundColor: isPlaying ? genreTheme.accentHex : 'rgba(255,255,255,0.1)',
              color: isPlaying ? '#0f172a' : '#ffffff',
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-mono font-semibold tracking-wider uppercase transition-all duration-500"
          >
            <Wifi className={`w-3.5 h-3.5 ${isPlaying ? 'animate-ping' : ''}`} aria-hidden="true" />
            <span>{isTuning ? 'SINTONIZANDO…' : isPlaying ? 'SEÑAL EN DIRECTO' : 'EN ESPERA'}</span>
          </span>
          {bitrate ? (
            <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/30 border border-white/15 font-mono text-[11px] text-white/85">
              <Signal className="w-3 h-3" aria-hidden="true" />
              {bitrate} kbps
            </span>
          ) : null}
        </div>
      </div>

      {/* Center Animated Radio-Frequency Carrier Wave + Reflected Multi-Band Equalizer */}
      <div className="relative z-10 my-5 py-4 px-3 rounded-xl bg-black/35 border border-white/10 backdrop-blur-md overflow-hidden">
        {/* Animated SVG Dual Sine Carrier Wave (Radiofrequency Modulation) */}
        <svg
          viewBox="0 0 600 90"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="absolute inset-0 w-full h-full opacity-45 pointer-events-none"
        >
          <defs>
            <linearGradient id="rfWaveGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={genreTheme.spectrumLow} stopOpacity="0.2" />
              <stop offset="50%" stopColor={genreTheme.accentHex} stopOpacity="0.95" />
              <stop offset="100%" stopColor={genreTheme.spectrumHigh} stopOpacity="0.2" />
            </linearGradient>
          </defs>
          <path
            d="M 0 45 Q 37.5 10, 75 45 T 150 45 T 225 45 T 300 45 T 375 45 T 450 45 T 525 45 T 600 45"
            fill="none"
            stroke="url(#rfWaveGrad)"
            strokeWidth="2.5"
            className={isPlaying || isTuning ? 'rf-carrier-wave-fast' : 'rf-carrier-wave-idle'}
          />
          <path
            d="M 0 45 Q 50 78, 100 45 T 200 45 T 300 45 T 400 45 T 500 45 T 600 45"
            fill="none"
            stroke={genreTheme.accentSecondaryHex}
            strokeWidth="1.5"
            strokeDasharray="4 4"
            className={isPlaying || isTuning ? 'rf-carrier-wave-slow' : ''}
          />
        </svg>

        {/* Main Upper Spectrum Bars + Peak Dots (Like Phone 1 & Phone 2 in Reference Image) */}
        <div className="relative z-10 flex items-end justify-between gap-[3px] sm:gap-1.5 h-20 px-1">
          {RF_BAR_SEEDS.map((seed, idx) => {
            const activeAnim = isPlaying || isTuning;
            const targetHeight = activeAnim ? Math.max(22, Math.round(seed * 100)) : 18 + (idx % 5) * 6;
            return (
              <div key={idx} className="flex-1 flex flex-col items-center justify-end h-full gap-1">
                {/* Floating Peak Dot */}
                <motion.span
                  animate={
                    activeAnim
                      ? {
                          y: [0, -6, 0],
                          opacity: [0.65, 1, 0.65],
                        }
                      : { y: 0, opacity: 0.4 }
                  }
                  transition={{
                    repeat: Infinity,
                    duration: 0.75 + (idx % 5) * 0.16,
                    ease: 'easeInOut',
                  }}
                  style={{ backgroundColor: genreTheme.accentHex }}
                  className="w-1.5 h-1.5 rounded-full shrink-0 shadow-sm"
                />
                {/* Glowing Spectrum Bar */}
                <motion.span
                  animate={
                    activeAnim
                      ? {
                          height: [
                            `${Math.max(18, targetHeight * 0.45)}%`,
                            `${targetHeight}%`,
                            `${Math.max(24, targetHeight * 0.65)}%`,
                          ],
                        }
                      : { height: `${14 + (idx % 4) * 5}%` }
                  }
                  transition={{
                    repeat: Infinity,
                    duration: 0.65 + (idx % 6) * 0.14,
                    ease: 'easeInOut',
                  }}
                  style={{
                    backgroundImage: `linear-gradient(to top, ${genreTheme.spectrumLow}, ${genreTheme.spectrumMid}, ${genreTheme.spectrumHigh})`,
                  }}
                  className="w-full rounded-t-sm transition-colors duration-500"
                />
              </div>
            );
          })}
        </div>

        {/* Center Horizon Line */}
        <div
          style={{ backgroundColor: genreTheme.accentHex }}
          className="h-[1.5px] w-full opacity-60 my-0.5 shadow-sm"
        />

        {/* Reflected Lower Spectrum Bars (Mirror Reflection Effect from Reference Image Phone 2) */}
        <div
          aria-hidden="true"
          className="relative z-10 flex items-start justify-between gap-[3px] sm:gap-1.5 h-7 px-1 opacity-35"
        >
          {RF_BAR_SEEDS.map((seed, idx) => {
            const activeAnim = isPlaying || isTuning;
            const targetHeight = activeAnim ? Math.max(20, Math.round(seed * 85)) : 15;
            return (
              <motion.span
                key={idx}
                animate={
                  activeAnim
                    ? {
                        height: [
                          `${Math.max(15, targetHeight * 0.4)}%`,
                          `${targetHeight}%`,
                          `${Math.max(20, targetHeight * 0.6)}%`,
                        ],
                      }
                    : { height: '20%' }
                }
                transition={{
                  repeat: Infinity,
                  duration: 0.65 + (idx % 6) * 0.14,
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

      {/* Bottom FM Analog-Digital Frequency Scale & Sweeping Needle */}
      <div className="relative z-10 pt-1">
        <div className="relative h-8 bg-black/30 rounded-lg border border-white/10 px-3 flex items-center justify-between overflow-hidden">
          {/* Frequency Ticks */}
          {DIAL_TICKS.map((mhz, i) => {
            const isMajor = i % 4 === 0;
            return (
              <div key={mhz} className="flex flex-col items-center">
                <span
                  className={`w-[1.5px] ${
                    isMajor ? 'h-3 bg-white/75' : 'h-1.5 bg-white/30'
                  } rounded-full`}
                />
                {isMajor && (
                  <span className="font-mono text-[9px] text-white/70 mt-0.5 hidden sm:inline">
                    {mhz}
                  </span>
                )}
              </div>
            );
          })}

          {/* Sweeping Glowing Tuner Needle */}
          <motion.div
            animate={{ left: `${dialPercentage}%` }}
            transition={{ type: 'spring', stiffness: 120, damping: 18 }}
            style={{
              backgroundColor: genreTheme.accentHex,
              boxShadow: `0 0 12px 2px ${genreTheme.accentHex}`,
            }}
            className="absolute top-0 bottom-0 w-1 rounded-full z-20"
          />
        </div>

        <div className="mt-2 flex items-center justify-between font-mono text-[11px] text-white/80">
          <span className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" style={{ color: genreTheme.accentHex }} aria-hidden="true" />
            <span>GÉNERO ACTIVO: {genreTheme.label.toUpperCase()}</span>
          </span>
          <span>{countryLabel || 'BANDA INTERNACIONAL FM / STREAM'}</span>
        </div>
      </div>
    </div>
  );
};

