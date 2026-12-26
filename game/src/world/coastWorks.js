// Things built (or carved) along the coast: Oum's terraces, the Windcomb, the Needles, Candle Rock and the Headgate.
'use strict';

const SLALOM = [0.655, 0.675, 0.695, 0.716, 0.737, 0.758, 0.779].map((t, i) => {
  const k = Math.round(t * (PILOT_LINE.length - 1)), a = PILOT_LINE[k], b = PILOT_LINE[k + 1], yaw = Math.atan2(b[0] - a[0], b[1] - a[1]), off = (i % 2 ? 1 : -1) * 6;
  return { x: a[0] + Math.cos(yaw) * off, z: a[1] - Math.sin(yaw) * off, yaw };
});
const VANES = [[598, -238], [592, -206], [592, -150], [600, -122]];
const PADDLES = [{ x: 560, z: 380, tone: 'white', hex: 0xf4efe2 }, { x: 552, z: 346, tone: 'rose', hex: 0xe38a8f }, { x: 572, z: 416, tone: 'jade', hex: 0x4fb394 }];
const HOIST = { foot: [-642, -392], top: [-676, -418] };
const DOOR = { x: 40, y: 15, z: -781, radius: 11 };

function buildTerraces(site) {
  const f = site.forge, r = site.random, tones = [0x54c4bb, 0x6fd0c4, 0xe79aa0, 0xf1c6a8, 0x3aa39c, 0xf2ece0, 0x4fb394, 0xd97f92], rows = [[106, 13], [90, 11], [75, 10], [60, 8], [46, 6], [32, 4]];
  rows.forEach(([rad, count], row) => { for (let i = 0; i < count; i++) {
    const a = -Math.PI / 2 + ((i + 0.5) / count - 0.5) * 2.5 + (row % 2) * 0.08, x = 690 + Math.sin(a) * rad * 1.1, z = 372 + Math.cos(a) * rad, R = 10.4 + r() * 2.4 - row * 0.25, y = site.ground(x, z) + 1.4 + r() * 0.5, seed = r() * 9;
    const wob = (ang) => 1 + 0.075 * Math.sin(ang * 3 + seed) + 0.05 * Math.sin(ang * 7 + seed * 2), skirt = (ang, h) => wob(ang) * (h < y - 0.6 ? 1 + 0.035 * Math.sin(ang * 26) : 1), stain = [0xe8ab96, 0x8fcfc6, 0xf0cb94, 0xe3a3b0, 0xa3d6c4, 0xeebfa2][(row * 2 + i) % 6]; // minerals colour each apron, so the hill can be told apart from miles off
    f.push(M4.translate(x, 0, z)); f.paint(stain, SURFACE.bone).lathe([[R * 0.70, y - 6], [R * 0.86, y - 2.6], [R * 0.95, y - 1.4]], 44, skirt); f.pop();
    f.push(M4.translate(x, 0, z)); f.paint(0xf6efe3, SURFACE.bone).lathe([[R * 0.93, y - 1.5], [R * 1.01, y - 0.5], [R * 1.05, y - 0.08], [R * 1.0, y], [R * 0.95, y - 0.06], [R * 0.92, y - 0.5]], 44, skirt); f.paint(tones[(row * 3 + i * 5) % 8], SURFACE.pool).lathe([[0.02, y - 0.17], [R * 0.95, y - 0.17]], 36, wob); f.pop(); site.blockCircle(x, z, R * 0.95, y - 0.4);
  } });
  for (let i = 0; i < 15; i++) { const x = 524 + r() * 40, z = 296 + i * 10.5 + r() * 4, h = 1.8 + r() * 1.8; if (Math.hypot(x - 536, z - 322) < 11) continue; f.push(M4.translate(x, site.ground(x, z) - 0.1, z)); f.paint(0xfbf6ee, SURFACE.plain).lathe([[h * 0.95, 0], [h * 0.5, h * 0.5], [0.05, h]], 14); f.pop(); site.blockCircle(x, z, h * 0.7); }
  hullHouse(site, 548, 276, -1.9, { paint: PAINT.coral, w: 6, d: 8 }); hullHouse(site, 566, 454, -1.0, { paint: PAINT.teal, w: 6, d: 8, awning: [PAINT.coral, PAINT.cream] }); hullHouse(site, 706, 380, -1.6, { paint: PAINT.mustard, w: 6.5, d: 8, upper: true });
  for (const p of PADDLES) { const y = site.ground(p.x, p.z); f.push(M4.place(p.x, y, p.z, -1.57)); f.paint(PAINT.oak, SURFACE.wood); for (const s of [-1, 1]) f.push(M4.translate(s * 0.9, -0.3, 0)).box(0.24, 3.1, 0.24).pop(); f.push(M4.translate(0, 2.7, 0)).box(2.4, 0.24, 0.34).pop(); f.paint(p.hex, SURFACE.paint).push(M4.translate(0, 0.1, 0)).box(1.5, 1.6, 0.14).pop(); f.pop(); site.flag(p.x + 1.8, y, p.z + 1.6, 4.6, p.hex, p.hex, 0.8); site.blockCircle(p.x, p.z, 0.9); }
  for (const [x, z] of [[542, 336], [556, 362], [558, 400], [550, 288]]) site.lampPost(x, z); site.flag(690, site.ground(690, 372), 372, 11, PAINT.teal, PAINT.cream, 1.8);
}

