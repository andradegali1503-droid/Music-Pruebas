import type { ProviderHealth, ProviderName, Track } from '../types/track.js';

export interface ProviderSearchOptions {
  limit?: number;
  signal?: AbortSignal;
}

export interface MusicProvider {
  readonly name: ProviderName;
  readonly reliabilityWeight: number; // 0-1 fiabilidad histórica base
  readonly timeoutMs: number;
  isEnabled(): boolean;
  searchTracks(query: string, options?: ProviderSearchOptions): Promise<Track[]>;
  getTrackById?(externalId: string): Promise<Track | null>;
}

/**
 * Circuit Breaker + Rate Limiter simple por proveedor + Reintentos con backoff exponencial.
 * Garantiza que un proveedor lento o caído no bloquee el agregador.
 */
export class ProviderResilience {
  private failures = 0;
  private state: 'closed' | 'open' | 'half-open' = 'closed';
  private nextAttemptAt = 0;
  private lastError?: string;
  private lastRequestAt = 0;

  constructor(
    public readonly name: ProviderName,
    private readonly options: {
      failureThreshold?: number;
      cooldownMs?: number;
      minIntervalMs?: number;
      timeoutMs?: number;
    } = {},
  ) {}

  getHealth(enabled: boolean): ProviderHealth {
    return {
      nombre: this.name,
      habilitado: enabled,
      estado: this.state,
      fallosConsecutivos: this.failures,
      ultimoError: this.lastError,
    };
  }

  async execute<T>(fn: (signal: AbortSignal) => Promise<T>, retries = 1): Promise<T> {
    const threshold = this.options.failureThreshold ?? 4;
    const cooldownMs = this.options.cooldownMs ?? 30_000;
    const minIntervalMs = this.options.minIntervalMs ?? 0;
    const timeoutMs = this.options.timeoutMs ?? 5000;

    if (this.state === 'open') {
      if (Date.now() < this.nextAttemptAt) {
        throw new Error(`Circuit breaker abierto para ${this.name}`);
      }
      this.state = 'half-open';
    }

    // Rate limiting básico por proveedor para respetar APIs públicas (p. ej. MusicBrainz 1 req/s)
    if (minIntervalMs > 0) {
      const elapsed = Date.now() - this.lastRequestAt;
      if (elapsed < minIntervalMs) {
        await new Promise((r) => setTimeout(r, minIntervalMs - elapsed));
      }
      this.lastRequestAt = Date.now();
    }

    let lastErr: unknown;
    for (let attempt = 0; attempt <= retries; attempt++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(new Error(`Timeout (${timeoutMs}ms) en ${this.name}`)), timeoutMs);

      try {
        const result = await fn(controller.signal);
        clearTimeout(timer);
        this.failures = 0;
        this.state = 'closed';
        this.lastError = undefined;
        return result;
      } catch (err) {
        clearTimeout(timer);
        lastErr = err;
        const isLast = attempt === retries;
        if (!isLast) {
          const backoff = 250 * 2 ** attempt;
          await new Promise((r) => setTimeout(r, backoff));
        }
      }
    }

    this.failures += 1;
    this.lastError = lastErr instanceof Error ? lastErr.message : String(lastErr);
    if (this.failures >= threshold) {
      this.state = 'open';
      this.nextAttemptAt = Date.now() + cooldownMs;
    }
    throw lastErr;
  }
}
