// The Magpie: a three-wheeled sail-cart. Model, moving parts and the feel of wind in canvas.
'use strict';

const CART_PART = { hull: 0, wheelL: 1, wheelR: 2, wheelBack: 3, sail: 4, pennant: 5, tiller: 6 };
const SAIL_LIVERIES = {
  sunrise: { name: 'Sunrise', field: 0xd8402a, band: 0xf3e6cb, sun: 0xf0b23a }, tidemark: { name: 'Tidemark', field: 0x1f7f86, band: 0xf3e6cb, sun: 0xe2705a }, nightwatch: { name: 'Nightwatch', field: 0x2e3f74, band: 0xdda235, sun: 0xf3e6cb },
  tern: { name: 'Tern', field: 0xf1e8d2, band: 0x2e3f74, sun: 0xc0341f }, saffron: { name: 'Saffron', field: 0xe0a02e, band: 0x7a3b5a, sun: 0xf3e6cb }, kelp: { name: 'Kelp', field: 0x5c8f63, band: 0xf3e6cb, sun: 0xdda235 }, dusk: { name: 'Dusk', field: 0x7d3f63, band: 0xf3e6cb, sun: 0xe2705a },
};

function shapeCart(f, livery) {
  // hull: a skiff with a painted sheer strake
  f.bone(CART_PART.hull); f.push(M4.translate(0, 1.32, 0)); f.paint(PAINT.teal, SURFACE.paint).hull(6.4, 1.75, 0.78, { rows: 24, cols: 18, bow: 2.6, stern: 6, sheer: 0.16, colorAt: (t, j) => { const k = Math.abs(j - 0.5) * 2; return hexColor(k > 0.92 ? PAINT.tar : k > 0.74 ? 0x1f7f86 : k > 0.67 ? PAINT.cream : 0x9a4a2c); } });
  f.paint(PAINT.pale, SURFACE.wood); f.push(M4.translate(0, -0.38, -0.5)).box(1.3, 0.08, 4.2).pop(); for (const z of [-2.0, -0.6, 1.15]) f.push(M4.translate(0, -0.12, z)).box(1.62, 0.09, 0.34).pop(); f.paint(PAINT.oak, SURFACE.wood).beam([0, 0.1, 2.9], [0, 0.62, 4.5], 0.13);
  f.paint(0xd6a94a, SURFACE.brass, 0.6); f.push(M4.translate(0, 0.42, 3.25), M4.rotateX(0.5)).ellipsoid(0.11, 0.13, 0.26, 10, 7).pop(); f.beam([0, 0.42, 3.5], [0, 0.30, 3.85], 0.05); // magpie figurehead
  f.paint(0x1c1a22, SURFACE.plain, 0.5); for (const s of [-1, 1]) f.sheet((u, v) => [s * (0.08 + u * 0.42), 0.42 + u * 0.26 - v * 0.05, 3.2 - v * 0.42 - u * 0.2], 4, 3, 0, (u) => hexColor(u > 0.55 ? 0xf4efe2 : 0x1c1a22));
  // axle and struts
  f.paint(PAINT.tar, SURFACE.wood); f.beam([-1.75, -0.45, 0.75], [1.75, -0.45, 0.75], 0.17); for (const s of [-1, 1]) { f.beam([s * 1.62, -0.42, 0.75], [s * 0.72, -0.05, 1.7], 0.09); f.beam([s * 1.62, -0.42, 0.75], [s * 0.76, -0.05, -0.35], 0.09); } f.beam([0, -0.1, -2.75], [0, -0.62, -3.15], 0.16);
  // cargo: chart tubes, crate, rope, lantern
  f.paint(PAINT.pale, SURFACE.wood); f.push(M4.translate(0.28, -0.32, 0.32), M4.rotateY(0.15)).box(0.62, 0.5, 0.62).pop(); f.paint(PAINT.rust, SURFACE.cloth).push(M4.translate(-0.32, -0.18, 0.2)).ellipsoid(0.3, 0.22, 0.36, 10, 7).pop(); f.paint(0xc9a56a, SURFACE.rope); const coil = []; for (let i = 0; i <= 40; i++) coil.push([Math.sin(i * 0.63) * 0.22 - 0.3, -0.3 + i * 0.004, Math.cos(i * 0.63) * 0.22 + 1.6]); f.tube(coil, 0.035, 5);
  f.paint(PAINT.tar, SURFACE.wood).beam([0.5, -0.1, -2.7], [0.5, 1.05, -2.9], 0.06); f.paint(0xffd08a, SURFACE.lamp).push(M4.translate(0.5, 0.92, -2.98)).ellipsoid(0.075, 0.11, 0.075, 8, 6).pop();
  // mast and standing rigging
  f.paint(PAINT.oak, SURFACE.wood); f.push(M4.translate(0, -0.45, 0.85)).cylinder(0.105, 0.05, 7.6, 10).pop(); f.paint(PAINT.tar, SURFACE.rope); for (const p of [[-0.82, 0, 0.4], [0.82, 0, 0.4], [0, 0.6, 4.45], [0, 0.05, -2.95]]) f.tube([p, [0, 6.9, 0.85]], 0.018, 4);
  // jib
  const jib = [[0, 0.68, 4.35], [0, 6.0, 1.05], [0.12, 0.72, 1.35]]; f.surface = SURFACE.cloth; f.gloss = 0; f.sheet((u, v) => { const p = V3.lerp(V3.lerp(jib[0], jib[2], u), jib[1], v); p[0] += Math.sin(u * Math.PI) * (1 - v) * 0.42; return p; }, 10, 14, (u, v) => Math.sin(u * Math.PI) * (1 - v) * 0.05, (u, v) => hexColor(Math.floor(v * 6) % 2 ? livery.band : livery.field)); f.pop();
  // wheels
  for (const [part, r, w] of [[CART_PART.wheelL, 0.92, 0.16], [CART_PART.wheelR, 0.92, 0.16], [CART_PART.wheelBack, 0.62, 0.18]]) { f.bone(part).paint(PAINT.oak, SURFACE.wood).spokedWheel(r, w, r > 0.8 ? 12 : 9, 0.075); f.paint(0x3d3a3c, SURFACE.brass, 0.45); const tyre = []; for (let i = 0; i <= 32; i++) tyre.push([0, Math.sin(i / 32 * TAU) * (r + 0.06), Math.cos(i / 32 * TAU) * (r + 0.06)]); f.tube(tyre, 0.05, 6); f.paint(0xd8402a, SURFACE.paint).push(M4.rotateZ(Math.PI / 2), M4.translate(0, -0.15, 0)).cylinder(0.15, 0.15, 0.3, 10).pop(); }
  // mainsail with a rising sun, hinged at the mast; belly is along +x so it can be scaled by the wind
  f.bone(CART_PART.sail); const tack = [0, 0.95, -0.12], clew = [0, 1.15, -4.05], throat = [0, 4.9, -0.10], peak = [0, 7.0, -2.75]; f.paint(PAINT.oak, SURFACE.wood); f.beam([0, 0.86, 0], [0, 1.08, -4.2], 0.11); f.beam([0, 4.85, 0.05], [0, 7.15, -2.9], 0.10); f.surface = SURFACE.cloth; f.gloss = 0;
  f.sheet((u, v) => { const p = V3.lerp(V3.lerp(tack, clew, u), V3.lerp(throat, peak, u), v); p[0] = Math.pow(Math.sin(Math.pow(u, 0.8) * Math.PI), 0.9) * Math.sin((v * 0.86 + 0.09) * Math.PI) * 0.95; return p; }, 84, 72, (u, v) => u * (1 - v) * 0.05, (u, v) => { const sx = (u - 0.5) * 3.4, sy = (v - 0.42) * 4.6, d = Math.hypot(sx, sy), ray = Math.abs(((Math.atan2(sx, sy) / TAU * 16 + 32) % 1) - 0.5) < 0.24; return hexColor(d < 0.62 ? livery.sun : d < 0.72 ? livery.field : d < 1.12 && ray && sy > -0.2 ? livery.sun : v < 0.13 || (v > 0.17 && v < 0.21) || v > 0.91 ? livery.band : livery.field); });
  f.paint(PAINT.tar, SURFACE.rope); for (const v of [0.3, 0.6]) f.tube([V3.lerp(tack, throat, v), V3.add(V3.lerp(V3.lerp(tack, throat, v), V3.lerp(clew, peak, v), 0.5), [1.0 * Math.sin((v * 0.86 + 0.09) * Math.PI), 0, 0]), V3.lerp(clew, peak, v)], 0.014, 4);
  f.bone(CART_PART.pennant); f.surface = SURFACE.cloth; f.sheet((u, v) => [Math.sin(u * 5) * 0.08, (0.5 - v) * 0.4 * (1 - u), -u * 1.7], 12, 3, (u) => u * 0.3, (u) => hexColor(u < 0.35 ? livery.band : livery.field));
  f.bone(CART_PART.tiller).paint(PAINT.pale, SURFACE.wood).beam([0, 0, 0], [0, 0.18, 1.15], 0.07); f.bone(0);
}

