// Keelhaven: a harbour town roofed with its own upturned fishing fleet.
'use strict';

function hullHouse(site, x, z, yaw, { w = 7, d = 9, h = 3.4, paint = PAINT.teal, wall = PAINT.cream, upper = false, awning = null } = {}) {
  const f = site.forge, y = Math.min(site.ground(x, z), site.ground(x + 3, z + 3), site.ground(x - 3, z - 3)) - 0.2, tall = upper ? h + 2.7 : h;
  f.push(M4.place(x, y, z, yaw));
  f.paint(PAINT.stone, SURFACE.plaster); f.push(M4.translate(0, -1.2, 0)).box(w + 0.5, 1.65, d + 0.5, 0.98).pop();
  f.paint(wall, SURFACE.plaster); f.push(M4.translate(0, 0.4, 0)).box(w, tall, d, 0.97).pop();
  f.paint(PAINT.tar, SURFACE.wood); for (const sx of [-1, 1]) for (const sz of [-1, 1]) f.beam([sx * w * 0.49, 0.3, sz * d * 0.49], [sx * w * 0.478, tall + 0.4, sz * d * 0.478], 0.26);
  if (upper) { f.push(M4.translate(0, h + 0.35, 0)).box(w + 0.35, 0.24, d + 0.35).pop(); }
  // roof: an old boat, keel to the sky
  f.push(M4.translate(0, tall + 0.25, 0), M4.rotateZ(Math.PI)); f.paint(paint, SURFACE.paint); f.hull(d * 1.42, w * 1.36, w * 0.60, { colorAt: site.hullPaint(paint, site.random() < 0.5 ? PAINT.rust : PAINT.tar), inside: false, stern: 7, sheer: 0.05 }); f.pop();
  f.paint(PAINT.tar, SURFACE.wood); f.beam([0, tall + 0.2 + w * 0.59, -d * 0.62], [0, tall + 0.25 + w * 0.60, d * 0.42], 0.24);
  // front: door, windows, lamp
  f.push(M4.translate(0, 0.4, d / 2 - 0.02)); f.paint(site.random.pick([PAINT.rust, PAINT.indigo, PAINT.sage, PAINT.mustard]), SURFACE.wood).box(1.25, 2.25, 0.14); f.paint(PAINT.cream, SURFACE.wood); f.push(M4.translate(0, 2.25, 0)).box(1.65, 0.2, 0.26).pop();
  for (const s of [-1, 1]) f.at(s * w * 0.31, 1.0, 0, 0, () => site.window(1.15, 1.15)); if (upper) for (const s of [-1, 0, 1]) f.at(s * w * 0.29, 3.35, -0.06, 0, () => site.window(0.95, 1.2)); f.pop();
  for (const side of [-1, 1]) for (const t of [-0.24, 0.2]) f.at(side * w * 0.495, 1.4, t * d, side * Math.PI / 2, () => site.window(1, 1.1));
  f.paint(PAINT.stone, SURFACE.plaster); f.push(M4.translate(0, -0.5, d / 2 + 0.6)).box(1.9, 0.75, 1.0).pop();
  f.paint(PAINT.slate, SURFACE.brass); f.push(M4.translate(w * 0.24, tall + w * 0.26, -d * 0.2)).cylinder(0.2, 0.2, 2.3, 8); f.push(M4.translate(0, 2.3, 0)).lathe([[0.36, 0], [0.04, 0.34]], 8).pop().pop();
  if (awning) { f.push(M4.translate(0, 0.1, d / 2 + 1.6)); site.awning(w * 0.9, 2.6, 2.75, awning[0], awning[1]); f.pop(); }
  const lamp = M4.point(f.matrix, [1.15, 2.5, d / 2 + 0.3]); f.push(M4.translate(1.15, 2.3, d / 2 + 0.25)); f.paint(0xffd08a, SURFACE.lamp).ellipsoid(0.13, 0.2, 0.13, 8, 6); f.pop(); site.lamp(...lamp, 13);
  f.pop(); site.blockBox(x, z, w + 0.3, d + 0.3, yaw);
}

function marketStall(site, x, z, yaw, a, b, goods) {
  const f = site.forge, y = site.ground(x, z); f.push(M4.place(x, y, z, yaw)); site.awning(3.6, 2.5, 2.7, a, b);
  f.paint(PAINT.pale, SURFACE.wood); f.push(M4.translate(0, 0, 0.3)).box(3.2, 0.92, 1.1).pop(); f.push(M4.translate(0, 0.92, 0.3)).box(3.4, 0.08, 1.3).pop();
  for (let i = 0; i < 15; i++) { f.paint(site.random.pick(goods), SURFACE.plain, 0.25); f.push(M4.translate(-1.45 + (i % 5) * 0.72 + site.random() * 0.1, 1.08, 0 + Math.floor(i / 5) * 0.34)); f.ellipsoid(0.17, 0.14, 0.17, 8, 5); f.pop(); } f.pop();
  site.blockBox(x, z, 3.4, 1.9, yaw, y + 1.2);
}

