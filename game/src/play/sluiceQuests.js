// The main task and everything beside it: seven sluices, the Headgate, freight runs, floats and records.
'use strict';

const NEEDLES_LIMIT = 45, ECHO_LIMIT = 42, SAVE_KEY = 'whitewake.log.v1';
const WEIGHT_NAMES = ['by his left flank', 'by his right flank', 'past his nose'];

// Each sluice asks for something different. goal() says where to go next, ready() when the wheel will turn.
const SLUICE_TASKS = [
  { title: 'A Handle on Things', ready: (s) => !!s.flags.handle, done: (s) => [!!s.flags.met, !!s.flags.handle], steps: ['Speak with Harbourmaster Brack', 'Find the wheel handle on the long jetty'], goal: (s) => (!s.flags.met ? [...SALT_FOLK[0].at, 2.4] : [...HANDLE_AT, 4.4]) },
  { title: 'Three Brass Leads', ready: (s) => [0, 1, 2].every((i) => s.flags['weight' + i]), done: (s) => [0, 1, 2].map((i) => !!s.flags['weight' + i]), steps: WEIGHT_NAMES.map((n) => 'Lift the sounding lead ' + n), goal: (s) => [...MARROW_WEIGHTS[[0, 1, 2].find((i) => !s.flags['weight' + i]) ?? 0], 2.3] },
  { title: 'The Captain’s Helm', ready: (s) => !!s.flags.helm, done: (s) => [!!s.flags.helm], steps: ['Board the Perpetua and take the ship’s helm'], goal: (s, w) => [w.props.shipWheel.at[0], w.props.shipWheel.at[2], w.props.shipWheel.at[1] + 1.3] },
  { title: 'Salt, Blush, Leaf', ready: (s) => s.paddles.length === 3, done: (s) => [s.paddles.length > 0, s.paddles.length > 1, s.paddles.length > 2], steps: ['Lift the paddle gate named first', '…then the second', '…then the third'], goal: () => [556, 380, 4.6] },
  { title: 'Four Stiff Vanes', ready: (s) => !!s.flags.vanes, done: (s, w) => w.props.vanes.map((v) => v.held), steps: VANES.map((v, i) => `Point vane ${['one', 'two', 'three', 'four'][i]} downwind`), goal: (s, w) => { const v = w.props.vanes.find((q) => !q.held) || w.props.vanes[0]; return [v.x, v.z, 5.2]; } },
  { title: 'Threading the Needles', ready: (s) => !!s.flags.needles, done: (s) => [!!s.flags.needles], steps: ['Sail all seven flag gates in 45 seconds'], goal: (s, w) => { const g = SLALOM[w.quests.run ? w.quests.run.order[w.quests.run.next] : 0]; return [g.x, g.z, 3.6]; } },
  { title: 'Three Bells at Once', ready: (s) => !!s.flags.bells, done: (s, w) => w.props.bells.map((b, i) => !!s.flags.bells || w.quests.echo.has(i)), steps: ['Ring the plaza bell', 'Ring the garden bell', 'Ring the north bell'], goal: (s, w) => { const i = [0, 1, 2].find((k) => !w.quests.echo.has(k)) ?? 0; return [...ECHO_BELLS[i], 4.4]; } },
];