// The Rakers' Mill: a striped tower in the middle of the flats, tall enough to steer by from the far side of the sea.
const RAKERS_MILL = [100, 222];
function buildRakersMill(site) {
  const f = site.forge, [x, z] = RAKERS_MILL, y = site.ground(x, z) - 1.5, tall = 62, foot = 8.6, neck = 4.6, bands = 7, wide = (t) => lerp(foot, neck, Math.pow(t, 0.8));
  f.push(M4.translate(x, y, z));
  for (let i = 0; i < bands; i++) { const a = i / bands, b = (i + 1) / bands; f.paint(i % 2 ? PAINT.cream : 0xc23f2c, SURFACE.plaster).lathe([[wide(a), a * tall], [wide((a + b) / 2), (a + b) / 2 * tall], [wide(b), b * tall]], 28); }
  f.paint(PAINT.oak, SURFACE.wood).lathe([[neck, tall - 0.4], [neck + 2.6, tall], [neck + 2.7, tall + 0.5], [neck, tall + 0.6]], 28); for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; f.beam([Math.sin(a) * (neck + 2.4), tall + 0.5, Math.cos(a) * (neck + 2.4)], [Math.sin(a) * (neck + 2.4), tall + 2, Math.cos(a) * (neck + 2.4)], 0.16); }
  f.paint(PAINT.cream, SURFACE.plaster).lathe([[neck * 0.86, tall + 0.4], [neck * 0.86, tall + 6]], 24); f.paint(PAINT.teal, SURFACE.paint).lathe([[neck * 1.08, tall + 5.8], [neck * 1.0, tall + 8.6], [neck * 0.62, tall + 11.4], [0.5, tall + 13], [0.05, tall + 17]], 24);
  f.paint(PAINT.tar, SURFACE.wood); f.beam([0, tall + 3.6, 0], [-neck - 5.4, tall + 3.6, 0], 0.9);
  for (const [a, h] of [[0.12, 0.2], [0.34, 0.2], [0.56, 0.2], [0.78, 0.2]]) f.push(M4.translate(-wide(a) - 0.05, a * tall, 0), M4.rotateY(-Math.PI / 2)).box(1.7, 2.8, h * 2).pop();
  f.pop(); site.spinners.push({ at: [x - neck - 5, y + tall + 3.6, z], yaw: -Math.PI / 2, scale: 6.4, speed: 0.32 }); site.blockCircle(x, z, foot + 0.4); site.lamp(x - neck - 1, y + tall + 2, z, 40);
}

