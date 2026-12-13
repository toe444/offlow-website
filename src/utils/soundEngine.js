const SFX_FILES = {
  powerOn: '/sound/coin03.mp3',
  powerOff: '/sound/jump06.mp3',
  select: '/sound/select03.mp3',
  nav: '/sound/select04.mp3',
  dial: '/sound/select04.mp3',
};

class SleepSoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.sfxGain = null;
    this.activeSource = null;
    this.activeNodeGain = null;
    this.lfo = null;
    this.isPlaying = false;
    this.currentType = 'rain';
    this.volumePercent = 60; // 0..100
    this.sfxBuffers = new Map();
    this.loadingSfx = new Set();
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = (this.volumePercent / 100) * 0.45;
      this.masterGain.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = Math.max(0.08, (this.volumePercent / 100) * 0.55);
      this.sfxGain.connect(this.ctx.destination);

      this.preloadSfx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  preloadSfx() {
    const urls = [...new Set(Object.values(SFX_FILES))];
    urls.forEach((url) => this.loadBuffer(url));
  }

  async loadBuffer(url) {
    if (!this.ctx || this.sfxBuffers.has(url) || this.loadingSfx.has(url)) return;
    this.loadingSfx.add(url);
    try {
      const res = await fetch(url);
      if (!res.ok) return;
      const arr = await res.arrayBuffer();
      const decoded = await this.ctx.decodeAudioData(arr);
      this.sfxBuffers.set(url, decoded);
    } catch {
      // ignore decoding failures
    } finally {
      this.loadingSfx.delete(url);
    }
  }

  /** Set volume in 0..100% range */
  setVolumePercent(percent) {
    const clamped = Math.max(0, Math.min(100, Math.round(percent)));
    this.volumePercent = clamped;
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.setTargetAtTime((clamped / 100) * 0.45, now, 0.04);
      if (this.sfxGain) {
        this.sfxGain.gain.setTargetAtTime(Math.max(0.05, (clamped / 100) * 0.55), now, 0.04);
      }
    }
  }

  /** Legacy helper 0..10 */
  setVolume(level) {
    this.setVolumePercent(level * 10);
  }

  createNoiseBuffer(seconds = 4) {
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * seconds;
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    // Warm pink-tinted noise buffer for comfortable sleep listening
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  stop(fadeSeconds = 0.22) {
    const src = this.activeSource;
    const nodeGain = this.activeNodeGain;
    const lfo = this.lfo;
    this.activeSource = null;
    this.activeNodeGain = null;
    this.lfo = null;
    this.isPlaying = false;

    if (!src) return;
    if (this.ctx && nodeGain && fadeSeconds > 0) {
      const now = this.ctx.currentTime;
      try {
        nodeGain.gain.cancelScheduledValues(now);
        nodeGain.gain.setValueAtTime(Math.max(0.0001, nodeGain.gain.value), now);
        nodeGain.gain.linearRampToValueAtTime(0.0001, now + fadeSeconds);
      } catch {}
      setTimeout(() => {
        try {
          src.stop();
          src.disconnect();
        } catch {}
        try {
          lfo?.stop();
          lfo?.disconnect();
        } catch {}
        try {
          nodeGain.disconnect();
        } catch {}
      }, Math.ceil(fadeSeconds * 1000) + 30);
    } else {
      try {
        src.stop();
        src.disconnect();
      } catch {}
      try {
        lfo?.stop();
        lfo?.disconnect();
      } catch {}
      try {
        nodeGain?.disconnect();
      } catch {}
    }
  }

  play(type = 'rain') {
    this.ensureContext();
    // Fade out any previous track cleanly to prevent overlapping playback
    this.stop(0.18);
    this.currentType = type;

    const source = this.ctx.createBufferSource();
    source.buffer = this.createNoiseBuffer(4);
    source.loop = true;

    const filter = this.ctx.createBiquadFilter();
    let lfo = null;

    if (type === 'rain') {
      filter.type = 'bandpass';
      filter.frequency.value = 1100;
      filter.Q.value = 0.6;
    } else if (type === 'wave') {
      filter.type = 'lowpass';
      filter.frequency.value = 520;
      lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.frequency.value = 0.16;
      lfoGain.gain.value = 280;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();
    } else if (type === 'wind') {
      filter.type = 'bandpass';
      filter.frequency.value = 420;
      filter.Q.value = 1.8;
      lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.frequency.value = 0.22;
      lfoGain.gain.value = 180;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();
    } else {
      filter.type = 'lowpass';
      filter.frequency.value = 2400;
    }

    // Per-track smooth fade-in node
    const nodeGain = this.ctx.createGain();
    const now = this.ctx.currentTime;
    nodeGain.gain.setValueAtTime(0.0001, now);
    nodeGain.gain.linearRampToValueAtTime(1.0, now + 0.28);

    source.connect(filter);
    filter.connect(nodeGain);
    nodeGain.connect(this.masterGain);
    source.start();

    this.activeSource = source;
    this.activeNodeGain = nodeGain;
    this.lfo = lfo;
    this.isPlaying = true;
  }

  toggle(type) {
    if (this.isPlaying && this.currentType === type) {
      this.stop(0.22);
      return false;
    }
    this.play(type);
    return true;
  }

  playToneFallback(kind) {
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = kind === 'select' ? 'square' : 'triangle';
      const f = kind === 'powerOn' ? 660 : kind === 'powerOff' ? 420 : kind === 'dial' ? 980 : 560;
      osc.frequency.setValueAtTime(f, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.1, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.07);
    } catch {}
  }

  playClick(kind = 'nav') {
    try {
      this.ensureContext();
      const url = SFX_FILES[kind] || SFX_FILES.nav;
      const buffer = this.sfxBuffers.get(url);
      if (buffer) {
        const src = this.ctx.createBufferSource();
        src.buffer = buffer;
        if (kind === 'dial') {
          src.playbackRate.value = 1.25;
        }
        src.connect(this.sfxGain);
        src.start();
      } else {
        this.loadBuffer(url);
        this.playToneFallback(kind);
      }
    } catch {
      // ignore before user gesture
    }
  }
}

export const soundEngine = new SleepSoundEngine();
