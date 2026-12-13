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

  playTone(freqStart, freqEnd, duration = 0.05, wave = 'triangle', peak = 0.14, delay = 0) {
    try {
      this.ensureContext();
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freqStart, now);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.01);
    } catch {
      // ignore audio errors before user gesture
    }
  }

  playClick(kind = 'nav') {
    if (kind === 'powerOn') {
      this.playTone(523.25, 523.25, 0.08, 'triangle', 0.12, 0);
      this.playTone(659.25, 659.25, 0.08, 'triangle', 0.12, 0.08);
      this.playTone(783.99, 783.99, 0.16, 'triangle', 0.14, 0.16);
      return;
    }
    if (kind === 'powerOff') {
      this.playTone(659.25, 392.0, 0.14, 'triangle', 0.12, 0);
      return;
    }
    if (kind === 'select') {
      this.playTone(620, 880, 0.065, 'square', 0.07, 0);
      return;
    }
    if (kind === 'dial') {
      this.playTone(1050, 760, 0.025, 'triangle', 0.11, 0);
      return;
    }
    // directional button tactile click
    this.playTone(560, 410, 0.04, 'triangle', 0.1, 0);
  }
}

export const soundEngine = new SleepSoundEngine();
