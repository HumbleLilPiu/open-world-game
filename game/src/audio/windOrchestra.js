// All sound is synthesised here: wind, wheels, canvas, bells, and a slow score that gains voices as sluices open.
'use strict';

const SCALE = [0, 2, 5, 7, 9, 12, 14, 17, 19, 21]; // open fifths and a missing third: spacious, unhurried
const PROGRESSION = [[0, 7, 14], [-3, 4, 12], [5, 12, 17], [-5, 2, 9], [0, 9, 14], [5, 9, 12], [-7, 0, 9], [-5, 7, 14]];

class WindOrchestra {
  constructor() { this.on = false; this.muted = false; this.beat = 0; this.next = 0; this.random = seededRandom(303); this.voices = 0; }
  start() {
    if (this.on) { this.ctx.resume(); return; } const Ctx = window.AudioContext; if (!Ctx) return; const c = this.ctx = new Ctx(); this.on = true; this.master = c.createGain(); this.master.gain.value = 0.8; const squeeze = c.createDynamicsCompressor(); this.master.connect(squeeze); squeeze.connect(c.destination);
    const len = c.sampleRate * 2.6, tail = c.createBuffer(2, len, c.sampleRate); for (let k = 0; k < 2; k++) { const d = tail.getChannelData(k); for (let i = 0; i < len; i++) d[i] = (this.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); } this.hall = c.createConvolver(); this.hall.buffer = tail; const wet = c.createGain(); wet.gain.value = 0.42; this.hall.connect(wet); wet.connect(this.master);
    const hiss = this.hiss = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), h = hiss.getChannelData(0); for (let i = 0; i < h.length; i++) h[i] = this.random() * 2 - 1;
    this.air = this.noiseBed('bandpass', 420, 0.8); this.roll = this.noiseBed('lowpass', 160, 0.9); this.flap = this.noiseBed('bandpass', 900, 1.4); this.brook = this.noiseBed('highpass', 2600, 0.6); this.next = c.currentTime + 0.6;
  }
  noiseBed(type, frequency, q) { const c = this.ctx, src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); src.buffer = this.hiss; src.loop = true; f.type = type; f.frequency.value = frequency; f.Q.value = q; g.gain.value = 0; src.connect(f); f.connect(g); g.connect(this.master); src.start(0, this.random() * 2); return { f, g }; }
  note(semi, at, { length = 1.6, gain = 0.1, type = 'triangle', attack = 0.008, hall = 0.6, base = 220, bend = 0 } = {}) { if (!this.on) return; const c = this.ctx, o = c.createOscillator(), g = c.createGain(), f = base * Math.pow(2, semi / 12); o.type = type; o.frequency.setValueAtTime(f, at); if (bend) o.frequency.exponentialRampToValueAtTime(f * bend, at + length); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(gain, at + attack); g.gain.exponentialRampToValueAtTime(0.0001, at + length); o.connect(g); g.connect(this.master); if (hall) { const s = c.createGain(); s.gain.value = hall; g.connect(s); s.connect(this.hall); } o.start(at); o.stop(at + length + 0.05); }
  burst(frequency, length, gain, type = 'bandpass', at = this.ctx.currentTime) { const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.hiss; f.type = type; f.frequency.value = frequency; g.gain.setValueAtTime(gain, at); g.gain.exponentialRampToValueAtTime(0.0001, at + length); s.connect(f); f.connect(g); g.connect(this.master); s.start(at, this.random() * 2, length + 0.1); }
  // Called every frame with what the player is doing.
  update(world) {
    if (!this.on) return; const c = this.ctx, t = c.currentTime, set = (bed, gain, frequency) => { bed.g.gain.setTargetAtTime(gain, t, 0.15); if (frequency) bed.f.frequency.setTargetAtTime(frequency, t, 0.2); }, v = world.riding ? Math.abs(world.cart.speed) / TOP_SPEED : 0, wet = world.riding ? world.sailing.onWater : world.foot.wading;
    set(this.air, 0.035 + world.wind.strength * 0.03 + v * 0.10, 340 + v * 520 + Math.sin(t * 0.7) * 90); set(this.roll, world.riding && !wet ? v * 0.42 : 0, 110 + v * 160); set(this.flap, world.riding ? (1 - world.cart.fill) * 0.03 + v * 0.02 : 0, 700 + Math.sin(t * 9) * 320); set(this.brook, wet ? 0.03 + v * 0.12 : this.brookNear(world) * 0.035);
    if (!world.riding && world.foot.grounded && Math.floor(world.foot.stepClock / 1.25) !== this.lastStep) { this.lastStep = Math.floor(world.foot.stepClock / 1.25); if (world.foot.speed > 0.6) this.burst(wet ? 1900 : world.foot.y > 1.5 && world.contact.terrain.heightAt(world.foot.x, world.foot.z) < world.foot.y - 0.4 ? 420 : 1250, wet ? 0.16 : 0.07, 0.05 + world.foot.speed * 0.008); }
    this.voices = world.quests.opened.size; while (this.next < t + 0.3) { this.compose(this.next, world.hour > 19 || world.hour < 6); this.next += 0.46; this.beat++; }
  }
  brookNear(world) { return saturate((world.waters.depthAt(world.at[0], world.at[1]) + 0.3) * 3); }
  compose(at, night) {
    const bar = Math.floor(this.beat / 12) % PROGRESSION.length, step = this.beat % 12, chord = PROGRESSION[bar], r = this.random;
    if (step === 0) { this.note(chord[0], at, { length: 6, gain: 0.055, type: 'sine', attack: 1.2, base: 110 }); if (this.voices > 0) chord.forEach((s, i) => this.note(s, at + i * 0.05, { length: 6, gain: 0.020, type: 'sawtooth', attack: 2.2, base: 220, hall: 1 })); }
    if ([0, 3, 5, 8, 10].includes(step) && r() < (night ? 0.45 : 0.72)) this.note(chord[Math.floor(r() * 3)] + (r() < 0.4 ? 12 : 0), at, { length: 2.2, gain: 0.05, type: 'triangle', base: 220 });
    if (this.voices > 1 && step % 2 === 0 && r() < 0.16 + this.voices * 0.05) this.note(r.pick(SCALE) + 12, at, { length: 1.7, gain: 0.026, type: 'sine', base: 220, hall: 1 }); if (this.voices > 3 && (step === 0 || step === 7)) this.note(chord[0], at, { length: 0.5, gain: 0.10, type: 'sine', base: 55, hall: 0.1 }); if (this.voices > 5 && step === 6 && bar % 2) [0, 1, 2, 3].forEach((i) => this.note(SCALE[(bar + i * 2) % 10] + 12, at + i * 0.23, { length: 1.6, gain: 0.034, type: 'triangle' }));
  }
  now() { return this.ctx.currentTime; }
  pickup() { if (this.on) [0, 7, 12].forEach((s, i) => this.note(s + 12, this.now() + i * 0.07, { length: 0.9, gain: 0.09 })); }
  chime(i = 2) { if (this.on) [SCALE[i % 10] + 12, SCALE[i % 10] + 24].forEach((s, k) => this.note(s, this.now() + k * 0.05, { length: 1.8, gain: 0.08, type: 'sine', hall: 1 })); }
  bell(i) { if (this.on) [1, 2.01, 2.76, 5.4].forEach((k, j) => this.note(0, this.now(), { base: 150 * [1, 1.335, 0.89][i] * k, length: 5 / (j + 1), gain: 0.16 / (j + 1), type: 'sine', hall: 1 })); }
  thud() { if (this.on) { this.note(-12, this.now(), { length: 0.22, gain: 0.22, type: 'sine', base: 130, bend: 0.5, hall: 0.2 }); this.burst(300, 0.12, 0.12); } }
  creak() { if (this.on) { this.note(0, this.now(), { base: 180, length: 0.35, gain: 0.05, type: 'sawtooth', bend: 1.5, hall: 0.3 }); this.burst(800, 0.2, 0.05); } }
  ratchet() { if (this.on) this.burst(2100, 0.05, 0.16); }
  tick() { if (this.on) this.burst(3200, 0.03, 0.1); }
  fanfare() { if (this.on) [0, 5, 7, 12, 17].forEach((s, i) => this.note(s, this.now() + i * 0.11, { length: 1.6, gain: 0.09, base: 293 })); }
  sluice(great) { if (!this.on) return; const t = this.now(); [-12, 0, 7, 12, 14, 19].forEach((s, i) => this.note(s, t + 0.15 + i * 0.16, { length: great ? 7 : 4, gain: 0.08, attack: 0.05, hall: 1 })); const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), len = great ? 12 : 6; s.buffer = this.hiss; s.loop = true; f.type = 'lowpass'; f.frequency.setValueAtTime(120, t); f.frequency.linearRampToValueAtTime(great ? 1700 : 1100, t + 1.4); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(great ? 0.5 : 0.28, t + 1); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(f); f.connect(g); g.connect(this.master); s.start(t); s.stop(t + len + 0.1); }
  toggle() { this.muted = !this.muted; if (this.on) this.master.gain.setTargetAtTime(this.muted ? 0 : 0.8, this.now(), 0.05); return this.muted; }
}
