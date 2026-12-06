const BGM_SRC = `${import.meta.env.BASE_URL}assets/aistudio/musiccotuong_c870425f.mp3`;

class GameAudioEngine {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private bgmAudio: HTMLAudioElement | null = null;

  private muted = false;
  private bgmStarted = false;

  private ensureSfxContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.muted ? 0 : 0.85;
      this.sfxGain.connect(this.ctx.destination);

      const sampleRate = this.ctx.sampleRate;
      const buf = this.ctx.createBuffer(1, sampleRate * 2, sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private ensureBgmAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    if (!this.bgmAudio) {
      const audio = new Audio(BGM_SRC);
      audio.loop = true;
      audio.autoplay = true;
      audio.preload = 'auto';
      audio.volume = 0.55;
      audio.muted = this.muted;
      this.bgmAudio = audio;
    }
    return this.bgmAudio;
  }

  // Starts/resumes continuous looping MP3 background music forever across all screens
  public startLoopingBgm() {
    const audio = this.ensureBgmAudio();
    if (!audio) return;
    audio.loop = true;
    audio.muted = this.muted;
    if (!this.bgmStarted || audio.paused) {
      audio
        .play()
        .then(() => {
          this.bgmStarted = true;
        })
        .catch(() => {
          // Retry automatically on first user gesture if browser policy blocks unmuted autoplay
        });
    }
  }

  public unlock() {
    this.ensureSfxContext();
    this.startLoopingBgm();
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.bgmAudio) {
      this.bgmAudio.muted = muted;
    }
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(muted ? 0 : 0.85, this.ctx.currentTime, 0.03);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  // Crisp wooden board piece click ("cạch!") for basic move / direct capture
  public playPieceMoveSfx(isCapture: boolean) {
    const ctx = this.ensureSfxContext();
    if (!ctx || !this.sfxGain || !this.noiseBuffer) return;
    const t = ctx.currentTime;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isCapture ? 460 : 360, t);
    osc.frequency.exponentialRampToValueAtTime(95, t + 0.085);
    g.gain.setValueAtTime(isCapture ? 0.55 : 0.4, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.12);

    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filt = ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = isCapture ? 1650 : 1200;
    filt.Q.value = 1.8;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(isCapture ? 0.36 : 0.22, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
    noise.connect(filt);
    filt.connect(ng);
    ng.connect(this.sfxGain);
    noise.start(t);
    noise.stop(t + 0.07);
  }

  public playSelectSfx() {
    const ctx = this.ensureSfxContext();
    if (!ctx || !this.sfxGain) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.exponentialRampToValueAtTime(740, t + 0.055);
    g.gain.setValueAtTime(0.14, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.08);
  }

  public playCheckSfx() {
    const ctx = this.ensureSfxContext();
    if (!ctx || !this.sfxGain) return;
    const t = ctx.currentTime;
    [160, 240, 320, 480].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 0.985, t + 1.2);
      g.gain.setValueAtTime(0.22 / (idx + 1), t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.3);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 1.35);
    });
  }

  // Loud booming firework explosion sound ("đùng đùng") for victory screen
  public playFireworkPopSfx() {
    const ctx = this.ensureSfxContext();
    if (!ctx || !this.sfxGain || !this.noiseBuffer) return;
    const t = ctx.currentTime;

    // 1. Deep thunderous sub-bass explosion boom ("ĐÙNG!")
    const boom = ctx.createOscillator();
    const boomGain = ctx.createGain();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(145 + Math.random() * 35, t);
    boom.frequency.exponentialRampToValueAtTime(28, t + 0.42);
    boomGain.gain.setValueAtTime(1.15, t);
    boomGain.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
    boom.connect(boomGain);
    boomGain.connect(this.sfxGain);
    boom.start(t);
    boom.stop(t + 0.5);

    // 2. Heavy low-pass shockwave rumble
    const rumble = ctx.createBufferSource();
    rumble.buffer = this.noiseBuffer;
    const rFilt = ctx.createBiquadFilter();
    rFilt.type = 'lowpass';
    rFilt.frequency.setValueAtTime(950, t);
    rFilt.frequency.exponentialRampToValueAtTime(140, t + 0.55);
    const rGain = ctx.createGain();
    rGain.gain.setValueAtTime(0.95, t);
    rGain.gain.exponentialRampToValueAtTime(0.001, t + 0.58);
    rumble.connect(rFilt);
    rFilt.connect(rGain);
    rGain.connect(this.sfxGain);
    rumble.start(t);
    rumble.stop(t + 0.6);

    // 3. Bright crackling burst scatter
    const crackle = ctx.createBufferSource();
    crackle.buffer = this.noiseBuffer;
    const cFilt = ctx.createBiquadFilter();
    cFilt.type = 'bandpass';
    cFilt.frequency.setValueAtTime(1600 + Math.random() * 900, t + 0.04);
    cFilt.Q.value = 0.9;
    const cGain = ctx.createGain();
    cGain.gain.setValueAtTime(0.65, t + 0.04);
    cGain.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
    crackle.connect(cFilt);
    cFilt.connect(cGain);
    cGain.connect(this.sfxGain);
    crackle.start(t + 0.04);
    crackle.stop(t + 0.52);
  }
}

export const soundEngine = new GameAudioEngine();
