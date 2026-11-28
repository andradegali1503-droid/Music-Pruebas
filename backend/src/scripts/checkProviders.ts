import { AudiusProvider } from '../providers/audius.js';
import { CcMixterProvider } from '../providers/ccmixter.js';
import { CoverArtArchiveProvider } from '../providers/coverartarchive.js';
import { DeezerProvider } from '../providers/deezer.js';
import { DiscogsProvider } from '../providers/discogs.js';
import { EventsProvider } from '../providers/events.js';
import { GeniusProvider } from '../providers/genius.js';
import { InternetArchiveProvider } from '../providers/internetarchive.js';
import { ItunesProvider } from '../providers/itunes.js';
import { JamendoProvider } from '../providers/jamendo.js';
import { LastfmProvider } from '../providers/lastfm.js';
import { LrclibProvider } from '../providers/lrclib.js';
import { MusicBrainzProvider } from '../providers/musicbrainz.js';
import { MusixmatchProvider } from '../providers/musixmatch.js';
import { RadioBrowserProvider } from '../providers/radiobrowser.js';
import { SomaFmProvider } from '../providers/somafm.js';
import { SonglinkProvider } from '../providers/songlink.js';

interface CheckRow {
  proveedor: string;
  estado: 'OK' | 'FALLA' | 'SIN_CLAVE';
  ms: number;
  audioOk: string;
  detalle: string;
}

const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

