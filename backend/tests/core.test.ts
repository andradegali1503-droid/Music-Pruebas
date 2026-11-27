import { describe, expect, it } from 'vitest';
import { deduplicateTracks } from '../src/core/deduplicator.js';
import { buildInternalTrackId, normalizeArtist, normalizeIsrc, normalizeText } from '../src/core/normalizer.js';
import { scoreSource, scoreTrack } from '../src/core/scorer.js';
import type { Track, TrackSource } from '../src/types/track.js';

function makeTrack(overrides: Partial<Track> & { source?: Partial<TrackSource> }): Track {
  const source: TrackSource = {
    proveedor: 'deezer',
    idExterno: '1',
    url: 'https://example.com/1',
    tipoAudio: 'preview',
    calidad: 70,
    ...overrides.source,
  };
  return {
    id: overrides.id ?? 'tmp',
    titulo: overrides.titulo ?? 'Instant Crush',
    artista: overrides.artista ?? 'Daft Punk',
    generos: overrides.generos ?? [],
    fuentes: overrides.fuentes ?? [source],
    mejorFuente: overrides.mejorFuente ?? source,
    puntuacion: overrides.puntuacion ?? 0,
    ...overrides,
  };
}

describe('normalizer', () => {
  it('normaliza mayúsculas, tildes, remastered, feat y paréntesis', () => {
    expect(normalizeText('Canción de Amor (2011 Remastered) [Live]')).toBe('cancion de amor');
    expect(normalizeText('Bohemian Rhapsody - Remaster 2011')).toBe('bohemian rhapsody');
    expect(normalizeArtist('Daft Punk feat. Julian Casablancas')).toBe('daft punk');
  });

  it('normaliza ISRC y genera ID determinista', () => {
    expect(normalizeIsrc('us-qx9-13-00108')).toBe('USQX91300108');
    expect(normalizeIsrc('invalid')).toBeUndefined();

    const idA = buildInternalTrackId({ isrc: 'US-QX9-13-00108', titulo: 'Instant Crush', artista: 'Daft Punk' });
    const idB = buildInternalTrackId({ isrc: 'USQX91300108', titulo: 'Instant Crush (Radio Edit)', artista: 'Daft Punk' });
    expect(idA).toBe(idB);
  });
});

describe('deduplicator', () => {
  it('agrupa duplicados por ISRC y fusiona sus fuentes', () => {
    const t1 = makeTrack({
      isrc: 'USQX91300108',
      titulo: 'Instant Crush',
      artista: 'Daft Punk',
      caratula: 'https://img.example/1000.jpg',
      caratulaResolucion: 1000,
      source: { proveedor: 'deezer', idExterno: 'dz1', tipoAudio: 'preview', calidad: 75 },
    });
    const t2 = makeTrack({
      isrc: 'usqx91300108',
      titulo: 'Instant Crush (Album Version)',
      artista: 'Daft Punk feat. Julian Casablancas',
      album: 'Random Access Memories',
      anio: 2013,
      generos: ['electronic', 'synthpop'],
      source: { proveedor: 'musicbrainz', idExterno: 'mb1', tipoAudio: 'link', calidad: 25 },
    });

    const result = deduplicateTracks([t1, t2]);
    expect(result).toHaveLength(1);
    expect(result[0].fuentes).toHaveLength(2);
    expect(result[0].mejorFuente.proveedor).toBe('deezer');
    expect(result[0].album).toBe('Random Access Memories');
    expect(result[0].caratula).toBe('https://img.example/1000.jpg');
  });

  it('agrupa sin ISRC por título + artista normalizados y duración ±3 s', () => {
    const a = makeTrack({
      titulo: 'Creep',
      artista: 'Radiohead',
      duracionSeg: 238,
      source: { proveedor: 'deezer', idExterno: '10', tipoAudio: 'preview', calidad: 72 },
    });
    const b = makeTrack({
      titulo: 'Creep (Acoustic)',
      artista: 'Radiohead',
      duracionSeg: 240,
      source: { proveedor: 'lrclib', idExterno: '20', tipoAudio: 'link', calidad: 20 },
    });
    const c = makeTrack({
      titulo: 'Creep',
      artista: 'Radiohead',
      duracionSeg: 290, // fuera de ±3 s
      source: { proveedor: 'musicbrainz', idExterno: '30', tipoAudio: 'link', calidad: 25 },
    });

    const result = deduplicateTracks([a, b, c]);
    expect(result).toHaveLength(2);
  });
});

describe('scorer', () => {
  it('prioriza audio completo legal sobre preview y enlace', () => {
    const full: TrackSource = { proveedor: 'jamendo', idExterno: '1', url: 'u', tipoAudio: 'full', calidad: 85 };
    const preview: TrackSource = { proveedor: 'deezer', idExterno: '2', url: 'u', tipoAudio: 'preview', calidad: 85 };
    const link: TrackSource = { proveedor: 'musicbrainz', idExterno: '3', url: 'u', tipoAudio: 'link', calidad: 85 };

    expect(scoreSource(full)).toBeGreaterThan(scoreSource(preview));
    expect(scoreSource(preview)).toBeGreaterThan(scoreSource(link));
  });

  it('asigna mejor puntuación a pistas con carátula HD y metadatos completos', () => {
    const rich = scoreTrack(
      makeTrack({
        album: 'Discovery',
        duracionSeg: 320,
        isrc: 'GBDUW0000059',
        anio: 2001,
        generos: ['french house'],
        caratula: 'https://img/hd.jpg',
        caratulaResolucion: 1000,
      }),
    );
    const bare = scoreTrack(makeTrack({}));
    expect(rich.puntuacion).toBeGreaterThan(bare.puntuacion);
  });
});
