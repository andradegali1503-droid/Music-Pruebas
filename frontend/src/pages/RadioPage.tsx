import React, { useCallback, useEffect, useState } from 'react';
import {
  Bookmark,
  Compass,
  Pause,
  Radio as RadioIcon,
  RotateCcw,
  Signal,
} from 'lucide-react';
import { motion } from 'motion/react';
import { RadioGridSkeleton } from '../components/EditorialSkeletons';
import { RadioFrequencyVisualizer } from '../components/RadioFrequencyVisualizer';
import { Badge, Button, Eyebrow, SurfaceCard } from '../components/ui/Primitives';
import { GENRE_THEMES, type GenreId } from '../design-tokens/genreThemes';
import { getRadioStations } from '../services/api';
import { usePlayer } from '../state/PlayerContext';
import type { RadioStation } from '../types';

const GENRES: Array<{ id: GenreId; label: string }> = [
  { id: 'jazz', label: 'Jazz' },
  { id: 'electronic', label: 'Electrónica' },
  { id: 'classical', label: 'Clásica' },
  { id: 'rock', label: 'Rock' },
  { id: 'indie', label: 'Indie' },
  { id: 'ambient', label: 'Ambient' },
  { id: 'soul', label: 'Soul' },
];

const COUNTRIES = [
  { code: '', label: 'Todos los países' },
  { code: 'ES', label: 'España' },
  { code: 'GB', label: 'Reino Unido' },
  { code: 'US', label: 'Estados Unidos' },
  { code: 'FR', label: 'Francia' },
  { code: 'DE', label: 'Alemania' },
  { code: 'JP', label: 'Japón' },
];

