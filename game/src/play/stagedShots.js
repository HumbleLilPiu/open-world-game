// Places the real game at a chosen moment for photographs: open index.html?shot=<name>. Nothing here is drawn specially.
'use strict';

const STAGED_SHOTS = {
  cover: { hour: 16.6, open: [0, 1, 2], track: 3, ride: { x: -306, z: 357, yaw: 1.95, speed: 17 }, view: { yaw: 1.86, tilt: 0.08, zoom: 0.85 }, sail: true },
  town: { hour: 8.6, open: [], walk: [-537.6, 508.4, -1.2], view: { yaw: -1.05, tilt: 0.06, zoom: 1.0 }, setup: (g) => { const p = g.folk.people[0]; g.quests.flags = {}; g.converse(p, p.lines(g.quests)); g.hud.nextLine(); g.hud.nextLine(); g.hud.speech.shown = 999; } },
  chart: { hour: 12, open: [0, 1, 2], track: 3, walk: [-240, 330, 1.4], floats: 5, flags: { candle: 1 }, setup: (g) => g.hud.toggleChart(true, g) },
  headgate: { hour: 16.7, open: [0, 1, 2, 3, 4, 5, 6, 7], ride: { x: 58, z: -648, yaw: 3.3, speed: 12 }, view: { yaw: 3.2, tilt: 0.09, zoom: 1.0 }, sail: true, setup: (g) => { g.props.floodOpen = 1; } },
  needles: { hour: 18.3, open: [0, 1, 2, 3, 4], ride: { x: 300, z: -160, yaw: -1.5, speed: 16 }, view: { yaw: -1.62, tilt: 0.05, zoom: 1.0 }, wind: 100, sail: true },
  title: { hour: 17.3 },
};

function stageShot(game, name) {
  const s = STAGED_SHOTS[name] || STAGED_SHOTS.cover; if (name === 'title') return; const q = game.quests; q.flags.met = q.flags.handle = 1; if (s.open.length) game.waters.setOpened(s.open); s.open.forEach((i) => q.opened.add(i)); Object.assign(q.flags, s.flags); if (s.floats) for (let i = 0; i < s.floats; i++) q.floats.add(i); if (s.track !== undefined) q.tracked = s.track;
  game.pixelRatio = 2; game.begin(null); game.hour = s.hour; game.wind.clock = s.wind || 0; if (s.ride) { Object.assign(game.cart, s.ride); game.board(true); } if (s.walk) game.foot.placeAt(...s.walk); if (s.cart) Object.assign(game.cart, s.cart); if (s.view) { game.camera.yaw = s.view.yaw; game.camera.tilt = s.view.tilt; game.camera.zoom = s.view.zoom || 1; } game.camera.fresh = true; if (s.sail) game.input.down.add('KeyW'); game.holdAt = game.time + 1.1; if (s.setup) s.setup(game); game.locate();
}
