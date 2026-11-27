import crypto from 'node:crypto';

const NOISE_PATTERNS: RegExp[] = [
  /\([^)]*\)/g,
  /\[[^\]]*\]/g,
  /\b(?:\d{4}\s+)?(remaster(?:ed)?(?:\s+\d{4})?|deluxe(?:\s+edition)?|radio\s+edit|album\s+version|single\s+version|explicit|clean|live(?:\s+at\s+.*)?|acoustic|instrumental|bonus\s+track|anniversary\s+edition)\b/gi,
  /\b(feat\.?|ft\.?|featuring)\b.*$/gi,
];

/**
 * Normaliza un título o nombre de artista para comparación y deduplicación:
 * - Convierte a minúsculas
 * - Elimina tildes y diacríticos
 * - Elimina paréntesis, corchetes, "remastered", "feat.", "live", etc.
 * - Normaliza puntuación y espacios
 */
export function normalizeText(input: string): string {
  let text = input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  for (const pattern of NOISE_PATTERNS) {
    text = text.replace(pattern, ' ');
  }

  return text
    .replace(/['’"`´]/g, '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Normaliza específicamente el nombre de un artista principal
 * eliminando colaboraciones ("feat.", "&", "x", ",") cuando se busca clave canónica.
 */
export function normalizeArtist(artist: string): string {
  const withoutFeat = artist.split(/\b(?:feat\.?|ft\.?|featuring)\b/i)[0] ?? artist;
  return normalizeText(withoutFeat);
}

/**
 * Normaliza un código ISRC a mayúsculas sin guiones ni espacios.
 */
export function normalizeIsrc(isrc?: string | null): string | undefined {
  if (!isrc) return undefined;
  const cleaned = isrc.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  return cleaned.length === 12 ? cleaned : undefined;
}

/**
 * Genera un ID interno estable para un Track a partir de ISRC o título+artista normalizados.
 */
export function buildInternalTrackId(params: {
  isrc?: string;
  titulo: string;
  artista: string;
}): string {
  const isrc = normalizeIsrc(params.isrc);
  const seed = isrc
    ? `isrc:${isrc}`
    : `meta:${normalizeText(params.titulo)}::${normalizeArtist(params.artista)}`;

  return crypto.createHash('sha1').update(seed).digest('hex').slice(0, 16);
}