function buildWindcomb(site) {
  const f = site.forge;
  for (let i = 0; i < 12; i++) { // the great pipes, tallest in the middle
    const z = -190 + (i - 5.5) * 10, x = 664 + Math.sin(i * 1.7) * 2.5, y = site.ground(x, z) - 1, h = 15 + 24 * Math.pow(Math.sin((i + 0.8) / 12.6 * Math.PI), 0.8), rad = 1.05 + h * 0.022, path = [];
    for (let k = 0; k <= 16; k++) { const t = k / 16; path.push([x - Math.pow(t, 3) * h * 0.20, y + h * (t - 0.10 * t * t * t), z]); } f.paint(i % 3 === 1 ? 0x9a5c3c : i % 3 ? 0xcf9a4a : 0x6fa08d, SURFACE.brass, 0.6); f.tube(path, (t) => rad * (t < 0.86 ? 1 - t * 0.12 : 0.9 + (t - 0.86) * 5.2), 18); f.paint(0x1d1714, SURFACE.plain);
    f.push(M4.translate(x - 0.05, y + 4.6, z), M4.rotateY(-Math.PI / 2)).box(rad * 1.0, 1.3, rad * 2.08).pop(); f.paint(PAINT.stone, SURFACE.plaster); f.push(M4.translate(x, y - 1, z)).box(4.4, 3.4, 5.4, 0.86).pop(); f.paint(PAINT.brass, SURFACE.brass, 0.5); for (const t of [0.3, 0.62]) f.push(M4.translate(path[Math.round(t * 16)][0], path[Math.round(t * 16)][1], z)).lathe([[rad * 1.12, -0.3], [rad * 1.16, 0], [rad * 1.12, 0.3]], 16).pop(); site.blockCircle(x, z, 2.7);
  }
  f.paint(PAINT.oak, SURFACE.wood); for (let i = 0; i < 11; i++) { const z = -190 + (i - 5.5) * 10, y = site.ground(664, z); f.beam([665.6, y + 8.6, z], [665.6, site.ground(664, z + 10) + 8.6, z + 10], 0.36); f.beam([665.6, y + 12.4, z], [665.6, site.ground(664, z + 10) + 12.4, z + 10], 0.28); }
  for (const [x, z, s] of [[618, -262, 1.15], [612, -108, 1], [704, -112, 1.1], [708, -262, 1.2]]) { // cloth-sailed windpumps
    const y = site.ground(x, z) - 0.4; f.push(M4.translate(x, y, z)); f.paint(PAINT.cream, SURFACE.plaster).lathe([[3.4 * s, 0], [2.9 * s, 4 * s], [2.2 * s, 9.5 * s]], 14); f.paint(PAINT.rust, SURFACE.paint).lathe([[2.75 * s, 9.4 * s], [2.3 * s, 11 * s], [0.05, 12.9 * s]], 14); for (const a of [0, 2, 4]) f.at(Math.sin(a) * 2.85 * s, 3.6 * s, Math.cos(a) * 2.85 * s, a, () => site.window(0.9, 1.2)); f.pop();
    site.spinners.push({ at: [x - 3.1 * s, y + 9.7 * s, z], yaw: -Math.PI / 2, scale: s, speed: 0.9 }); f.paint(PAINT.tar, SURFACE.wood); f.beam([x, y + 9.7 * s, z], [x - 3.1 * s, y + 9.7 * s, z], 0.34); site.blockCircle(x, z, 3.5 * s);
  }
  for (const [x, z] of [[584, -166], [590, -224], [586, -132]]) site.lampPost(x, z); hullHouse(site, 626, -176, -1.57, { paint: PAINT.plum, w: 6.5, d: 8 }); site.flag(566, 0, -196, 8, PAINT.mustard, PAINT.cream, 1.3);
}

