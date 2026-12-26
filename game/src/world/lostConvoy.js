// The Perpetua did not come down alone: four ships of her convoy lie about the flats, each with a log worth reading.
'use strict';

const CONVOY = [
  { id: 'sister', name: 'The Little Sister', x: -161, z: 357, yaw: 1.32, lean: 0.10, length: 46, masts: 2, hull: 0x7a2f2b, sail: 0x2f5f9e, stripe: PAINT.mustard,
    log: 'Followed the Perpetua. The Perpetua followed the chart. The chart was upside down.' },
  { id: 'obedience', name: 'The Obedience', x: -350, z: 150, yaw: 0.5, lean: -0.16, length: 42, masts: 3, hull: 0x27475c, sail: 0xe6d3a8, stripe: PAINT.teal,
    log: 'Ordered to hold position. Nineteen years on, position held.' },
  { id: 'margaret', name: 'Plain Margaret', x: 392, z: 70, yaw: 2.3, lean: 0.20, length: 34, masts: 2, hull: 0x4e5d3c, sail: 0xdda235, stripe: PAINT.cream,
    log: 'Cargo of onions. Crew walked home. Onions did not.' },
  { id: 'opinion', name: 'The Second Opinion', x: -40, z: -310, yaw: -0.8, lean: -0.12, length: 40, masts: 3, hull: 0x54304f, sail: 0x3f8f8a, stripe: PAINT.cream,
    log: 'I said there was a tide missing. Nobody writes down what the surgeon says, so I am.' },
];
const CONVOY_REACH = 11, CONVOY_PAY = 8;

// One wreck, keel in the salt: painted hull, a deck, bare rigging and whatever canvas the wind has left.
function convoyShip(site, ship) {
  const f = site.forge, L = ship.length, beam = L * 0.25, deep = L * 0.19, floor = site.ground(ship.x, ship.z);
  f.push(M4.place(ship.x, floor + deep * 0.72, ship.z, ship.yaw), M4.rotateZ(ship.lean), M4.rotateX(-0.03));
  f.paint(ship.hull, SURFACE.paint); f.hull(L, beam, deep, { rows: 22, cols: 18, bow: 2, stern: 3.2, sheer: 0.08, colorAt: (t, j) => { const side = Math.abs(j - 0.5) * 2; return hexColor(side < 0.5 ? 0x84917f : side < 0.55 ? PAINT.cream : side > 0.90 ? ship.stripe : side > 0.74 && side < 0.80 ? ship.stripe : ship.hull); } });
  f.paint(PAINT.pale, SURFACE.wood); f.push(M4.translate(0, -0.8, -L * 0.02)).box(beam * 0.84, 0.2, L * 0.74, 1, 1).pop();
  f.paint(ship.hull, SURFACE.paint); f.push(M4.translate(0, -0.7, -L * 0.31)).box(beam * 0.74, 2.6, L * 0.15).pop(); f.paint(ship.stripe, SURFACE.paint); f.push(M4.translate(0, 1.9, -L * 0.31)).box(beam * 0.82, 0.24, L * 0.17).pop();
  f.paint(PAINT.oak, SURFACE.wood); f.beam([0, 0, L * 0.44], [0, L * 0.13, L * 0.68], 0.42);
  const steps = ship.masts === 3 ? [[0.24, 0.62], [-0.02, 0.74], [-0.26, 0.52]] : [[0.18, 0.72], [-0.16, 0.60]];
  steps.forEach(([along, share], i) => rigMast(f, ship, L * along, L * share, beam, i));
  f.pop();
  site.blockBox(ship.x, ship.z, beam * 0.95, L * 0.92, ship.yaw, floor + deep);
  const side = [Math.cos(ship.yaw), -Math.sin(ship.yaw)]; for (const [out, along] of [[0.9, 0.3], [0.8, -0.2], [-0.9, 0.05]]) site.crate(ship.x + side[0] * beam * out + Math.sin(ship.yaw) * L * along, ship.z + side[1] * beam * out + Math.cos(ship.yaw) * L * along, 0.95);
}
function rigMast(f, ship, z, height, beam, turn) {
  f.paint(PAINT.oak, SURFACE.wood); f.push(M4.translate(0, -0.9, z)).cylinder(0.46, 0.18, height, 10).pop();
  [[0.42, 0.92, 0.30], [0.76, 0.66, 0.24]].forEach(([at, wide, drop], i) => {
    const y = height * at + (i ? 1 : 2.2), half = beam * wide; f.paint(PAINT.oak, SURFACE.wood); f.beam([-half, y, z], [half, y + (turn + i) % 2 * 0.7, z], 0.24); f.surface = SURFACE.cloth;
    f.sheet((u, v) => { const torn = 0.5 + 0.5 * fractalNoise(u * 6 + z, i * 3.7 + turn * 5, 2); return [(u - 0.5) * half * 1.9 * (1 - v * 0.05), y - 0.12 - v * height * drop * torn, z + 0.3 + Math.sin(v * 2.5) * 1.2 * (1 - Math.abs(u - 0.5))]; }, 20, 6, (u, v) => v * 0.55, (u, v) => hexColor(i === 0 && Math.abs(v - 0.45) < 0.12 ? ship.stripe : ship.sail));
  });
  f.paint(PAINT.tar, SURFACE.rope); for (const side of [-1, 1]) for (const o of [-1.1, 1.1]) f.tube([[side * beam * 0.44, 0, z + o], [side * 0.4, height * 0.72, z]], 0.045, 4);
}
function buildLostConvoy(site) { for (const ship of CONVOY) convoyShip(site, ship); }

// The wreck close enough to read, if its log is still unread.
const convoyNear = (x, z, flags) => CONVOY.find((s) => !flags['log-' + s.id] && Math.hypot(s.x - x, s.z - z) < s.length * 0.5 + CONVOY_REACH * 0.5) || null;
function readLog(ship, quests, world) {
  quests.flags['log-' + ship.id] = 1; quests.market.shells += CONVOY_PAY; const read = CONVOY.filter((s) => quests.flags['log-' + s.id]).length;
  quests.tell('item', `${ship.name}: ${read} of ${CONVOY.length} logs`, ship.log); world.sound.pickup(); quests.save(world);
}
