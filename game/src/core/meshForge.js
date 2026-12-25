// MeshForge: every object in the world is modelled here in code, no imported assets.
// A forge collects triangles with colour, surface kind, bone and grain coordinates, then bakes one buffer.
'use strict';

// Surface kinds understood by the prop shader (see render/propShader.js).
const SURFACE = {
  plain: 0, cloth: 1, brass: 2, window: 3, wood: 4, rock: 5, leaf: 6, plaster: 7,
  rope: 8, paint: 9, skin: 10, lamp: 11, bone: 12, pool: 13, coral: 14, torrent: 15, range: 16,
};

const hexColor = (hex) => [(hex >> 16 & 255) / 255, (hex >> 8 & 255) / 255, (hex & 255) / 255];

class MeshForge {
  constructor() {
    this.vertices = []; this.indices = []; this.count = 0;
    this.stack = [M4.identity()]; this.matrix = this.stack[0];
    this.color = [1, 1, 1]; this.surface = 0; this.boneIndex = 0; this.swayAmount = 0; this.gloss = 0; this.thrift = 1; // below 1, round things get fewer sides: used for models seen from afar
  }

  // --- state -------------------------------------------------------------
  paint(hex, surface = this.surface, gloss = 0) { this.color = typeof hex === 'number' ? hexColor(hex) : hex; this.surface = surface; this.gloss = gloss; return this; }
  sides(count) { return this.thrift < 1 ? Math.max(3, Math.round(count * this.thrift)) : count; }
  bone(index) { this.boneIndex = index; return this; }
  sway(amount) { this.swayAmount = amount; return this; }
  push(...mats) { this.matrix = M4.chain(this.matrix, ...mats); this.stack.push(this.matrix); return this; }
  pop() { this.stack.pop(); this.matrix = this.stack[this.stack.length - 1]; return this; }
  at(x, y, z, yaw, draw) { this.push(M4.place(x, y, z, yaw)); draw(this); return this.pop(); }

  // --- raw vertices --------------------------------------------------------
  vertex(p, n, u = 0, v = 0, shade = 1, sway = this.swayAmount) {
    const q = M4.point(this.matrix, p), d = V3.normalize(M4.direction(this.matrix, n));
    const c = this.color;
    this.vertices.push(q[0], q[1], q[2], d[0], d[1], d[2], c[0] * shade, c[1] * shade, c[2] * shade, this.gloss, this.surface, this.boneIndex, sway, u, v);
    return this.count++;
  }
  triangle(a, b, c) { this.indices.push(a, b, c); }
  quad(a, b, c, d) { this.indices.push(a, b, c, a, c, d); }
  face(p0, p1, p2, p3, uLen, vLen, shade = 1) {
    const n = V3.normalize(V3.cross(V3.sub(p1, p0), V3.sub(p3, p0)));
    const a = this.vertex(p0, n, 0, 0, shade), b = this.vertex(p1, n, uLen, 0, shade), c = this.vertex(p2, n, uLen, vLen, shade), d = this.vertex(p3, n, 0, vLen, shade);
    this.quad(a, b, c, d);
  }

