// Shared carpentry for landmarks: placing props while recording what blocks you, what you can stand on, and what glows.
'use strict';

const PAINT = { tar: 0x3b2d27, oak: 0x9a6c45, pale: 0xc49a6c, teal: 0x2f8a8c, rust: 0xb8472a, mustard: 0xdda235, cream: 0xefe3cc, indigo: 0x2e3f74, coral: 0xe2705a, sage: 0x7d9a72, stone: 0xb9a68c, slate: 0x6d7480, brass: 0xc8923c, ivory: 0xe9dfc9, plum: 0x7a3b5a };

class SiteBuilder {
  constructor(terrain) {
    this.terrain = terrain; this.forge = new MeshForge();
    this.colliders = []; this.decks = []; this.lamps = []; this.spinners = []; this.random = seededRandom(4071);
  }
  ground(x, z) { return this.terrain.heightAt(x, z); }
  // --- physical footprint ---
  blockCircle(x, z, r, top = 99, base = -9) { this.colliders.push({ x, z, r, top, base }); }
  blockBox(x, z, w, d, yaw = 0, top = 99, base = -9) { this.colliders.push({ x, z, hw: w / 2, hd: d / 2, yaw, top, base, r: Math.hypot(w, d) / 2 }); }
  // walkable plank floor; y rises from y0 at local -z to y1 at local +z, and may lean sideways
  deck(x, z, w, d, yaw, y0, y1 = y0, lean = 0) { this.decks.push({ x, z, hw: w / 2, hd: d / 2, yaw, y0, y1, lean, r: Math.hypot(w, d) / 2 }); }
  lamp(x, y, z, radius = 15) { this.lamps.push([x, y, z, radius]); }