async function verifyAudioUrl(url?: string): Promise<boolean> {
  if (!url) return false;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 3500);
  try {
    const parsedUrl = new URL(url);
    const res = await fetch(url, {
      method: 'GET',
      signal: ctrl.signal,
      redirect: 'follow',
      headers: {
        'User-Agent': BROWSER_UA,
        Referer: `${parsedUrl.protocol}//${parsedUrl.host}/`,
        Accept: 'audio/*,*/*;q=0.8',
      },
    });
    const ok = res.ok || res.status === 206;
    await res.body?.cancel();
    return ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

async function runCheck(
  name: string,
  enabled: boolean,
  fn: () => Promise<{ detail: string; audioUrl?: string }>,
): Promise<CheckRow> {
  if (!enabled) {
    return { proveedor: name, estado: 'SIN_CLAVE', ms: 0, audioOk: '—', detalle: 'Desactivado sin API key' };
  }
  const start = Date.now();
  try {
    const res = await fn();
    const audioOk = res.audioUrl ? ((await verifyAudioUrl(res.audioUrl)) ? 'SI' : 'ERROR_URL') : 'N/A';
    return {
      proveedor: name,
      estado: 'OK',
      ms: Date.now() - start,
      audioOk,
      detalle: res.detail,
    };
  } catch (err) {
    return {
      proveedor: name,
      estado: 'FALLA',
      ms: Date.now() - start,
      audioOk: 'NO',
      detalle: err instanceof Error ? err.message : String(err),
    };
  }
}

async function main() {
  const deezer = new DeezerProvider();
  const itunes = new ItunesProvider();
  const audius = new AudiusProvider();
  const ia = new InternetArchiveProvider();
  const ccmixter = new CcMixterProvider();
  const mb = new MusicBrainzProvider();
  const caa = new CoverArtArchiveProvider();
  const lrclib = new LrclibProvider();
  const rb = new RadioBrowserProvider();
  const somafm = new SomaFmProvider();
  const songlink = new SonglinkProvider();
  const events = new EventsProvider();
  const jamendo = new JamendoProvider();
  const lastfm = new LastfmProvider();
  const discogs = new DiscogsProvider();
  const genius = new GeniusProvider();
  const musixmatch = new MusixmatchProvider();

  const results = await Promise.all([
    runCheck('deezer', deezer.isEnabled(), async () => {
      const t = await deezer.searchTracks('daft punk', { limit: 2 });
      return { detail: `${t.length} pistas`, audioUrl: t[0]?.mejorFuente.audioUrl };
    }),
    runCheck('itunes', itunes.isEnabled(), async () => {
      const t = await itunes.searchTracks('daft punk', { limit: 2 });
      return { detail: `${t.length} pistas`, audioUrl: t[0]?.mejorFuente.audioUrl };
    }),
    runCheck('audius', audius.isEnabled(), async () => {
      const t = await audius.searchTracks('electronic', { limit: 2 });
      return { detail: `${t.length} pistas`, audioUrl: t[0]?.mejorFuente.audioUrl };
    }),
    runCheck('internetarchive', ia.isEnabled(), async () => {
      const t = await ia.searchTracks('jazz', { limit: 2 });
      return { detail: `${t.length} pistas`, audioUrl: t[0]?.mejorFuente.audioUrl };
    }),
    runCheck('ccmixter', ccmixter.isEnabled(), async () => {
      const t = await ccmixter.searchTracks('electronic', { limit: 2 });
      return { detail: `${t.length} pistas`, audioUrl: t[0]?.mejorFuente.audioUrl };
    }),
    runCheck('musicbrainz', mb.isEnabled(), async () => {
      const t = await mb.searchTracks('radiohead', { limit: 2 });
      return { detail: `${t.length} registros` };
    }),
    runCheck('coverartarchive', caa.isEnabled(), async () => {
      const c = await caa.getReleaseCover('76df3287-6cda-33eb-8e9a-044b5e15ffdd');
      return { detail: c ? 'Portada HD OK' : 'Sin portada' };
    }),
    runCheck('lrclib', lrclib.isEnabled(), async () => {
      const l = await lrclib.getLyrics('Instant Crush', 'Daft Punk');
      return { detail: l ? 'Letra encontrada' : 'Sin letra' };
    }),
    runCheck('radiobrowser', rb.isEnabled(), async () => {
      const s = await rb.searchStations({ genre: 'jazz', limit: 3 });
      const active = s.find((x) => x.disponible);
      return { detail: `${s.length} emisoras`, audioUrl: active?.streamUrl };
    }),
    runCheck('somafm', somafm.isEnabled(), async () => {
      const s = await somafm.searchStations({ limit: 3 });
      return { detail: `${s.length} canales`, audioUrl: s[0]?.streamUrl };
    }),
    runCheck('songlink', songlink.isEnabled(), async () => {
      const lk = await songlink.getLinksByUrl('https://www.deezer.com/track/67238735');
      return { detail: `${Object.keys(lk.enlaces).length} enlaces` };
    }),
    runCheck('events', true, async () => {
      const ev = await events.getArtistEvents('Radiohead');
      return { detail: `${ev.eventos.length} eventos (${ev.fuente})` };
    }),
    runCheck('jamendo', jamendo.isEnabled(), async () => {
      const t = await jamendo.searchTracks('ambient', { limit: 2 });
      return { detail: `${t.length} pistas`, audioUrl: t[0]?.mejorFuente.audioUrl };
    }),
    runCheck('lastfm', lastfm.isEnabled(), async () => {
      const t = await lastfm.searchTracks('daft punk', { limit: 2 });
      return { detail: `${t.length} pistas` };
    }),
    runCheck('discogs', discogs.isEnabled(), async () => {
      const t = await discogs.searchTracks('daft punk', { limit: 2 });
      return { detail: `${t.length} lanzamientos` };
    }),
    runCheck('genius', genius.isEnabled(), async () => {
      const l = await genius.getLyricsReference('Instant Crush', 'Daft Punk');
      return { detail: l ? 'Ref OK' : 'Sin ref' };
    }),
    runCheck('musixmatch', musixmatch.isEnabled(), async () => {
      const l = await musixmatch.getLyricsReference('Instant Crush', 'Daft Punk');
      return { detail: l ? 'Ref OK' : 'Sin ref' };
    }),
  ]);

  console.table(results);
}

void main();
