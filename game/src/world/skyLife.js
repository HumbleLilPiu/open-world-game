// Everything that moves on its own: gulls, crossing flocks, windpump sails and the hours of the day.
'use strict';

// Light for each hour: sun and sky are authored, then blended. Values are linear radiance.
const HOURS = [
  { h: 0, sun: [0.16, 0.22, 0.42], zenith: [0.010, 0.018, 0.055], horizon: [0.045, 0.060, 0.125], glow: [0.02, 0.03, 0.07], up: [0.075, 0.100, 0.200], down: [0.030, 0.034, 0.060], haze: 0.00115, night: 1, exposure: 1.75 },
  { h: 5.2, sun: [0.30, 0.24, 0.36], zenith: [0.045, 0.070, 0.180], horizon: [0.42, 0.25, 0.30], glow: [0.55, 0.22, 0.14], up: [0.16, 0.16, 0.26], down: [0.07, 0.055, 0.07], haze: 0.0013, night: 0.7, exposure: 1.5 },
  { h: 6.6, sun: [2.6, 1.25, 0.62], zenith: [0.13, 0.25, 0.50], horizon: [0.98, 0.60, 0.46], glow: [1.15, 0.46, 0.16], up: [0.36, 0.35, 0.44], down: [0.20, 0.14, 0.12], haze: 0.00125, night: 0.08, exposure: 1.12 },
  { h: 9, sun: [3.3, 2.45, 1.62], zenith: [0.085, 0.27, 0.56], horizon: [0.70, 0.76, 0.76], glow: [0.80, 0.48, 0.24], up: [0.40, 0.50, 0.62], down: [0.27, 0.22, 0.19], haze: 0.00085, night: 0, exposure: 0.95 },
  { h: 13, sun: [3.5, 3.0, 2.35], zenith: [0.060, 0.235, 0.55], horizon: [0.56, 0.74, 0.82], glow: [0.55, 0.45, 0.30], up: [0.42, 0.55, 0.70], down: [0.29, 0.25, 0.22], haze: 0.00075, night: 0, exposure: 0.88 },
  { h: 16.6, sun: [3.5, 2.25, 1.22], zenith: [0.055, 0.235, 0.56], horizon: [0.80, 0.74, 0.64], glow: [1.05, 0.55, 0.20], up: [0.38, 0.46, 0.60], down: [0.27, 0.20, 0.16], haze: 0.0008, night: 0, exposure: 0.95 },
  { h: 18.5, sun: [2.9, 1.10, 0.42], zenith: [0.110, 0.150, 0.37], horizon: [1.08, 0.46, 0.27], glow: [1.45, 0.48, 0.13], up: [0.31, 0.28, 0.40], down: [0.19, 0.12, 0.11], haze: 0.00115, night: 0.22, exposure: 1.12 },
  { h: 19.7, sun: [0.62, 0.24, 0.28], zenith: [0.050, 0.055, 0.180], horizon: [0.60, 0.22, 0.28], glow: [0.85, 0.25, 0.17], up: [0.19, 0.17, 0.31], down: [0.080, 0.055, 0.080], haze: 0.0012, night: 0.75, exposure: 1.45 },
  { h: 21.2, sun: [0.18, 0.24, 0.46], zenith: [0.014, 0.024, 0.075], horizon: [0.070, 0.075, 0.170], glow: [0.04, 0.04, 0.08], up: [0.085, 0.110, 0.220], down: [0.034, 0.036, 0.065], haze: 0.00115, night: 1, exposure: 1.72 },
];

function daylightAt(hour) {
  hour = ((hour % 24) + 24) % 24; let a = HOURS[HOURS.length - 1], b = HOURS[0], span = 24 - a.h, t = 0;
  for (let i = 0; i < HOURS.length; i++) if (hour >= HOURS[i].h) { a = HOURS[i]; b = HOURS[(i + 1) % HOURS.length]; span = (b.h - a.h + 24) % 24; } t = smooth01((hour - a.h) / span);
  const mix = (k) => mixColor(a[k], b[k], t), day = hour > 5.6 && hour < 19.4, arc = day ? (hour - 5.6) / 13.8 : ((hour - 19.4 + 24) % 24) / 10.2, lift = Math.sin(arc * Math.PI), swing = lerp(-1.75, 1.75, arc);
  // east is +x at dawn, the sun crosses the southern sky (+z) and sets over the western cliffs; at night the moon takes over
  const dir = V3.normalize([-Math.sin(swing), 0.045 + lift * (day ? 0.95 : 0.75), Math.cos(swing) * 0.62 + 0.12]);
  return { uSunDir: dir, uMoonDir: day ? V3.normalize([0.4, 0.5, -0.6]) : dir, uSunColor: mix('sun'), uZenith: mix('zenith'), uHorizon: mix('horizon'), uGlow: mix('glow'), uAmbientUp: mix('up'), uAmbientDown: mix('down'), uHaze: lerp(a.haze, b.haze, t), uNight: lerp(a.night, b.night, t), exposure: lerp(a.exposure, b.exposure, t) };
}