export const RadioPage: React.FC = () => {
  const {
    playRadio,
    togglePlayPause,
    activeMedia,
    isPlaying,
    isUnavailable,
    activeGenreId,
    setActiveGenreId,
    toggleFavoriteStation,
    isFavoriteStation,
  } = usePlayer();

  const [genre, setGenre] = useState<GenreId>(activeGenreId || 'jazz');
  const [country, setCountry] = useState('');
  const [stations, setStations] = useState<RadioStation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const currentGenreTheme = GENRE_THEMES[genre] || GENRE_THEMES.jazz;

  const handleSelectGenre = (nextGenre: GenreId) => {
    setGenre(nextGenre);
    setActiveGenreId(nextGenre);
  };

  const loadStations = useCallback(
    (signal?: AbortSignal) => {
      setLoading(true);
      setError(null);

      getRadioStations({ genre, country: country || undefined, limit: 18 }, signal)
        .then((res) => setStations(res.estaciones))
        .catch((err) => {
          if (!signal?.aborted) {
            setError(err instanceof Error ? err.message : 'No se pudieron cargar las emisoras');
          }
        })
        .finally(() => {
          if (!signal?.aborted) setLoading(false);
        });
    },
    [genre, country],
  );

  useEffect(() => {
    const controller = new AbortController();
    loadStations(controller.signal);
    return () => controller.abort();
  }, [loadStations]);

  const handleAutoScanFm = () => {
    const available = stations.filter((s) => s.disponible !== false && !isUnavailable(s.id));
    if (available.length === 0) return;
    const currentIdx = available.findIndex((s) => s.id === activeMedia?.id);
    const nextStation = available[(currentIdx + 1) % available.length];
    if (nextStation) void playRadio(nextStation);
  };

  const activeRadioStation =
    activeMedia?.kind === 'radio' ? activeMedia.station : undefined;

  return (
    <section
      aria-labelledby="radio-heading"
      className="max-w-7xl mx-auto px-4 sm:px-8 py-6 sm:py-10 space-y-8"
    >
      {/* Live Radiofrequency (RF) Animated Tuner & Spectrum Banner */}
      <RadioFrequencyVisualizer
        genreTheme={currentGenreTheme}
        stationName={activeRadioStation?.nombre}
        countryLabel={activeRadioStation?.pais}
        bitrate={activeRadioStation?.bitrate}
        isPlaying={Boolean(activeMedia?.kind === 'radio' && isPlaying)}
        isTuning={loading}
      />

      <div className="border-b border-hairline pb-5 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <Eyebrow tone="studio">Radiodifusión en directo · Banda FM / Digital</Eyebrow>
          <h2 id="radio-heading" className="font-display text-h2 font-bold text-ink mt-2">
            En el aire · {currentGenreTheme.label}
          </h2>
          <p className="text-sm sm:text-base text-muted mt-1 max-w-2xl">
            Cambia de género para transformar la atmósfera cromática, escanea el dial FM o fija tus
            emisoras favoritas en tu colección.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-sm">
          <Button
            variant="secondary"
            size="sm"
            onClick={handleAutoScanFm}
            disabled={loading || stations.length === 0}
          >
            <Compass className="w-3.5 h-3.5 text-studio" aria-hidden="true" />
            <span>Auto-Scan FM</span>
          </Button>

          <label htmlFor="radio-country" className="sr-only">
            Filtrar por país
          </label>
          <select
            id="radio-country"
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            className="min-h-[40px] rounded-full bg-elevated border border-hairline px-4 py-1.5 text-xs font-medium text-ink focus:border-accent"
          >
            {COUNTRIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Genre Chips with Per-Genre Color Accents and Smooth Transitions */}
      <div
        className="flex flex-wrap gap-2.5"
        role="group"
        aria-label="Filtrar emisoras por género"
      >
        {GENRES.map((g) => {
          const gTheme = GENRE_THEMES[g.id];
          const isSelected = genre === g.id;
          return (
            <button
              key={g.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => handleSelectGenre(g.id)}
              style={
                isSelected
                  ? {
                      backgroundImage: gTheme.bgGradient,
                      borderColor: gTheme.accentHex,
                      boxShadow: `0 6px 20px -4px ${gTheme.glowColor}`,
                    }
                  : undefined
              }
              className={`min-h-[42px] px-4 py-2 rounded-full text-xs font-semibold border transition-all duration-500 cursor-pointer flex items-center gap-2 ${
                isSelected
                  ? 'text-white scale-[1.03]'
                  : 'border-hairline bg-elevated text-muted hover:text-ink'
              }`}
            >
              <span
                style={{ backgroundColor: gTheme.accentHex }}
                className="w-2.5 h-2.5 rounded-full shrink-0"
              />
              <span>{g.label}</span>
              <span className="font-mono text-[10px] opacity-75">{gTheme.freqMhz}</span>
            </button>
          );
        })}
      </div>

      {loading ? (
        <RadioGridSkeleton count={6} />
      ) : error ? (
        <SurfaceCard className="p-5 border-accent/40 flex flex-wrap items-center justify-between gap-4">
          <span role="alert" className="text-sm text-ink">
            {error}
          </span>
          <Button variant="primary" size="sm" onClick={() => loadStations()}>
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reintentar</span>
          </Button>
        </SurfaceCard>
      ) : stations.length === 0 ? (
        <p className="text-sm text-muted italic py-8">
          No hay emisoras activas para esta combinación de país y género.
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {stations.map((st, idx) => {
            const active = activeMedia?.kind === 'radio' && activeMedia.id === st.id;
            const outOfService = st.disponible === false || isUnavailable(st.id);
            const pinned = isFavoriteStation(st.id);

            return (
              <SurfaceCard
                key={st.id}
                style={
                  active
                    ? {
                        backgroundImage: currentGenreTheme.bgGradient,
                        borderColor: currentGenreTheme.accentHex,
                        boxShadow: `0 14px 32px -8px ${currentGenreTheme.glowColor}`,
                      }
                    : {
                        backgroundImage: `linear-gradient(135deg, ${currentGenreTheme.surfaceTint}, transparent 75%)`,
                      }
                }
                className={`p-5 flex flex-col justify-between gap-4 genre-smooth-bg ${
                  outOfService
                    ? 'opacity-60'
                    : active
                      ? 'text-white'
                      : 'hover:border-ink/40'
                }`}
              >
                <div className="space-y-2">
                  <div
                    className={`flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.12em] ${
                      active ? 'text-white/80' : 'text-muted'
                    }`}
                  >
                    <span>
                      {String(idx + 1).padStart(2, '0')} · {st.pais || 'Internacional'}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Signal className="w-3 h-3" />
                      {st.codec || 'STREAM'} {st.bitrate ? `${st.bitrate}k` : ''}
                    </span>
                  </div>
                  <h3
                    className={`font-display text-xl font-semibold leading-snug ${
                      active ? 'text-white' : 'text-ink'
                    }`}
                  >
                    {st.nombre}
                  </h3>
                  {st.etiquetas.length > 0 && (
                    <p
                      className={`text-xs truncate ${
                        active ? 'text-white/75' : 'text-muted'
                      }`}
                    >
                      {st.etiquetas.slice(0, 3).join(' · ')}
                    </p>
                  )}

                  {/* Mini Animated Radiofrequency Waveform on Each Station Card */}
                  <div
                    aria-hidden="true"
                    className="pt-2 flex items-end justify-between gap-1 h-7 px-2 py-1 rounded-lg bg-black/15"
                  >
                    {[0.35, 0.7, 0.5, 0.95, 0.6, 0.85, 0.4, 0.9, 0.55, 0.75, 0.45, 0.8].map(
                      (seed, barIdx) => (
                        <motion.span
                          key={barIdx}
                          animate={
                            active && isPlaying
                              ? {
                                  height: [
                                    `${Math.round(seed * 35)}%`,
                                    `${Math.round(seed * 100)}%`,
                                    `${Math.round(seed * 55)}%`,
                                  ],
                                }
                              : { height: `${Math.round(seed * 45)}%` }
                          }
                          transition={{
                            repeat: Infinity,
                            duration: 0.65 + (barIdx % 4) * 0.14,
                            ease: 'easeInOut',
                          }}
                          style={{
                            backgroundColor: active
                              ? currentGenreTheme.accentHex
                              : currentGenreTheme.spectrumMid,
                          }}
                          className="flex-1 rounded-full opacity-80"
                        />
                      ),
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-2">
                    {outOfService ? (
                      <Button variant="secondary" size="sm" disabled>
                        Fuera de servicio
                      </Button>
                    ) : (
                      <Button
                        variant="primary"
                        size="sm"
                        active={active && isPlaying}
                        onClick={() => (active ? void togglePlayPause() : void playRadio(st))}
                      >
                        {active && isPlaying ? (
                          <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <RadioIcon className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>{active && isPlaying ? 'Transmitiendo RF' : 'Sintonizar'}</span>
                      </Button>
                    )}

                    <Button
                      variant="icon"
                      active={pinned}
                      onClick={() => toggleFavoriteStation(st)}
                      aria-label={
                        pinned
                          ? `Quitar ${st.nombre} de emisoras fijadas`
                          : `Fijar ${st.nombre} en mi dial`
                      }
                      className="!w-9 !h-9"
                    >
                      <Bookmark className="w-3.5 h-3.5" />
                    </Button>
                  </div>

                  <Badge tone={outOfService ? 'muted' : 'studio'}>
                    {outOfService ? 'Sin señal' : currentGenreTheme.freqMhz}
                  </Badge>
                </div>
              </SurfaceCard>
            );
          })}
        </div>
      )}
    </section>
  );
};
