// What the sea left lying about: the leviathan Old Marrow, the flagship Perpetua, and the Drowned Quarter.
'use strict';

const PERPETUA = { x: 150, z: 458, yaw: 1.95, y: 10.2, roll: -0.13 };
const MARROW = { x: -262, z: 262, yaw: 0.72 };

function buildOldMarrow(site) {
  const f = site.forge, r = site.random, base = M4.place(MARROW.x, 0, MARROW.z, MARROW.yaw); f.push(base);
  const spineAt = (t) => [Math.sin(t * 4) * 2.2, 8.5 + 7.5 * Math.sin(saturate(t * 1.12) * Math.PI) - 7 * Math.pow(1 - t, 5), lerp(-50, 34, t)];
  f.paint(PAINT.ivory, SURFACE.bone); const spine = []; for (let i = 0; i <= 40; i++) spine.push(spineAt(i / 40)); f.tube(spine, (t) => 0.28 + 0.55 * Math.sin(Math.min(1, t * 1.3) * Math.PI * 0.75), 8);
  for (let i = 1; i < 34; i++) { // vertebrae with swept-back spines
    const t = i / 34, p = spineAt(t), s = 0.5 + 0.9 * Math.sin(Math.min(1, t * 1.2) * Math.PI * 0.8); f.push(M4.translate(...p)); f.ellipsoid(s * 1.05, s * 0.95, s * 0.8, 10, 6); f.beam([0, s * 0.5, 0], [0, s * 2.7, -s * 1.1], s * 0.34); for (const k of [-1, 1]) f.beam([0, 0, 0], [k * s * 2.1, s * 0.3, -s * 0.5], s * 0.3); f.pop();
  }
  for (let i = 0; i < 13; i++) for (const k of [-1, 1]) { // ribs tall enough to sail beneath
    const t = 0.30 + i * 0.046, p = spineAt(t), swell = Math.sin((i + 1.2) / 14 * Math.PI), w = 5 + 9.5 * swell, broken = (i * 7 + (k > 0 ? 3 : 0)) % 11 === 4, path = [];
    for (let j = 0; j <= 14; j++) { const u = j / 14 * (broken ? 0.52 : 1), a = u * Math.PI * 0.80; path.push([p[0] + k * Math.sin(a) * w, p[1] * (0.5 + 0.5 * Math.cos(u * Math.PI)) - (u > 0.98 ? 1 : 0), p[2] - Math.sin(u * 2.4) * 2.4]); }
    f.tube(path, (u) => 0.62 * (1 - u * 0.62) * (0.6 + 0.5 * swell), 8, 0.7); if (!broken) { const q = M4.point(base, path[14]); site.blockCircle(q[0], q[2], 0.7); }
  }
  // skull: cranium, long beak, hinged jaw
  f.push(M4.translate(0.6, 5.6, 41), M4.rotateX(0.16)); f.ellipsoid(5.2, 4.1, 6.6, 20, 12); f.push(M4.translate(0, 1.7, -3.4)).ellipsoid(3.6, 3.2, 3.6, 14, 8).pop();
  const beak = []; for (let i = 0; i <= 14; i++) { const t = i / 14, w = lerp(4.6, 0.7, Math.pow(t, 0.8)), h = lerp(2.9, 0.45, Math.pow(t, 0.7)), ring = []; for (let j = 0; j < 16; j++) { const a = j / 16 * TAU; ring.push([Math.sin(a) * w, Math.cos(a) * h * (Math.cos(a) > 0 ? 1 : 0.35) - t * 1.2 + t * t * 1.4, 3 + t * 19]); } beak.push(ring); } f.loft(beak, true);
  for (const k of [-1, 1]) { const jaw = []; for (let i = 0; i <= 12; i++) { const t = i / 12; jaw.push([k * lerp(4.7, 0.5, Math.pow(t, 1.4)), -3.4 - Math.sin(t * Math.PI) * 1.4, -1 + t * 21]); } f.tube(jaw, (t) => 0.85 - 0.45 * t, 8);
    for (let i = 0; i < 13; i++) { const t = (i + 1) / 14; f.push(M4.translate(k * lerp(4.3, 0.75, Math.pow(t, 0.8)), -0.9 - t * 1.0, 3 + t * 18), M4.rotateX(Math.PI)); f.lathe([[0.24, 0], [0.17, 0.6], [0.01, 1.25]], 6); f.pop(); }
    f.paint(0x241d1c, SURFACE.plain); f.push(M4.translate(k * 4.15, 1.0, 3.1)).ellipsoid(1.25, 1.35, 1.7, 12, 8).pop(); f.paint(PAINT.ivory, SURFACE.bone); }
  f.pop().pop(); const head = M4.point(base, [0, 0, 44]); site.blockBox(head[0], head[2], 8, 20, MARROW.yaw);
  // bone-pickers' camp under the ribs, with flags between them
  const world = (x, y, z) => M4.point(base, [x, y, z]);
  for (const [x, z, yaw, hex] of [[7.5, -2, -1.2, PAINT.rust], [-8, -11, 1.5, PAINT.teal], [8.4, -14, -1.6, PAINT.mustard]]) { const p = world(x, 0, z); f.push(M4.place(p[0], 0, p[2], MARROW.yaw + yaw)); f.surface = SURFACE.cloth; f.gloss = 0;
    f.sheet((u, v) => { const s = (v - 0.5) * 2; return [s * 2.3, 2.6 * (1 - Math.pow(Math.abs(s), 1.25)) + 0.05, (u - 0.5) * 4.6 * (1 - 0.08 * Math.abs(s))]; }, 6, 12, 0.02, (u, v) => hexColor(Math.floor(v * 9.99) % 2 ? hex : PAINT.cream)); f.paint(PAINT.oak, SURFACE.wood); f.beam([0, 2.62, -2.7], [0, 2.62, 2.7], 0.1); f.pop(); site.blockCircle(p[0], p[2], 2.2); }
  site.bunting(world(-13, 7.5, 4), world(12.6, 8.5, 0)); site.bunting(world(-12.5, 7, -12), world(12.6, 8.5, 0), [PAINT.mustard, PAINT.plum, PAINT.cream]);
  for (const [x, z] of [[2.6, -7], [-4, 2], [4.5, 12]]) { const p = world(x, 0, z); site.lampPost(p[0], p[2]); } const c = world(1, 0, -9); for (let i = 0; i < 4; i++) site.crate(c[0] + r() * 4, c[2] + r() * 3, 0.7 + r() * 0.3); site.barrel(c[0] - 1, c[2] + 1);
  const fl = world(0, 0, 60); site.flag(fl[0], 0, fl[2], 8, PAINT.coral, PAINT.cream, 1.3);
}

