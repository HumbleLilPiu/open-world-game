// Places the real game at a chosen moment for photographs: open index.html?shot=<name>. Nothing here is drawn specially.
'use strict';

const STAGED_SHOTS = {
  cover: { hour: 15.5, open: [0, 1, 2], track: 3, shells: 64, fittings: { topsail: 1 }, ride: { x: -300, z: 354, yaw: 1.95, speed: 17 }, view: { yaw: 1.84, tilt: 0.15, zoom: 1.7 }, sail: true, crews: [[0, 74, -1], [4, 130, -1], [2, 190, 1]], storm: { x: 195, z: 150 }, setup: (g) => { g.quests.market.accept(FREIGHT_JOBS.find((j) => j.cargo === 'bone meal')); g.quests.freight.left = 88; } },
  town: { hour: 10, open: [], walk: [-570.6, 524.0, -1.6], view: { yaw: -1.0, tilt: 0.14, zoom: 1.7 }, setup: (g) => { const p = g.folk.people[0]; g.quests.flags = {}; g.converse(p, p.lines(g.quests)); g.hud.nextLine(); g.hud.nextLine(); g.hud.speech.shown = 999; } },
  freight: { hour: 9.4, open: [0], track: 1, shells: 38, walk: [-520, 456, 2.4], view: { yaw: -2.6, tilt: 0.1, zoom: 1.2 }, setup: (g) => g.hud.board.postLoads('keelhaven', g.quests.market) },
  shed: { hour: 9.4, open: [0], track: 1, shells: 58, walk: [-484, 462, 2.4], view: { yaw: 2.9, tilt: 0.1, zoom: 1.2 }, setup: (g) => g.hud.board.postFittings(g.quests) },
  chart: { hour: 12, open: [0, 1, 2], track: 4, shells: 64, delivered: 3, walk: [-210, 336, 1.4], cart: { x: -222, z: 322 }, floats: 5, flags: { candle: 1 }, storm: { x: 330, z: 90 }, setup: (g) => { g.hud.toggleChart(true, g); g.planner.choose(1); g.hud.listRoutes(g); } },
  headgate: { hour: 9.5, open: [0, 1, 2, 3, 4, 5, 6, 7], shells: 212, floats: 9, delivered: 6, fittings: { topsail: 1, shoes: 1 }, ride: { x: 18, z: -650, yaw: 3.17, speed: 12 }, view: { yaw: 3.17, tilt: 0.09, zoom: 1.7 }, sail: true, crews: [[1, 85, -1]], setup: (g) => { g.props.floodOpen = 1; } },
  needles: { hour: 18.3, open: [0, 1, 2, 3, 4], ride: { x: 300, z: -160, yaw: -1.5, speed: 16 }, view: { yaw: -1.62, tilt: 0.05, zoom: 1.0 }, wind: 100, sail: true },
  title: { hour: 17.3 },
};

function stageStory(q, waters, s) { // how far the voyage has come by this picture
  q.flags.met = q.flags.handle = 1; if (s.open.length) waters.setOpened(s.open); s.open.forEach((i) => q.opened.add(i)); Object.assign(q.flags, s.flags); for (let i = 0; i < (s.floats || 0); i++) q.floats.add(i);
  if (s.track !== undefined) q.tracked = s.track; q.market.shells = s.shells || 0; q.market.delivered = s.delivered || 0; Object.assign(q.fittings, s.fittings);
}
function stageShot(game, name) {
  const s = STAGED_SHOTS[name] || STAGED_SHOTS.cover; if (name === 'title') return; stageStory(game.quests, game.waters, s);
  game.pixelRatio = 2; game.begin(null); game.hour = s.hour; game.wind.clock = s.wind || 0; if (s.ride) { Object.assign(game.cart, s.ride); game.board(true); } if (s.walk) game.foot.placeAt(...s.walk); if (s.cart) Object.assign(game.cart, s.cart);
  if (s.view) { game.camera.yaw = s.view.yaw; game.camera.tilt = s.view.tilt; game.camera.zoom = s.view.zoom || 1; } game.camera.fresh = true; if (s.sail) game.input.down.add('KeyW');
  if (s.storm) Object.assign(game.storm, { awake: true, strength: 1, heading: 1, walked: 400, finds: [], within: 1 }, s.storm); else game.storm.rest = 1e9;
  if (s.crews) { game.wind.update(0); const mile = game.traffic.mileNear(game.cart.x, game.cart.z); for (const [i, ahead, way] of s.crews) { const c = game.traffic.crews[i]; c.along = mile + ahead; c.way = way; c.pace = CREW_PACE; game.traffic.place(c, 0, game.wind); } }
  for (let i = 0; i < 90; i++) game.crowd.update(0.1, [-566, 520]); game.holdAt = game.time + 1.1; game.locate(); if (s.setup) s.setup(game);
}
