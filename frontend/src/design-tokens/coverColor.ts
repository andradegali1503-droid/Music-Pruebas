/**
 * Extrae un tinte suave dominante desde la carátula usando canvas cuando CORS lo permite,
 * o genera un tinte editorial armónico y determinista como respaldo si el CDN bloquea CORS.
 */
const EDITORIAL_FALLBACK_TINTS: Array<[number, number, number]> = [
  [201, 51, 20],   // bermellón estudio
  [168, 98, 38],   // ámbar cálido
  [48, 105, 130],  // azul pizarra
  [15, 118, 110],  // turquesa estudio
  [140, 64, 88],   // burdeos suave
];

function hashSeed(seed: string): number {
  let h = 0;
  for (let i = 0; i < seed.length; i++) {
    h = (h * 31 + seed.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

export async function extractCoverTint(imageUrl?: string, seed = ''): Promise<string> {
  const fallbackRgb = EDITORIAL_FALLBACK_TINTS[hashSeed(seed || 'folio') % EDITORIAL_FALLBACK_TINTS.length];
  const fallback = `rgba(${fallbackRgb[0]}, ${fallbackRgb[1]}, ${fallbackRgb[2]}, 0.08)`;

  if (!imageUrl || typeof document === 'undefined') {
    return fallback;
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';

    const timer = window.setTimeout(() => resolve(fallback), 1500);

    img.onload = () => {
      window.clearTimeout(timer);
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 16;
        canvas.height = 16;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(fallback);
          return;
        }
        ctx.drawImage(img, 0, 0, 16, 16);
        const data = ctx.getImageData(0, 0, 16, 16).data;
        let r = 0;
        let g = 0;
        let b = 0;
        let count = 0;
        for (let i = 0; i < data.length; i += 4) {
          const lum = (data[i] + data[i + 1] + data[i + 2]) / 3;
          // Evitar blancos y negros puros para obtener un tinte cromático suave
          if (lum > 30 && lum < 225) {
            r += data[i];
            g += data[i + 1];
            b += data[i + 2];
            count++;
          }
        }
        if (count === 0) {
          resolve(fallback);
          return;
        }
        resolve(`rgba(${Math.round(r / count)}, ${Math.round(g / count)}, ${Math.round(b / count)}, 0.10)`);
      } catch {
        resolve(fallback);
      }
    };

    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(fallback);
    };

    img.src = imageUrl;
  });
}
