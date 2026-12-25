// The heart of Keelhaven: a compass laid in coloured stone, washing on the lines, fish on the racks, nets waiting for a tide.
'use strict';

const SQUARE = { x: -576, z: 533, radius: 19 };

// Paving stones follow the ground, each one its own small slab, coloured by where it falls in the pattern.
function layCompassPaving(site) {
  const f = site.forge, r = site.random, tone = (a, d) => {
    const point = Math.abs(((a / TAU * 8 + 0.5) % 1 + 1) % 1 - 0.5) * 2, main = Math.round(a / TAU * 8) % 2 === 0, reach = main ? 13.5 : 8.5; // eight points, four long and four short
    if (d < 1.6) return 0xdda235; if (point < 0.72 * (1 - d / reach) * (main ? 1 : 0.8)) return main ? 0xb8472a : 0x2f8a8c; if (d > 14 && d < 15.6) return Math.floor(a / TAU * 64) % 2 ? 0x2e3f74 : 0xefe3cc; if (d > 16.6) return [0xc9b592, 0xbda784, 0xd3c09c][Math.floor(r() * 3)]; return [0xe9dcc0, 0xdfd0b0, 0xefe5cd][Math.floor(r() * 3)];
  };
  for (let ring = 0; ring < 26; ring++) {
    const d0 = 0.35 + ring * 0.72, d1 = d0 + 0.66, count = Math.max(16, Math.round(d0 * 6.6 / 8) * 8); if (d1 > SQUARE.radius) break;
    for (let i = 0; i < count; i++) { if (d0 > 16.6 && r() < (d0 - 16) * 0.22) continue; const gap = 0.03 / Math.max(d0, 0.6), a0 = i / count * TAU + gap, a1 = (i + 1) / count * TAU - gap, at = (a, d) => { const x = SQUARE.x + Math.sin(a) * d, z = SQUARE.z + Math.cos(a) * d; return [x, site.ground(x, z) + 0.05, z]; }; f.paint(tone((a0 + a1) / 2, (d0 + d1) / 2), SURFACE.plaster, 0.05); f.face(at(a0, d1), at(a1, d1), at(a1, d0), at(a0, d0), 0.7, 0.7); }
  }
}
function layPath(site, points, width) { // loose flags from the square to the water stairs
  const f = site.forge, r = site.random, path = smoothPath(points, 10); for (let i = 1; i < path.length; i++) { const [ax, az] = path[i - 1], [bx, bz] = path[i], len = Math.hypot(bx - ax, bz - az), yaw = headingTo(ax, az, bx, bz), rows = Math.max(1, Math.round(len / 0.85));
    for (let k = 0; k < rows; k++) for (let s = 0; s < 4; s++) { if (r() < 0.13) continue; const t = (k + 0.5) / rows, off = (s - 1.5) * width / 4, cx = lerp(ax, bx, t) + Math.cos(yaw) * off, cz = lerp(az, bz, t) - Math.sin(yaw) * off, w = width / 8 - 0.04, d = 0.36, turn = yaw + (r() - 0.5) * 0.12, p = (u, v) => { const x = cx + Math.cos(turn) * u * w + Math.sin(turn) * v * d, z = cz - Math.sin(turn) * u * w + Math.cos(turn) * v * d; return [x, site.ground(x, z) + 0.05, z]; }; f.paint([0xd8c8a6, 0xc7b38f, 0xe2d5b8, 0xb9a68c][Math.floor(r() * 4)], SURFACE.plaster, 0.05); f.face(p(-1, 1), p(1, 1), p(1, -1), p(-1, -1), 0.8, 0.8); } }
}