function harbourTower(site, x, z, yaw) {
  const f = site.forge, y = site.ground(x, z) - 0.3; f.push(M4.place(x, y, z, yaw));
  f.paint(PAINT.stone, SURFACE.plaster).box(6.4, 1.2, 6.4, 0.95); f.paint(PAINT.cream, SURFACE.plaster); f.push(M4.translate(0, 1.2, 0)).box(5.2, 10.5, 5.2, 0.82).pop();
  f.paint(PAINT.tar, SURFACE.wood); f.push(M4.translate(0, 11.6, 0)).box(6, 0.4, 6).pop();
  for (let i = 0; i < 4; i++) { f.push(M4.rotateY(i * Math.PI / 2)); f.beam([-2.9, 12.0, 2.9], [2.9, 12.0, 2.9], 0.12); f.beam([-2.9, 12.9, 2.9], [2.9, 12.9, 2.9], 0.12); for (const s of [-1, -0.33, 0.33, 1]) f.beam([s * 2.9, 11.9, 2.9], [s * 2.9, 13, 2.9], 0.1);
    f.at(0, 4.2, 2.42, 0, () => site.window(1.1, 1.6)); f.push(M4.translate(0, 8.9, 2.24)); f.paint(PAINT.brass, SURFACE.brass); const ring = []; for (let k = 0; k <= 24; k++) ring.push([Math.sin(k / 24 * TAU) * 1.12, Math.cos(k / 24 * TAU) * 1.12, 0.1]); f.tube(ring, 0.11, 6);
    f.push(M4.rotateX(Math.PI / 2)); f.paint(PAINT.cream, SURFACE.lamp).disc(1.08, 0.08, 24); f.pop(); f.paint(PAINT.tar, SURFACE.plain); f.beam([0, 0, 0.17], [0.32, 0.58, 0.17], 0.09); f.beam([0, 0, 0.17], [-0.14, -0.86, 0.17], 0.06); f.pop(); f.paint(PAINT.tar, SURFACE.wood); f.pop(); }
  f.paint(PAINT.rust, SURFACE.paint); f.push(M4.translate(0, 14.6, 0), M4.rotateZ(Math.PI)); f.hull(8.2, 6.4, 3.0, { colorAt: site.hullPaint(PAINT.rust, PAINT.indigo), inside: false }); f.pop();
  f.paint(PAINT.tar, SURFACE.wood); for (const sx of [-1, 1]) for (const sz of [-1, 1]) f.beam([sx * 2.3, 11.8, sz * 2.3], [sx * 2.2, 14.8, sz * 2.4], 0.2);
  f.paint(0xffd08a, SURFACE.lamp); f.push(M4.translate(0, 12.6, 0)).ellipsoid(0.5, 0.6, 0.5, 10, 7).pop(); f.pop();
  site.flag(x, y + 17.2, z, 5.4, PAINT.rust, PAINT.cream, 1.5); site.lamp(x, y + 12.6, z, 26); site.blockBox(x, z, 6.2, 6.2, yaw);
}

function cargoCrane(site, x, z, yaw, y) {
  const f = site.forge; f.push(M4.place(x, y, z, yaw)); f.paint(PAINT.oak, SURFACE.wood); f.beam([0, 0, 0], [0, 6.4, 0], 0.42); f.beam([0, 5.2, 0], [0, 8.6, 4.8], 0.28); f.beam([0, 1.6, 0], [0, 6.8, 2.6], 0.2); f.beam([0, 6.3, 0], [0, 8.5, 4.6], 0.08);
  f.paint(PAINT.tar, SURFACE.rope); f.tube([[0, 8.5, 4.7], [0, 4, 4.7]], 0.04, 5); f.paint(PAINT.pale, SURFACE.wood); f.push(M4.translate(0, 2.8, 4.7), M4.rotateY(0.5)).box(1.2, 1.1, 1.2).pop(); f.pop(); site.blockCircle(x, z, 0.4);
}

