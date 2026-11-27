import { z } from 'zod';
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  HOST: z.string().default('0.0.0.0'),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),

  CACHE_TTL_SEARCH_SECONDS: z.coerce.number().int().positive().default(3600),
  CACHE_TTL_TRACK_SECONDS: z.coerce.number().int().positive().default(14400),
  CACHE_TTL_LYRICS_SECONDS: z.coerce.number().int().positive().default(86400),
  CACHE_TTL_RADIO_SECONDS: z.coerce.number().int().positive().default(1800),
  CACHE_TTL_EVENTS_SECONDS: z.coerce.number().int().positive().default(7200),
  CACHE_TTL_LINKS_SECONDS: z.coerce.number().int().positive().default(86400),

  REDIS_URL: z.string().optional().default(''),

  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(100),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60000),

  PROVIDER_TIMEOUT_MS: z.coerce.number().int().positive().default(5000),
  MUSICBRAINZ_USER_AGENT: z.string().default('FolioSonoro/1.0.0 (contact@example.com)'),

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

if (!parsed.success) {
  console.error('❌ Error en variables de entorno:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
export type EnvConfig = typeof env;
