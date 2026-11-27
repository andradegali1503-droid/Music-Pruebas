import type { Track, TrackSource } from '../types/track.js';
import { buildInternalTrackId, normalizeArtist, normalizeIsrc, normalizeText } from './normalizer.js';
import { scoreTrack, type ScorerWeights } from './scorer.js';

const DURATION_TOLERANCE_SEC = 3;

interface TrackGroup {
  isrc?: string;
  normTitle: string;
  normArtist: string;
  duracionSeg?: number;
  items: Track[];
}

function areCompatibleDuration(a?: number, b?: number): boolean {
  if (a === undefined || b === undefined) return true;
  return Math.abs(a - b) <= DURATION_TOLERANCE_SEC;
}

function mergeSources(sources: TrackSource[]): TrackSource[] {
  const seen = new Set<string>();
  const unique: TrackSource[] = [];
  for (const s of sources) {
    const key = `${s.proveedor}:${s.idExterno}`;
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(s);
    }
  }
  return unique;
}

/**
 * Agrupa pistas duplicadas:
 * 1) Primero por ISRC normalizado.
 * 2) Si falta ISRC, por título + artista normalizados + duración (±3 s).
 * Fusiona cada grupo en un único Track y aplica el scorer.
 */
export function deduplicateTracks(tracks: Track[], weights?: ScorerWeights): Track[] {
  const groups: TrackGroup[] = [];
  const isrcIndex = new Map<string, TrackGroup>();

  for (const track of tracks) {
    const isrc = normalizeIsrc(track.isrc);
    const normTitle = normalizeText(track.titulo);
    const normArtist = normalizeArtist(track.artista);

    if (!normTitle) continue;

    let targetGroup: TrackGroup | undefined;

    if (isrc) {
      targetGroup = isrcIndex.get(isrc);
    }

    if (!targetGroup) {
      targetGroup = groups.find(
        (g) =>
          g.normTitle === normTitle &&
          g.normArtist === normArtist &&
          areCompatibleDuration(g.duracionSeg, track.duracionSeg),
      );
    }

    if (targetGroup) {
      targetGroup.items.push(track);
      if (isrc && !targetGroup.isrc) {
        targetGroup.isrc = isrc;
        isrcIndex.set(isrc, targetGroup);
      }
      if (targetGroup.duracionSeg === undefined && track.duracionSeg !== undefined) {
        targetGroup.duracionSeg = track.duracionSeg;
      }
    } else {
      const group: TrackGroup = {
        isrc,
        normTitle,
        normArtist,
        duracionSeg: track.duracionSeg,
        items: [track],
      };
      groups.push(group);
      if (isrc) {
        isrcIndex.set(isrc, group);
      }
    }
  }

  return groups.map((group) => {
    const primary = group.items[0];
    const allSources = mergeSources(group.items.flatMap((t) => t.fuentes));

    // Elegir la carátula de mayor resolución
    const bestCoverTrack = [...group.items]
      .filter((t) => Boolean(t.caratula))
      .sort((a, b) => (b.caratulaResolucion ?? 0) - (a.caratulaResolucion ?? 0))[0];

    const genres = Array.from(
      new Set(group.items.flatMap((t) => t.generos).map((g) => g.trim()).filter(Boolean)),
    ).slice(0, 6);

    const titulo = group.items.find((t) => t.titulo)?.titulo ?? primary.titulo;
    const artista = group.items.find((t) => t.artista !== 'Artista desconocido')?.artista ?? primary.artista;
    const album = group.items.find((t) => Boolean(t.album))?.album;
    const anio = group.items.find((t) => t.anio !== undefined)?.anio;
    const duracionSeg = group.items.find((t) => t.duracionSeg !== undefined)?.duracionSeg;
    const isrc = group.isrc ?? group.items.find((t) => t.isrc)?.isrc;

    const merged: Track = {
      id: buildInternalTrackId({ isrc, titulo, artista }),
      titulo,
      artista,
      album,
      duracionSeg,
      isrc,
      anio,
      caratula: bestCoverTrack?.caratula,
      caratulaResolucion: bestCoverTrack?.caratulaResolucion,
      generos: genres,
      fuentes: allSources,
      mejorFuente: allSources[0],
      puntuacion: 0,
    };

    return scoreTrack(merged, weights);
  });
}
