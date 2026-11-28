export type GenreId =
  | 'electronic'
  | 'jazz'
  | 'rock'
  | 'indie'
  | 'soul'
  | 'classical'
  | 'ambient';

export interface GenreTheme {
  id: GenreId;
  label: string;
  subtitle: string;
  defaultQuery: string;
  freqMhz: string;
  // Mobile & dynamic atmospheric gradient stops (inspired by the 5 phones in reference image)
  bgGradient: string;
  surfaceTint: string;
  cardBg: string;
  cardBorder: string;
  accentHex: string;
  accentSecondaryHex: string;
  accentRgb: string;
  // Equalizer / Spectrum colors (bottom to top + reflection)
  spectrumLow: string;
  spectrumMid: string;
  spectrumHigh: string;
  glowColor: string;
}

export const GENRE_THEMES: Record<GenreId, GenreTheme> = {
  // Phone 3 (Center): Deep Royal Sapphire Blue + Gold Shuffle FAB
  electronic: {
    id: 'electronic',
    label: 'Electrónica',
    subtitle: 'Sintetizadores, French Touch & Club',
    defaultQuery: 'Daft Punk Instant Crush',
    freqMhz: '104.8 MHz',
    bgGradient: 'linear-gradient(165deg, #0b2255 0%, #164896 48%, #0e2a66 100%)',
    surfaceTint: 'rgba(22, 72, 150, 0.32)',
    cardBg: 'rgba(18, 49, 110, 0.58)',
    cardBorder: 'rgba(120, 175, 255, 0.25)',
    accentHex: '#FFB800',
    accentSecondaryHex: '#38BDF8',
    accentRgb: '255 184 0',
    spectrumLow: '#00E5FF',
    spectrumMid: '#38BDF8',
    spectrumHigh: '#FFB800',
    glowColor: 'rgba(56, 189, 248, 0.45)',
  },
  // Phone 2 (2nd from left "Love Story"): Deep Velvet Purple/Plum + Lime-to-Gold Reflected Equalizer
  jazz: {
    id: 'jazz',
    label: 'Jazz',
    subtitle: 'Metales, Swing & Improvisación Nocturna',
    defaultQuery: 'Kamasi Washington',
    freqMhz: '98.5 MHz',
    bgGradient: 'linear-gradient(165deg, #1b1534 0%, #3e2053 52%, #5c284f 100%)',
    surfaceTint: 'rgba(92, 40, 79, 0.34)',
    cardBg: 'rgba(46, 26, 68, 0.60)',
    cardBorder: 'rgba(216, 180, 254, 0.24)',
    accentHex: '#FFB923',
    accentSecondaryHex: '#84CC16',
    accentRgb: '255 185 35',
    spectrumLow: '#65A30D',
    spectrumMid: '#A3E635',
    spectrumHigh: '#FFB923',
    glowColor: 'rgba(163, 230, 53, 0.42)',
  },
  // Phone 4 (4th from left "Albums"): Botanical Forest Emerald Green
  indie: {
    id: 'indie',
    label: 'Indie & Alt',
    subtitle: 'Guitarras orgánicas & espíritu independiente',
    defaultQuery: 'Radiohead Reckoner',
    freqMhz: '94.2 MHz',
    bgGradient: 'linear-gradient(165deg, #122a1e 0%, #244d37 50%, #193827 100%)',
    surfaceTint: 'rgba(36, 77, 55, 0.34)',
    cardBg: 'rgba(24, 58, 40, 0.62)',
    cardBorder: 'rgba(134, 239, 172, 0.24)',
    accentHex: '#FBBF24',
    accentSecondaryHex: '#34D399',
    accentRgb: '251 191 36',
    spectrumLow: '#10B981',
    spectrumMid: '#34D399',
    spectrumHigh: '#FBBF24',
    glowColor: 'rgba(52, 211, 153, 0.42)',
  },
  // Phone 5 (Rightmost "Video/Warm"): Golden Amber Ochre & Bronze
  soul: {
    id: 'soul',
    label: 'Soul & Autor',
    subtitle: 'Voces cálidas, R&B & raíz acústica',
    defaultQuery: 'Natalia Lafourcade',
    freqMhz: '101.3 MHz',
    bgGradient: 'linear-gradient(165deg, #3b240d 0%, #855522 50%, #5e3a14 100%)',
    surfaceTint: 'rgba(133, 85, 34, 0.34)',
    cardBg: 'rgba(82, 51, 18, 0.62)',
    cardBorder: 'rgba(253, 224, 71, 0.26)',
    accentHex: '#FDE047',
    accentSecondaryHex: '#FB923C',
    accentRgb: '253 224 71',
    spectrumLow: '#F97316',
    spectrumMid: '#FBBF24',
    spectrumHigh: '#FEF08A',
    glowColor: 'rgba(251, 191, 36, 0.45)',
  },
  // Phone 1 (Leftmost "Better Man"): Midnight Navy + Rainbow Prism Waveform
  rock: {
    id: 'rock',
    label: 'Rock',
    subtitle: 'Riffs eléctricos, potencia & directo',
    defaultQuery: 'Arctic Monkeys Do I Wanna Know',
    freqMhz: '106.7 MHz',
    bgGradient: 'linear-gradient(165deg, #0d1326 0%, #1d2a4c 48%, #2e1c44 100%)',
    surfaceTint: 'rgba(46, 28, 68, 0.34)',
    cardBg: 'rgba(23, 33, 62, 0.62)',
    cardBorder: 'rgba(244, 114, 182, 0.26)',
    accentHex: '#FF2A85',
    accentSecondaryHex: '#00F5D4',
    accentRgb: '255 42 133',
    spectrumLow: '#3B82F6',
    spectrumMid: '#EC4899',
    spectrumHigh: '#00F5D4',
    glowColor: 'rgba(236, 72, 153, 0.45)',
  },
  classical: {
    id: 'classical',
    label: 'Clásica',
    subtitle: 'Sinfónica, piano & cámara',
    defaultQuery: 'Max Richter On the Nature of Daylight',
    freqMhz: '91.6 MHz',
    bgGradient: 'linear-gradient(165deg, #1c192b 0%, #312c51 50%, #483d6b 100%)',
    surfaceTint: 'rgba(72, 61, 107, 0.34)',
    cardBg: 'rgba(42, 36, 70, 0.60)',
    cardBorder: 'rgba(196, 181, 253, 0.25)',
    accentHex: '#FCD34D',
    accentSecondaryHex: '#C084FC',
    accentRgb: '252 211 77',
    spectrumLow: '#818CF8',
    spectrumMid: '#C084FC',
    spectrumHigh: '#FCD34D',
    glowColor: 'rgba(192, 132, 252, 0.42)',
  },
  ambient: {
    id: 'ambient',
    label: 'Ambient',
    subtitle: 'Paisajes sonoros & electrónica atmosférica',
    defaultQuery: 'Brian Eno An Ending',
    freqMhz: '89.4 MHz',
    bgGradient: 'linear-gradient(165deg, #09202a 0%, #134656 50%, #0d323e 100%)',
    surfaceTint: 'rgba(19, 70, 86, 0.34)',
    cardBg: 'rgba(14, 52, 65, 0.60)',
    cardBorder: 'rgba(94, 234, 212, 0.25)',
    accentHex: '#2DD4BF',
    accentSecondaryHex: '#38BDF8',
    accentRgb: '45 212 191',
    spectrumLow: '#0284C7',
    spectrumMid: '#2DD4BF',
    spectrumHigh: '#A7F3D0',
    glowColor: 'rgba(45, 212, 191, 0.45)',
  },
};

export const GENRE_LIST: GenreTheme[] = [
  GENRE_THEMES.electronic,
  GENRE_THEMES.jazz,
  GENRE_THEMES.indie,
  GENRE_THEMES.soul,
  GENRE_THEMES.rock,
  GENRE_THEMES.classical,
  GENRE_THEMES.ambient,
];

export function resolveGenreId(raw?: string): GenreId {
  if (!raw) return 'electronic';
  const norm = raw.toLowerCase();
  if (norm.includes('jazz') || norm.includes('blues') || norm.includes('kamasi')) return 'jazz';
  if (norm.includes('indie') || norm.includes('alt') || norm.includes('radiohead')) return 'indie';
  if (norm.includes('soul') || norm.includes('autor') || norm.includes('lafourcade') || norm.includes('r&b')) return 'soul';
  if (norm.includes('rock') || norm.includes('metal') || norm.includes('arctic')) return 'rock';
  if (norm.includes('class') || norm.includes('clás') || norm.includes('richter')) return 'classical';
  if (norm.includes('ambient') || norm.includes('chill') || norm.includes('eno')) return 'ambient';
  return 'electronic';
}

