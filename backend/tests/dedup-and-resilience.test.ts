import { describe, expect, it } from 'vitest';
import { TrackAggregator } from '../src/core/aggregator.js';
import { deduplicateTracks } from '../src/core/deduplicator.js';
import type { MusicProvider } from '../src/providers/base.js';
import type { Track } from '../src/types/track.js';

describe('Deduplicación de 5 canciones conocidas multi-proveedor y tolerancia a fallos', () => {
  it('fusiona 5 canciones conocidas y elige audio completo > preview > enlace', () => {
    const raw: Track[] = [
      // 1. Instant Crush (Deezer preview vs MusicBrainz link vs Audius full)
      {
        id: '1a',
        titulo: 'Instant Crush',
        artista: 'Daft Punk',
        duracionSeg: 337,
        isrc: 'USQX91300108',
        caratula: 'https://dz/1000.jpg',
        caratulaResolucion: 1000,
        generos: ['synthpop'],
        fuentes: [{ proveedor: 'deezer', idExterno: 'd1', url: 'u', audioUrl: 'p', tipoAudio: 'preview', calidad: 75 }],
        mejorFuente: { proveedor: 'deezer', idExterno: 'd1', url: 'u', audioUrl: 'p', tipoAudio: 'preview', calidad: 75 },
        puntuacion: 0,
      },
      {
        id: '1b',
        titulo: 'Instant Crush (Album Version)',
        artista: 'Daft Punk feat. Julian Casablancas',
        duracionSeg: 337,
        isrc: 'USQX91300108',
        generos: ['electronic'],
        fuentes: [{ proveedor: 'audius', idExterno: 'a1', url: 'u', audioUrl: 'full', tipoAudio: 'full', calidad: 86 }],
        mejorFuente: { proveedor: 'audius', idExterno: 'a1', url: 'u', audioUrl: 'full', tipoAudio: 'full', calidad: 86 },
        puntuacion: 0,
      },
      // 2. Reckoner (iTunes preview vs MusicBrainz link)
      {
        id: '2a',
        titulo: 'Reckoner',
        artista: 'Radiohead',
        duracionSeg: 290,
        generos: [],
        fuentes: [{ proveedor: 'musicbrainz', idExterno: 'm2', url: 'u', tipoAudio: 'link', calidad: 25 }],
        mejorFuente: { proveedor: 'musicbrainz', idExterno: 'm2', url: 'u', tipoAudio: 'link', calidad: 25 },
        puntuacion: 0,
      },
      {
        id: '2b',
        titulo: 'Reckoner (Remastered)',
        artista: 'Radiohead',
        duracionSeg: 291,
        caratula: 'https://it/600.jpg',
        caratulaResolucion: 600,
        generos: ['alternative'],
        fuentes: [{ proveedor: 'itunes', idExterno: 'i2', url: 'u', audioUrl: 'p', tipoAudio: 'preview', calidad: 74 }],
        mejorFuente: { proveedor: 'itunes', idExterno: 'i2', url: 'u', audioUrl: 'p', tipoAudio: 'preview', calidad: 74 },
        puntuacion: 0,
      },
      // 3. One More Time (Deezer preview vs Jamendo full)
      {
        id: '3a',
        titulo: 'One More Time',
        artista: 'Daft Punk',
        duracionSeg: 320,
        generos: [],
        fuentes: [{ proveedor: 'deezer', idExterno: 'd3', url: 'u', audioUrl: 'p', tipoAudio: 'preview', calidad: 75 }],
        mejorFuente: { proveedor: 'deezer', idExterno: 'd3', url: 'u', audioUrl: 'p', tipoAudio: 'preview', calidad: 75 },
        puntuacion: 0,
      },
      {
        id: '3b',
        titulo: 'One More Time',
        artista: 'Daft Punk',
        duracionSeg: 321,
        generos: [],
        fuentes: [{ proveedor: 'jamendo', idExterno: 'j3', url: 'u', audioUrl: 'full', tipoAudio: 'full', calidad: 88 }],
        mejorFuente: { proveedor: 'jamendo', idExterno: 'j3', url: 'u', audioUrl: 'full', tipoAudio: 'full', calidad: 88 },
        puntuacion: 0,
      },
      // 4. Creep (Deezer preview vs LRCLIB link)
      {
        id: '4a',
        titulo: 'Creep',
        artista: 'Radiohead',
        duracionSeg: 238,
        generos: [],
        fuentes: [{ proveedor: 'lrclib', idExterno: 'l4', url: 'u', tipoAudio: 'link', calidad: 20 }],
        mejorFuente: { proveedor: 'lrclib', idExterno: 'l4', url: 'u', tipoAudio: 'link', calidad: 20 },
        puntuacion: 0,
      },
      {
        id: '4b',
        titulo: 'Creep',
        artista: 'Radiohead',
        duracionSeg: 239,
        generos: [],
        fuentes: [{ proveedor: 'deezer', idExterno: 'd4', url: 'u', audioUrl: 'p', tipoAudio: 'preview', calidad: 72 }],
        mejorFuente: { proveedor: 'deezer', idExterno: 'd4', url: 'u', audioUrl: 'p', tipoAudio: 'preview', calidad: 72 },
        puntuacion: 0,
      },
      // 5. Midnight City (iTunes preview vs Internet Archive full)
      {
        id: '5a',
        titulo: 'Midnight City',
        artista: 'M83',
        duracionSeg: 243,
        generos: [],
        fuentes: [{ proveedor: 'itunes', idExterno: 'i5', url: 'u', audioUrl: 'p', tipoAudio: 'preview', calidad: 74 }],
        mejorFuente: { proveedor: 'itunes', idExterno: 'i5', url: 'u', audioUrl: 'p', tipoAudio: 'preview', calidad: 74 },
        puntuacion: 0,
      },
      {
        id: '5b',
        titulo: 'Midnight City',
        artista: 'M83',
        duracionSeg: 244,
        generos: [],
        fuentes: [{ proveedor: 'internetarchive', idExterno: 'ia5', url: 'u', audioUrl: 'full', tipoAudio: 'full', calidad: 82 }],
        mejorFuente: { proveedor: 'internetarchive', idExterno: 'ia5', url: 'u', audioUrl: 'full', tipoAudio: 'full', calidad: 82 },
        puntuacion: 0,
      },
    ];

    const dedup = deduplicateTracks(raw);
    expect(dedup).toHaveLength(5);

    const byTitle = Object.fromEntries(dedup.map((t) => [t.titulo, t]));
    expect(byTitle['Instant Crush'].mejorFuente.proveedor).toBe('audius');
    expect(byTitle['Reckoner'].mejorFuente.proveedor).toBe('itunes');
    expect(byTitle['One More Time'].mejorFuente.proveedor).toBe('jamendo');
    expect(byTitle['Creep'].mejorFuente.proveedor).toBe('deezer');
    expect(byTitle['Midnight City'].mejorFuente.proveedor).toBe('internetarchive');
  });

  it('tolera el fallo de un proveedor y entrega resultados de los demás', async () => {
    const failingProvider: MusicProvider = {
      name: 'musicbrainz',
      reliabilityWeight: 0.88,
      timeoutMs: 1000,
      isEnabled: () => true,
      searchTracks: async () => {
        throw new Error('HTTP 503 Simulado');
      },
    };

    const workingProvider: MusicProvider = {
      name: 'deezer',
      reliabilityWeight: 0.92,
      timeoutMs: 1000,
      isEnabled: () => true,
      searchTracks: async () => [
        {
          id: 'ok-1',
          titulo: 'Veridis Quo',
          artista: 'Daft Punk',
          generos: [],
          fuentes: [{ proveedor: 'deezer', idExterno: '99', url: 'u', audioUrl: 'p', tipoAudio: 'preview', calidad: 75 }],
          mejorFuente: { proveedor: 'deezer', idExterno: '99', url: 'u', audioUrl: 'p', tipoAudio: 'preview', calidad: 75 },
          puntuacion: 0,
        },
      ],
    };

    const aggregator = new TrackAggregator([failingProvider, workingProvider]);
    const { data } = await aggregator.search('veridis quo', 5);

    expect(data.resultados).toHaveLength(1);
    expect(data.advertencias).toHaveLength(1);
    expect(data.advertencias[0].proveedor).toBe('musicbrainz');
  });
});
