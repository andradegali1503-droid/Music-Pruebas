import React, { useCallback, useEffect, useState } from 'react';
import { Radio as RadioIcon, RotateCcw } from 'lucide-react';
import { RadioGridSkeleton } from '../components/EditorialSkeletons';
import { getRadioStations } from '../services/api';
import { usePlayer } from '../state/PlayerContext';
import type { RadioStation } from '../types';

const GENRES: Array<{ id: string; label: string }> = [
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
  const { playRadio, activeMedia, isPlaying, isUnavailable } = usePlayer();
  const [genre, setGenre] = useState('jazz');
  const [country, setCountry] = useState('');
  const [stations, setStations] = useState<RadioStation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadStations = useCallback((signal?: AbortSignal) => {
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
  }, [genre, country]);

  useEffect(() => {
    const controller = new AbortController();
    loadStations(controller.signal);
    return () => controller.abort();
  }, [loadStations]);

  return (
    <section aria-labelledby="radio-heading" className="max-w-7xl mx-auto px-4 sm:px-8 py-8 sm:py-10">
      <div className="border-b border-hairline pb-6 mb-6 flex flex-col md:flex-row md:items-end justify-between gap-5">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
            03 · Radiodifusión en directo
          </span>
          <h2 id="radio-heading" className="font-serif text-3xl sm:text-5xl font-semibold text-ink mt-1">
            En el aire
          </h2>
          <p className="text-sm sm:text-base text-muted mt-2 max-w-2xl">
            Emisoras en directo verificadas en tiempo real. Las que no responden se muestran temporalmente fuera de servicio.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 font-sans text-sm">
          <label htmlFor="radio-country" className="sr-only">
            Filtrar por país
          </label>
          <select
            id="radio-country"
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            className="min-h-[42px] rounded-full bg-surface border border-hairline px-4 py-2 text-ink focus:border-accent"
          >
            {COUNTRIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Filtros de género táctiles */}
      <div className="flex flex-wrap gap-2 mb-8" role="group" aria-label="Filtrar emisoras por género">
        {GENRES.map((g) => {
          const selected = genre === g.id;
          return (
            <button
              key={g.id}
              type="button"
              onClick={() => setGenre(g.id)}
              aria-pressed={selected}
              className={`min-h-[40px] px-4 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                selected
                  ? 'border-ink bg-ink text-paper'
                  : 'border-hairline bg-surface/50 text-muted hover:text-ink hover:border-ink'
              }`}
            >
              {g.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <RadioGridSkeleton count={6} />
      ) : error ? (
        <div role="alert" className="p-5 rounded-2xl border border-accent bg-surface text-sm text-ink flex flex-wrap items-center justify-between gap-4">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => loadStations()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-ink text-paper text-xs font-medium hover:bg-accent transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reintentar</span>
          </button>
        </div>
      ) : stations.length === 0 ? (
        <p className="text-sm text-muted italic py-8">
          No hay emisoras activas para esta combinación de país y género.
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {stations.map((st, idx) => {
            const active = activeMedia?.kind === 'radio' && activeMedia.id === st.id;
            const outOfService = st.disponible === false || isUnavailable(st.id);
            return (
              <article
                key={st.id}
                className={`p-5 rounded-2xl border border-hairline bg-surface/40 flex flex-col justify-between gap-4 ${
                  outOfService ? 'opacity-60' : 'hover:border-ink/40 transition-colors'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
                    <span>{String(idx + 1).padStart(2, '0')} · {st.pais || 'Internacional'}</span>
                    <span>{st.codec || 'STREAM'} {st.bitrate ? `${st.bitrate}k` : ''}</span>
                  </div>
                  <h3 className="font-serif text-xl font-semibold text-ink leading-snug">
                    {st.nombre}
                  </h3>
                  {st.etiquetas.length > 0 && (
                    <p className="text-xs text-muted truncate">
                      {st.etiquetas.slice(0, 3).join(' · ')}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2">
                  {outOfService ? (
                    <span className="inline-flex items-center min-h-[40px] px-4 rounded-full text-xs font-medium border border-hairline bg-surface text-muted cursor-not-allowed">
                      Fuera de servicio
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void playRadio(st)}
                      className={`inline-flex items-center gap-2 min-h-[40px] px-4 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                        active && isPlaying
                          ? 'bg-accent text-white'
                          : 'bg-ink text-paper hover:bg-accent hover:text-white'
                      }`}
                    >
                      <RadioIcon className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{active && isPlaying ? 'En directo' : 'Sintonizar'}</span>
                    </button>
                  )}
                  <span className="font-mono text-[10px] text-muted uppercase">
                    {outOfService ? 'Sin señal' : 'Verificada'}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
