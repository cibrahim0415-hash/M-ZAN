class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureCtx(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(freq: number, duration: number, type: OscillatorType, gainVal = 0.08, delay = 0) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playStamp() {
    this.playTone(180, 0.08, 'triangle', 0.12, 0);
    this.playTone(520, 0.14, 'sine', 0.06, 0.04);
  }

  playCoin() {
    this.playTone(660, 0.11, 'sine', 0.07, 0);
    this.playTone(880, 0.18, 'sine', 0.08, 0.07);
  }

  playTenderWin() {
    this.playTone(440, 0.12, 'triangle', 0.08, 0);
    this.playTone(554.37, 0.12, 'triangle', 0.08, 0.09);
    this.playTone(659.25, 0.24, 'triangle', 0.09, 0.18);
  }

  playPenalty() {
    this.playTone(150, 0.22, 'sawtooth', 0.09, 0);
    this.playTone(115, 0.3, 'sawtooth', 0.09, 0.14);
  }

  playGavel() {
    this.playTone(130, 0.09, 'square', 0.08, 0);
    this.playTone(130, 0.11, 'square', 0.09, 0.14);
  }

  playTurn() {
    this.playTone(392, 0.1, 'sine', 0.06, 0);
    this.playTone(523.25, 0.16, 'sine', 0.07, 0.08);
  }

  playSignature() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    // Soft fountain pen strokes on paper
    this.playTone(720, 0.06, 'sine', 0.025, 0);
    this.playTone(910, 0.07, 'sine', 0.025, 0.08);
    this.playTone(680, 0.08, 'sine', 0.028, 0.17);
    this.playTone(1040, 0.09, 'sine', 0.025, 0.27);
    // Crisp official ink stamp thud
    this.playTone(145, 0.1, 'triangle', 0.14, 0.44);
    this.playTone(92, 0.16, 'sine', 0.12, 0.45);
    this.playTone(587.33, 0.22, 'triangle', 0.06, 0.52);
  }

  playTearPaper() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    // Filtered white-noise paper rip
    const sampleRate = ctx.sampleRate;
    const duration = 0.42;
    const buffer = ctx.createBuffer(1, Math.floor(sampleRate * duration), sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      const env = Math.sin((i / data.length) * Math.PI);
      const jitter = (i % 1900 < 220 ? 1.5 : 0.75);
      data[i] = (Math.random() * 2 - 1) * env * jitter;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1600, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(680, ctx.currentTime + duration);
    filter.Q.setValueAtTime(1.1, ctx.currentTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(ctx.currentTime);
    noise.stop(ctx.currentTime + duration + 0.02);

    // Final cancel thud
    this.playTone(120, 0.18, 'sawtooth', 0.07, 0.34);
  }
}

export const soundFX = new SoundEngine();