  // --- small props ---
  plankFloor(x, z, w, d, yaw, y0, y1 = y0, posts = true) {
    const f = this.forge; this.deck(x, z, w, d, yaw, y0, y1);
    f.push(M4.place(x, 0, z, yaw)); f.paint(PAINT.oak, SURFACE.wood);
    const n = Math.max(2, Math.round(d / 0.55));
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; f.push(M4.translate(0, lerp(y0, y1, t) - 0.12, (t - 0.5) * d), M4.rotateY((this.random() - 0.5) * 0.03)); f.box(w * (0.96 + this.random() * 0.08), 0.12, d / n * 0.9); f.pop(); }
    if (posts) for (let i = 0; i <= Math.round(d / 5); i++) for (const s of [-1, 1]) {
      const t = i / Math.round(d / 5), y = lerp(y0, y1, t); f.paint(PAINT.tar, SURFACE.wood); f.push(M4.translate(s * w * 0.46, -1.5, (t - 0.5) * d)); f.cylinder(0.17, 0.14, y + 2.3, 7); f.pop();
    }
    f.pop();
  }
  lampPost(x, z, y = this.ground(x, z)) {
    const f = this.forge; f.push(M4.translate(x, y, z)); f.paint(PAINT.tar, SURFACE.wood).cylinder(0.09, 0.06, 3.1, 6); f.beam([0, 3, 0], [0.55, 3.15, 0], 0.07);
    f.push(M4.translate(0.55, 2.55, 0)); f.paint(PAINT.brass, SURFACE.brass).lathe([[0.02, 0.62], [0.2, 0.46], [0.17, 0.44]], 8); f.lathe([[0.13, 0], [0.17, 0.05]], 8); f.paint(0xffd08a, SURFACE.lamp).lathe([[0.12, 0.05], [0.15, 0.24], [0.12, 0.44]], 8); f.pop().pop();
    this.lamp(x + 0.55, y + 2.7, z); this.blockCircle(x, z, 0.2);
  }
  crate(x, z, s = 0.9, yaw = this.random() * 3, y = this.ground(x, z), color = PAINT.pale) {
    const f = this.forge; f.push(M4.place(x, y, z, yaw)); f.paint(color, SURFACE.wood).box(s, s, s); f.paint(PAINT.tar, SURFACE.wood);
    for (const k of [-1, 1]) for (const v of [0.06, s - 0.12]) { f.push(M4.translate(0, v, k * s * 0.5)); f.box(s * 1.03, 0.09, 0.05); f.pop(); } f.pop(); this.blockCircle(x, z, s * 0.62, y + s, y);
  }
  barrel(x, z, y = this.ground(x, z), color = PAINT.oak) {
    const f = this.forge; f.push(M4.translate(x, y, z)); f.paint(color, SURFACE.wood).lathe([[0.3, 0], [0.38, 0.28], [0.4, 0.5], [0.38, 0.72], [0.3, 1], [0.01, 0.97]], 12); f.paint(PAINT.brass, SURFACE.brass).lathe([[0.385, 0.2], [0.395, 0.27]], 12).lathe([[0.395, 0.72], [0.385, 0.79]], 12); f.pop(); this.blockCircle(x, z, 0.42, y + 1, y);
  }
  // line of small flags drooping between two points
  bunting(a, b, colors = [PAINT.rust, PAINT.cream, PAINT.teal, PAINT.mustard]) {
    const f = this.forge, len = V3.length(V3.sub(b, a)), n = Math.max(4, Math.round(len / 0.75)), at = (t) => { const p = V3.lerp(a, b, t); p[1] -= Math.sin(t * Math.PI) * len * 0.09; return p; };
    f.paint(PAINT.tar, SURFACE.rope); const rope = []; for (let i = 0; i <= 10; i++) rope.push(at(i / 10)); f.tube(rope, 0.018, 4);
    for (let i = 0; i < n; i++) {
      const p = at((i + 0.2) / n), q = at((i + 0.8) / n), tip = V3.add(V3.scale(V3.add(p, q), 0.5), [0, -0.48, 0]);
      f.paint(colors[i % colors.length], SURFACE.cloth); f.sheet((u, v) => V3.lerp(V3.lerp(p, q, u), tip, v), 1, 2, (u, v) => v * 0.28);
    }
  }
  flag(x, y, z, height, color, second = PAINT.cream, size = 1) {
    const f = this.forge; f.paint(PAINT.tar, SURFACE.wood); f.push(M4.translate(x, y, z)); f.cylinder(0.06 * size, 0.035 * size, height, 6);
    f.sheet((u, v) => [u * 1.9 * size * (1 - 0.12 * Math.abs(v - 0.5)), height - 0.1 - v * 1.0 * size + Math.sin(u * 5) * 0.06, Math.sin(u * 4) * 0.1 * size], 8, 4, (u) => u * 0.75, (u, v) => { f.surface = SURFACE.cloth; return hexColor(v > 0.33 && v < 0.67 ? second : color); }); f.pop();
  }
  awning(w, d, h, a, b) { // striped cloth on four poles, centred on the current origin
    const f = this.forge; f.paint(PAINT.tar, SURFACE.wood); for (const sx of [-1, 1]) for (const sz of [-1, 1]) f.beam([sx * w / 2, 0, sz * d / 2], [sx * w / 2, sz > 0 ? h * 0.82 : h, sz * d / 2], 0.09);
    f.surface = SURFACE.cloth; f.gloss = 0;
    f.sheet((u, v) => [(u - 0.5) * w * 1.12, lerp(h, h * 0.80, v) - Math.sin(u * Math.PI * 3) * 0.05 - Math.sin(v * Math.PI) * 0.14, (v - 0.5) * d * 1.25], 24, 5, (u, v) => 0.06 + v * v * 0.08, (u) => hexColor(Math.floor(u * 7.999) % 2 ? a : b));
    f.sheet((u, v) => [(u - 0.5) * w * 1.12, h * 0.80 - v * (0.24 + 0.09 * Math.abs(Math.sin(u * Math.PI * 7))), d * 0.625], 28, 1, (u, v) => v * 0.2, (u) => hexColor(Math.floor(u * 7.999) % 2 ? a : b));
  }
  stairs(x, z, w, yaw, y0, y1, depth, hex = PAINT.stone, surface = SURFACE.plaster) {
    const f = this.forge, n = Math.max(2, Math.round((y1 - y0) / 0.28)); this.deck(x, z, w, depth, yaw, y0, y1);
    f.push(M4.place(x, 0, z, yaw)); f.paint(hex, surface); for (let i = 0; i < n; i++) { const y = lerp(y0, y1, (i + 1) / n); f.push(M4.translate(0, Math.min(y0, y - 1.4), ((i + 0.5) / n - 0.5) * depth)); f.box(w, y - Math.min(y0, y - 1.4), depth / n * 1.02); f.pop(); } f.pop();
  }
  window(w, h) { // faces +z at the origin, sill at y=0
    const f = this.forge; f.paint(PAINT.cream, SURFACE.window); f.face([-w / 2, 0, 0.03], [w / 2, 0, 0.03], [w / 2, h, 0.03], [-w / 2, h, 0.03], w, h);
    f.paint(PAINT.cream, SURFACE.wood); f.push(M4.translate(0, -0.1, 0.04)); f.box(w + 0.3, 0.1, 0.18).pop(); f.push(M4.translate(0, h, 0.03)); f.box(w + 0.24, 0.12, 0.12).pop();
    for (const s of [-1, 1]) { f.push(M4.translate(s * (w / 2 + 0.06), 0, 0.03)); f.box(0.12, h, 0.1).pop(); }
  }
  hullPaint(hex, bottom = PAINT.rust) { // colour bands: painted topsides, cream boot line, antifouled keel
    return (t, j) => { const k = Math.abs(j - 0.5) * 2; return hexColor(k < 0.62 ? bottom : k < 0.70 ? PAINT.cream : k > 0.93 ? PAINT.tar : hex); };
  }
  strandedBoat(x, z, yaw, length, hex, tilt = 0.25) {
    const f = this.forge, y = this.ground(x, z); f.push(M4.place(x, y + length * 0.10, z, yaw), M4.rotateZ(tilt)); f.paint(hex, SURFACE.paint); f.hull(length, length * 0.34, length * 0.15, { colorAt: this.hullPaint(hex) });
    f.paint(PAINT.oak, SURFACE.wood); for (const t of [-0.2, 0.05, 0.25]) { f.push(M4.translate(0, -0.12, t * length)); f.box(length * 0.29, 0.07, 0.3).pop(); } f.pop(); this.blockCircle(x, z, length * 0.3, y + 1.6);
  }
  // The gate machine found at every sluice. The wheel itself is animated separately.
  sluiceHouse(x, z, yaw, hue) {
    const f = this.forge, y = this.ground(x, z); f.push(M4.place(x, y, z, yaw));
    f.paint(PAINT.stone, SURFACE.plaster); f.push(M4.translate(0, -0.6, 0)).box(5.6, 1.1, 4.2, 0.96).pop();
    for (const s of [-1, 1]) { f.push(M4.translate(s * 2.1, 0.4, -0.4)); f.box(0.95, 4.4, 1.5, 0.84).pop(); }
    f.push(M4.translate(0, 4.6, -0.4)).box(5.6, 0.7, 1.8, 0.95).pop(); f.paint(hue, SURFACE.paint); f.push(M4.translate(0, 5.28, -0.4)).box(5.0, 0.35, 1.5, 0.6).pop();
    f.paint(PAINT.tar, SURFACE.wood); f.push(M4.translate(0, 0.4, -0.5)).box(3.3, 3.3, 0.24).pop(); f.paint(PAINT.brass, SURFACE.brass); for (const h of [0.9, 2, 3.1]) { f.push(M4.translate(0, h, -0.35)).box(3.3, 0.16, 0.12).pop(); }
    f.push(M4.translate(0, 2.15, -0.4), M4.rotateX(Math.PI / 2)); f.cylinder(0.16, 0.16, 1.2, 8).pop();
    f.paint(hue, SURFACE.cloth); for (const s of [-1, 1]) f.sheet((u, v) => [s * 2.1 + (u - 0.5) * 0.7, 4.3 - v * 2.0 * (1 - 0.18 * Math.abs(u - 0.5) * 2), 0.42 + v * 0.05], 4, 6, (u, v) => v * 0.16); f.pop();
    const wheel = M4.point(M4.place(x, y, z, yaw), [0, 2.15, 0.85]); this.blockBox(x, z, 5.4, 2.6, yaw, y + 5); return { at: wheel, yaw };
  }
}
