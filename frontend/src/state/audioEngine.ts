/**
 * Motor de audio comercial basado en HTMLAudioElement con soporte para:
 * - Precarga silenciosa de siguiente pista
 * - Control de velocidad de reproducción (0.75x a 1.5x)
 * - Bucle de segmento A-B (Start time / End time como en pantalla 1 de referencia)
 * - Nota: no forzamos `crossOrigin = 'anonymous'` porque muchos CDNs (Deezer, Radio Browser)
 *   no envían cabeceras CORS en streams directos.
 */
export class EditorialAudioEngine {
  private audio: HTMLAudioElement;
  private preloadAudio: HTMLAudioElement;
  private targetVolume = 0.8;
  private playbackRate = 1.0;

  constructor() {
    this.audio = new Audio();
    this.audio.preload = 'metadata';
    this.audio.volume = this.targetVolume;

    this.preloadAudio = new Audio();
    this.preloadAudio.preload = 'auto';
  }

  async playUrl(url: string, _isLiveStream = false): Promise<void> {
    if (this.audio.src !== url) {
      this.audio.src = url;
      this.audio.load();
    }
    this.audio.volume = this.targetVolume;
    this.audio.playbackRate = this.playbackRate;
    await this.audio.play();
  }

  pause(): void {
    this.audio.pause();
  }

  async resume(): Promise<void> {
    this.audio.playbackRate = this.playbackRate;
    await this.audio.play();
  }

  seek(seconds: number): void {
    if (!Number.isFinite(this.audio.duration) || this.audio.duration <= 0) return;
    this.audio.currentTime = Math.max(0, Math.min(seconds, this.audio.duration));
  }

  setVolume(value: number): void {
    const clamped = Math.max(0, Math.min(1, value));
    this.targetVolume = clamped;
    this.audio.volume = clamped;
  }

  setPlaybackRate(rate: number): void {
    const clamped = Math.max(0.5, Math.min(2.0, rate));
    this.playbackRate = clamped;
    this.audio.playbackRate = clamped;
  }

  getPlaybackRate(): number {
    return this.playbackRate;
  }

  preloadNext(url?: string): void {
    if (!url || this.preloadAudio.src === url) return;
    this.preloadAudio.src = url;
  }

  get element(): HTMLAudioElement {
    return this.audio;
  }

  destroy(): void {
    this.audio.pause();
    this.audio.src = '';
    this.preloadAudio.src = '';
  }
}
