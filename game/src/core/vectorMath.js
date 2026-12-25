// Small maths kit shared by every system. Y is up, X is east, Z is south.
// A heading (yaw) of 0 faces +Z; rotating by yaw maps (0,0,1) to (sin yaw, 0, cos yaw).
'use strict';

const TAU = Math.PI * 2;
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const saturate = (v) => clamp(v, 0, 1);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth01 = (t) => { t = saturate(t); return t * t * (3 - 2 * t); };
const smoothstep = (a, b, v) => smooth01((v - a) / (b - a));
const damp = (current, target, rate, dt) => lerp(target, current, Math.exp(-rate * dt));
const angleDelta = (from, to) => {
  let d = (to - from) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
};
const dampAngle = (a, b, rate, dt) => a + angleDelta(a, b) * (1 - Math.exp(-rate * dt));
const headingTo = (ax, az, bx, bz) => Math.atan2(bx - ax, bz - az);
const mixColor = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

const V3 = {
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  scale: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  length: (a) => Math.hypot(a[0], a[1], a[2]),
  normalize: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  lerp: (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)],
};

// Column-major 4x4 matrices, ready for uniformMatrix4fv.
const M4 = {
  identity() { return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); },
  multiply(a, b, out = new Float32Array(16)) {
    for (let c = 0; c < 4; c++) {
      const b0 = b[c * 4], b1 = b[c * 4 + 1], b2 = b[c * 4 + 2], b3 = b[c * 4 + 3];
      for (let r = 0; r < 4; r++) out[c * 4 + r] = a[r] * b0 + a[4 + r] * b1 + a[8 + r] * b2 + a[12 + r] * b3;
    }
    return out;
  },
  chain(...list) { return list.reduce((a, b) => M4.multiply(a, b)); },
  translate(x, y, z) { const m = M4.identity(); m[12] = x; m[13] = y; m[14] = z; return m; },
  scale(x, y = x, z = x) { const m = M4.identity(); m[0] = x; m[5] = y; m[10] = z; return m; },
  rotateX(a) { const c = Math.cos(a), s = Math.sin(a); const m = M4.identity(); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; },
  rotateY(a) { const c = Math.cos(a), s = Math.sin(a); const m = M4.identity(); m[0] = c; m[2] = -s; m[8] = s; m[10] = c; return m; },
  rotateZ(a) { const c = Math.cos(a), s = Math.sin(a); const m = M4.identity(); m[0] = c; m[1] = s; m[4] = -s; m[5] = c; return m; },
  place(x, y, z, yaw = 0, s = 1) { const m = M4.rotateY(yaw); for (let i = 0; i < 12; i++) m[i] *= s; m[12] = x; m[13] = y; m[14] = z; return m; },
  perspective(fovY, aspect, near, far) {
    const f = 1 / Math.tan(fovY / 2), m = new Float32Array(16);
    m[0] = f / aspect; m[5] = f; m[10] = (far + near) / (near - far); m[11] = -1; m[14] = 2 * far * near / (near - far);
    return m;
  },
  ortho(l, r, b, t, n, f) {
    const m = M4.identity();
    m[0] = 2 / (r - l); m[5] = 2 / (t - b); m[10] = -2 / (f - n);
    m[12] = -(r + l) / (r - l); m[13] = -(t + b) / (t - b); m[14] = -(f + n) / (f - n);
    return m;
  },
  lookAt(eye, target, up = [0, 1, 0]) {
    const z = V3.normalize(V3.sub(eye, target)), x = V3.normalize(V3.cross(up, z)), y = V3.cross(z, x);
    return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0,
      -V3.dot(x, eye), -V3.dot(y, eye), -V3.dot(z, eye), 1]);
  },
  invert(m) {
    const o = new Float32Array(16);
    const a = m[0], b = m[1], c = m[2], d = m[3], e = m[4], f = m[5], g = m[6], h = m[7];
    const i = m[8], j = m[9], k = m[10], l = m[11], n = m[12], p = m[13], q = m[14], r = m[15];
    const t0 = a * f - b * e, t1 = a * g - c * e, t2 = a * h - d * e, t3 = b * g - c * f, t4 = b * h - d * f, t5 = c * h - d * g;
    const s0 = i * p - j * n, s1 = i * q - k * n, s2 = i * r - l * n, s3 = j * q - k * p, s4 = j * r - l * p, s5 = k * r - l * q;
    const det = 1 / (t0 * s5 - t1 * s4 + t2 * s3 + t3 * s2 - t4 * s1 + t5 * s0);
    o[0] = (f * s5 - g * s4 + h * s3) * det; o[1] = (c * s4 - b * s5 - d * s3) * det;
    o[2] = (p * t5 - q * t4 + r * t3) * det; o[3] = (k * t4 - j * t5 - l * t3) * det;
    o[4] = (g * s2 - e * s5 - h * s1) * det; o[5] = (a * s5 - c * s2 + d * s1) * det;
    o[6] = (q * t2 - n * t5 - r * t1) * det; o[7] = (i * t5 - k * t2 + l * t1) * det;
    o[8] = (e * s4 - f * s2 + h * s0) * det; o[9] = (b * s2 - a * s4 - d * s0) * det;
    o[10] = (n * t4 - p * t2 + r * t0) * det; o[11] = (j * t2 - i * t4 - l * t0) * det;
    o[12] = (f * s1 - e * s3 - g * s0) * det; o[13] = (a * s3 - b * s1 + c * s0) * det;
    o[14] = (p * t1 - n * t3 - q * t0) * det; o[15] = (i * t3 - j * t1 + k * t0) * det;
    return o;
  },
  point(m, p) {
    return [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13],
      m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]];
  },
  direction(m, p) {
    return [m[0] * p[0] + m[4] * p[1] + m[8] * p[2], m[1] * p[0] + m[5] * p[1] + m[9] * p[2], m[2] * p[0] + m[6] * p[1] + m[10] * p[2]];
  },
  project(m, p) {
    const w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15], q = M4.point(m, p);
    return [q[0] / w, q[1] / w, q[2] / w, w];
  },
};

