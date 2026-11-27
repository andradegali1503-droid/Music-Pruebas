/**
 * Motor de audio basado en HTMLAudioElement + Web Audio API opcional.
 * Nota importante: no forzamos `crossOrigin = 'anonymous'` en `HTMLAudioElement`
 * porque muchos CDNs de audio (Deezer, iTunes, Radio Browser) no envían cabeceras CORS
 * y el navegador bloquearía la reproducción si se fuerza CORS.
 */
export class EditorialAudioEngine {
  private audio: HTMLAudioElement;
  private preloadAudio: HTMLAudioElement;
  private targetVolume = 0.8;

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
    await this.audio.play();
  }

  pause(): void {
    this.audio.pause();
  }

  async resume(): Promise<void> {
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
