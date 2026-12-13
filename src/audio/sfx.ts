// WebAudio synthesized sound effects for Tiny Raft Battle (zero external audio assets)

export class SoundManager {
  muted: boolean;
  private ctx: AudioContext | null = null;
  private lastSplashTs = 0;
  private splashCombo = 0;
  private lastBreakTs = 0;
  private breakCombo = 0;

  constructor(muted = false) {
    this.muted = Boolean(muted);
  }

  private static readonly PENTATONIC = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2];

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

  playPlace(step = 0): void {
    const mult = SoundManager.PENTATONIC[Math.max(0, step) % SoundManager.PENTATONIC.length];
    this.tone(420 * mult, 660 * mult, 0.08, 'triangle', 0.065);
  }

  playRemove(): void {
    this.tone(360, 210, 0.08, 'sine', 0.055);
  }

  playError(): void {
    this.tone(240, 170, 0.14, 'sawtooth', 0.05);
  }

  playFightStart(): void {
    this.splashCombo = 0;
    this.breakCombo = 0;
    this.tone(392, 392, 0.09, 'triangle', 0.07, 0);
    this.tone(523, 523, 0.09, 'triangle', 0.07, 0.09);
    this.tone(659, 784, 0.2, 'triangle', 0.08, 0.18);
  }

  playApproachDrum(): void {
    // Soft medieval war-drum double tap heralding imminent clash
    this.tone(110, 72, 0.09, 'triangle', 0.065, 0);
    this.tone(128, 78, 0.11, 'triangle', 0.075, 0.11);
  }

  playRaftCollision(ramHit = false): void {
    this.tone(ramHit ? 120 : 145, 42, ramHit ? 0.28 : 0.2, 'triangle', ramHit ? 0.14 : 0.1);
    this.noise(ramHit ? 0.22 : 0.15, ramHit ? 0.11 : 0.07, ramHit ? 520 : 700);
  }

  playSplash(): void {
    const now = performance.now();
    this.splashCombo = now - this.lastSplashTs < 1500 ? Math.min(5, this.splashCombo + 1) : 0;
    this.lastSplashTs = now;
    const mult = SoundManager.PENTATONIC[this.splashCombo];
    // Playful descending cartoon whistle into a bright pentatonic water splash
    this.tone(760 * mult, 240 * mult, 0.14, 'sine', 0.045, 0);
    this.noise(0.24, 0.09, 1200 + this.splashCombo * 140, 0.04);
    this.tone(480 * mult, 210 * mult, 0.16, 'triangle', 0.048, 0.05);
  }

  playRailHit(): void {
    this.tone(280, 180, 0.07, 'square', 0.045);
  }

  playRailBreak(): void {
    const now = performance.now();
    this.breakCombo = now - this.lastBreakTs < 1500 ? Math.min(4, this.breakCombo + 1) : 0;
    this.lastBreakTs = now;
    const mult = SoundManager.PENTATONIC[this.breakCombo];
    this.noise(0.15, 0.08, 950 + this.breakCombo * 120);
    this.tone(220 * mult, 95 * mult, 0.13, 'sawtooth', 0.052);
  }

  playMelee(): void {
    this.tone(440, 260, 0.065, 'triangle', 0.045);
  }

  playCharge(): void {
    // Tiny medieval battle-horn fifth toot
    this.tone(330, 330, 0.06, 'sawtooth', 0.042, 0);
    this.tone(495, 587, 0.13, 'sawtooth', 0.052, 0.05);
  }

  playNinjaVault(): void {
    // Crisp shinobi cloth/wind whoosh + light kunai flick
    this.noise(0.15, 0.06, 1750, 0);
    this.tone(460, 880, 0.11, 'sine', 0.042, 0.02);
  }

  playArrow(): void {
    this.tone(760, 480, 0.06, 'sine', 0.035);
  }

  playShieldBlock(): void {
    // Hollow wooden shield bonk
    this.tone(310, 175, 0.075, 'triangle', 0.068, 0);
    this.noise(0.045, 0.05, 1100, 0);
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
