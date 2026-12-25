// People: a small jointed figure dressed from a wardrobe entry, and the poses that bring it to life.
'use strict';

const JOINT = { hips: 0, chest: 1, head: 2, armL: 3, foreL: 4, armR: 5, foreR: 6, legL: 7, shinL: 8, legR: 9, shinR: 10, coat: 11, scarf: 12 };

const WARDROBE = {
  tamsin: { coat: 0xe0a52e, trim: 0x2e3f74, scarf: 0xc9382a, trousers: 0x3a4a5c, boots: 0x4a3024, skin: 0xb87a56, hair: 0x2a1c18, hat: 'brim', hatColor: 0xe7d3a4, chart: true },
  ottoline: { coat: 0x2e3f74, trim: 0xc8923c, scarf: 0xefe3cc, trousers: 0x3b2d27, boots: 0x2a211d, skin: 0x8a583c, hair: 0xd8d4cc, hat: 'captain', hatColor: 0x2e3f74, bulk: 1.12 },
  bram: { coat: 0xb8472a, trim: 0xefe3cc, scarf: 0x2f8a8c, trousers: 0x5b4a3c, boots: 0x3b2d27, skin: 0xd9a27c, hair: 0x8a3b1f, beard: true, bulk: 1.18 },
  sefa: { coat: 0x2f8a8c, trim: 0xf4efe2, scarf: 0xdda235, trousers: 0xefe3cc, boots: 0x7a5a3c, skin: 0x7a4a32, hair: 0x1d1512, hat: 'wrap', hatColor: 0xe2705a },
  ilo: { coat: 0x7a3b5a, trim: 0xdda235, scarf: 0x7d9a72, trousers: 0x2e3f74, boots: 0x3b2d27, skin: 0xc98d66, hair: 0x3a241a, hat: 'brim', hatColor: 0x8a6242 },
  marn: { coat: 0x7d9a72, trim: 0x3b2d27, scarf: 0xb8472a, trousers: 0x6d7480, boots: 0x3b2d27, skin: 0xe2b48c, hair: 0xc8a45a, hat: 'wrap', hatColor: 0x2f8a8c },
  child: { coat: 0xe2705a, trim: 0xefe3cc, scarf: 0x2f8a8c, trousers: 0x3a4a5c, boots: 0x4a3024, skin: 0xa8704c, hair: 0x2a1c18, small: 0.68 },
  fisher: { coat: 0x46697d, trim: 0xefe3cc, scarf: 0xdda235, trousers: 0x5b4a3c, boots: 0x2a211d, skin: 0x9a6444, hair: 0x4a3a30, hat: 'wrap', hatColor: 0xb8472a, beard: true, bulk: 1.1 },
  widow: { coat: 0x9c4a6a, trim: 0xefe3cc, scarf: 0x2e3f74, trousers: 0x3b2d27, boots: 0x3b2d27, skin: 0xd9a27c, hair: 0xd8d4cc, hat: 'brim', hatColor: 0xefe3cc },
  baker: { coat: 0xefe3cc, trim: 0xb8472a, scarf: 0xe2705a, trousers: 0x6d7480, boots: 0x4a3024, skin: 0x7a4a32, hair: 0x1d1512, hat: 'wrap', hatColor: 0xefe3cc, bulk: 1.15 },
  hob: { coat: 0xdda235, trim: 0x3b2d27, scarf: 0x2f8a8c, trousers: 0x5b4a3c, boots: 0x3b2d27, skin: 0xb87a56, hair: 0x8f8a82, hat: 'brim', hatColor: 0x2f8a8c, beard: true, bulk: 1.12 },
};

