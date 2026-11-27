import React, { useCallback, useEffect, useState } from 'react';
import { Pause, Radio as RadioIcon, RotateCcw } from 'lucide-react';
import { RadioGridSkeleton } from '../components/EditorialSkeletons';
import { Badge, Button, Chip, Eyebrow, SurfaceCard } from '../components/ui/Primitives';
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
  const { playRadio, togglePlayPause, activeMedia, isPlaying, isUnavailable } = usePlayer();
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
          <Eyebrow tone="studio">Radiodifusión en directo</Eyebrow>
          <h2 id="radio-heading" className="font-display text-h2 font-bold text-ink mt-1">
            En el aire
          </h2>
          <p className="text-sm sm:text-base text-muted mt-2 max-w-2xl">
            Emisoras independientes y públicas verificadas en tiempo real.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-sm">
          <label htmlFor="radio-country" className="sr-only">
            Filtrar por país
          </label>
          <select
            id="radio-country"
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            className="min-h-[42px] rounded-full bg-elevated border border-hairline px-4 py-2 text-ink focus:border-accent"
          >
            {COUNTRIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Filtros de género con componente Chip unificado */}
      <div className="flex flex-wrap gap-2 mb-8" role="group" aria-label="Filtrar emisoras por género">
        {GENRES.map((g) => (
          <Chip key={g.id} selected={genre === g.id} onClick={() => setGenre(g.id)}>
            {g.label}
          </Chip>
        ))}
      </div>

      {loading ? (
        <RadioGridSkeleton count={6} />
      ) : error ? (
        <SurfaceCard className="p-5 border-accent/40 flex flex-wrap items-center justify-between gap-4">
          <span role="alert" className="text-sm text-ink">{error}</span>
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
            return (
              <SurfaceCard
                key={st.id}
                className={`p-5 flex flex-col justify-between gap-4 ${
                  outOfService ? 'opacity-60' : 'hover:border-ink/40 transition-colors'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
                    <span>{String(idx + 1).padStart(2, '0')} · {st.pais || 'Internacional'}</span>
                    <span>{st.codec || 'STREAM'} {st.bitrate ? `${st.bitrate}k` : ''}</span>
                  </div>
                  <h3 className="font-display text-xl font-semibold text-ink leading-snug">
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
                      <span>{active && isPlaying ? 'En directo' : 'Sintonizar'}</span>
                    </Button>
                  )}
                  <Badge tone={outOfService ? 'muted' : 'studio'}>
                    {outOfService ? 'Sin señal' : 'Verificada'}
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
