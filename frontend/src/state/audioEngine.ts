/**
 * Motor de audio basado en HTMLAudioElement + Web Audio API (GainNode con rampas suaves).
 * Aplica las reglas de la skill `web-audio`:
 * - Creación/reanudación perezosa de AudioContext tras gesto del usuario
 * - Rampas con setTargetAtTime para evitar clics al cambiar volumen
 * - Precarga silenciosa de la siguiente pista
 */
export class EditorialAudioEngine {
  private audio: HTMLAudioElement;
  private preloadAudio: HTMLAudioElement;
  private ctx: AudioContext | null = null;
  private gainNode: GainNode | null = null;
  private sourceNode: MediaElementAudioSourceNode | null = null;
  private targetVolume = 0.8;

  constructor() {
    this.audio = new Audio();
    this.audio.crossOrigin = 'anonymous';
    this.audio.preload = 'metadata';

    this.preloadAudio = new Audio();
    this.preloadAudio.preload = 'auto';
  }

  private ensureWebAudio(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      try {
        this.ctx = new AudioCtx();
        this.sourceNode = this.ctx.createMediaElementSource(this.audio);
        this.gainNode = this.ctx.createGain();
        this.gainNode.gain.setValueAtTime(this.targetVolume, this.ctx.currentTime);
        this.sourceNode.connect(this.gainNode);
        this.gainNode.connect(this.ctx.destination);
      } catch {
        // Algunos streams de radio sin CORS bloquean MediaElementAudioSourceNode;
        // en ese caso HTMLAudioElement sigue reproduciendo con volumen nativo.
        this.ctx = null;
        this.gainNode = null;
        this.sourceNode = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  async playUrl(url: string, isLiveStream = false): Promise<void> {
    if (isLiveStream) {
      // Streams de radio suelen no enviar cabeceras CORS
      this.audio.crossOrigin = null;
    } else {
      this.audio.crossOrigin = 'anonymous';
      this.ensureWebAudio();
    }

    if (this.audio.src !== url) {
      this.audio.src = url;
      this.audio.load();
    }
    this.audio.volume = this.gainNode ? 1 : this.targetVolume;
    await this.audio.play();
  }

  pause(): void {
    this.audio.pause();
  }

  async resume(): Promise<void> {
    if (this.ctx && this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }
    await this.audio.play();
  }

  seek(seconds: number): void {
    if (!Number.isFinite(this.audio.duration) || this.audio.duration <= 0) return;
    this.audio.currentTime = Math.max(0, Math.min(seconds, this.audio.duration));
  }

  setVolume(value: number): void {
    const clamped = Math.max(0, Math.min(1, value));
    this.targetVolume = clamped;
    if (this.gainNode && this.ctx) {
      this.gainNode.gain.setTargetAtTime(clamped, this.ctx.currentTime, 0.02);
    } else {
      this.audio.volume = clamped;
    }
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
    this.sourceNode?.disconnect();
    this.gainNode?.disconnect();
    if (this.ctx && this.ctx.state !== 'closed') {
      void this.ctx.close();
    }
  }
}