function buildNeedles(site) {
  const f = site.forge, r = seededRandom(77); f.paint(0xffffff, SURFACE.rock); let placed = 0, guard = 0;
  while (placed < 26 && guard++ < 600) { // spires crowd the road but never stand in it
    const a = r() * TAU, d = 24 + r() * 104, x = 205 + Math.sin(a) * d * 1.15, z = -165 + Math.cos(a) * d * 0.82, rad = 4.5 + r() * 7; if (nearestRoadDistance(x, z) < rad * 1.4 + 11 || Math.hypot(x - 150, z + 100) < rad + 14 || Math.hypot(x - 205, z + 162) < rad + 34) continue;
    const near = 1 - saturate((d - 24) / 104), h = 14 + near * 36 + r() * 16; f.push(M4.translate(x, 0, z)); f.rockColumn(rad, h, Math.floor(r() * 99), { lean: (r() - 0.5) * 0.16, top: 0.34 + r() * 0.3, rows: 18 }); f.pop(); site.blockCircle(x, z, rad * 1.18); placed++;
  }
  // the arch over the Pilot's Line
  const arch = []; for (let i = 0; i <= 26; i++) { const t = i / 26, a = t * Math.PI; arch.push([205 + Math.sin(t * 5) * 2.5, -3 + Math.sin(a) * 37 * (1 - 0.10 * Math.sin(t * 9)), -161 - Math.cos(a) * 31]); }
  f.tube(arch, (t) => 6.4 + 5.6 * Math.pow(Math.abs(t - 0.5) * 2, 2.2) + 1.5 * Math.sin(t * 23) + 0.9 * Math.sin(t * 51), 18, 0.86); f.push(M4.translate(207, 32, -156)).rockColumn(4.2, 13, 5, { top: 0.4 }).pop(); f.push(M4.translate(203, 31, -168)).rockColumn(3.4, 8, 9, { top: 0.5 }).pop();
  for (const z of [-193, -129]) site.blockCircle(205, z, 11.5);
  SLALOM.forEach((g, i) => { for (const s of [-1, 1]) { const x = g.x + Math.cos(g.yaw) * s * 5.4, z = g.z - Math.sin(g.yaw) * s * 5.4; f.push(M4.translate(x, 0, z)); for (let k = 0; k < 5; k++) { f.paint(k % 2 ? PAINT.cream : PAINT.rust, SURFACE.paint); f.push(M4.translate(0, k * 0.9, 0)).cylinder(0.16, 0.16, 0.9, 8).pop(); } f.pop(); site.flag(x, 4.2, z, 1.9, i % 2 ? PAINT.teal : PAINT.rust, PAINT.cream, 0.95); site.blockCircle(x, z, 0.3); } });
  for (const [x, z] of [[160, -108], [176, -120], [236, -140]]) site.lampPost(x, z); site.crate(158, -92, 1); site.crate(159.3, -91, 0.8); site.barrel(157, -90.6);
}

