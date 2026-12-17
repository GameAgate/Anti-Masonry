type BgmTheme = 'hub' | 'shihe_battle' | 'fisher_battle' | 'gluka_battle' | 'verdo_battle' | 'nanping_battle' | 'yuannan_battle' | 'jiuhu_battle';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private sfxEnabled = true;
  private bgmEnabled = true;
  private bgmTimer: number | null = null;
  private currentTheme: BgmTheme | null = null;
  private step = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setSettings(sfxEnabled: boolean, bgmEnabled: boolean): void {
    this.sfxEnabled = sfxEnabled;
    this.bgmEnabled = bgmEnabled;
    if (!bgmEnabled) {
      this.stopBgm();
    } else if (this.currentTheme && this.bgmTimer === null) {
      this.startBgm(this.currentTheme);
    }
  }

  public playTone(
    freq: number,
    duration = 0.12,
    type: OscillatorType = 'triangle',
    volume = 0.08,
    endFreq?: number,
  ): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
      }
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration);
    } catch {
      // ignore audio errors
    }
  }

  public playClick(): void {
    this.playTone(540, 0.06, 'sine', 0.06, 680);
  }

  public playDeploy(): void {
    this.playTone(440, 0.09, 'triangle', 0.08, 660);
    setTimeout(() => this.playTone(660, 0.12, 'triangle', 0.07, 880), 45);
  }

  public playHit(heavy = false): void {
    const jitter = 0.92 + Math.random() * 0.16;
    if (heavy) {
      this.playTone(150 * jitter, 0.16, 'sawtooth', 0.09, 55);
    } else {
      this.playTone(260 * jitter, 0.08, 'square', 0.05, 110);
    }
  }

  public playSkill(): void {
    this.playTone(523.25, 0.12, 'triangle', 0.08, 783.99);
    setTimeout(() => this.playTone(783.99, 0.18, 'sine', 0.08, 1046.5), 70);
  }

  public playVictory(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, 0.24, 'triangle', 0.09), idx * 110);
    });
  }

  public playDefeat(): void {
    const notes = [392.0, 349.23, 311.13, 261.63];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, 0.28, 'sawtooth', 0.06), idx * 140);
    });
  }

  public startBgm(theme: BgmTheme): void {
    this.currentTheme = theme;
    if (!this.bgmEnabled) return;
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }

    const melodies: Record<BgmTheme, number[]> = {
      hub: [392, 440, 493.88, 587.33, 523.25, 493.88, 440, 392],
      shihe_battle: [329.63, 392, 440, 523.25, 493.88, 440, 392, 329.63],
      fisher_battle: [349.23, 440, 523.25, 587.33, 523.25, 440, 392, 349.23],
      gluka_battle: [293.66, 349.23, 440, 415.3, 392, 349.23, 329.63, 293.66],
      verdo_battle: [311.13, 392, 466.16, 622.25, 587.33, 466.16, 392, 349.23],
      nanping_battle: [261.63, 311.13, 392, 466.16, 523.25, 466.16, 392, 311.13],
      yuannan_battle: [329.63, 415.3, 493.88, 659.25, 587.33, 493.88, 415.3, 329.63],
      jiuhu_battle: [277.18, 329.63, 415.3, 554.37, 493.88, 415.3, 369.99, 277.18],
    };

    const seq = melodies[theme];
    const tempoMs =
      theme === 'hub'
        ? 520
        : theme === 'jiuhu_battle'
          ? 265
          : theme === 'nanping_battle'
            ? 285
            : theme === 'yuannan_battle'
              ? 275
              : theme === 'verdo_battle'
                ? 300
                : 340;
    this.step = 0;

    this.bgmTimer = window.setInterval(() => {
      if (!this.bgmEnabled || !this.ctx || this.ctx.state !== 'running') return;
      const freq = seq[this.step % seq.length];
      this.step += 1;
      try {
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type =
          theme === 'gluka_battle' ||
          theme === 'verdo_battle' ||
          theme === 'nanping_battle' ||
          theme === 'yuannan_battle' ||
          theme === 'jiuhu_battle'
            ? 'sine'
            : 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.022, now);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + tempoMs / 1000);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + tempoMs / 1000);
      } catch {
        // ignore
      }
    }, tempoMs);
  }

  public stopBgm(): void {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}

export const soundEngine = new SoundEngine();
