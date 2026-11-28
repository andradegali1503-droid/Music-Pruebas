import path from 'node:path';
import { fileURLToPath } from 'node:url';
import compress from '@fastify/compress';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import Fastify from 'fastify';
import { env } from './config/env.js';
import { TrackAggregator } from './core/aggregator.js';
import { AudiusProvider } from './providers/audius.js';
import { CcMixterProvider } from './providers/ccmixter.js';
import { CoverArtArchiveProvider } from './providers/coverartarchive.js';
import { DeezerProvider } from './providers/deezer.js';
import { DiscogsProvider } from './providers/discogs.js';
import { EventsProvider } from './providers/events.js';
import { GeniusProvider } from './providers/genius.js';
import { InternetArchiveProvider } from './providers/internetarchive.js';
import { ItunesProvider } from './providers/itunes.js';
import { JamendoProvider } from './providers/jamendo.js';
import { LastfmProvider } from './providers/lastfm.js';
import { LrclibProvider } from './providers/lrclib.js';
import { MusicBrainzProvider } from './providers/musicbrainz.js';
import { MusixmatchProvider } from './providers/musixmatch.js';
import { RadioBrowserProvider } from './providers/radiobrowser.js';
import { SomaFmProvider } from './providers/somafm.js';
import { SonglinkProvider } from './providers/songlink.js';
import { registerEventsRoutes } from './routes/events.js';
import { registerHealthRoutes } from './routes/health.js';
import { registerLinksRoutes } from './routes/links.js';
import { registerLyricsRoutes } from './routes/lyrics.js';
import { registerRadioRoutes } from './routes/radio.js';
import { registerSearchRoutes } from './routes/search.js';
import { registerTrackRoutes } from './routes/track.js';

export async function buildApp() {
  const app = Fastify({
    logger: {
      level: env.LOG_LEVEL,
    },
  });

  await app.register(helmet, {
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  });

  await app.register(cors, {
    origin: true,
    credentials: true,
  });

  await app.register(compress);

  await app.register(rateLimit, {
    max: env.RATE_LIMIT_MAX,
    timeWindow: env.RATE_LIMIT_WINDOW_MS,
    errorResponseBuilder: (request, context) => ({
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: `Límite de peticiones excedido. Reintenta en ${Math.ceil(context.ttl / 1000)} s.`,
        retryable: true,
        requestId: request.id,
      },
    }),
  });

  // Proveedores Fase 1 & 4 (sin clave)
  const deezer = new DeezerProvider();
  const itunes = new ItunesProvider();
  const audius = new AudiusProvider();
  const internetArchive = new InternetArchiveProvider();
  const ccMixter = new CcMixterProvider();
  const musicBrainz = new MusicBrainzProvider();
  const coverArtArchive = new CoverArtArchiveProvider();
  const lrclib = new LrclibProvider();
  const radioBrowser = new RadioBrowserProvider();
  const somaFm = new SomaFmProvider();
  const songlink = new SonglinkProvider();
  const eventsProvider = new EventsProvider();

  // Proveedores Fase 5 (opcionales con clave vía .env)
  const jamendo = new JamendoProvider();
  const lastfm = new LastfmProvider();
  const discogs = new DiscogsProvider();
  const genius = new GeniusProvider();
  const musixmatch = new MusixmatchProvider();

  const searchProviders = [
    deezer,
    itunes,
    audius,
    internetArchive,
    ccMixter,
    jamendo,
    musicBrainz,
    lrclib,
    lastfm,
    discogs,
  ];
  const aggregator = new TrackAggregator(searchProviders);

  registerHealthRoutes(app, {
    getProvidersHealth: () => [
      deezer.getHealth(),
      itunes.getHealth(),
      audius.getHealth(),
      internetArchive.getHealth(),
      ccMixter.getHealth(),
      musicBrainz.getHealth(),
      coverArtArchive.getHealth(),
      lrclib.getHealth(),
      radioBrowser.getHealth(),
      somaFm.getHealth(),
      songlink.getHealth(),
      jamendo.getHealth(),
      lastfm.getHealth(),
      discogs.getHealth(),
      genius.getHealth(),
      musixmatch.getHealth(),
      eventsProvider.getHealth(),
    ],
  });

  registerSearchRoutes(app, aggregator);
  registerTrackRoutes(app, aggregator);
  registerLyricsRoutes(app, { lrclib, musixmatch, genius });
  registerRadioRoutes(app, radioBrowser, somaFm);
  registerEventsRoutes(app, eventsProvider);
  registerLinksRoutes(app, songlink, aggregator);

  app.setErrorHandler((err, request, reply) => {
    request.log.error({ err }, 'Error no controlado en la petición');
    const statusCode = (err as { statusCode?: number }).statusCode ?? 500;
    const message = err instanceof Error ? err.message : 'Error en la petición';
    return reply.status(statusCode).send({
      error: {
        code: statusCode >= 500 ? 'INTERNAL_SERVER_ERROR' : 'REQUEST_ERROR',
        message: statusCode >= 500 ? 'Error interno del servidor' : message,
        requestId: request.id,
      },
    });
  });

  return app;
}

// Evitar que rechazos asíncronos de terceros tumben el proceso Node
process.on('unhandledRejection', (reason) => {
  console.error('[Backend] Unhandled Rejection interceptado:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('[Backend] Uncaught Exception interceptada:', err);
});

const currentFilePath = fileURLToPath(import.meta.url).toLowerCase();
const entryFilePath = process.argv[1] ? path.resolve(process.argv[1]).toLowerCase() : '';
const isMain = Boolean(
  entryFilePath &&
    (currentFilePath === entryFilePath ||
      entryFilePath.endsWith('/server.ts') ||
      entryFilePath.endsWith('\\server.ts') ||
      entryFilePath.endsWith('/server.js') ||
      entryFilePath.endsWith('\\server.js')),
);

if (isMain) {
  buildApp()
    .then((app) => app.listen({ port: env.PORT, host: env.HOST }))
    .catch((err) => {
      console.error('Error al iniciar el servidor Fastify:', err);
      process.exit(1);
    });
}
