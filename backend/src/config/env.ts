import { z } from 'zod';
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

const emptyToUndefined = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess((val) => (val === '' ? undefined : val), schema);

const envSchema = z.object({
  PORT: emptyToUndefined(z.coerce.number().int().min(1).max(65535).default(3001)),
  HOST: emptyToUndefined(z.string().default('0.0.0.0')),
  NODE_ENV: emptyToUndefined(
    z.enum(['development', 'production', 'test']).catch('development'),
  ),
  LOG_LEVEL: emptyToUndefined(
    z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).catch('info'),
  ),
  CORS_ORIGIN: emptyToUndefined(z.string().default('*')),

  CACHE_TTL_SEARCH_SECONDS: emptyToUndefined(z.coerce.number().int().positive().default(3600)),
  CACHE_TTL_TRACK_SECONDS: emptyToUndefined(z.coerce.number().int().positive().default(14400)),
  CACHE_TTL_LYRICS_SECONDS: emptyToUndefined(z.coerce.number().int().positive().default(86400)),
  CACHE_TTL_RADIO_SECONDS: emptyToUndefined(z.coerce.number().int().positive().default(1800)),
  CACHE_TTL_EVENTS_SECONDS: emptyToUndefined(z.coerce.number().int().positive().default(7200)),
  CACHE_TTL_LINKS_SECONDS: emptyToUndefined(z.coerce.number().int().positive().default(86400)),

  REDIS_URL: z.string().optional().default(''),

  RATE_LIMIT_MAX: emptyToUndefined(z.coerce.number().int().positive().default(200)),
  RATE_LIMIT_WINDOW_MS: emptyToUndefined(z.coerce.number().int().positive().default(60000)),

  PROVIDER_TIMEOUT_MS: emptyToUndefined(z.coerce.number().int().positive().default(5000)),
  MUSICBRAINZ_USER_AGENT: emptyToUndefined(
    z.string().default('FolioSonoro/1.0.0 (contact@foliosonoro.app)'),
  ),

  // Proveedores Fase 2 (opcionales)
  JAMENDO_CLIENT_ID: z.string().optional().default(''),
  LASTFM_API_KEY: z.string().optional().default(''),
  GENIUS_ACCESS_TOKEN: z.string().optional().default(''),
  MUSIXMATCH_API_KEY: z.string().optional().default(''),
  DISCOGS_TOKEN: z.string().optional().default(''),
  BANDSINTOWN_APP_ID: z.string().optional().default(''),
  TICKETMASTER_API_KEY: z.string().optional().default(''),
  SONGLINK_API_KEY: z.string().optional().default(''),
});

const parsed = envSchema.safeParse(process.env);

export const env = parsed.success ? parsed.data : envSchema.parse({});
export type EnvConfig = typeof env;
