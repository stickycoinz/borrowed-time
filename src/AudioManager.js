import {step,splash,soundscape} from './ShipSound.js?v=20261223-wheel1';
/**
 * Rich, audible procedural Web Audio soundscape for Borrowed Time — Titanic Build 13.
 * Zero external assets required; cleanly structured with storyVaultManifest hook for future WAV/Opus cues.
 */
export class AudioManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.compressor = null;
    this.analyser = null;
    this.noiseBuffer = null;

    this.volume = 0.78;
    this.muted = false;
    this.ambienceStarted = false;
    this.currentZone = 'saloon';

    this._lastSfxTime = 0;
    this._heartbeatTimer = 0;
    this._lastStingAt = 0;
    this.sfxCount = 0;

    this.storyVaultManifest = null; // Hook for Borrowed-Time-Story-Vault.zip WAV/Opus cues
  }

  isRunning() {
    return Boolean(this.ctx && this.ctx.state === 'running' && !this.muted);
  }

  unlock() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;
    try {
      if (!this.ctx) {
        const ctx = this.ctx = new AudioCtx();
        // Never a sound from a hidden or closing page, whoever asks for one (main.js suspends on hide).
        const resume = ctx.resume.bind(ctx);
        ctx.resume = () => document.hidden ? Promise.resolve() : resume();
        ctx.addEventListener('statechange', () => { if (document.hidden && ctx.state === 'running') ctx.suspend().catch(() => {}); });
        this.compressor = this.ctx.createDynamicsCompressor();
        this.compressor.threshold.value = -16;
        this.compressor.ratio.value = 4;

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : this.volume;

        this.analyser = this.ctx.createAnalyser();
        this.analyser.fftSize = 256;

        this.compressor.connect(this.masterGain);
        this.masterGain.connect(this.analyser);
        this.analyser.connect(this.ctx.destination);

        this.noiseBuffer = this._createNoiseBuffer(2.5);
        this._startAmbience();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  _createNoiseBuffer(seconds) {
    const len = Math.floor(this.ctx.sampleRate * seconds);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    // Warm pink-ish noise
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.06) * 2.2));
    }
    return buf;
  }

  _startAmbience(){
    this.mixShip=soundscape(this);
    this.ambienceStarted=true;
  }

  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, Number(v)));
    if (this.masterGain && this.ctx && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05);
    }
    return this.volume;
  }

  setMuted(flag) {
    this.muted = !!flag;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.05);
    }
    return this.muted;
  }

  toggleMute() {
    this.unlock();
    return this.setMuted(!this.muted);
  }

  update(dt,deck,room,lift=false,stairs=false,phase=0,quiet=false,water=false){
    if(this.ctx?.state==='running')this.mixShip?.(deck,room,stairs,lift,phase,quiet,water);
  }

  playFootstep(intensity=.65,surface='carpet'){
    if(!this.isRunning())return;
    this.sfxCount++;
    if(this.wet)splash(this,intensity);else step(this,surface,intensity)
  }

  playDoor(open = true) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    this.sfxCount++;

    // Brass latch click + wood swing creak
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = open ? 520 : 340;
    osc.frequency.setValueAtTime(open ? 180 : 140, t);
    osc.frequency.exponentialRampToValueAtTime(open ? 310 : 88, t + 0.18);
    g.gain.setValueAtTime(0.22, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    osc.connect(f).connect(g).connect(this.compressor);
    osc.start(t);
    osc.stop(t + 0.24);
  }

  playLocked() {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    this.sfxCount++;
    for (const d of [0, 0.09]) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(220, t + d);
      osc.frequency.exponentialRampToValueAtTime(110, t + d + 0.06);
      g.gain.setValueAtTime(0.16, t + d);
      g.gain.exponentialRampToValueAtTime(0.001, t + d + 0.07);
      osc.connect(g).connect(this.compressor);
      osc.start(t + d);
      osc.stop(t + d + 0.08);
    }
  }

  playLiftChime() {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    this.sfxCount++;
    for (const [freq, delay] of [[659.25, 0], [880.0, 0.16]]) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + delay);
      g.gain.setValueAtTime(0.24, t + delay);
      g.gain.exponentialRampToValueAtTime(0.001, t + delay + 0.55);
      osc.connect(g).connect(this.compressor);
      osc.start(t + delay);
      osc.stop(t + delay + 0.58);
    }
  }

  playCluePing() {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    this.sfxCount++;
    for (const [freq, delay] of [[784, 0], [1046.5, 0.09], [1318.5, 0.18]]) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + delay);
      g.gain.setValueAtTime(0.18, t + delay);
      g.gain.exponentialRampToValueAtTime(0.001, t + delay + 0.34);
      osc.connect(g).connect(this.compressor);
      osc.start(t + delay);
      osc.stop(t + delay + 0.36);
    }
  }

  playNpcVoice(pitchBase = 190) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    this.sfxCount++;
    // Polite two-syllable period vocal murmur
    for (const [mult, delay, dur] of [[1.0, 0, 0.10], [1.14, 0.12, 0.12]]) {
      const osc = this.ctx.createOscillator();
      const f = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      f.type = 'bandpass';
      f.frequency.value = 720;
      f.Q.value = 1.6;
      osc.frequency.setValueAtTime(pitchBase * mult, t + delay);
      osc.frequency.linearRampToValueAtTime(pitchBase * mult * 0.92, t + delay + dur);
      g.gain.setValueAtTime(0.22, t + delay);
      g.gain.exponentialRampToValueAtTime(0.001, t + delay + dur);
      osc.connect(f).connect(g).connect(this.compressor);
      osc.start(t + delay);
      osc.stop(t + delay + dur + 0.02);
    }
  }

  playCardSnap() {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    this.sfxCount++;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = 1800;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.25, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
    src.connect(f).connect(g).connect(this.compressor);
    src.start(t, Math.random(), 0.06);
  }

  playChipClink() {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    this.sfxCount++;
    for (const [freq, d] of [[2100, 0], [2650, 0.05]]) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + d);
      g.gain.setValueAtTime(0.18, t + d);
      g.gain.exponentialRampToValueAtTime(0.001, t + d + 0.14);
      osc.connect(g).connect(this.compressor);
      osc.start(t + d);
      osc.stop(t + d + 0.15);
    }
  }


  /** Subtle low-pass dual-thump ("lub-dub") heartbeat scaled by danger intensity (0..1). */
  playHeartbeat(intensity = 0.5) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const lvl = Math.max(0.05, Math.min(1, intensity));
    const t = this.ctx.currentTime;
    this.sfxCount++;
    for (const [delay, f0, f1, gain] of [[0, 62, 36, 0.30 * lvl], [0.16, 52, 30, 0.21 * lvl]]) {
      const osc = this.ctx.createOscillator();
      const flt = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      flt.type = 'lowpass';
      flt.frequency.value = 115;
      osc.frequency.setValueAtTime(f0, t + delay);
      osc.frequency.exponentialRampToValueAtTime(f1, t + delay + 0.12);
      g.gain.setValueAtTime(0.001, t + delay);
      g.gain.linearRampToValueAtTime(gain, t + delay + 0.025);
      g.gain.exponentialRampToValueAtTime(0.001, t + delay + 0.15);
      osc.connect(flt).connect(g).connect(this.compressor);
      osc.start(t + delay);
      osc.stop(t + delay + 0.16);
    }
  }

  /** Continuous suspicion pulse: silent when calm (intensity <= 0.01), accelerates with danger. */
  updateHeartbeat(dt, intensity = 0) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running' || intensity <= 0.01) {
      this._heartbeatTimer = 0;
      return;
    }
    const clamped = Math.max(0, Math.min(1, intensity));
    this._heartbeatTimer -= dt;
    if (this._heartbeatTimer <= 0) {
      this.playHeartbeat(clamped);
      this._heartbeatTimer = 1.08 - clamped * 0.58; // 1.08s calm-tense down to 0.50s high-danger
    }
  }

  /** Crisp metallic key-jingle + fabric brush on successful K pickpocket; tense muted clink on fail. */
  playPickpocket(success = true) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    this.sfxCount++;
    if (success) {
      // Subtle cloth brush
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bf = this.ctx.createBiquadFilter();
      bf.type = 'bandpass'; bf.frequency.value = 1600; bf.Q.value = 1.4;
      const bg = this.ctx.createGain();
      bg.gain.setValueAtTime(0.11, t);
      bg.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      src.connect(bf).connect(bg).connect(this.compressor);
      src.start(t, Math.random(), 0.1);
      // Bright brass key jingle
      for (const [freq, delay, dur] of [[2850, 0.02, 0.13], [3620, 0.055, 0.15], [4280, 0.09, 0.17]]) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t + delay);
        g.gain.setValueAtTime(0.14, t + delay);
        g.gain.exponentialRampToValueAtTime(0.001, t + delay + dur);
        osc.connect(g).connect(this.compressor);
        osc.start(t + delay);
        osc.stop(t + delay + dur + 0.01);
      }
    } else {
      // Muted warning clink + low catch tone
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(240, t);
      osc.frequency.exponentialRampToValueAtTime(145, t + 0.18);
      g.gain.setValueAtTime(0.24, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.20);
      osc.connect(g).connect(this.compressor);
      osc.start(t);
      osc.stop(t + 0.22);
    }
  }

  /** Punchy muffled impact + cloth thump for X ambush knockout or counter. */
  playKnockout(k = 1) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    this.sfxCount++;
    // Low body impact drop
    const osc = this.ctx.createOscillator();
    const og = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(142, t);
    osc.frequency.exponentialRampToValueAtTime(36, t + 0.17);
    og.gain.setValueAtTime(0.42 * k, t);
    og.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
    osc.connect(og).connect(this.compressor);
    osc.start(t);
    osc.stop(t + 0.20);
    // Muffled cloth/coat thud noise burst
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 380;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.36, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    src.connect(f).connect(ng).connect(this.compressor);
    src.start(t, Math.random(), 0.16);
  }

  /** Stealth thriller low-brass/string dissonant sting on loot/body/hiding discovery. */
  playDiscoverySting(severity = 'medium') {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    if (t - this._lastStingAt < 1.2) return; // avoid overlapping spam
    this._lastStingAt = t;
    this.sfxCount++;
    const high = severity === 'high';
    const dur = high ? 0.95 : 0.62;
    const notes = high ? [73.42, 103.83, 155.56] : [82.41, 116.54]; // dissonant tritone / minor-2nd brass cluster
    const flt = this.ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(high ? 980 : 680, t);
    flt.frequency.exponentialRampToValueAtTime(220, t + dur);
    const bus = this.ctx.createGain();
    bus.gain.setValueAtTime(0.001, t);
    bus.gain.linearRampToValueAtTime(high ? 0.28 : 0.20, t + 0.04);
    bus.gain.exponentialRampToValueAtTime(0.001, t + dur);
    flt.connect(bus).connect(this.compressor);
    for (const freq of notes) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.linearRampToValueAtTime(freq * 0.97, t + dur);
      osc.connect(flt);
      osc.start(t);
      osc.stop(t + dur + 0.03);
    }
  }

  /** Mechanical brass dial tick for safe-cracking; heavy resonant clunk on sweet spot. */
  playDialTick(nearSweetSpot = false) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    this.sfxCount++;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    if (nearSweetSpot) {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(240, t);
      osc.frequency.exponentialRampToValueAtTime(95, t + 0.065);
      g.gain.setValueAtTime(0.24, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
      osc.connect(g).connect(this.compressor);
      osc.start(t);
      osc.stop(t + 0.085);
      // Crisp metallic ping overtone
      const hi = this.ctx.createOscillator();
      const hg = this.ctx.createGain();
      hi.type = 'sine';
      hi.frequency.setValueAtTime(1480, t);
      hg.gain.setValueAtTime(0.11, t);
      hg.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
      hi.connect(hg).connect(this.compressor);
      hi.start(t);
      hi.stop(t + 0.06);
    } else {
      osc.type = 'square';
      osc.frequency.setValueAtTime(760 + Math.random() * 120, t);
      osc.frequency.exponentialRampToValueAtTime(320, t + 0.022);
      const f = this.ctx.createBiquadFilter();
      f.type = 'bandpass'; f.frequency.value = 1100; f.Q.value = 2.4;
      g.gain.setValueAtTime(0.075, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.028);
      osc.connect(f).connect(g).connect(this.compressor);
      osc.start(t);
      osc.stop(t + 0.032);
    }
  }

  /** Heavy brass tumbler drop when a safe dial number locks into place. */
  playTumblerLock() {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    this.sfxCount++;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420, t);
    osc.frequency.exponentialRampToValueAtTime(140, t + 0.11);
    g.gain.setValueAtTime(0.28, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    osc.connect(g).connect(this.compressor);
    osc.start(t);
    osc.stop(t + 0.14);
    const chime = this.ctx.createOscillator();
    const cg = this.ctx.createGain();
    chime.type = 'sine';
    chime.frequency.setValueAtTime(987.77, t + 0.02);
    cg.gain.setValueAtTime(0.14, t + 0.02);
    cg.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
    chime.connect(cg).connect(this.compressor);
    chime.start(t + 0.02);
    chime.stop(t + 0.26);
  }

  /** Satisfying vault-bolt ka-chunk + brass shimmer when the strongbox opens. */
  playSafeOpen() {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    this.sfxCount++;
    // Heavy iron bolt slide
    const bolt = this.ctx.createOscillator();
    const bg = this.ctx.createGain();
    bolt.type = 'sawtooth';
    bolt.frequency.setValueAtTime(160, t);
    bolt.frequency.exponentialRampToValueAtTime(58, t + 0.18);
    const bf = this.ctx.createBiquadFilter();
    bf.type = 'lowpass'; bf.frequency.value = 420;
    bg.gain.setValueAtTime(0.26, t);
    bg.gain.exponentialRampToValueAtTime(0.001, t + 0.21);
    bolt.connect(bf).connect(bg).connect(this.compressor);
    bolt.start(t);
    bolt.stop(t + 0.23);
    // Warm triumph brass chord
    for (const [idx, freq] of [523.25, 659.25, 783.99, 1046.5].entries()) {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(freq, t + 0.12 + idx * 0.035);
      g.gain.setValueAtTime(0.001, t + 0.12 + idx * 0.035);
      g.gain.linearRampToValueAtTime(0.11, t + 0.17 + idx * 0.035);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.72 + idx * 0.035);
      o.connect(g).connect(this.compressor);
      o.start(t + 0.12 + idx * 0.035);
      o.stop(t + 0.76 + idx * 0.035);
    }
  }

  /** Subtle noir whisper chime when overhearing triggers a Westworld story lead. */
  playLeadTriggered() {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    this.sfxCount++;
    for (const [idx, freq] of [392.0, 587.33, 739.99].entries()) {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(freq, t + idx * 0.09);
      g.gain.setValueAtTime(0.001, t + idx * 0.09);
      g.gain.linearRampToValueAtTime(0.12, t + idx * 0.09 + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.09 + 0.55);
      o.connect(g).connect(this.compressor);
      o.start(t + idx * 0.09);
      o.stop(t + idx * 0.09 + 0.58);
    }
  }

  /** Social engineering / sweet-talk resolution cue. */
  playSocialCue(success = true) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    this.sfxCount++;
    const notes = success ? [440, 554.37, 659.25] : [220, 185];
    for (const [idx, freq] of notes.entries()) {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = success ? 'sine' : 'triangle';
      o.frequency.setValueAtTime(freq, t + idx * 0.075);
      g.gain.setValueAtTime(0.12, t + idx * 0.075);
      g.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.075 + (success ? 0.36 : 0.24));
      o.connect(g).connect(this.compressor);
      o.start(t + idx * 0.075);
      o.stop(t + idx * 0.075 + 0.4);
    }
  }

  /** Eavesdrop murmur removed: the filtered-noise "whisper" was the hiss Cody objected to. Kept as a no-op for callers. */
  playWhisperMurmur(_strength = 0.6) {
    return;
  }

  /** Short audible boarding confirmation so stepping aboard is unmistakably heard. */
  playBoardingChime() {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') { this._pendingBoardChime = true; return; }
    this._pendingBoardChime = false;
    const t = this.ctx.currentTime;
    this.sfxCount++;
    for (const [i, freq] of [293.66, 440.0, 587.33].entries()) {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(freq, t + i * 0.11);
      g.gain.setValueAtTime(0.0001, t + i * 0.11);
      g.gain.linearRampToValueAtTime(0.30, t + i * 0.11 + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.11 + 0.9);
      o.connect(g).connect(this.compressor);
      o.start(t + i * 0.11); o.stop(t + i * 0.11 + 0.95);
    }
  }

  /** Snapshot for verification. */
  getAudioState() {
    return {
      state: this.ctx ? this.ctx.state : 'none',
      masterGain: this.masterGain ? Number(this.masterGain.gain.value.toFixed(3)) : null,
      muted: this.muted,
      volume: this.volume,
      ambienceStarted: this.ambienceStarted,
      sfxCount: this.sfxCount,
      peak: this.getPeakLevel(),
    };
  }

  getPeakLevel() {
    if (!this.analyser || !this.ctx || this.ctx.state !== 'running') return 0;
    const arr = new Uint8Array(this.analyser.frequencyBinCount);
    this.analyser.getByteTimeDomainData(arr);
    let peak = 0;
    for (let i = 0; i < arr.length; i++) {
      const v = Math.abs((arr[i] - 128) / 128);
      if (v > peak) peak = v;
    }
    return Number(peak.toFixed(4));
  }
}