// Six inward planes of a view-projection matrix, for culling chunks and landmarks.
function frustumPlanes(vp) {
  const planes = [];
  for (let axis = 0; axis < 3; axis++) {
    for (const sign of [1, -1]) {
      const p = [0, 1, 2, 3].map((c) => vp[c * 4 + 3] + sign * vp[c * 4 + axis]);
      const l = Math.hypot(p[0], p[1], p[2]);
      planes.push(p.map((v) => v / l));
    }
  }
  return planes;
}
function sphereInFrustum(planes, x, y, z, radius) {
  for (const p of planes) if (p[0] * x + p[1] * y + p[2] * z + p[3] < -radius) return false;
  return true;
}

// Closest approach of a point to a polyline: distance, fraction along it, and the segment heading.
function nearestOnPath(points, x, z) {
  let best = { distance: Infinity, along: 0, x: 0, z: 0, heading: 0 }, run = 0, total = 0;
  for (let i = 1; i < points.length; i++) total += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  for (let i = 1; i < points.length; i++) {
    const [ax, az] = points[i - 1], [bx, bz] = points[i], dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz) || 1;
    const t = saturate(((x - ax) * dx + (z - az) * dz) / (len * len)), px = ax + dx * t, pz = az + dz * t;
    const d = Math.hypot(x - px, z - pz);
    if (d < best.distance) best = { distance: d, along: (run + len * t) / total, x: px, z: pz, heading: Math.atan2(dx, dz) };
    run += len;
  }
  best.length = total;
  return best;
}

// Catmull-Rom smoothing for routes and tubes.
function smoothPath(points, steps = 8) {
  const out = [];
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)], p1 = points[i], p2 = points[i + 1], p3 = points[Math.min(points.length - 1, i + 2)];
    for (let s = 0; s < steps; s++) {
      const t = s / steps, t2 = t * t, t3 = t2 * t;
      out.push(p1.map((_, k) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t3)));
    }
  }
  out.push(points[points.length - 1].slice());
  return out;
}
