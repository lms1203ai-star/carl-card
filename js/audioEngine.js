export class AudioEngine {
  constructor(initialState = {}) {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.cueGain = null;

    this.muted = Boolean(initialState.muted);
    this.mode = 'playful';
    this.unlocked = false;
    this.isRunning = false;
    this.loopTimer = null;
    this.noteIndex = 0;

    this.melodyNotes = [
      64, 67, 67, 67, 64, 67, 67, 67,
      64, 67, 72, 74, 76, 76, 76, 76,
      77, 77, 77, 76, 76, 76, 74, 74,
      76, 74, 79, 79, 79, 79, 0, 0
    ];

    this.bindEvents();
  }

  midiToFreq(midi) {
    if (!midi) return 0;
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  ensureContext() {
    if (this.ctx) return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.musicGain = this.ctx.createGain();
    this.cueGain = this.ctx.createGain();

    this.musicGain.connect(this.masterGain);
    this.cueGain.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);

    this.applyModeAndMute();
    return true;
  }

  async unlock() {
    if (!this.ensureContext()) return;
    if (this.ctx.state === 'suspended') {
      try {
        await this.ctx.resume();
      } catch (err) {
        console.warn('[AudioEngine] 音訊解鎖失敗：', err);
        return;
      }
    }
    this.unlocked = true;
    this.startMusicLoop();
  }

  applyModeAndMute() {
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.cueGain) return;
    const now = this.ctx.currentTime;

    const targetMaster = this.muted ? 0.0001 : 0.72;
    const targetMusic = this.mode === 'playful' ? 0.22 : 0.12;
    const targetCue = this.mode === 'playful' ? 0.45 : 0.32;

    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(targetMaster, now, 0.04);

    this.musicGain.gain.cancelScheduledValues(now);
    this.musicGain.gain.setTargetAtTime(targetMusic, now, 0.08);

    this.cueGain.gain.cancelScheduledValues(now);
    this.cueGain.gain.setTargetAtTime(targetCue, now, 0.05);
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    this.applyModeAndMute();
    if (!this.muted && this.unlocked) {
      this.startMusicLoop();
    }
  }

  setMode(mode) {
    this.mode = mode === 'playful' ? 'playful' : 'formal';
    this.applyModeAndMute();
  }

  playMusicNote(midi) {
    if (!this.ctx || this.muted || document.hidden || !midi) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(this.midiToFreq(midi), now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.18, now + 0.025);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.68);

    osc.connect(env);
    env.connect(this.musicGain);

    osc.start(now);
    osc.stop(now + 0.72);
  }

  startMusicLoop() {
    if (this.isRunning || this.muted) return;
    this.isRunning = true;

    const stepMs = 420;
    const step = () => {
      if (!this.isRunning || this.muted || document.hidden) return;
      const midi = this.melodyNotes[this.noteIndex % this.melodyNotes.length];
      this.noteIndex += 1;
      this.playMusicNote(midi);
      this.loopTimer = window.setTimeout(step, stepMs);
    };

    step();
  }

  stopMusicLoop() {
    this.isRunning = false;
    if (this.loopTimer !== null) {
      clearTimeout(this.loopTimer);
      this.loopTimer = null;
    }
  }

  playCue(cue) {
    if (this.muted || document.hidden) return;
    if (!this.ensureContext()) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    const now = this.ctx.currentTime;

    if (cue === 'snow-brush') {
      const bufferSize = Math.floor(this.ctx.sampleRate * 0.35);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1400, now);
      filter.Q.setValueAtTime(1.6, now);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.32, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.cueGain);
      src.start(now);
    } else if (cue === 'gift-drop') {
      [587.33, 880].forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const t0 = now + idx * 0.08;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t0);
        gain.gain.setValueAtTime(0.001, t0);
        gain.gain.linearRampToValueAtTime(0.28, t0 + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.28);
        osc.connect(gain);
        gain.connect(this.cueGain);
        osc.start(t0);
        osc.stop(t0 + 0.3);
      });
    } else if (cue === 'santa-magic') {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
      notes.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const t0 = now + idx * 0.09;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t0);
        gain.gain.setValueAtTime(0.001, t0);
        gain.gain.linearRampToValueAtTime(0.24, t0 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.65);
        osc.connect(gain);
        gain.connect(this.cueGain);
        osc.start(t0);
        osc.stop(t0 + 0.7);
      });
    } else if (cue === 'light-toggle') {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.exponentialRampToValueAtTime(920, now + 0.06);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.18, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(gain);
      gain.connect(this.cueGain);
      osc.start(now);
      osc.stop(now + 0.14);
    } else if (cue === 'train-chime') {
      [523.25, 659.25].forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const t0 = now + idx * 0.12;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t0);
        gain.gain.setValueAtTime(0.001, t0);
        gain.gain.linearRampToValueAtTime(0.22, t0 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.24);
        osc.connect(gain);
        gain.connect(this.cueGain);
        osc.start(t0);
        osc.stop(t0 + 0.26);
      });
    } else if (cue === 'pentatonic-bell') {
      // 圓山大飯店：喜氣東方五聲音階鐘鈴
      [523.25, 587.33, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const t0 = now + idx * 0.075;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t0);
        gain.gain.setValueAtTime(0.001, t0);
        gain.gain.linearRampToValueAtTime(0.22, t0 + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.42);
        osc.connect(gain);
        gain.connect(this.cueGain);
        osc.start(t0);
        osc.stop(t0 + 0.45);
      });
    } else if (cue === 'gondola-ding') {
      // 貓空纜車：清脆叮咚到站鈴
      [987.77, 783.99].forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const t0 = now + idx * 0.16;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t0);
        gain.gain.setValueAtTime(0.001, t0);
        gain.gain.linearRampToValueAtTime(0.24, t0 + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.45);
        osc.connect(gain);
        gain.connect(this.cueGain);
        osc.start(t0);
        osc.stop(t0 + 0.48);
      });
    } else if (cue === 'ferris-chime') {
      // 美麗華摩天輪：八音盒星光琶音
      [783.99, 987.77, 1174.66, 1567.98].forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const t0 = now + idx * 0.06;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t0);
        gain.gain.setValueAtTime(0.001, t0);
        gain.gain.linearRampToValueAtTime(0.2, t0 + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.4);
        osc.connect(gain);
        gain.connect(this.cueGain);
        osc.start(t0);
        osc.stop(t0 + 0.42);
      });
    } else if (cue === 'stately-chime') {
      // 中正紀念堂：莊重溫暖低鐘琴
      [392.0, 523.25].forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const t0 = now + idx * 0.12;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t0);
        gain.gain.setValueAtTime(0.001, t0);
        gain.gain.linearRampToValueAtTime(0.26, t0 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.65);
        osc.connect(gain);
        gain.connect(this.cueGain);
        osc.start(t0);
        osc.stop(t0 + 0.68);
      });
    } else if (cue === 'countdown-tick') {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(660, now + 0.14);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.32, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(gain);
      gain.connect(this.cueGain);
      osc.start(now);
      osc.stop(now + 0.26);
    } else if (cue === 'firework-boom') {
      // 柔和濾波白噪音模擬煙火綻放聲＋高頻閃爍清脆音
      const bufferSize = Math.floor(this.ctx.sampleRate * 0.42);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.8);
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(920, now);
      filter.frequency.exponentialRampToValueAtTime(220, now + 0.4);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.38, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.cueGain);
      src.start(now);
    } else if (cue === 'celebration-fanfare') {
      const chord = [523.25, 659.25, 783.99, 1046.5, 1318.51];
      chord.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const t0 = now + idx * 0.065;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t0);
        gain.gain.setValueAtTime(0.001, t0);
        gain.gain.linearRampToValueAtTime(0.24, t0 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.58);
        osc.connect(gain);
        gain.connect(this.cueGain);
        osc.start(t0);
        osc.stop(t0 + 0.62);
      });
    } else if (cue === 'star-tap' || cue === 'star-open' || cue === 'envelope-arrive') {
      const notes = cue === 'star-tap' ? [1174.66] : cue === 'star-open' ? [987.77, 1318.51, 1567.98] : [659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const t0 = now + idx * 0.07;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t0);
        gain.gain.setValueAtTime(0.001, t0);
        gain.gain.linearRampToValueAtTime(0.22, t0 + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.38);
        osc.connect(gain);
        gain.connect(this.cueGain);
        osc.start(t0);
        osc.stop(t0 + 0.42);
      });
    } else {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(740, now);
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.09);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.2, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain);
      gain.connect(this.cueGain);
      osc.start(now);
      osc.stop(now + 0.18);
    }
  }

  handleStateChanged = (e) => {
    const { muted, mode } = e.detail || {};
    if (typeof muted === 'boolean') this.setMuted(muted);
    if (mode) this.setMode(mode);
  };

  handleAudioCue = (e) => {
    const cue = e.detail?.cue;
    if (cue) this.playCue(cue);
  };

  handleVisibilityChange = () => {
    if (document.hidden) {
      this.stopMusicLoop();
      if (this.ctx && this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
    } else if (this.unlocked && !this.muted) {
      this.ctx?.resume().then(() => this.startMusicLoop()).catch(() => {});
    }
  };

  handleFirstGesture = () => {
    this.unlock();
    window.removeEventListener('pointerdown', this.handleFirstGesture);
    window.removeEventListener('keydown', this.handleFirstGesture);
  };

  bindEvents() {
    window.addEventListener('card:state-changed', this.handleStateChanged);
    window.addEventListener('audio:cue', this.handleAudioCue);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    window.addEventListener('pointerdown', this.handleFirstGesture, { passive: true });
    window.addEventListener('keydown', this.handleFirstGesture, { passive: true });
  }

  dispose() {
    this.stopMusicLoop();
    window.removeEventListener('card:state-changed', this.handleStateChanged);
    window.removeEventListener('audio:cue', this.handleAudioCue);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    window.removeEventListener('pointerdown', this.handleFirstGesture);
    window.removeEventListener('keydown', this.handleFirstGesture);
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