function washingLine(site, a, b) {
  const f = site.forge, r = site.random, ya = site.ground(...a), yb = site.ground(...b), from = [a[0], ya + 3.1, a[1]], to = [b[0], yb + 3.1, b[1]], at = (t) => { const p = V3.lerp(from, to, t); p[1] -= Math.sin(t * Math.PI) * 0.45; return p; };
  f.paint(PAINT.tar, SURFACE.wood); for (const [p, y] of [[a, ya], [b, yb]]) { f.beam([p[0], y - 0.2, p[1]], [p[0], y + 3.25, p[1]], 0.12); site.blockCircle(p[0], p[1], 0.15); } f.paint(PAINT.tar, SURFACE.rope); f.tube([0, 0.25, 0.5, 0.75, 1].map(at), 0.018, 4);
  const len = V3.length(V3.sub(to, from)), n = Math.floor(len / 1.15); for (let i = 0; i < n; i++) { const t0 = (i + 0.14) / n, t1 = (i + 0.84) / n, drop = 0.9 + r() * 0.75; f.paint(r.pick([0xf4ecd8, 0xe2705a, 0x2f8a8c, 0xf4ecd8, 0xdda235, 0x6f86ad]), SURFACE.cloth); f.sheet((u, v) => { const p = at(lerp(t0, t1, u)); p[1] -= v * drop; return p; }, 3, 5, (u, v) => v * 0.2); }
}
function fishRack(site, x, z, yaw) {
  const f = site.forge, r = site.random; f.push(M4.place(x, site.ground(x, z), z, yaw)); f.paint(PAINT.oak, SURFACE.wood); for (const s of [-1, 1]) { f.beam([s * 1.9, 0, -0.7], [s * 1.9, 2.3, 0], 0.11); f.beam([s * 1.9, 0, 0.7], [s * 1.9, 2.3, 0], 0.11); } for (const y of [2.2, 1.35]) f.beam([-2.05, y, 0], [2.05, y, 0], 0.08);
  for (const y of [2.1, 1.25]) for (let i = 0; i < 9; i++) { f.paint([0xc9b9a0, 0xb98a6a, 0x9fb7bd][Math.floor(r() * 3)], SURFACE.plain, 0.35); f.push(M4.translate(-1.68 + i * 0.42, y - 0.34, 0), M4.rotateY(r() * 0.8)); f.ellipsoid(0.05, 0.28, 0.12, 8, 7); f.push(M4.translate(0, -0.3, 0)).box(0.02, 0.12, 0.2, 1, 0.3).pop(); f.pop(); } f.pop(); site.blockBox(x, z, 4, 0.8, yaw, site.ground(x, z) + 2.4);
}
function netHeap(site, x, z) { // nets heaped with their cork and glass
  const f = site.forge, r = site.random; f.push(M4.translate(x, site.ground(x, z), z)); f.paint(0x5d7f78, SURFACE.rope).ellipsoid(1.05, 0.5, 0.85, 12, 7); for (let i = 0; i < 5; i++) { const ring = [], a = r() * TAU, w = 0.5 + r() * 0.4; for (let k = 0; k <= 14; k++) ring.push([Math.sin(k / 14 * TAU) * w + Math.sin(a) * 0.2, 0.36 + Math.sin(k + a) * 0.09, Math.cos(k / 14 * TAU) * w * 0.8]); f.tube(ring, 0.035, 5); } for (let i = 0; i < 6; i++) { f.paint(i % 2 ? 0xe2705a : 0x2f9a86, i % 2 ? SURFACE.paint : SURFACE.brass, 0.7); f.push(M4.translate(Math.sin(i * 1.3) * 0.75, 0.42, Math.cos(i * 1.3) * 0.6)).ellipsoid(0.15, 0.15, 0.15, 10, 7).pop(); } f.pop(); site.blockCircle(x, z, 0.9, site.ground(x, z) + 0.7);
}
function handcart(site, x, z, yaw, load) {
  const f = site.forge, r = site.random; f.push(M4.place(x, site.ground(x, z), z, yaw)); f.paint(PAINT.teal, SURFACE.paint); f.push(M4.translate(0, 0.62, 0)).box(1.2, 0.42, 1.9, 1.1).pop(); f.paint(PAINT.oak, SURFACE.wood); for (const s of [-1, 1]) f.beam([s * 0.5, 0.75, 0.9], [s * 0.42, 0.95, 2.3], 0.08); f.beam([-0.5, 0.95, 2.25], [0.5, 0.95, 2.25], 0.07); for (const s of [-1, 1]) f.push(M4.translate(s * 0.78, 0.55, -0.1)).spokedWheel(0.52, 0.1, 8, 0.06).pop();
  for (let i = 0; i < 16; i++) { f.paint(r.pick(load), SURFACE.plain, 0.25); f.push(M4.translate((i % 4 - 1.5) * 0.28, 1.08 + (i > 11 ? 0.18 : 0), (Math.floor(i / 4) - 1.5) * 0.4)).ellipsoid(0.17, 0.16, 0.18, 8, 6).pop(); } f.pop(); site.blockBox(x, z, 1.6, 2.2, yaw, site.ground(x, z) + 1.2);
}
function anchorMonument(site, x, z, yaw) { // the last anchor weighed here
  const f = site.forge; f.push(M4.place(x, site.ground(x, z) - 0.1, z, yaw)); f.paint(PAINT.stone, SURFACE.plaster).lathe([[1.7, 0], [1.6, 0.35], [1.25, 0.4], [1.2, 0.8], [0.02, 0.82]], 8); f.paint(0x3f4a55, SURFACE.brass, 0.4); f.push(M4.translate(0, 0.8, 0), M4.rotateX(-0.16)); f.beam([0, 0.2, 0], [0, 3.6, 0], 0.24); f.beam([-0.95, 3.1, 0], [0.95, 3.1, 0], 0.18); const ring = [], arms = []; for (let i = 0; i <= 16; i++) ring.push([Math.sin(i / 16 * TAU) * 0.32, 3.95 + Math.cos(i / 16 * TAU) * 0.32, 0]); f.tube(ring, 0.07, 7); for (let i = 0; i <= 12; i++) { const a = lerp(-1.15, 1.15, i / 12); arms.push([Math.sin(a) * 1.35, 1.45 - Math.cos(a) * 1.3, 0]); } f.tube(arms, 0.14, 8); for (const s of [-1, 1]) f.push(M4.translate(s * 1.22, 0.98, 0), M4.rotateZ(s * 0.5)).box(0.5, 0.6, 0.12, 0.2, 1).pop(); f.pop().pop(); site.blockCircle(x, z, 1.7);
}
function bench(site, x, z, yaw) { const f = site.forge; f.push(M4.place(x, site.ground(x, z), z, yaw)); f.paint(PAINT.coral, SURFACE.paint); f.push(M4.translate(0, 0.45, 0)).box(1.9, 0.08, 0.5).pop(); f.push(M4.translate(0, 0.62, -0.24)).box(1.9, 0.42, 0.06).pop(); f.paint(PAINT.tar, SURFACE.wood); for (const s of [-1, 1]) f.push(M4.translate(s * 0.75, 0, 0)).box(0.1, 0.46, 0.44).pop(); f.pop(); site.blockBox(x, z, 1.9, 0.55, yaw, site.ground(x, z) + 1); }

function buildTownSquare(site) {
  layCompassPaving(site); layPath(site, [[-563, 521], [-556, 505], [-549, 495], [-552, 487]], 4.2); layPath(site, [[-549, 497], [-536, 489], [-526, 482], [-514, 470], [-496, 458]], 4);
  washingLine(site, [-598, 545], [-589, 554]); washingLine(site, [-561, 551], [-552, 543]); washingLine(site, [-547, 531], [-546, 522]);
  fishRack(site, -541, 484, 0.7); fishRack(site, -544, 478.5, 0.7); fishRack(site, -512, 484, -0.4); netHeap(site, -546.5, 484); netHeap(site, -530, 496); netHeap(site, -515, 460); netHeap(site, -566, 500);
  handcart(site, -567, 526, 2.3, [0xe8a13a, 0xd9502f]); handcart(site, -541, 499.5, -0.7, [0x9fb7bd, 0xc7a7a0]); handcart(site, -588, 521, 0.6, [0x7d9a72, 0xa9bd6a]); anchorMonument(site, -564.5, 508, 0.9); bench(site, -570, 517.5, 0.2); bench(site, -561, 535, -1.6); bench(site, -590, 541.5, 1.5);
}
