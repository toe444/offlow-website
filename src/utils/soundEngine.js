class SleepSoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.activeSource = null;
    this.lfo = null;
    this.isPlaying = false;
    this.currentType = 'rain';
    this.volume = 6; // 0..10
  }

  /** level 0..10 */
  setVolume(level) {
    this.volume = Math.max(0, Math.min(10, level));
    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.volume * 0.05, this.ctx.currentTime, 0.05);
    }
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume * 0.05;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  createNoiseBuffer(seconds = 3) {
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * seconds;
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    // Pink-ish noise for warmer, softer sleep sound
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

  stop() {
    if (this.activeSource) {
      try {
        this.activeSource.stop();
        this.activeSource.disconnect();
      } catch {}
      this.activeSource = null;
    }
    if (this.lfo) {
      try {
        this.lfo.stop();
        this.lfo.disconnect();
      } catch {}
      this.lfo = null;
    }
    this.isPlaying = false;
  }

  play(type = 'rain') {
    this.ensureContext();
    this.stop();
    this.currentType = type;

    const source = this.ctx.createBufferSource();
    source.buffer = this.createNoiseBuffer(4);
    source.loop = true;

    const filter = this.ctx.createBiquadFilter();

    if (type === 'rain') {
      filter.type = 'bandpass';
      filter.frequency.value = 1100;
      filter.Q.value = 0.6;
    } else if (type === 'wave') {
      filter.type = 'lowpass';
      filter.frequency.value = 520;
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.frequency.value = 0.16;
      lfoGain.gain.value = 280;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();
      this.lfo = lfo;
    } else if (type === 'wind') {
      filter.type = 'bandpass';
      filter.frequency.value = 420;
      filter.Q.value = 1.8;
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.frequency.value = 0.22;
      lfoGain.gain.value = 180;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();
      this.lfo = lfo;
    } else {
      // white noise (softened)
      filter.type = 'lowpass';
      filter.frequency.value = 2400;
    }

    source.connect(filter);
    filter.connect(this.masterGain);
    source.start();

    this.activeSource = source;
    this.isPlaying = true;
  }

  toggle(type) {
    if (this.isPlaying && this.currentType === type) {
      this.stop();
      return false;
    }
    this.play(type);
    return true;
  }
}

export const soundEngine = new SleepSoundEngine();