class SailCart {
  static built = new Map(); // one mesh per livery, shared by every cart that flies it
  static meshFor(device, id) { if (!SailCart.built.has(id)) SailCart.built.set(id, forgeMesh(device, (f) => shapeCart(f, SAIL_LIVERIES[id]))); return SailCart.built.get(id); }
  constructor(device, livery = 'sunrise') {
    this.device = device; this.livery = livery; SailCart.meshFor(device, livery);
    this.x = -474; this.z = 444; this.y = 0; this.yaw = Math.atan2(66, -32); this.speed = 0; this.steer = 0; this.heel = 0; this.pitch = 0; this.roll = 0; this.spin = 0; this.boom = 0.4; this.fill = 0; this.trimmed = false; this.airTime = 0; this.bones = new Float32Array(16 * BONE_SLOTS); this.model = M4.identity(); this.pose(0, { x: 0, z: 1, strength: 1 });
  }
  get mesh() { return SailCart.meshFor(this.device, this.livery); }
  // The stance of whoever is steering, for a Wayfarer to take up.
  pilotPose() { const [x, y, z] = this.helm(); return { x, y, z, yaw: this.yaw, helm: 0.55 + this.steer * 0.25, stride: 0, look: this.steer * 0.5 + 0.12, stream: 0.3 + saturate(this.speed / 18), lean: 0.06 + saturate(this.speed / 25) * 0.1, roll: -this.heel * 0.7 }; }
  // Rig the moving parts from the current physical state.
  pose(dt, wind) {
    const set = (i, m) => this.bones.set(m, i * 16), T = M4.translate; this.spin += this.speed * dt / 0.95; const jolt = Math.min(1, Math.abs(this.speed) / 14) * 0.012, shake = Math.sin(this.spin * 2.7) * jolt;
    const body = M4.chain(T(0, 0.02 + shake, 0), M4.rotateZ(this.heel), M4.rotateX(-shake * 0.6)); set(CART_PART.hull, body); const axleY = 1.32 - 0.45;
    set(CART_PART.wheelL, M4.chain(T(1.82, 0.95 + Math.max(0, this.heel) * 1.6, 0.75), M4.rotateX(this.spin))); set(CART_PART.wheelR, M4.chain(T(-1.82, 0.95 + Math.max(0, -this.heel) * 1.6, 0.75), M4.rotateX(this.spin))); set(CART_PART.wheelBack, M4.chain(T(0, 0.67, -3.15), M4.rotateY(-this.steer * 0.6), M4.rotateX(this.spin * 1.45)));
    const flutter = (1 - this.fill) * Math.sin(this.spin * 3 + performance.now() * 0.013) * 0.10, belly = Math.sign(this.boom || 1) * lerp(0.12, 1.05, this.fill); set(CART_PART.sail, M4.chain(body, T(0, axleY + 0.45, 0.85), M4.rotateY(-this.boom + flutter), M4.scale(belly, 1, 1)));
    const drift = angleDelta(this.yaw, Math.atan2(wind.x, wind.z)); set(CART_PART.pennant, M4.chain(body, T(0, this.topmast ? 10.2 : 8.4, 0.85), M4.rotateY(drift + Math.PI))); set(CART_PART.tiller, M4.chain(body, T(0, 1.42, -2.85), M4.rotateY(this.steer * 0.55)));
    this.model = M4.chain(M4.place(this.x, this.y, this.z, this.yaw), M4.rotateX(this.pitch), M4.rotateZ(this.roll)); this.body = body;
  }
  // Where the pilot stands, one hand on the tiller.
  helm() { return M4.point(this.model, M4.point(this.body, [0, 0.98, -1.75])); }
}