function buildPerpetua(site) {
  const f = site.forge, s = PERPETUA, shipMatrix = M4.chain(M4.place(s.x, s.y, s.z, s.yaw), M4.rotateZ(s.roll), M4.rotateX(-0.035)), L = 66, B = 17; f.push(shipMatrix);
  f.paint(PAINT.tar, SURFACE.paint); f.hull(L, B, 12.5, { rows: 30, cols: 22, bow: 3.2, stern: 6, sheer: 0.07, colorAt: (t, j) => { const k = Math.abs(j - 0.5) * 2; return hexColor(k < 0.55 ? 0x7f8f84 : k < 0.585 ? PAINT.cream : k > 0.90 ? PAINT.mustard : k > 0.76 && k < 0.83 ? PAINT.cream : k > 0.72 && k < 0.88 ? 0x274a5e : 0x34302f); } });
  f.paint(PAINT.pale, SURFACE.wood); f.push(M4.translate(0, -1.15, -1)).box(14.2, 0.22, 50, 1, 1).pop(); f.push(M4.translate(0, 1.7, -24.5)).box(13.6, 0.24, 13).pop();
  f.paint(0x274a5e, SURFACE.paint); f.push(M4.translate(0, -1, -18.1)).box(13.2, 2.7, 0.2).pop(); f.paint(PAINT.oak, SURFACE.wood).push(M4.translate(3.6, -1, -18)).box(1.2, 2.1, 0.12).pop();
  for (let i = 0; i < 10; i++) { f.push(M4.translate(-4.2, -1.05 + i * 0.28, -14.6 - i * 0.35)); f.box(2.4, 0.26, 0.36).pop(); }
  // stern gallery
  f.paint(0x274a5e, SURFACE.paint); f.push(M4.translate(0, -5.2, -32.4)).box(11.5, 9.4, 1.2, 1.12, 1).pop(); f.paint(PAINT.mustard, SURFACE.paint); for (const y of [-2.2, 1.2, 4.1]) f.push(M4.translate(0, y, -32.7)).box(12.8, 0.34, 1.6).pop();
  f.push(M4.translate(0, 0, -33.05), M4.rotateY(Math.PI)); for (const y of [-4.6, -1.4, 1.9]) for (let i = -2; i <= 2; i++) f.at(i * 2.25, y, 0, 0, () => site.window(1.5, 1.8)); f.pop();
  // gun ports with red lids
  for (const k of [-1, 1]) for (let i = 0; i < 11; i++) { const z = -21 + i * 3.9; f.push(M4.translate(k * B * 0.496, -3.6, z)); f.paint(0x171414, SURFACE.plain).box(0.35, 1.05, 1.15); f.push(M4.translate(k * 0.35, 1.1, 0), M4.rotateZ(k * 0.9)); f.paint(PAINT.rust, SURFACE.paint).box(0.12, 1.0, 1.2); f.pop().pop(); }
  for (const k of [-1, 1]) for (let i = 0; i < 26; i++) { const z = -23 + i * 1.75; f.paint(PAINT.cream, SURFACE.wood); f.beam([k * 7.6, -1.1, z], [k * 7.7, 0.35, z], 0.14); } f.paint(PAINT.oak, SURFACE.wood); for (const k of [-1, 1]) f.beam([k * 7.7, 0.4, -23], [k * 7.5, 0.4, 22], 0.24);
  // masts, yards and what is left of the canvas
  f.paint(PAINT.oak, SURFACE.wood); f.beam([0, -0.5, 29], [0, 7.5, 45], 0.6);
  for (const [z, h, w] of [[16, 30, 15], [-2, 35, 18], [-19, 25, 12]]) {
    f.paint(PAINT.oak, SURFACE.wood); f.push(M4.translate(0, -1.2, z)).cylinder(0.62, 0.26, h, 12).pop(); f.push(M4.translate(0, h * 0.60, z)).lathe([[0.4, 0], [1.5, 0.5], [1.55, 1.3], [1.42, 1.3], [1.35, 0.6], [0.3, 0.5]], 12).pop();
    [[0.34, 1, 0.30], [0.62, 0.78, 0.24], [0.86, 0.52, 0.14]].forEach(([at, k, drop], i) => { const y = h * at + (i === 0 ? 3 : 0), half = w * k * 0.5, sail = h * drop; f.paint(PAINT.oak, SURFACE.wood); f.beam([-half, y, z], [half, y + (i === 1 ? 0.9 : 0), z], 0.3); f.surface = SURFACE.cloth;
      f.sheet((u, v) => { const torn = 0.55 + 0.45 * fractalNoise(u * 7 + z, i * 3.1 + 4, 2) - (Math.abs(u - 0.62) < 0.07 && i !== 1 ? 0.35 : 0); return [(u - 0.5) * half * 1.9 * (1 - v * 0.06), y - 0.15 - v * sail * torn, z + 0.35 + Math.sin(v * Math.PI * 0.8) * 1.5 * (1 - Math.abs(u - 0.5))]; }, 26, 7, (u, v) => v * 0.55, (u, v) => hexColor(Math.abs(u - 0.5) < 0.10 && i === 0 ? PAINT.rust : v > 0.9 ? 0xcbb892 : 0xeadcc0)); });
    f.paint(PAINT.tar, SURFACE.rope); for (const k of [-1, 1]) for (const o of [-1.6, 0, 1.6]) f.tube([[k * 7.6, 0, z + o], [k * 0.9, h * 0.6, z]], 0.05, 4); for (let i = 1; i < 7; i++) for (const k of [-1, 1]) f.tube([[k * lerp(7.6, 0.9, i / 8), h * 0.6 * i / 8, z - 1.6 * (1 - i / 8)], [k * lerp(7.6, 0.9, i / 8), h * 0.6 * i / 8, z + 1.6 * (1 - i / 8)]], 0.035, 4);
  }
  f.paint(PAINT.tar, SURFACE.rope); f.tube([[0, 7.3, 44.5], [0, 26, 16]], 0.05, 4); f.tube([[0, 28, 16], [0, 33, -2]], 0.05, 4); f.tube([[0, 33, -2], [0, 23, -19]], 0.05, 4); f.pop();
  // walking surfaces: main deck, quarterdeck, companion stair, long gangway on the low side, facing the road
  const world = (x, y, z) => M4.point(shipMatrix, [x, y, z]), lean = Math.tan(s.roll), deckAt = (z) => world(0, -0.92, z), mid = deckAt(-1), high = world(0, 1.95, -24.5), pitch = Math.sin(0.035);
  site.deck(mid[0], mid[2], 14, 50, s.yaw, mid[1] - 25 * -pitch * -1, mid[1] + 25 * -pitch * -1, lean); site.deck(high[0], high[2], 13.4, 13, s.yaw, high[1] - 0.2, high[1] + 0.2, lean);
  const st = world(-4.2, 0.4, -16.3); site.deck(st[0], st[2], 2.6, 4.2, s.yaw, st[1] + 1.55, st[1] - 1.45, lean);
  const side = [Math.cos(s.yaw), -Math.sin(s.yaw)], foot = [s.x + side[0] * 32, s.z + side[1] * 32], top = [s.x + side[0] * 6.8, s.z + side[1] * 6.8], gang = s.y - 1 + 6.8 * lean + 0.15;
  site.plankFloor((foot[0] + top[0]) / 2, (foot[1] + top[1]) / 2, 2.6, 25.2, Math.atan2(-side[0], -side[1]), 0, gang); site.blockBox(s.x, s.z, 14, 62, s.yaw, 6.6);
  const wheelAt = world(0, 2.0, -21.5); site.shipWheel = { at: [wheelAt[0], wheelAt[1] + 1.15, wheelAt[2]], yaw: s.yaw };
  f.paint(PAINT.oak, SURFACE.wood); f.push(M4.translate(wheelAt[0], wheelAt[1] - 0.1, wheelAt[2])).box(0.4, 1.2, 0.4).pop();
  for (const [dx, dz] of [[26, 20], [34, -4], [-30, 22], [-8, -30]]) { site.crate(s.x + dx, s.z + dz, 1); site.barrel(s.x + dx + 1.4, s.z + dz + 0.6); } site.strandedBoat(118, 428, 0.7, 7, PAINT.cream, 0.4);
  site.flag(120, 0, 424, 8, PAINT.indigo, PAINT.cream, 1.3); for (const z of [-6, 8]) { const p = world(6, -0.9, z); site.lampPost(p[0], p[2], p[1]); }
}