function buildCandleRock(site) {
  const f = site.forge, x = -704, z = -442, y = site.ground(x, z) - 0.6; f.push(M4.translate(x, y, z)); f.paint(PAINT.stone, SURFACE.plaster).cylinder(6.4, 6, 1.8, 20);
  for (let i = 0; i < 6; i++) { f.paint(i % 2 ? PAINT.rust : PAINT.cream, SURFACE.plaster); f.push(M4.translate(0, 1.8 + i * 3.7, 0)).cylinder(4.1 - i * 0.29, 4.1 - (i + 1) * 0.29, 3.72, 22, false).pop(); } for (let i = 0; i < 5; i++) f.at(Math.sin(i * 1.1 + 0.8) * (3.95 - i * 0.29), 4 + i * 3.7, Math.cos(i * 1.1 + 0.8) * (3.95 - i * 0.29), i * 1.1 + 0.8, () => site.window(0.9, 1.5));
  f.push(M4.translate(0, 24, 0)); f.paint(PAINT.tar, SURFACE.wood).lathe([[2.4, 0], [3.7, 0.5], [3.7, 0.8], [2.2, 0.8]], 20); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; f.beam([Math.sin(a) * 3.5, 0.8, Math.cos(a) * 3.5], [Math.sin(a) * 3.5, 1.9, Math.cos(a) * 3.5], 0.08); } f.paint(0xffe0a0, SURFACE.lamp).cylinder(1.5, 1.5, 3.1, 16); f.paint(PAINT.tar, SURFACE.wood); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; f.beam([Math.sin(a) * 1.9, 0.8, Math.cos(a) * 1.9], [Math.sin(a) * 1.9, 3.7, Math.cos(a) * 1.9], 0.12); }
  f.paint(0xd6a94a, SURFACE.brass, 0.6); f.push(M4.translate(0, 3.7, 0)).lathe([[2.5, 0], [2.1, 1.1], [0.9, 2.1], [0.16, 2.6], [0.02, 4.2]], 18).pop().pop().pop(); site.blockCircle(x, z, 6.3); site.lamp(x, y + 26, z, 60); hullHouse(site, -716, -424, 1.2, { paint: PAINT.indigo, w: 6, d: 8 });
  const [bx, bz] = HOIST.foot, [tx, tz] = HOIST.top, ty = site.ground(tx, tz); f.paint(PAINT.oak, SURFACE.wood); // hoist rails up the cliff
  const g = [tx + 6, ty + 5, tz + 4.6]; for (const s of [-0.9, 0.9]) { f.beam([bx + s, 0, bz + 2], [g[0] + s, g[1], g[2]], 0.32); f.beam([tx + s, ty - 0.5, tz], [g[0] + s, g[1] + 0.4, g[2]], 0.28); } for (let i = 1; i < 14; i++) { const p = V3.lerp([bx, 0, bz + 2], g, i / 14); f.beam([p[0] - 1, p[1], p[2]], [p[0] + 1, p[1], p[2]], 0.18); }
  site.lampPost(bx + 3, bz + 1); site.lampPost(tx - 3, tz - 1); site.flag(bx - 3, 0, bz + 4, 7, PAINT.rust, PAINT.cream, 1.2); site.crate(bx + 4, bz + 4, 1);
}