  // --- solids ----------------------------------------------------------------
  // Box sitting on y=0, centred in x and z. taper shrinks the top; grain follows the longest side.
  box(w, h, d, taperX = 1, taperZ = taperX) {
    const x = w / 2, z = d / 2, X = x * taperX, Z = z * taperZ;
    this.face([-x, 0, z], [x, 0, z], [X, h, Z], [-X, h, Z], w, h);
    this.face([x, 0, -z], [-x, 0, -z], [-X, h, -Z], [X, h, -Z], w, h);
    this.face([x, 0, z], [x, 0, -z], [X, h, -Z], [X, h, Z], d, h);
    this.face([-x, 0, -z], [-x, 0, z], [-X, h, Z], [-X, h, -Z], d, h);
    if (w >= d) this.face([-X, h, Z], [X, h, Z], [X, h, -Z], [-X, h, -Z], w, d);
    else this.face([X, h, Z], [X, h, -Z], [-X, h, -Z], [-X, h, Z], d, w);
    this.face([-x, 0, -z], [x, 0, -z], [x, 0, z], [-x, 0, z], w, d, 0.8);
    return this;
  }
  // Square beam between two points.
  beam(a, b, thick, thickY = thick) {
    const dir = V3.sub(b, a), len = V3.length(dir), f = V3.scale(dir, 1 / len);
    const side = V3.normalize(V3.cross(Math.abs(f[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0], f)), up = V3.cross(f, side);
    const m = new Float32Array([...f, 0, ...up, 0, ...V3.scale(side, 1), 0, ...a, 1]);
    // local x runs along the beam so the wood grain does too
    this.push(m, M4.translate(len / 2, -thickY / 2, 0)); this.box(len, thickY, thick); return this.pop();
  }
  // Surface of revolution around Y. profile: [[radius, y], ...] from bottom to top.
  lathe(profile, segments = 16, wobble = null) {
    segments = this.sides(segments);
    const rows = profile.length, base = this.count;
    let run = 0;
    for (let i = 0; i < rows; i++) {
      const prev = profile[Math.max(0, i - 1)], next = profile[Math.min(rows - 1, i + 1)];
      const slope = V3.normalize([next[1] - prev[1], prev[0] - next[0], 0]);
      if (i) run += Math.hypot(profile[i][0] - profile[i - 1][0], profile[i][1] - profile[i - 1][1]);
      for (let s = 0; s <= segments; s++) {
        const a = s / segments * TAU, k = wobble ? wobble(a, profile[i][1], i) : 1;
        this.vertex([Math.sin(a) * profile[i][0] * k, profile[i][1], Math.cos(a) * profile[i][0] * k],
          [Math.sin(a) * slope[0], slope[1], Math.cos(a) * slope[0]], a * Math.max(0.2, profile[i][0]), run);
      }
    }
    for (let i = 0; i < rows - 1; i++) for (let s = 0; s < segments; s++) {
      const a = base + i * (segments + 1) + s, b = a + segments + 1;
      this.quad(a, a + 1, b + 1, b);
    }
    return this;
  }
  cylinder(r0, r1, h, segments = 12, capped = true) {
    this.lathe([[r0, 0], [r1, h]], segments);
    if (capped) { this.disc(r1, h, segments, 1); }
    return this;
  }
  disc(r, y, segments = 12, up = 1) {
    const c = this.vertex([0, y, 0], [0, up, 0]); const first = this.count;
    for (let s = 0; s <= segments; s++) { const a = s / segments * TAU; this.vertex([Math.sin(a) * r, y, Math.cos(a) * r], [0, up, 0], Math.sin(a) * r, Math.cos(a) * r); }
    for (let s = 0; s < segments; s++) up > 0 ? this.triangle(c, first + s, first + s + 1) : this.triangle(c, first + s + 1, first + s);
    return this;
  }
  ellipsoid(rx, ry, rz, segments = 14, rows = 9) {
    segments = this.sides(segments); rows = this.sides(rows);
    const base = this.count;
    for (let i = 0; i <= rows; i++) {
      const t = i / rows * Math.PI, sy = -Math.cos(t), sr = Math.sin(t);
      for (let s = 0; s <= segments; s++) {
        const a = s / segments * TAU, x = Math.sin(a) * sr, z = Math.cos(a) * sr;
        this.vertex([x * rx, sy * ry, z * rz], [x / rx, sy / ry, z / rz], a * rx, t * ry);
      }
    }
    for (let i = 0; i < rows; i++) for (let s = 0; s < segments; s++) {
      const a = base + i * (segments + 1) + s, b = a + segments + 1;
      this.quad(a, a + 1, b + 1, b);
    }
    return this;
  }
  // Tube swept along 3D points. radius may be a number or (t) => number.
  tube(points, radius, segments = 8, squash = 1) {
    segments = this.sides(segments);
    const base = this.count, n = points.length, r = typeof radius === 'function' ? radius : () => radius;
    let side = null, run = 0;
    for (let i = 0; i < n; i++) {
      const f = V3.normalize(V3.sub(points[Math.min(n - 1, i + 1)], points[Math.max(0, i - 1)]));
      if (!side) side = V3.normalize(V3.cross(Math.abs(f[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], f));
      else side = V3.normalize(V3.sub(side, V3.scale(f, V3.dot(side, f))));
      const up = V3.cross(f, side), rad = r(i / (n - 1));
      if (i) run += V3.length(V3.sub(points[i], points[i - 1]));
      for (let s = 0; s <= segments; s++) {
        const a = s / segments * TAU, c = Math.cos(a), d = Math.sin(a);
        const nrm = V3.add(V3.scale(side, c), V3.scale(up, d / squash));
        const off = V3.add(V3.scale(side, c * rad), V3.scale(up, d * rad * squash));
        this.vertex(V3.add(points[i], off), nrm, run, a * rad);
      }
    }
    for (let i = 0; i < n - 1; i++) for (let s = 0; s < segments; s++) {
      const a = base + i * (segments + 1) + s, b = a + segments + 1;
      this.quad(a, a + 1, b + 1, b);
    }
    return this;
  }
  // Closed rings stacked along any direction: rings[i] is a list of points. Normals are averaged.
  // With colorAt, every strip owns its vertices, so painted bands keep a crisp edge.
  bandedLoft(rings, colorAt) {
    let run = 0; const cols = rings[0].length;
    for (let i = 0; i < rings.length - 1; i++) {
      const a = rings[i], b = rings[i + 1], len = V3.length(V3.sub(b[0], a[0])); let around = 0;
      for (let j = 0; j < cols - 1; j++) {
        const wide = V3.length(V3.sub(a[j + 1], a[j])), slope = (r, k) => V3.cross(V3.sub(r[Math.min(cols - 1, k + 1)], r[Math.max(0, k - 1)]), V3.sub(rings[Math.min(rings.length - 1, i + 2)][k], rings[Math.max(0, i - 1)][k]));
        this.color = colorAt((i + 0.5) / (rings.length - 1), (j + 0.5) / (cols - 1)); this.quad(this.vertex(a[j], slope(a, j), run, around), this.vertex(a[j + 1], slope(a, j + 1), run, around + wide), this.vertex(b[j + 1], slope(b, j + 1), run + len, around + wide), this.vertex(b[j], slope(b, j), run + len, around)); around += wide;
      }
      run += len;
    }
    return this;
  }
  loft(rings, closed = true, flip = false, colorAt = null) {
    const cols = rings[0].length, base = this.count, at = (i, j) => rings[i][closed ? (j + cols) % cols : clamp(j, 0, cols - 1)];
    let run = 0;
    for (let i = 0; i < rings.length; i++) {
      if (i) run += V3.length(V3.sub(rings[i][0], rings[i - 1][0]));
      let around = 0;
      for (let j = 0; j < cols + (closed ? 1 : 0); j++) {
        const du = V3.sub(at(i, j + 1), at(i, j - 1)), dv = V3.sub(rings[Math.min(rings.length - 1, i + 1)][j % cols], rings[Math.max(0, i - 1)][j % cols]);
        let n = V3.cross(du, dv); if (flip) n = V3.scale(n, -1);
        if (j) around += V3.length(V3.sub(at(i, j), at(i, j - 1)));
        if (colorAt) this.color = colorAt(i / (rings.length - 1), j / cols, at(i, j));
        this.vertex(at(i, j), n, run, around);
      }
    }
    const w = cols + (closed ? 1 : 0);
    for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < w - 1; j++) {
      const a = base + i * w + j, b = a + w;
      flip ? this.quad(a, b, b + 1, a + 1) : this.quad(a, a + 1, b + 1, b);
    }
    return this;
  }
  // Two-sided sheet from a function (u,v) => [x,y,z]; used for sails, awnings, flags and coat tails.
  sheet(fn, nu, nv, swayAt = null, colorAt = null) {
    for (const side of [1, -1]) {
      const base = this.count, e = 0.01;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
        const u = i / nu, v = j / nv, p = fn(u, v);
        const n = V3.scale(V3.cross(V3.sub(fn(Math.min(1, u + e), v), fn(Math.max(0, u - e), v)), V3.sub(fn(u, Math.min(1, v + e)), fn(u, Math.max(0, v - e)))), side);
        if (colorAt) this.color = colorAt(u, v);
        const nn = V3.normalize(n);
        this.vertex(V3.add(p, V3.scale(nn, 0.006)), n, u, v, 1, typeof swayAt === 'function' ? swayAt(u, v) : swayAt ?? this.swayAmount);
      }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
        const a = base + j * (nu + 1) + i, b = a + nu + 1;
        side > 0 ? this.quad(a, a + 1, b + 1, b) : this.quad(a, b, b + 1, a + 1);
      }
    }
    return this;
  }
  // Boat hull lying along Z, keel down, deck rim at y=0. fullness shapes the bow and stern.
  hull(length, beam, depth, { bow = 2.2, stern = 5, sheer = 0.12, rows = 18, cols = 28, colorAt = null, inside = true } = {}) {
    const rings = [];
    for (let i = 0; i <= rows; i++) {
      const t = i / rows, z = (t - 0.5) * length;
      const fore = 1 - Math.pow(t, bow), aft = 1 - Math.pow(1 - t, stern) * 0.55;
      const half = beam / 2 * Math.max(0.015, Math.min(1, fore * 1.35) * aft), keel = depth * (0.55 + 0.45 * Math.min(1, fore * 2.2));
      const lift = sheer * length * Math.pow(Math.abs(t - 0.42) * 1.5, 2.4) * 0.5, ring = [];
      for (let j = 0; j <= cols; j++) {
        const a = Math.PI * (0.5 - 0.5 * Math.cos(j / cols * Math.PI) * 0.35 - 0.65 * (0.5 - j / cols)), flare = Math.pow(Math.abs(Math.cos(a)), 0.62) * Math.sign(Math.cos(a));
        ring.push([-flare * half, lift - Math.pow(Math.sin(a), 0.8) * (keel + lift), z + (t > 0.9 ? Math.cos(a - Math.PI / 2) * -0.25 * (t - 0.9) * length * 0.4 : 0)]);
      }
      rings.push(ring);
    }
    colorAt ? this.bandedLoft(rings, colorAt) : this.loft(rings, false, false);
    if (inside) this.loft(rings.map((r) => r.map((p) => [p[0] * 0.94, p[1] * 0.94, p[2] * 0.985])), false, true, colorAt && (() => [0.32, 0.23, 0.17]));
    return rings;
  }
  // Spoked wheel in the YZ plane, axle along X.
  spokedWheel(radius, width, spokes = 10, rim = 0.09) {
    const ring = [];
    for (let i = 0; i <= 28; i++) { const a = i / 28 * TAU; ring.push([0, Math.sin(a) * radius, Math.cos(a) * radius]); }
    this.tube(ring, rim, 6, width / rim / 2 > 1 ? 1 : 1);
    this.push(M4.rotateZ(Math.PI / 2), M4.translate(0, -width * 0.8, 0)); this.cylinder(rim * 1.9, rim * 1.9, width * 1.6, 10); this.pop();
    for (let i = 0; i < spokes; i++) { const a = i / spokes * TAU; this.beam([0, 0, 0], [0, Math.sin(a) * radius, Math.cos(a) * radius], rim * 0.55); }
    return this;
  }
  // Weathered rock column with ledges: stacked noisy rings, wide at the foot.
  rockColumn(radius, height, seed, { segments = 20, rows = 16, lean = 0, top = 0.55, squash = 1 } = {}) {
    const rings = [];
    for (let i = 0; i <= rows; i++) {
      const t = i / rows, y = height * t, ledge = 1 + 0.16 * Math.sin(t * 17 + seed) + 0.1 * (hashCell(i, seed * 13 | 0) - 0.5);
      const width = radius * lerp(1.25, top, Math.pow(t, 0.7)) * ledge * (t > 0.96 ? 0.72 : 1), ring = [];
      for (let s = 0; s < segments; s++) {
        const a = s / segments * TAU, n = fractalNoise(Math.sin(a) * 1.6 + seed * 3.7, Math.cos(a) * 1.6 + t * 1.7 + seed, 3);
        const w = width * (0.72 + n * 0.62);
        ring.push([Math.sin(a) * w + lean * t * t * height, y - (t === 0 ? 2 : 0), Math.cos(a) * w * squash]);
      }
      rings.push(ring);
    }
    const last = rings[rows]; let cx = 0, cz = 0;
    for (const p of last) { cx += p[0] / segments; cz += p[2] / segments; }
    rings.push(last.map((p) => [lerp(p[0], cx, 0.97), p[1] + radius * 0.05, lerp(p[2], cz, 0.97)]));
    return this.loft(rings, true);
  }

  bake(device) {
    const n = this.count, buffer = new ArrayBuffer(n * 32), f = new Float32Array(buffer), b = new Int8Array(buffer), ub = new Uint8Array(buffer);
    const src = this.vertices, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (let i = 0; i < n; i++) {
      const s = i * 15, w = i * 8, o = i * 32;
      for (let k = 0; k < 3; k++) { const p = src[s + k]; f[w + k] = p; if (p < lo[k]) lo[k] = p; if (p > hi[k]) hi[k] = p; b[o + 12 + k] = clamp(Math.round(src[s + 3 + k] * 127), -127, 127); }
      ub[o + 16] = saturate(src[s + 6]) * 255; ub[o + 17] = saturate(src[s + 7]) * 255; ub[o + 18] = saturate(src[s + 8]) * 255; ub[o + 19] = saturate(src[s + 9]) * 255;
      ub[o + 20] = src[s + 10]; ub[o + 21] = src[s + 11]; ub[o + 22] = saturate(src[s + 12]) * 255;
      f[w + 6] = src[s + 13]; f[w + 7] = src[s + 14];
    }
    const center = [0, 1, 2].map((k) => (lo[k] + hi[k]) / 2), radius = Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2;
    return device.createMesh(buffer, new Uint32Array(this.indices), { center, radius, lo, hi });
  }
}

const forgeMesh = (device, draw, thrift = 1) => { const forge = new MeshForge(); forge.thrift = thrift; draw(forge); return forge.bake(device); };
