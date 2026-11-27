import { afterEach, describe, expect, it, vi } from 'vitest';
import { AudiusProvider } from '../src/providers/audius.js';
import { CcMixterProvider } from '../src/providers/ccmixter.js';
import { CoverArtArchiveProvider } from '../src/providers/coverartarchive.js';
import { DeezerProvider } from '../src/providers/deezer.js';
import { InternetArchiveProvider } from '../src/providers/internetarchive.js';
import { ItunesProvider } from '../src/providers/itunes.js';
import { LrclibProvider } from '../src/providers/lrclib.js';
import { MusicBrainzProvider } from '../src/providers/musicbrainz.js';
import { SomaFmProvider } from '../src/providers/somafm.js';

afterEach(() => {
  vi.unstubAllGlobals();
});

function mockJsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('Providers unit tests (mocked HTTP)', () => {
  it('DeezerProvider traduce búsqueda a Track con preview y licencia', async () => {
    vi.stubGlobal('fetch', vi.fn(async () =>
      mockJsonResponse({
        data: [
          {
            id: 3135561,
            title: 'Something About Us',
            link: 'https://www.deezer.com/track/3135561',
            duration: 232,
            preview: 'https://cdns-preview.dzcdn.net/test.mp3',
            isrc: 'GBDUW0000059',
            artist: { name: 'Daft Punk' },
            album: { title: 'Discovery', cover_xl: 'https://img.dz/1000.jpg' },
          },
        ],
      }),
    ));

    const tracks = await new DeezerProvider().searchTracks('daft punk');
    expect(tracks).toHaveLength(1);
    expect(tracks[0].mejorFuente.proveedor).toBe('deezer');
    expect(tracks[0].mejorFuente.tipoAudio).toBe('preview');
    expect(tracks[0].mejorFuente.licencia).toContain('Deezer');
  });

  it('ItunesProvider traduce previewUrl m4a', async () => {
    vi.stubGlobal('fetch', vi.fn(async () =>
      mockJsonResponse({
        results: [
          {
            trackId: 101,
            trackName: 'One More Time',
            artistName: 'Daft Punk',
            collectionName: 'Discovery',
            trackViewUrl: 'https://music.apple.com/101',
            previewUrl: 'https://audio-ssl.itunes.apple.com/101.m4a',
            artworkUrl100: 'https://is1-ssl.mzstatic.com/100x100bb.jpg',
            trackTimeMillis: 320000,
          },
        ],
      }),
    ));

    const tracks = await new ItunesProvider().searchTracks('one more time');
    expect(tracks).toHaveLength(1);
    expect(tracks[0].mejorFuente.tipoAudio).toBe('preview');
    expect(tracks[0].caratula).toContain('600x600bb');
  });

  it('AudiusProvider descubre host y devuelve stream completo', async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (url === 'https://api.audius.co') {
        return mockJsonResponse({ data: ['https://discovery.audius.test'] });
      }
      return mockJsonResponse({
        data: [
          {
            id: 'abc123',
            title: 'Midnight Groove',
            duration: 210,
            permalink: '/artist/midnight-groove',
            user: { name: 'Indie Producer' },
            artwork: { '1000x1000': 'https://img.audius/1000.jpg' },
          },
        ],
      });
    });
    vi.stubGlobal('fetch', fetchMock);

    const tracks = await new AudiusProvider().searchTracks('midnight');
    expect(tracks).toHaveLength(1);
    expect(tracks[0].mejorFuente.tipoAudio).toBe('full');
    expect(tracks[0].mejorFuente.audioUrl).toContain('/v1/tracks/abc123/stream');
  });

  it('InternetArchiveProvider resuelve MP3 completo y licencia', async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (url.includes('advancedsearch.php')) {
        return mockJsonResponse({ response: { docs: [{ identifier: 'ia-item-1', title: 'Live Jam', creator: 'Band X' }] } });
      }
      return mockJsonResponse({
        metadata: { licenseurl: 'https://creativecommons.org/licenses/by/4.0/' },
        files: [{ name: 'track01.mp3', length: '185.4' }],
      });
    });
    vi.stubGlobal('fetch', fetchMock);

    const tracks = await new InternetArchiveProvider().searchTracks('live jam');
    expect(tracks).toHaveLength(1);
    expect(tracks[0].mejorFuente.tipoAudio).toBe('full');
    expect(tracks[0].mejorFuente.audioUrl).toBe('https://archive.org/download/ia-item-1/track01.mp3');
  });

  it('CcMixterProvider devuelve MP3 con licencia CC', async () => {
    vi.stubGlobal('fetch', vi.fn(async () =>
      mockJsonResponse([
        {
          upload_id: 71513,
          upload_name: 'Choices Shifting',
          user_name: 'musikpirat',
          license_url: 'http://creativecommons.org/licenses/by-nc/3.0/',
          files: [{ download_url: 'https://ccmixter.org/content/musikpirat/track.mp3' }],
        },
      ]),
    ));

    const tracks = await new CcMixterProvider().searchTracks('electronic');
    expect(tracks).toHaveLength(1);
    expect(tracks[0].mejorFuente.tipoAudio).toBe('full');
    expect(tracks[0].mejorFuente.licencia).toContain('creativecommons');
  });

  it('MusicBrainzProvider extrae ISRC y géneros', async () => {
    vi.stubGlobal('fetch', vi.fn(async () =>
      mockJsonResponse({
        recordings: [
          {
            id: 'mb-1',
            title: 'Reckoner',
            length: 290000,
            isrcs: ['GBAYE0701164'],
            'artist-credit': [{ name: 'Radiohead' }],
            releases: [{ title: 'In Rainbows', date: '2007-10-10' }],
            tags: [{ name: 'alternative rock', count: 10 }],
          },
        ],
      }),
    ));

    const tracks = await new MusicBrainzProvider().searchTracks('Reckoner');
    expect(tracks).toHaveLength(1);
    expect(tracks[0].isrc).toBe('GBAYE0701164');
    expect(tracks[0].mejorFuente.tipoAudio).toBe('link');
  });

  it('LrclibProvider devuelve letra sincronizada y plana', async () => {
    vi.stubGlobal('fetch', vi.fn(async () =>
      mockJsonResponse({
        id: 55,
        trackName: 'Instant Crush',
        artistName: 'Daft Punk',
        plainLyrics: 'I did not want to be the one to forget',
        syncedLyrics: '[00:10.00] I did not want to be the one',
      }),
    ));

    const lyrics = await new LrclibProvider().getLyrics('Instant Crush', 'Daft Punk');
    expect(lyrics?.fuente).toBe('lrclib');
    expect(lyrics?.completaPermitida).toBe(true);
  });

  it('SomaFmProvider devuelve canales MP3 HTTPS', async () => {
    vi.stubGlobal('fetch', vi.fn(async () =>
      mockJsonResponse({
        channels: [
          { id: 'groovesalad', title: 'Groove Salad', genre: 'ambient|electronic' },
        ],
      }),
    ));

    const stations = await new SomaFmProvider().searchStations({ genre: 'ambient' });
    expect(stations).toHaveLength(1);
    expect(stations[0].streamUrl).toBe('https://ice6.somafm.com/groovesalad-128-mp3');
    expect(stations[0].disponible).toBe(true);
  });

  it('CoverArtArchiveProvider normaliza URL de portada a HTTPS', async () => {
    vi.stubGlobal('fetch', vi.fn(async () =>
      mockJsonResponse({
        images: [{ front: true, image: 'http://coverartarchive.org/release/x/1.jpg' }],
      }),
    ));

    const cover = await new CoverArtArchiveProvider().getReleaseCover('x');
    expect(cover?.url).toBe('https://coverartarchive.org/release/x/1.jpg');
  });
});