class SluiceQuests {
  constructor() { this.opened = new Set(); this.flags = {}; this.floats = new Set(); this.paddles = []; this.market = new FreightMarket(); this.fittings = {}; this.rumours = new Set(); this.best = 0; this.tracked = 0; this.cranking = -1; this.crank = 0; this.run = null; this.echo = new Map(); this.time = 0; this.quests = this; this.news = []; this.hour = 8.6; this.livery = 'sunrise'; }
  get freight() { return this.market.load; }
  get freightDone() { return this.market.delivered; }
  // --- keeping the log ---
  save(world) { try { localStorage.setItem(SAVE_KEY, JSON.stringify({ opened: [...this.opened], flags: this.flags, floats: [...this.floats], freightDone: this.freightDone, shells: this.market.shells, fittings: this.fittings, rumours: [...this.rumours], best: this.best, tracked: this.tracked, hour: world.hour, livery: this.livery, foot: [world.foot.x, world.foot.z, world.foot.yaw], cart: [world.cart.x, world.cart.z, world.cart.yaw], riding: world.riding })); } catch (e) { /* private windows simply do not keep a log */ } }
  static read() { try { return JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { return null; } }
  load(data) { this.opened = new Set(data.opened); this.flags = data.flags; this.floats = new Set(data.floats); this.market.delivered = data.freightDone; this.market.shells = data.shells || 0; this.fittings = data.fittings || {}; this.rumours = new Set(data.rumours || []); this.best = data.best; this.tracked = data.tracked; this.livery = data.livery || 'sunrise'; if (this.opened.has(3)) this.paddles = [0, 1, 2]; }

  tell(kind, text, sub = '') { this.news.push({ kind, text, sub }); }
  get finished() { return this.opened.has(7); }
  current() { // which sluice the card and marker follow
    if (!this.opened.has(0)) return 0; if (this.opened.size >= 7) return 7; if (this.opened.has(this.tracked) || this.tracked === 7) this.tracked = [1, 2, 3, 4, 5, 6].find((i) => !this.opened.has(i)); return this.tracked;
  }
  card(world) { // what the quest card shows
    const i = this.current(), place = LANDMARKS.find((l) => l.sluice === i); if (this.finished) return { title: 'High Water', place: 'The Sea of Ambry', steps: [{ text: 'The sea is home. Sail anywhere.', done: true }, { text: `Glass floats ${this.floats.size} / ${GLASS_FLOATS.length}`, done: this.floats.size === GLASS_FLOATS.length }, { text: `Freight delivered ${this.freightDone}`, done: false }] };
    if (i === 7) return { title: 'Seven Locks Undone', place: 'The Headgate', steps: [{ text: 'Follow the Pilot’s Line north', done: false }, { text: 'Open the Headgate', done: false }] };
    const t = SLUICE_TASKS[i], done = t.done(this, world), arrived = i === 0 || Math.hypot(world.at[0] - place.x, world.at[1] - place.z) < place.reach * 1.5, steps = arrived ? t.steps.map((text, k) => ({ text, done: done[k] })) : [{ text: `Follow the Line to ${place.name}`, done: false }];
    return { title: t.title, place: place.name, steps: [...steps, { text: 'Turn the sluice wheel', done: false }], clock: this.run ? this.run.left : this.echo.size && !this.flags.bells ? Math.min(...this.echo.values()) : 0 };
  }
  goal(world) { // [x, z, markerHeight]
    if (this.freight) { const p = FREIGHT_YARDS[this.freight.job.to]; return [p[0], p[1], 3.4]; } const i = this.current(); if (this.finished) return null; if (i === 7) return [40, -700, 5]; const place = LANDMARKS.find((l) => l.sluice === i); const t = SLUICE_TASKS[i]; return t.ready(this) ? [...place.sluiceAt, 7.2] : t.goal(this, world);
  }

  // --- what E does here ---
  offer(world) {
    const { foot, cart, riding, folk, props, contact } = world, x = world.at[0], z = world.at[1], near = (a, b, d) => Math.hypot(a - x, b - z) < d, list = [];
    if (riding) { if (Math.abs(cart.speed) < 5) list.push({ label: 'Step down', act: () => world.dismount(), rank: 5 }); }
    else {
      const who = folk.nearest(x, z, 3.0); if (who && Math.abs(who.y - foot.y) < 2) list.push({ label: `Talk to ${who.name}`, act: () => this.talk(who, world), rank: 1 });
      if (!this.flags.handle && near(HANDLE_AT[0], HANDLE_AT[1], 2.4)) list.push({ label: 'Take the wheel handle', act: () => { this.flags.handle = 1; this.flags.met = 1; this.tell('item', 'Wheel handle', 'It still smells of grease. Fit it at the sluice.'); world.sound.pickup(); }, rank: 0 });
      MARROW_WEIGHTS.forEach((p, i) => { if (!this.flags['weight' + i] && near(p[0], p[1], 2.6)) list.push({ label: 'Lift the sounding lead', act: () => { this.flags['weight' + i] = 1; const n = [0, 1, 2].filter((k) => this.flags['weight' + k]).length; this.tell('item', `Sounding lead ${n} of 3`, n === 3 ? 'The counterweights are whole.' : 'Heavier than it looks.'); world.sound.pickup(); }, rank: 0 }); });
      const helm = props.shipWheel.at; if (!this.flags.helm && near(helm[0], helm[2], 2.6) && foot.y > 5) list.push({ label: 'Take the captain’s helm', act: () => { this.flags.helm = 1; this.tell('item', 'The Perpetua’s helm', 'It comes free as if it had been waiting.'); world.sound.pickup(); }, rank: 0 });
      if (!this.opened.has(3)) PADDLES.forEach((p, i) => { if (!this.paddles.includes(i) && near(p.x, p.z, 3)) list.push({ label: `Lift the ${p.tone} paddle`, act: () => this.liftPaddle(i, world), rank: 0 }); });
      if (!this.opened.has(4)) props.vanes.forEach((v) => { if (!v.held && near(v.x, v.z, 2.6)) list.push({ label: 'Turn the vane', act: () => this.turnVane(v, world), rank: 0 }); });
      if (!this.flags.bells) props.bells.forEach((b, i) => { if (near(b.x, b.z, 3)) list.push({ label: 'Ring the bell', act: () => this.ring(b, i, world), rank: 0 }); });
      const lift = props.hoistLift > 0.5, spot = lift ? HOIST.top : HOIST.foot; if (near(spot[0], spot[1], 3.4) && !world.hoist) list.push({ label: lift ? 'Ride the basket down' : 'Ride the basket up', act: () => world.rideHoist(!lift), rank: 0 });
      if (!this.flags.candle && near(-704, -442, 12) && foot.y > 20) list.push({ label: 'Light the great lamp', act: () => { this.flags.candle = 1; this.tell('item', 'Candle Rock burns', 'Every glass float is marked on your chart.'); world.sound.chime(); }, rank: 1 });
      const wreck = convoyNear(x, z, this.flags); if (wreck) list.push({ label: `Read the log of ${wreck.name}`, act: () => readLog(wreck, this, world), rank: 2 });
      if (Math.hypot(cart.x - x, cart.z - z) < 4.2 && Math.abs(cart.y - foot.y) < 2.5) list.push({ label: 'Board the Magpie', act: () => world.board(), rank: 4 });
    }
    for (const w of props.wheels) { const i = w.landmark.sluice; if (this.opened.has(i) || riding || !near(w.at[0], w.at[2], 3.6)) continue; const ok = (i === 0 || this.opened.has(0)) && SLUICE_TASKS[i].ready(this); list.push(ok ? { label: 'Turn the sluice wheel', hold: true, sluice: i, rank: -1 } : { label: i && !this.opened.has(0) ? 'Rusted shut. Keelhaven comes first' : 'The wheel will not turn yet', act: () => { this.tracked = i || this.tracked; world.sound.thud(); this.tell('hint', SLUICE_TASKS[i].title, SLUICE_TASKS[i].steps.find((t, k) => !SLUICE_TASKS[i].done(this, world)[k]) || ''); }, rank: 3 }); }
    if (!riding && this.opened.size === 7 && !this.finished && near(40, -700, 14)) list.push({ label: 'Open the Headgate', hold: true, sluice: 7, rank: -1 });
    return list.sort((a, b) => a.rank - b.rank)[0] || null;
  }
  // Freight has its own key, so a waiting crate never gets between you and your cart.
  freightOffer(world) {
    if (this.freight || !this.opened.has(0)) return null; const yard = this.market.yardAt(world.at[0], world.at[1]); return yard ? { label: 'Read the freight board', act: () => world.hud.board.postLoads(yard, this.market) } : null;
  }
  takeCard(index, world) { // a load or a fitting picked from the notice board
    const pick = world.hud.board.take(index); if (!pick) return;
    if (pick.kind === 'loads') { const job = pick.card; this.market.accept(job); world.hud.board.close(); this.tell('hint', 'Freight aboard', `${job.cargo} for ${landmarkById[job.to].name}. Press M to choose a road.`); world.sound.thud(); return; }
    const outcome = buyFitting(this, pick.card); world.hud.board.postFittings(this); if (outcome === 'fitted') { this.tell('item', pick.card.name, pick.card.rule); world.sound.fanfare(); this.save(world); } else if (outcome === 'short') { this.tell('hint', 'Not enough shells', 'Any yard with a crate outside has work.'); world.sound.thud(); }
  }
  hearRumour(crew, world) { // a hailed crew marks the nearest unfound float they have passed
    const talk = world.traffic.hail(crew), near = GLASS_FLOATS.map((p, i) => ({ i, d: Math.hypot(p[0] - world.at[0], p[1] - world.at[1]) })).filter((f) => !this.floats.has(f.i) && !this.rumours.has(f.i)).sort((a, b) => a.d - b.d)[0]; world.sound.bell(1); if (near) this.rumours.add(near.i); this.tell('hint', crew.name, near ? `“${talk}” A float is marked on your chart.` : '“Fair wind, Magpie.”');
  }
  talk(who, world) { world.converse(who, who.lines(this), who.shed && this.opened.has(0) ? () => world.hud.board.postFittings(this) : null); if (who.id === 'ottoline') this.flags.met = 1; const l = landmarkById[who.home]; if (l.sluice > 0 && this.opened.has(0) && !this.opened.has(l.sluice)) this.tracked = l.sluice; }
  liftPaddle(i, world) { if (i === this.paddles.length) { this.paddles.push(i); world.sound.chime(i); this.tell('item', `${PADDLES[i].tone[0].toUpperCase() + PADDLES[i].tone.slice(1)} paddle up`, i === 2 ? 'All three hold. The wheel is free.' : 'It stays.'); } else { this.paddles = []; world.sound.thud(); this.tell('hint', 'The paddles drop', '“Salt before blush, and blush before leaf.”'); } }
  turnVane(v, world) { const want = world.wind.heading, off = angleDelta(v.yaw, want); v.yaw += Math.abs(off) < 0.5 ? off : Math.sign(off) * 0.8; world.sound.creak(); if (Math.abs(angleDelta(v.yaw, want)) < 0.3) { v.held = true; world.sound.chime(); if (world.props.vanes.every((q) => q.held)) { this.flags.vanes = 1; this.tell('item', 'The comb breathes', 'Every pipe is sounding. The wheel is free.'); } } }
  ring(b, i, world) { b.glow = 1; this.echo.set(i, ECHO_LIMIT); world.sound.bell(i); if (this.echo.size === 3) { this.flags.bells = 1; this.tell('item', 'All three, together', 'Under the salt, a latch lets go.'); } else this.tell('hint', `${this.echo.size} of 3 bells sounding`, 'Hurry, before the echo dies.'); }

  // --- every frame ---
  update(dt, world) {
    this.time += dt; const x = world.at[0], z = world.at[1]; for (const [i, left] of this.echo) { if (this.flags.bells) break; if (left - dt <= 0) { this.echo.clear(); this.tell('hint', 'The echo fades', 'All three must sound together.'); break; } this.echo.set(i, left - dt); }
    const offer = world.offer; if (offer && offer.hold && world.holding) { this.cranking = offer.sluice; this.crank += dt / (offer.sluice === 7 ? 3 : 1.7); if (Math.floor(this.crank * 9) !== this.clicked) { this.clicked = Math.floor(this.crank * 9); world.sound.ratchet(); } if (this.crank >= 1) { const i = this.cranking; this.crank = 0; this.cranking = -1; this.openSluice(i, world); } } else { this.crank = Math.max(0, this.crank - dt * 1.5); if (!this.crank) this.cranking = -1; }
    GLASS_FLOATS.forEach(([fx, fz], i) => { if (this.floats.has(i) || Math.hypot(fx - x, fz - z) > (world.riding ? 3 : 1.7) || Math.abs(world.contact.terrain.heightAt(fx, fz) - world.at[2]) > 3) return; this.floats.add(i); world.sound.chime(i % 5); this.tell('item', `Glass float ${this.floats.size} / 24`, this.floats.size === 24 ? 'The whole net, home.' : this.floats.size === 8 ? 'New sail: Tidemark. Press L aboard to change.' : 'It hums a little.'); });
    const outcome = this.market.carry(dt, x, z, world.knocked, world.storm.within); if (outcome === 'delivered') { world.sound.fanfare(); this.tell('item', `Paid ${this.market.lastPaid} shells`, this.freightDone === 2 ? 'New sail: Nightwatch. Press L aboard to change.' : 'Freight delivered.'); this.save(world); } else if (outcome === 'late') this.tell('hint', 'Too slow', 'The cargo went off. So did the customer.'); else if (outcome === 'cracked') this.tell('hint', 'Something cracked', `Worth ${Math.round(this.freight.worth)} shells now.`);
    if (world.riding) this.slalom(dt, world);
  }
  slalom(dt, world) {
    const hit = (i, wide = 5.6) => { const g = SLALOM[i], dx = world.cart.x - g.x, dz = world.cart.z - g.z, along = dx * Math.sin(g.yaw) + dz * Math.cos(g.yaw), across = dx * Math.cos(g.yaw) - dz * Math.sin(g.yaw); return Math.abs(along) < 3.2 && Math.abs(across) < wide; };
    if (!this.run) { for (const order of [[0, 1, 2, 3, 4, 5, 6], [6, 5, 4, 3, 2, 1, 0]]) if (this.opened.has(0) && hit(order[0])) { this.run = { order, next: 1, left: NEEDLES_LIMIT }; world.sound.chime(0); this.tell('hint', 'Clock is running', 'Seven gates. Either side of the flags will not do.'); break; } return; }
    const r = this.run; r.left -= dt; if (hit(r.order[r.next])) { world.sound.chime(r.next); r.next++; if (r.next === 7) { const t = NEEDLES_LIMIT - r.left; const record = !this.best || t < this.best; if (record) this.best = t; this.flags.needles = 1; this.run = null; world.sound.fanfare(); this.tell('item', `Threaded in ${t.toFixed(1)} s`, this.opened.has(5) ? (record ? 'A new best.' : `Best: ${this.best.toFixed(1)} s`) : 'The latch springs. The wheel is free.'); } } else if (r.left <= 0) { this.run = null; this.tell('hint', 'Out of time', 'Sail back through the first gate to try again.'); }
  }
  openSluice(i, world) {
    this.opened.add(i); world.waters.open(i); const l = LANDMARKS.find((q) => q.sluice === i); world.sound.sluice(i === 7); this.tell('sluice', i === 7 ? 'The sea comes home' : `${l.name}: water!`, i === 7 ? 'Tide: in.' : this.opened.size === 7 ? 'Seven of seven. The Headgate is listening.' : `${this.opened.size} of 7 sluices open`);
    const [sx, sz] = l.sluiceAt; if (i === 7) world.camera.direct({ eye: [40, 13, -655], eyeTo: [46, 34, -590], look: [40, 20, -780], lookTo: [30, 6, -700], fov: 0.95, seconds: 13 });
    else { const c = WATERWAYS[i].basins[0], a = Math.atan2(sx - c[0], sz - c[1]); world.camera.direct({ eye: [sx + Math.sin(a) * 16, 7, sz + Math.cos(a) * 16], eyeTo: [sx + Math.sin(a + 0.35) * 26, 24, sz + Math.cos(a + 0.35) * 26], look: [sx, 2.5, sz], lookTo: [c[0], 0, c[1]], fov: 0.95, seconds: 7.5 }); }
    this.current(); this.save(world);
  }
}
