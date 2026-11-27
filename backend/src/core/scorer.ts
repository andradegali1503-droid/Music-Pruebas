import type { AudioType, ProviderName, Track, TrackSource } from '../types/track.js';

export interface ScorerWeights {
  audioType: Record<AudioType, number>;
  qualityWeight: number;
  coverWeight: number;
  metadataWeight: number;
  reliabilityWeight: number;
}

export const DEFAULT_SCORER_WEIGHTS: ScorerWeights = {
  audioType: {
    full: 45,
    stream: 35,
    preview: 26,
    link: 8,
  },
  qualityWeight: 0.2, // hasta 20 pts (calidad 0..100)
  coverWeight: 15, // hasta 15 pts por carátula HD
  metadataWeight: 12, // hasta 12 pts por metadatos completos
  reliabilityWeight: 8, // hasta 8 pts por fiabilidad del proveedor
};

export const PROVIDER_RELIABILITY: Record<ProviderName, number> = {
  deezer: 0.92,
  itunes: 0.91,
  audius: 0.9,
  internetarchive: 0.87,
  ccmixter: 0.85,
  jamendo: 0.94,
  musicbrainz: 0.88,
  coverartarchive: 0.88,
  lrclib: 0.85,
  radiobrowser: 0.86,
  somafm: 0.93,
  songlink: 0.89,
  lastfm: 0.84,
  discogs: 0.87,
  genius: 0.82,
  musixmatch: 0.8,
  bandsintown: 0.83,
  ticketmaster: 0.88,
};

/**
 * Calcula la puntuación individual de una fuente para elegir `mejorFuente`.
 */
export function scoreSource(
  source: TrackSource,
  weights: ScorerWeights = DEFAULT_SCORER_WEIGHTS,
): number {
  const typeScore = weights.audioType[source.tipoAudio] ?? 0;
  const qualityScore = Math.min(100, Math.max(0, source.calidad)) * weights.qualityWeight;
  const reliability = PROVIDER_RELIABILITY[source.proveedor] ?? 0.7;
  const reliabilityScore = reliability * weights.reliabilityWeight;

  return Math.round((typeScore + qualityScore + reliabilityScore) * 100) / 100;
}

/**
 * Calcula la puntuación global de un Track fusionado (0..100+) y elige su `mejorFuente`.
 */
export function scoreTrack(
  track: Track,
  weights: ScorerWeights = DEFAULT_SCORER_WEIGHTS,
): Track {
  const sortedSources = [...track.fuentes].sort(
    (a, b) => scoreSource(b, weights) - scoreSource(a, weights),
  );
  const mejorFuente = sortedSources[0] ?? track.mejorFuente;

  const baseSourceScore = scoreSource(mejorFuente, weights);

  // Carátula HD
  let coverScore = 0;
  if (track.caratula) {
    const res = track.caratulaResolucion ?? 300;
    if (res >= 800) coverScore = weights.coverWeight;
    else if (res >= 400) coverScore = weights.coverWeight * 0.7;
    else coverScore = weights.coverWeight * 0.4;
  }

  // Metadatos completos (álbum, duración, isrc, año, géneros)
  let filledFields = 0;
  if (track.album) filledFields++;
  if (track.duracionSeg) filledFields++;
  if (track.isrc) filledFields++;
  if (track.anio) filledFields++;
  if (track.generos.length > 0) filledFields++;
  const metadataScore = (filledFields / 5) * weights.metadataWeight;

  // Bonificación leve por multi-fuente (máx +5 pts)
  const multiSourceBonus = Math.min(5, Math.max(0, sortedSources.length - 1) * 1.5);

  const puntuacion =
    Math.round((baseSourceScore + coverScore + metadataScore + multiSourceBonus) * 100) / 100;

  return {
    ...track,
    fuentes: sortedSources,
    mejorFuente,
    puntuacion,
  };
}