function buildHeadgate(site) {
  const f = site.forge, wall = 0xb7a892; const rings = []; // curved gravity dam, bowed towards the mountain
  for (let i = 0; i <= 28; i++) { const t = i / 28, x = lerp(-66, 146, t), bow = Math.pow((t - 0.5) * 2, 2) * 16, z = -800 + bow; rings.push([[x, -3, z + 17], [x, 8, z + 13], [x, 24, z + 8.4], [x, 40, z + 5.6], [x, 42.5, z + 6.8], [x, 44, z + 6.8], [x, 44, z - 4], [x, -3, z - 8]]); }
  f.paint(wall, SURFACE.plaster).loft(rings, false, true); f.paint(PAINT.stone, SURFACE.plaster);
  for (let i = 0; i <= 20; i++) { const t = i / 20, x = lerp(-58, 138, t), z = -800 + Math.pow((t - 0.5) * 2, 2) * 16; f.push(M4.translate(x, 44, z + 5.8)).box(4.4, 1.9, 1.4, 0.92).pop(); if (i % 2 === 0 && Math.abs(x - 40) > 20) { f.push(M4.translate(x, -2, z + 13)).box(4.6, 40, 9, 0.8, 0.28).pop(); f.push(M4.translate(x, 37.4, z + 8.6)).box(5.4, 1.4, 4.6).pop(); } }
  // the great round door in its carved surround
  f.push(M4.translate(DOOR.x, DOOR.y, DOOR.z - 7.2), M4.rotateX(Math.PI / 2)); f.paint(PAINT.stone, SURFACE.plaster).lathe([[15.4, -3], [15.4, 5.6], [14.6, 6.6], [12, 6.6], [11.6, 5.8], [11.4, 1]], 48); f.paint(0xd6a94a, SURFACE.brass, 0.6).lathe([[13.1, 6.55], [13.3, 6.95], [12.6, 6.95], [12.5, 6.55]], 48);
  f.paint(0x54606b, SURFACE.brass, 0.5).lathe([[11.4, 3.2], [8, 4.0], [7.7, 4.4], [4.2, 4.7], [3.8, 5.3], [0.05, 5.5]], 40); f.paint(0xd6a94a, SURFACE.brass, 0.6); for (let i = 0; i < 14; i++) { f.push(M4.rotateY(i / 14 * TAU), M4.translate(0, 3.7, 7.6)).box(0.7, 0.7, 7.2).pop(); } f.pop();
  for (const s of [-1, 1]) { // flanking pilots carved in stone, each holding a lamp
    const x = 40 + s * 27; f.push(M4.translate(x, 0, -779)); f.paint(PAINT.stone, SURFACE.plaster).box(11, 7, 9, 0.9); f.push(M4.translate(0, 7, 0)); f.lathe([[3.6, 0], [3.1, 5], [2.5, 11], [3.0, 14.5], [1.5, 16.6], [1.1, 17.3]], 14); f.push(M4.translate(0, 19, 0)).ellipsoid(1.75, 2.1, 1.85, 14, 9).pop(); f.lathe([[2.7, 20.2], [1.9, 20.6], [1.6, 22.2], [0.05, 22.6]], 14); f.tube([[-s * 2.4, 14, 0], [-s * 4.4, 12, 2.4], [-s * 4.8, 15.4, 4.6]], (t) => 1.05 - 0.35 * t, 10); f.paint(0xffd08a, SURFACE.lamp).push(M4.translate(-s * 4.8, 17, 4.9)).ellipsoid(1.05, 1.4, 1.05, 12, 8).pop(); f.pop().pop(); site.lamp(x - s * 4.8, 24, -774, 44); site.blockBox(x, -779, 11, 9);
    f.push(M4.translate(40 + s * 70, 40, -786)); f.paint(wall, SURFACE.plaster).box(13, 26, 13, 0.86); f.paint(0xd6a94a, SURFACE.brass, 0.6); f.push(M4.translate(0, 26, 0)).lathe([[6.6, 0], [6.4, 2.2], [3.4, 6], [0.4, 8.6], [0.02, 12]], 22).pop(); for (const y of [5, 13, 20]) f.at(0, y, 6.35 - y * 0.035, 0, () => site.window(2, 3)); f.pop();
  }
  f.paint(0x3f9aa5, SURFACE.pool); f.face([-70, 39, -790], [150, 39, -790], [150, 39, -1010], [-70, 39, -1010], 40, 40); site.blockBox(40, -798, 230, 30);
  f.paint(PAINT.stone, SURFACE.plaster); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const z = -716 - i * 13, x = 40 + s * 24; f.push(M4.translate(x, -0.4, z)).box(2.4, 1.6, 2.4, 0.9).pop(); f.push(M4.translate(x, 1, z)).cylinder(0.85, 0.66, 8.2 - i * 0.25, 12).pop(); f.push(M4.translate(x, 9 - i * 0.25, z)).box(2.3, 0.8, 2.3).pop(); site.blockCircle(x, z, 1.3); if (i % 2 === 0) site.lampPost(x - s * 2.4, z + 2); }
}

// Seven medallions above the door, one per sluice, lit in the order the water comes back.
const lockMedallion = (i) => { const a = lerp(-1.25, 1.25, i / 6); return [DOOR.x + Math.sin(a) * 18.4, DOOR.y + Math.cos(a) * 18.4, DOOR.z + 0.6 - Math.cos(a) * 2.6]; };