const BIRD_POSES = [0.75, 0.3, -0.2, -0.55];
class SkyLife {
  constructor(device, spinners) {
    this.device = device; this.random = seededRandom(515);
    this.gullPoses = BIRD_POSES.map((lift) => { const mesh = forgeMesh(device, (f) => { f.paint(0xffffff, SURFACE.leaf).ellipsoid(0.13, 0.12, 0.42, 8, 6); f.paint(0xf2b03a, SURFACE.leaf).push(M4.translate(0, 0, 0.45)).ellipsoid(0.03, 0.03, 0.1, 5, 4).pop(); f.sheet((u, v) => { const s = (u - 0.5) * 2, w = Math.abs(s); return [s * 1.25, Math.sin(w * 1.9) * lift * 0.8 + 0.04, (0.5 - v) * 0.36 * (1 - w * 0.75) - w * w * 0.22]; }, 12, 2, 0, (u) => hexColor(Math.abs(u - 0.5) > 0.42 ? 0x30343c : 0xffffff)); }); return device.createInstances(mesh, new Float32Array(INSTANCE_FLOATS * 96)); });
    this.birds = []; const homes = [[-560, 500, 24, 9], [-235, 290, 26, 6], [150, 455, 34, 9], [640, -180, 40, 6], [-700, -440, 66, 7], [40, -740, 50, 6], [205, -165, 46, 6]];
    for (const [x, z, y, n] of homes) for (let i = 0; i < n; i++) this.birds.push({ x, z, y: y + this.random() * 14, r: 14 + this.random() * 46, a: this.random() * TAU, w: (0.16 + this.random() * 0.14) * this.random.sign(), beat: this.random() * 9, tint: 1 });
    for (let i = 0; i < 17; i++) { const k = i - 8; this.birds.push({ flock: true, side: k * 2.4, back: Math.abs(k) * 2.6, beat: Math.abs(k) * 0.35 }); }
    this.rotor = forgeMesh(device, (f) => { f.paint(PAINT.oak, SURFACE.wood); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; f.beam([0, 0, 0], [Math.sin(a) * 5.6, Math.cos(a) * 5.6, 0], 0.12); } f.paint(PAINT.tar, SURFACE.wood).push(M4.rotateX(Math.PI / 2), M4.translate(0, -0.3, 0)).cylinder(0.4, 0.3, 0.6, 10).pop(); f.surface = SURFACE.cloth; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, b = a + 0.62; f.sheet((u, v) => { const r = lerp(1.3, 5.4, v), g = lerp(a, b, u * (0.35 + 0.65 * v)); return [Math.sin(g) * r, Math.cos(g) * r, 0.05 + Math.sin(u * Math.PI) * 0.35 * v]; }, 5, 6, 0, (u, v) => hexColor(i % 2 ? PAINT.cream : v > 0.8 ? PAINT.mustard : PAINT.rust)); } });
    this.spinners = spinners.map((s) => ({ ...s, angle: this.random() * 3 }));
  }
  update(dt, wind, time) {
    const lists = BIRD_POSES.map(() => []);
    for (const b of this.birds) {
      let x, y, z, yaw, bank = 0; b.beat += dt * 2.4;
      if (b.flock) { const lap = (time * 11 + 300) % 2400, dir = 0.9; x = -1100 + lap * Math.sin(dir) - b.back * Math.sin(dir) + b.side * Math.cos(dir); z = -500 + lap * Math.cos(dir) * 0.6 - b.back * Math.cos(dir) - b.side * Math.sin(dir); y = 66 + Math.sin(time * 0.3 + b.back) * 2; yaw = dir; }
      else { b.a += b.w * dt; x = b.x + Math.sin(b.a) * b.r; z = b.z + Math.cos(b.a) * b.r; y = b.y + Math.sin(b.a * 2.3) * 4; yaw = b.a + (b.w > 0 ? Math.PI / 2 : -Math.PI / 2); bank = b.w > 0 ? 0.4 : -0.4; }
      const glide = Math.sin(b.beat * 0.23) > 0.2, pose = glide ? 1 : Math.floor((Math.sin(b.beat * 4) * 0.5 + 0.5) * 3.99), s = b.flock ? 1.5 : 1.1, m = M4.chain(M4.place(x, y, z, yaw, s), M4.rotateZ(bank)), c = b.flock ? [0.98, 0.62, 0.55] : [0.96, 0.96, 0.98];
      lists[pose].push(m[0], m[4], m[8], m[12], m[1], m[5], m[9], m[13], m[2], m[6], m[10], m[14], ...c, 0.5);
    }
    lists.forEach((rows, i) => this.device.updateInstances(this.gullPoses[i], new Float32Array(rows), rows.length / INSTANCE_FLOATS));
    for (const s of this.spinners) s.angle += dt * s.speed * wind.strength;
  }
  drawables() { return [...this.gullPoses.map((mesh) => ({ mesh, at: [0, 40, 0], radius: 5000 })), ...this.spinners.map((s) => ({ mesh: this.rotor, model: M4.chain(M4.place(s.at[0], s.at[1], s.at[2], s.yaw, s.scale), M4.rotateZ(s.angle)), at: s.at, radius: 8 * s.scale }))]; }
}