function tailorFigure(f, look) {
  const oval = (w, d, y, z = 0, n = 16) => { const ring = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, c = Math.cos(a), s = Math.sin(a); ring.push([Math.sign(s) * Math.pow(Math.abs(s), 0.86) * w, y, z + Math.sign(c) * Math.pow(Math.abs(c), 0.86) * d]); } return ring; }, b = look.bulk || 1;
  f.bone(JOINT.chest).paint(look.coat, SURFACE.cloth).loft([oval(0.150 * b, 0.115 * b, -0.04), oval(0.158 * b, 0.125 * b, 0.06), oval(0.180 * b, 0.135 * b, 0.22), oval(0.205 * b, 0.135 * b, 0.36), oval(0.190 * b, 0.115 * b, 0.45), oval(0.085, 0.075, 0.51)], true);
  f.paint(look.trim, SURFACE.cloth).loft([oval(0.166 * b, 0.133 * b, -0.02), oval(0.170 * b, 0.137 * b, 0.05)], true); f.push(M4.translate(0, 0.02, 0.134 * b)); f.paint(PAINT.brass, SURFACE.brass, 0.6).box(0.07, 0.05, 0.02).pop(); for (const y of [0.13, 0.22, 0.31]) { f.push(M4.translate(0.035, y, 0.138 * b)).ellipsoid(0.013, 0.013, 0.01, 6, 4).pop(); }
  // scarf: a fat roll at the neck and a tail that streams behind
  f.paint(look.scarf, SURFACE.cloth); const roll = []; for (let i = 0; i <= 16; i++) { const a = i / 16 * TAU; roll.push([Math.sin(a) * 0.095, 0.505 + Math.cos(a) * 0.018, Math.cos(a) * 0.09]); } f.tube(roll, 0.052, 8); f.bone(JOINT.scarf).sheet((u, v) => [(u - 0.5) * (0.15 + v * 0.05), -v * 0.62, -0.05 - Math.sin(v * 3) * 0.05], 3, 9, (u, v) => v * 0.34, (u, v) => hexColor(v > 0.82 && v < 0.9 ? look.trim : look.scarf));
  // coat skirt, split at the front
  f.bone(JOINT.coat); f.surface = SURFACE.cloth; f.sheet((u, v) => { const a = lerp(0.34, TAU - 0.34, u), w = lerp(0.165 * b, 0.315 * b, Math.pow(v, 0.85)) * (1 + 0.05 * Math.sin(a * 7) * v), d = lerp(0.13 * b, 0.27 * b, Math.pow(v, 0.85)); return [Math.sin(a) * w, 0.03 - v * 0.62, Math.cos(a) * d]; }, 30, 8, (u, v) => v * v * 0.10, (u, v) => hexColor(v > 0.90 ? look.trim : look.coat));
  // head
  f.bone(JOINT.head).paint(look.skin, SURFACE.skin); f.push(M4.translate(0, -0.03, 0)).cylinder(0.05, 0.05, 0.1, 10).pop(); f.push(M4.translate(0, 0.15, 0.01)); f.ellipsoid(0.098, 0.128, 0.110, 16, 12); f.push(M4.translate(0, -0.012, 0.108)).ellipsoid(0.018, 0.026, 0.024, 8, 6).pop(); for (const s of [-1, 1]) { f.paint(0x1d1512, SURFACE.plain, 0.7).push(M4.translate(s * 0.038, 0.018, 0.098)).ellipsoid(0.0135, 0.018, 0.010, 8, 6).pop(); f.paint(look.skin, SURFACE.skin).push(M4.translate(s * 0.098, 0, 0)).ellipsoid(0.016, 0.03, 0.022, 6, 5).pop(); }
  f.paint(look.hair, SURFACE.leaf); f.push(M4.translate(0, 0.028, -0.018)).ellipsoid(0.107, 0.122, 0.108, 14, 10).pop(); if (!look.beard) { f.push(M4.translate(0, -0.10, -0.095)).ellipsoid(0.052, 0.10, 0.045, 10, 7).pop(); } else { f.push(M4.translate(0, -0.095, 0.06)).ellipsoid(0.085, 0.085, 0.07, 12, 8).pop(); } f.pop();
  if (look.hat === 'brim') { f.push(M4.translate(0, 0.225, -0.005), M4.rotateX(-0.10)); f.paint(look.hatColor, SURFACE.rope).lathe([[0.265, -0.012], [0.26, 0.004], [0.13, 0.018], [0.118, 0.10], [0.085, 0.125], [0.01, 0.13]], 24, (a, y, i) => (i < 2 ? 1 + 0.05 * Math.cos(a * 2) : 1)); f.lathe([[0.13, 0.012], [0.265, -0.014]], 24); f.paint(look.scarf, SURFACE.cloth).lathe([[0.133, 0.018], [0.124, 0.055]], 20).pop(); }
  if (look.hat === 'captain') { f.push(M4.translate(0, 0.235, 0)); f.paint(look.hatColor, SURFACE.cloth).lathe([[0.108, -0.01], [0.112, 0.045], [0.155, 0.085], [0.13, 0.115], [0.01, 0.12]], 20); f.paint(PAINT.brass, SURFACE.brass, 0.6).lathe([[0.114, 0.0], [0.115, 0.03]], 20); f.paint(0x1d1a1c, SURFACE.plain, 0.6).push(M4.translate(0, -0.006, 0.10)).ellipsoid(0.085, 0.008, 0.06, 12, 5).pop().pop(); }
  if (look.hat === 'wrap') { f.push(M4.translate(0, 0.205, -0.012)); f.paint(look.hatColor, SURFACE.cloth); for (let k = 0; k < 3; k++) { const ring = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * TAU; ring.push([Math.sin(a) * (0.105 - k * 0.02), k * 0.038 + Math.sin(a + k) * 0.012, Math.cos(a) * (0.108 - k * 0.02)]); } f.tube(ring, 0.034, 7); } f.push(M4.translate(0, 0.07, 0)).ellipsoid(0.075, 0.06, 0.075, 10, 7).pop().pop(); }
  // limbs, modelled hanging down from each joint
  for (const [up, low, s] of [[JOINT.armL, JOINT.foreL, 1], [JOINT.armR, JOINT.foreR, -1]]) { f.bone(up).paint(look.coat, SURFACE.cloth).tube([[0, 0.03, 0], [s * 0.012, -0.10, 0], [s * 0.006, -0.27, 0]], (t) => 0.066 - t * 0.012, 10); f.bone(low).tube([[0, 0.02, 0], [0, -0.12, 0], [0, -0.21, 0]], (t) => 0.054 + t * 0.010, 10); f.paint(look.trim, SURFACE.cloth).tube([[0, -0.185, 0], [0, -0.225, 0]], 0.068, 10); f.paint(look.skin, SURFACE.skin).push(M4.translate(0, -0.272, 0.008)).ellipsoid(0.034, 0.055, 0.04, 8, 6).pop(); }
  for (const [up, low] of [[JOINT.legL, JOINT.shinL], [JOINT.legR, JOINT.shinR]]) { f.bone(up).paint(look.trousers, SURFACE.cloth).tube([[0, 0.04, 0], [0, -0.2, 0.006], [0, -0.43, 0]], (t) => 0.088 - t * 0.022, 10); f.bone(low).paint(look.boots, SURFACE.plain, 0.25).tube([[0, 0.02, 0], [0, -0.2, 0], [0, -0.40, 0]], (t) => 0.068 + 0.01 * Math.cos(t * 6), 10); f.tube([[0, -0.03, 0], [0, 0.015, 0]], 0.082, 10); f.push(M4.translate(0, -0.42, 0.045)).ellipsoid(0.058, 0.045, 0.125, 10, 7).pop(); }
  if (look.chart) { // rolled charts and a satchel
    f.bone(JOINT.chest); f.paint(0xefe0bd, SURFACE.cloth); f.push(M4.translate(0.02, 0.22, -0.185), M4.rotateZ(0.95)); f.push(M4.translate(0, -0.34, 0)).cylinder(0.05, 0.05, 0.68, 10).pop(); f.paint(look.scarf, SURFACE.cloth); for (const y of [-0.15, 0.13]) f.push(M4.translate(0, y, 0)).cylinder(0.056, 0.056, 0.04, 10, false).pop(); f.pop(); f.paint(0x7a4c2c, SURFACE.plain, 0.25); f.push(M4.translate(-0.2, -0.13, -0.05), M4.rotateY(0.3)).box(0.09, 0.2, 0.24).pop(); f.beam([-0.19, 0.03, 0.0], [0.12, 0.47, 0.03], 0.035, 0.02); f.beam([0.12, 0.47, -0.03], [-0.17, 0.05, -0.12], 0.035, 0.02);
  }
  f.bone(0);
}

