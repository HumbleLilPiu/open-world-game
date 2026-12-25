// Places the real game at a chosen moment for photographs: open index.html?shot=<name>. Nothing here is drawn specially.
'use strict';

const STAGED_SHOTS = {
  cover: { hour: 16.9, open: [0, 1, 2], ride: { x: 236, z: 398, yaw: -1.75, speed: 19, steer: 0.1 }, view: { yaw: -1.25, tilt: 0.07, zoom: 0.92 }, track: 3 },
  title: { hour: 17.3 },
};

function stageShot(game, name) {
  const s = STAGED_SHOTS[name] || STAGED_SHOTS.cover; if (name === 'title') return; const q = game.quests; q.flags.met = q.flags.handle = 1; if (s.open.length) game.waters.setOpened(s.open); s.open.forEach((i) => q.opened.add(i)); Object.assign(q.flags, s.flags); if (s.floats) for (let i = 0; i < s.floats; i++) q.floats.add(i); if (s.track !== undefined) q.tracked = s.track;
  game.begin(null); game.hour = s.hour; game.wind.clock = s.wind || 0; if (s.ride) { Object.assign(game.cart, s.ride); game.board(true); } if (s.walk) game.foot.placeAt(...s.walk); if (s.cart) Object.assign(game.cart, s.cart); if (s.view) { game.camera.yaw = s.view.yaw; game.camera.tilt = s.view.tilt; game.camera.zoom = s.view.zoom || 1; } game.camera.fresh = true; if (s.setup) s.setup(game); game.locate();
}