function buildKeelhaven(site) {
  const cx = -578, cz = 534, open = Math.atan2(70, -64), r = site.random;
  const paints = [PAINT.teal, PAINT.rust, PAINT.mustard, PAINT.indigo, PAINT.sage, PAINT.coral, PAINT.teal, PAINT.plum, PAINT.mustard], walls = [PAINT.cream, 0xe8c9a4, 0xd9e0d3, 0xefd9b8, 0xe3b79a];
  for (let i = 0; i < 9; i++) { const a = open + 0.86 + i * (TAU - 1.72) / 8, rad = 27 + (i % 2) * 3; hullHouse(site, cx + Math.sin(a) * rad, cz + Math.cos(a) * rad, a + Math.PI, { paint: paints[i], wall: walls[i % 5], upper: i % 2 === 1, w: 6.6 + (i % 3) * 0.7, awning: i % 4 === 2 ? [PAINT.rust, PAINT.cream] : i % 4 === 0 ? [PAINT.teal, PAINT.cream] : null }); }
  for (let i = 0; i < 11; i++) { const a = open + 1.12 + i * (TAU - 2.24) / 10, rad = 49 + (i % 3) * 5; hullHouse(site, cx + Math.sin(a) * rad, cz + Math.cos(a) * rad, a + Math.PI + (r() - 0.5) * 0.5, { paint: paints[(i * 4 + 1) % 9], wall: walls[(i + 2) % 5], upper: i % 2 === 0, w: 6.2 + r() * 1.6, d: 8 + r() * 2 }); }
  harbourTower(site, -556, 512, 0.5);
  const fruit = [0xd9502f, 0xe8a13a, 0xd8c24a], fish = [0x9fb7bd, 0xc7a7a0, 0x6f8f9b], cloth = [0x2f8a8c, 0xb8472a, 0xdda235, 0x7a3b5a];
  marketStall(site, -586, 528, 0.9, PAINT.rust, PAINT.cream, fruit); marketStall(site, -580, 541, 2.5, PAINT.teal, PAINT.cream, fish); marketStall(site, -570, 536, -2.2, PAINT.mustard, PAINT.cream, cloth); marketStall(site, -592, 538, 1.7, PAINT.indigo, PAINT.cream, fruit);
  // jetties that now stand over dry salt
  site.plankFloor(-556, 456, 4.4, 62, Math.atan2(-6, -62) + Math.PI, 2.6, 2.9); site.plankFloor(-524, 470, 3.8, 44, Math.atan2(-10, -44) + Math.PI, 2.5, 2.8);
  site.stairs(-529.3, 446.2, 3.2, Math.atan2(10, 44), 0, 2.5, 6.4, PAINT.oak, SURFACE.wood); site.stairs(-559.5, 422, 3.4, Math.atan2(6, 62), 0, 2.6, 6.8, PAINT.oak, SURFACE.wood);
  cargoCrane(site, -557.2, 436, -1.9, 2.6); cargoCrane(site, -521, 482, 1.4, 2.7);
  for (const [x, z, yaw, len, hex, tilt] of [[-543, 446, 0.3, 9, PAINT.teal, 0.3], [-574, 436, -0.5, 11, PAINT.mustard, -0.28], [-512, 440, 2.4, 7, PAINT.coral, 0.36], [-592, 458, 1.2, 8, PAINT.indigo, 0.22], [-470, 476, 0.9, 6, PAINT.sage, -0.3], [-604, 440, 0.2, 13, PAINT.rust, 0.2]]) site.strandedBoat(x, z, yaw, len, hex, tilt);
  for (const [x, z] of [[-566, 524], [-590, 520], [-590, 548], [-566, 546], [-546, 500], [-534, 486], [-557, 484], [-500, 462], [-516, 480]]) site.lampPost(x, z);
  for (const [x, z] of [[-551, 520], [-549.8, 521.2], [-562, 531], [-595, 527], [-574, 548], [-539, 492], [-540, 493.4]]) site.crate(x, z, 0.75 + r() * 0.4);
  for (const [x, z] of [[-553, 522], [-564, 533], [-588, 533], [-577, 526.4], [-536, 495], [-535, 493.8]]) site.barrel(x, z);
  const h = site.ground(-575, 532); // strings of flags across the square
  const mast = [-576, h + 9, 533]; site.forge.paint(PAINT.oak, SURFACE.wood); site.forge.push(M4.translate(-576, h - 0.2, 533)).cylinder(0.2, 0.12, 9.4, 8).pop(); site.blockCircle(-576, 533, 0.3);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.2; site.bunting(mast, [-576 + Math.sin(a) * 22, h + 4.8, 533 + Math.cos(a) * 22]); }
  site.flag(-552, 3, 486, 7, PAINT.teal); site.flag(-526, 3, 490, 7, PAINT.rust); site.flag(-498, 0, 446, 6.5, PAINT.mustard);
}