class Wayfarer {
  static tailored = new Map(); // people who dress alike share a mesh
  constructor(device, lookName) { this.look = WARDROBE[lookName]; if (!Wayfarer.tailored.has(lookName)) Wayfarer.tailored.set(lookName, forgeMesh(device, (f) => tailorFigure(f, this.look))); this.mesh = Wayfarer.tailored.get(lookName); this.size = this.look.small || 1; this.bones = new Float32Array(16 * BONE_SLOTS); this.model = M4.identity(); this.phase = 0; this.idle = Math.random() * 9; for (let i = 0; i < BONE_SLOTS; i++) this.bones.set(M4.identity(), i * 16); }
  // pose: { x, y, z, yaw, stride (0..1), seated, airborne, reach (0..1), wave (0..1), lean, look }
  pose(p, dt) {
    const stride = p.stride || 0; this.phase += dt * (3.2 + stride * 8.6) * (stride > 0.03 ? 1 : 0); this.idle += dt; const s = Math.sin(this.phase), c = Math.cos(this.phase), breath = Math.sin(this.idle * 1.7) * 0.012, R = M4.rotateX, T = M4.translate, set = (i, m) => this.bones.set(m, i * 16);
    const run = smoothstep(0.55, 1, stride), swing = stride * (0.62 + run * 0.35), bob = Math.abs(c) * 0.045 * stride, seat = p.seated ? 1 : 0, hipsY = seat ? 0.50 : 0.92 + bob - (p.airborne ? 0 : 0.03 * stride);
    const hips = M4.chain(T(0, hipsY, 0), M4.rotateY(s * 0.08 * stride)), chest = M4.chain(hips, T(0, 0.06, 0), R((p.lean || 0) + stride * 0.08 + run * 0.12 + breath), M4.rotateY(-s * 0.16 * stride)), head = M4.chain(chest, T(0, 0.52, 0), M4.rotateY(p.look || 0), R(-stride * 0.06 + breath)); set(0, hips); set(JOINT.chest, chest); set(JOINT.head, head);
    const helm = p.helm || 0, reach = p.reach || 0, wave = p.wave || 0; for (const [i, side] of [[JOINT.armL, 1], [JOINT.armR, -1]]) { const forward = -side * s * swing * 0.95, up = M4.chain(chest, T(side * 0.215 * (this.look.bulk || 1), 0.41, 0), M4.rotateZ(side * (0.13 + run * 0.08 + (side < 0 ? wave * 2.5 : 0))), R(lerp(forward + (seat ? -0.75 : 0) + (p.airborne ? -0.5 : 0) + (side < 0 ? helm * 1.1 : -helm * 0.9), -1.35, reach))); set(i, up); set(i + 1, M4.chain(up, T(0, -0.27, 0), R(-(0.22 + stride * 0.35 + run * 0.75 + seat * 0.6 + (side < 0 ? wave * (0.5 + 0.4 * Math.sin(this.idle * 9)) : 0)) * (1 - reach * 0.6)))); }
    for (const [i, side] of [[JOINT.legL, 1], [JOINT.legR, -1]]) { const q = side * s, lift = Math.max(0, side * c), up = M4.chain(hips, T(side * 0.088, 0, 0), M4.rotateZ(side * helm * 0.22), R(seat ? -1.42 : p.airborne ? -0.35 * side - 0.2 : -q * swing - helm * side * 0.28)); set(i, up); set(i + 1, M4.chain(up, T(0, -0.43, 0), R(seat ? 1.25 : p.airborne ? 0.8 : lift * (0.35 + run * 1.0) * Math.min(1, stride * 2) + 0.04))); }
    set(JOINT.coat, M4.chain(hips, T(0, 0.06, 0), R(seat ? -0.55 : 0.05 + stride * 0.14 + run * 0.22 + s * 0.02), M4.scale(1 + run * 0.06, seat ? 0.62 : 1, 1 + run * 0.10))); set(JOINT.scarf, M4.chain(chest, T(0.05, 0.50, -0.06), M4.rotateY(0.1), R(0.14 + stride * 0.7 + run * 0.5 + (p.stream || 0))));
    this.model = M4.chain(M4.place(p.x, p.y, p.z, p.yaw, this.size), M4.rotateZ(p.roll || 0)); this.at = [p.x, p.y, p.z];
  }
}