function stoneArch(site, x, z, yaw, w, h, thick, hex, base = site.ground(x, z)) {
  const f = site.forge, r = w / 2; f.push(M4.place(x, base - 0.4, z, yaw)); f.paint(hex, SURFACE.plaster);
  for (const s of [-1, 1]) { f.push(M4.translate(s * (r + thick / 2), 0, 0)); f.box(thick, h + 0.4, thick * 1.15, 0.94); f.push(M4.translate(0, h + 0.2, 0)).box(thick * 1.3, 0.35, thick * 1.45).pop().pop(); const p = M4.point(f.matrix, [s * (r + thick / 2), 0, 0]); site.blockCircle(p[0], p[2], thick * 0.7); }
  for (let i = 0; i < 9; i++) { const a = (i + 0.5) / 9 * Math.PI; f.push(M4.translate(Math.cos(a) * (r + thick / 2), h + 0.5 + Math.sin(a) * (r + thick / 2), 0), M4.rotateZ(a - Math.PI / 2)); f.box((r + thick) * Math.PI / 9 * 1.05, thick, thick); f.pop(); }
  f.push(M4.translate(0, h + r + thick + 0.8, 0)).box(w + thick * 2.6, 0.7, thick * 1.5).pop(); f.pop();
}

function buildDrownedQuarter(site) {
  const f = site.forge, r = site.random, wash = 0xc9d6d3, blue = 0x7fa9b8, clay = 0xd9a98a;
  const dome = (x, z, rad, wallH, hex, sink = 0, tilt = 0) => { f.push(M4.translate(x, -sink, z), M4.rotateZ(tilt)); f.paint(hex, SURFACE.plaster).cylinder(rad, rad * 0.97, wallH, 24, false); f.push(M4.translate(0, wallH, 0)); f.lathe([[rad * 1.1, 0], [rad * 1.1, 0.5], [rad, 0.6]], 24);
    const profile = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI / 2; profile.push([Math.max(0.02, Math.cos(a) * rad * 0.98), 0.5 + Math.sin(a) * rad * 1.08]); } f.paint(0xd6a94a, SURFACE.brass, 0.6).lathe(profile, 28, (a) => 1 + 0.018 * Math.cos(a * 14)); f.push(M4.translate(0, rad * 1.08 + 0.4, 0)).lathe([[0.3, 0], [0.14, 0.8], [0.34, 1.2], [0.02, 2.9]], 10).pop().pop();
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; f.at(Math.sin(a) * rad * 0.985, wallH * 0.38, Math.cos(a) * rad * 0.985, a, () => site.window(rad * 0.22, wallH * 0.42)); } f.pop(); site.blockCircle(x, z, rad + 0.2); };
  dome(-352, -148, 11, 8, wash, 1, 0.03); dome(-384, -120, 7.5, 7, blue, 2.5, -0.07); dome(-318, -104, 6, 6, clay, 1, 0.05); dome(-372, -176, 5.5, 9, wash, 1.5, 0.04);
  // leaning bell tower
  f.push(M4.translate(-330, -1, -162), M4.rotateZ(-0.10), M4.rotateX(0.04)); f.paint(wash, SURFACE.plaster).box(6.4, 21, 6.4, 0.86); f.paint(blue, SURFACE.plaster); for (const y of [6, 13, 20.6]) f.push(M4.translate(0, y, 0)).box(6.8 - y * 0.03, 0.6, 6.8 - y * 0.03).pop();
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { f.push(M4.translate(sx * 2.2, 21, sz * 2.2)).box(0.8, 4.6, 0.8).pop(); } f.push(M4.translate(0, 25.6, 0)).box(6.2, 0.6, 6.2).pop(); f.paint(0xd6a94a, SURFACE.brass, 0.6); f.push(M4.translate(0, 26.2, 0)).lathe([[2.9, 0], [2.5, 1.5], [1.1, 3.4], [0.2, 4.4], [0.02, 6.4]], 16).pop(); f.push(M4.translate(0, 22.1, 0)).lathe([[1.35, 0], [1.05, 0.5], [0.85, 1.5], [0.4, 2.1], [0.02, 2.2]], 16).pop();
  for (let i = 0; i < 4; i++) { f.push(M4.rotateY(i * Math.PI / 2)); for (const y of [3, 9, 15]) f.at(0, y, 3.2 - y * 0.021, 0, () => site.window(1.2, 2)); f.pop(); } f.pop(); site.blockBox(-330, -162, 6.4, 6.4);
  // broken colonnade round the old plaza and streets of roofless walls
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + 0.26; if (i === 2 || i === 7 || i === 8) continue; stoneArch(site, -336 + Math.sin(a) * 25, -122 + Math.cos(a) * 21, a, 5.4, 4.2 + (i % 3) * 0.35, 1.0, i % 2 ? wash : clay); }
  for (const [x, z, w, d, yaw] of [[-396, -152, 10, 8, 0.3], [-402, -98, 9, 9, -0.2], [-298, -76, 11, 8, 0.5], [-352, -76, 9, 7, 0.1], [-296, -140, 8, 8, 0.9], [-410, -178, 8, 10, 0.4]]) {
    f.push(M4.place(x, -0.8, z, yaw)); const hex = r.pick([wash, blue, clay]); for (let k = 0; k < 4; k++) { const len = k % 2 ? d : w, off = (k % 2 ? w : d) / 2; f.push(M4.rotateY(k * Math.PI / 2), M4.translate(0, 0, off)); f.paint(hex, SURFACE.plaster); for (let c = 0; c < 4; c++) { const h = 2 + r() * 4.8; f.push(M4.translate((c - 1.5) * len / 4, 0, 0)).box(len / 4 * 1.02, h, 0.7, 1, 0.85); if (h > 4.5) f.at(0, 1.8, 0.36, 0, () => site.window(1, 1.5)); f.pop(); } f.pop(); } f.pop(); site.blockBox(x, z, w + 0.6, d + 0.6, yaw);
  }
  // the fountain in the middle: three brass fish
  f.push(M4.translate(-336, 0, -122)); f.paint(wash, SURFACE.plaster).lathe([[5.2, -0.3], [5.3, 0.9], [4.8, 0.95], [4.7, 0.35], [0.1, 0.3]], 26).lathe([[0.9, 0.3], [0.6, 2.4], [1.9, 2.9], [1.7, 3.05], [0.05, 2.9]], 18); f.paint(0x57b7ad, SURFACE.pool).lathe([[0.02, 0.62], [4.75, 0.62]], 24);
  f.paint(0xd6a94a, SURFACE.brass, 0.6); for (let i = 0; i < 3; i++) { f.push(M4.rotateY(i * TAU / 3), M4.translate(0, 3, 0.7), M4.rotateX(-0.9)); f.ellipsoid(0.42, 0.55, 1.25, 12, 8); f.sheet((u, v) => [(v - 0.5) * 1.5 * (0.3 + u), 0, -1.1 - u * 0.9], 3, 3); f.pop(); } f.pop(); site.blockCircle(-336, -122, 5.4, 1.1);
  for (const [x, z] of [[-326, -132], [-346, -112], [-306, -126], [-364, -100], [-290, -160]]) site.lampPost(x, z); site.flag(-268, 0, -186, 8, PAINT.teal, PAINT.cream, 1.3);
}
