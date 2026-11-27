import React, { useEffect, useState } from 'react';
import { Radio as RadioIcon } from 'lucide-react';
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

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    getRadioStations({ genre, country: country || undefined, limit: 18 }, controller.signal)
      .then((res) => setStations(res.estaciones))
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : 'No se pudieron cargar las emisoras');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [genre, country]);

  return (
    <section aria-labelledby="radio-heading" className="max-w-7xl mx-auto px-4 sm:px-8 py-10 pb-32">
      <div className="border-b border-hairline pb-6 mb-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-accent">
            03 · RADIODIFUSIÓN EN DIRECTO
          </span>
          <h2 id="radio-heading" className="font-serif text-4xl sm:text-5xl font-bold text-ink mt-1">
            En el aire
          </h2>
          <p className="text-sm sm:text-base text-muted mt-2 max-w-2xl">
            Emisoras independientes y públicas seleccionadas en tiempo real desde el directorio abierto de Radio Browser.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 font-mono text-xs">
          <label htmlFor="radio-country" className="sr-only">
            Filtrar por país
          </label>
          <select
            id="radio-country"
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            className="bg-surface border border-hairline px-3 py-2 text-ink focus:border-accent"
          >
            {COUNTRIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Filtros de género */}
      <div className="flex flex-wrap gap-2 mb-8" role="group" aria-label="Filtrar emisoras por género">
        {GENRES.map((g) => {
          const selected = genre === g.id;
          return (
            <button
              key={g.id}
              type="button"
              onClick={() => setGenre(g.id)}
              aria-pressed={selected}
              className={`px-3 py-1.5 font-mono text-xs uppercase tracking-[0.14em] border transition-colors cursor-pointer ${
                selected
                  ? 'border-ink bg-ink text-paper'
                  : 'border-hairline text-muted hover:text-ink hover:border-ink'
              }`}
            >
              {g.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <p className="font-mono text-xs text-muted py-12">Verificando emisoras en directo…</p>
      ) : error ? (
        <div role="alert" className="p-6 border border-accent bg-surface text-sm text-ink">
          {error}
        </div>
      ) : stations.length === 0 ? (
        <p className="text-sm text-muted italic py-8">
          No hay emisoras activas para esta combinación de país y género.
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-6">
          {stations.map((st, idx) => {
            const active = activeMedia?.kind === 'radio' && activeMedia.id === st.id;
            const outOfService = st.disponible === false || isUnavailable(st.id);
            return (
              <article
                key={st.id}
                className={`border-t border-hairline pt-4 flex flex-col justify-between gap-4 ${
                  outOfService ? 'opacity-65' : ''
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.15em] text-muted">
                    <span>{String(idx + 1).padStart(2, '0')} · {st.pais || 'INTERNACIONAL'}</span>
                    <span>{st.codec || 'STREAM'} {st.bitrate ? `${st.bitrate}k` : ''}</span>
                  </div>
                  <h3 className="font-serif text-xl font-semibold text-ink leading-snug">
                    {st.nombre}
                  </h3>
                  {st.etiquetas.length > 0 && (
                    <p className="font-mono text-[11px] text-muted truncate">
                      {st.etiquetas.slice(0, 3).join(' · ')}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between">
                  {outOfService ? (
                    <span className="inline-flex items-center gap-2 px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] border border-hairline bg-surface text-muted cursor-not-allowed">
                      FUERA DE SERVICIO
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void playRadio(st)}
                      className={`inline-flex items-center gap-2 px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] border transition-colors cursor-pointer ${
                        active && isPlaying
                          ? 'border-accent bg-accent text-white'
                          : 'border-ink text-ink hover:bg-ink hover:text-paper'
                      }`}
                    >
                      <RadioIcon className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{active && isPlaying ? 'EN DIRECTO' : 'SINTONIZAR'}</span>
                    </button>
                  )}
                  <span className="font-mono text-[10px] text-muted uppercase">
                    {outOfService ? 'No disponible' : 'Señal verificada'}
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
