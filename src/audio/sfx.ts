// WebAudio synthesized sound effects for Tiny Raft Battle (zero external audio assets)

export class SoundManager {
  muted: boolean;
  private ctx: AudioContext | null = null;

  constructor(muted = false) {
    this.muted = Boolean(muted);
  }

  private ensureCtx(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      try {
        this.ctx = new AC();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMuted(muted: boolean): void {
    this.muted = Boolean(muted);
  }

  private tone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.08,
    delay = 0
  ): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(25, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + Math.min(0.015, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private noise(duration: number, gainPeak = 0.07, filterFreq = 900, delay = 0): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const frames = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buf = ctx.createBuffer(1, frames, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < frames; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainPeak, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
  }

  playUiClick(): void {
    this.tone(540, 680, 0.055, 'triangle', 0.05);
  }

  playPlace(): void {
    this.tone(420, 660, 0.08, 'triangle', 0.065);
  }

  playRemove(): void {
    this.tone(360, 210, 0.08, 'sine', 0.055);
  }

  playError(): void {
    this.tone(240, 170, 0.14, 'sawtooth', 0.05);
  }

  playFightStart(): void {
    this.tone(392, 392, 0.09, 'triangle', 0.07, 0);
    this.tone(523, 523, 0.09, 'triangle', 0.07, 0.09);
    this.tone(659, 784, 0.2, 'triangle', 0.08, 0.18);
  }

  playRaftCollision(ramHit = false): void {
    this.tone(ramHit ? 120 : 145, 42, ramHit ? 0.28 : 0.2, 'triangle', ramHit ? 0.14 : 0.1);
    this.noise(ramHit ? 0.22 : 0.15, ramHit ? 0.11 : 0.07, ramHit ? 520 : 700);
  }

  playSplash(): void {
    this.noise(0.24, 0.09, 1300);
    this.tone(520, 190, 0.16, 'sine', 0.05, 0.03);
  }

  playRailHit(): void {
    this.tone(280, 180, 0.07, 'square', 0.045);
  }

  playRailBreak(): void {
    this.noise(0.14, 0.075, 950);
    this.tone(220, 95, 0.13, 'sawtooth', 0.05);
  }

  playMelee(): void {
    this.tone(440, 260, 0.065, 'triangle', 0.045);
  }

  playCharge(): void {
    this.tone(330, 620, 0.12, 'sawtooth', 0.055);
  }

  playArrow(): void {
    this.tone(760, 480, 0.06, 'sine', 0.035);
  }

  playShieldBlock(): void {
    this.tone(620, 410, 0.08, 'triangle', 0.05);
  }

  playBomb(): void {
    this.tone(160, 46, 0.24, 'sawtooth', 0.1);
    this.noise(0.22, 0.09, 460);
  }

  playCannon(): void {
    this.tone(135, 48, 0.2, 'triangle', 0.11);
    this.noise(0.16, 0.085, 360);
  }

  playVictory(): void {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, idx) => this.tone(n, n, 0.16, 'triangle', 0.075, idx * 0.09));
  }

  playDefeat(): void {
    const notes = [392, 349, 311, 262];
    notes.forEach((n, idx) => this.tone(n, n * 0.96, 0.18, 'sine', 0.065, idx * 0.11));
  }

  playDraw(): void {
    this.tone(440, 440, 0.12, 'triangle', 0.06, 0);
    this.tone(440, 392, 0.18, 'triangle', 0.06, 0.14);
  }
}
