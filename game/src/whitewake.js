// Whitewake: builds the world once, then runs it. Every system meets here and nowhere else.
'use strict';

const DAY_MINUTES = 26;

class Whitewake {
  constructor() { this.canvas = el('sea'); this.staged = new URLSearchParams(location.search).get('shot'); this.riding = false; this.hour = 8.6; this.at = [0, 0, 0]; this.yaw = 0; this.offer = null; this.holding = false; this.hoist = null; this.fade = 1; this.time = 0; this.playing = false; this.frameCost = 16; this.talkingTo = null; }

  async build(report) {
    const step = async (text, work) => { report(text); await new Promise((r) => setTimeout(r, 12)); const t = performance.now(), out = work(); this.buildTimes[text] = Math.round(performance.now() - t); return out; }; this.buildTimes = {};
    await step('Unrolling the chart…', () => { this.renderer = new SeaRenderer(this.canvas); this.device = this.renderer.device; });
    await step('Laying down the sea floor…', () => { this.terrain = new DrySeaTerrain(); this.renderer.chunks = this.terrain.buildChunks(this.device); });
    await step('Working out where the water will run…', () => { this.waters = new SluiceWaters(this.terrain); this.waters.upload(this.device); });
    this.site = new SiteBuilder(this.terrain); for (const [text, builder] of [['Lifting the mountains…', buildFarRange], ['Raising Keelhaven…', buildKeelhaven], ['Paving the square…', buildTownSquare],['Setting old bones…', buildOldMarrow], ['Grounding the Perpetua…', buildPerpetua], ['Counting her convoy…', buildLostConvoy], ['Filling the terraces…', buildTerraces], ['Raising the Rakers’ Mill…', buildRakersMill], ['Tuning the Windcomb…', buildWindcomb], ['Carving the Needles…', buildNeedles], ['Sinking the Quarter…', buildDrownedQuarter], ['Lighting Candle Rock…', buildCandleRock], ['Shutting the Headgate…', buildHeadgate]]) await step(text, () => this.raise(builder));
    await step('Hanging seven wheels…', () => { this.site.forge = new MeshForge(); this.props = new StoryProps(this.device, this.terrain, this.site); this.props.shipWheel = this.site.shipWheel; this.keepStatic(this.site.forge); });
    await step('Growing the reefs…', () => { this.flora = new ReefAndFlora(this.device, this.terrain, this.waters, this.site); for (const b of this.flora.batches) this.renderer.statics.push({ ...b, at: [b.x, 4, b.z] }); });
    await step('Waking everyone up…', () => {
      this.contact = new GroundContact(this.terrain, this.site); this.sky = new SkyLife(this.device, this.site.spinners); this.folk = new SaltFolk(this.device, this.contact); this.crowd = new TownCrowd(this.device, this.contact); this.traffic = new SaltTraffic(this.device, this.terrain); this.planner = new RoutePlanner(this.contact, this.waters); this.topsail = forgeMesh(this.device, shapeTopsail); this.body = new Wayfarer(this.device, 'tamsin'); this.wind = new SeaWind(); this.storm = new SaltStorm(this.contact); this.cart = new SailCart(this.device); this.foot = new FootTravel(this.contact, this.waters); this.sailing = new SailingPhysics(this.cart, this.contact, this.waters); this.camera = new HorizonCamera(this.contact);
      this.quests = new SluiceQuests(); this.sound = new WindOrchestra(); this.input = new HelmInput(this.canvas); this.chart = new ChartPainter(this.terrain, this.waters); this.hud = new PilotHud(this.chart); this.hud.full.addEventListener('click', (e) => this.hud.pickOnChart(e, this));
    });
    await this.shadersReady(report);
  }
  // Give the driver time to finish its shaders without freezing the page.
  async shadersReady(report) { report('Mixing the light…'); for (let i = 0; i < 400 && !this.device.programsReady(); i++) await new Promise((r) => setTimeout(r, 50)); }
  raise(builder) { this.site.forge = new MeshForge(); builder(this.site); this.keepStatic(this.site.forge); }
  keepStatic(forge) { const mesh = forge.bake(this.device); this.renderer.statics.push({ mesh, at: mesh.center, radius: mesh.radius }); }

  begin(saved) {
    if (saved) { this.quests.load(saved); this.waters.setOpened([...this.quests.opened]); this.hour = saved.hour; this.foot.placeAt(...saved.foot); [this.cart.x, this.cart.z, this.cart.yaw] = saved.cart; if (saved.riding) this.board(true); if (this.quests.finished) this.props.floodOpen = 1; } else { this.foot.placeAt(-560.5, 522.5, -1.4); this.camera.yaw = -1.4; }
    document.body.classList.remove('title'); this.playing = true; this.camera.shot = null; this.camera.fresh = true; this.sound.start(); this.input.wantsLock = true; this.locate();
  }

  // --- getting on and off things ---
  board(quiet) { this.riding = true; this.camera.yaw = this.cart.yaw; this.cart.livery = this.quests.livery; if (!quiet) { this.sound.creak(); this.quests.save(this); } }
  dismount() { this.riding = false; this.cart.speed = 0; const c = this.cart; for (const side of [2.5, -2.5, 3.6]) { const x = c.x + Math.cos(c.yaw) * side, z = c.z - Math.sin(c.yaw) * side; if (this.contact.resolve(x, z, 0.4, c.y + 0.1).hit > 0) continue; this.foot.placeAt(x, z, c.yaw, this.contact.heightAt(x, z, c.y)); break; } this.sound.thud(); this.quests.save(this); }
  rideHoist(up) { this.hoist = { up, t: 0 }; this.sound.creak(); }
  converse(who, lines, after) { this.talkingTo = who; this.hud.say(who, lines, () => { this.talkingTo = null; if (after) after(); }); }
  changeSail() { const q = this.quests, owned = ['sunrise', ...(q.floats.size >= 8 ? ['tidemark'] : []), ...(q.freightDone >= 2 ? ['nightwatch'] : [])]; q.livery = this.cart.livery = owned[(owned.indexOf(this.cart.livery) + 1) % owned.length]; q.tell('hint', SAIL_LIVERIES[q.livery].name, owned.length === 1 ? 'Find 8 floats or deliver 2 freights for more sails.' : ''); }

  locate() { const c = this.cart, f = this.foot; this.at = this.riding ? [c.x, c.z, c.y] : [f.x, f.z, f.y]; this.yaw = this.riding ? c.yaw : f.yaw; }

  // --- one tick ---
  tick(dt) {
    this.time += dt; const input = this.input, story = this.quests, busy = this.hud.speech || this.hud.chartOpen || this.hud.board.open || this.camera.shot || this.hoist, idle = { forward: 0, right: 0, haste: false, jump: false, throttle: 0, steer: 0 }, intent = this.playing && !busy ? input.intent() : idle;
    this.wind.update(dt); this.waters.update(dt); if (this.playing && !this.hud.chartOpen) this.hour = (this.hour + dt * 24 / (DAY_MINUTES * 60)) % 24;
    this.sailing.fittings = story.fittings; this.sailing.drag = story.market.drag(); this.storm.update(dt, this); this.sailing.gust = this.storm.gustAt(this.cart.x, this.cart.z); this.cart.topmast = !!story.fittings.topsail;
    if (this.playing) this.readKeys(input); if (this.riding) this.sailing.step(dt, intent, this.wind); else { if (!this.hoist) this.foot.step(dt, intent, this.camera.yaw); if (Math.abs(this.cart.speed) > 0.05 || !this.parked) { this.sailing.step(dt, idle, this.wind); this.parked = true; } else { this.cart.fill = damp(this.cart.fill, 0.08, 2, dt); this.cart.pose(dt, this.wind); } }
    if (this.hoist) this.moveHoist(dt); this.locate(); this.offer = this.playing && !busy ? story.offer(this) : null; this.haul = this.playing && !busy ? story.freightOffer(this) : null; this.passing = this.playing && !busy ? this.traffic.within(this.at[0], this.at[1]) : null; this.holding = input.held('KeyE'); if (this.playing) this.storm.gather(this); story.update(this.playing ? dt : 0, this); this.knocked = false; this.planner.follow(this); if (this.sailing.bump > 0.35 && !this.bumped) { this.knocked = true; this.sound.thud(); this.camera.shake = Math.min(1, this.sailing.bump); this.bumped = true; } else if (this.sailing.bump < 0.1) this.bumped = false;
    this.poseTraveller(dt, intent); this.folk.update(dt, { x: this.at[0], z: this.at[1], y: this.at[2] }, this.talkingTo); this.crowd.update(dt, this.at); this.traffic.update(dt, this); this.sky.update(dt, this.wind, this.time); this.props.update(dt, story, this.wind, this.time); this.puff(dt);
    if (this.playing && !this.hud.chartOpen) this.camera.steer(input.dx, input.dy, input.wheel); this.camera.update(dt, { x: this.at[0], y: this.at[2], z: this.at[1], yaw: this.yaw, riding: this.riding, speed: this.cart.speed, steer: this.cart.steer }, this.playing && !busy && (input.glass || input.held('KeyF'))); this.sound.update(this); input.endFrame();
  }
  readKeys(input) {
    const digit = ['Digit1', 'Digit2', 'Digit3'].findIndex((c) => input.hit(c)); if (this.hud.board.open) { if (digit >= 0) this.quests.takeCard(digit, this); else if (input.hit('KeyG', 'KeyE', 'Escape', 'KeyW', 'KeyM')) this.hud.board.close(); return; }
    if (digit >= 0 && (this.hud.chartOpen || this.riding)) { this.planner.choose(digit); if (this.hud.chartOpen) this.hud.listRoutes(this); this.sound.tick(); } if (input.hit('KeyH') && this.passing) this.quests.hearRumour(this.passing, this);
    if (input.hit('KeyM', 'Tab')) { this.hud.toggleChart(); this.sound.tick(); if (this.hud.chartOpen) input.release(); } else if (input.hit('Escape') && this.hud.chartOpen) this.hud.toggleChart(false); if (input.hit('KeyN')) this.quests.tell('hint', this.sound.toggle() ? 'Sound off' : 'Sound on');
    if (input.hit('KeyE')) { if (this.hud.nextLine()) return; if (this.camera.shot && this.camera.shot.age > 1.2) { this.camera.direct(null); this.camera.fresh = true; return; } if (this.offer && !this.offer.hold && this.offer.act) this.offer.act(); } if (input.hit('KeyG') && this.haul) this.haul.act(); if (input.hit('KeyL') && this.riding) this.changeSail();
    if (input.hit('KeyR') && !this.riding && this.quests.opened.has(0) && !this.hoist && this.foot.y < 2) { const a = this.camera.yaw, x = this.at[0] + Math.sin(a) * 7, z = this.at[1] + Math.cos(a) * 7; if (Math.hypot(this.cart.x - x, this.cart.z - z) > 40 && this.contact.resolve(x, z, 2, 0.4).hit === 0 && this.terrain.heightAt(x, z) < 0.5) { this.cart.x = x; this.cart.z = z; this.cart.yaw = a + 1.2; this.parked = false; this.quests.tell('hint', 'You whistle', 'The Magpie always did come downwind.'); this.sound.chime(4); } }
  }
  moveHoist(dt) { const h = this.hoist; h.t = Math.min(1, h.t + dt / 7); const k = h.up ? h.t : 1 - h.t; this.props.hoistLift = k; const foot = this.terrain.heightAt(...HOIST.foot), top = this.terrain.heightAt(...HOIST.top); this.foot.x = lerp(HOIST.foot[0], HOIST.top[0], smoothstep(0.75, 1, k)); this.foot.z = lerp(HOIST.foot[1], HOIST.top[1], smoothstep(0.75, 1, k)); this.foot.y = lerp(foot, top, smoothstep(0, 0.85, k)) + 0.15; this.foot.speed = 0; if (h.t >= 1) { this.hoist = null; this.foot.placeAt(this.foot.x - (h.up ? 2.4 : -2.4), this.foot.z - (h.up ? 1.6 : -2.4)); this.sound.thud(); } }
  poseTraveller(dt, intent) {
    const f = this.foot, reach = this.quests.cranking >= 0 ? 1 : 0; if (this.riding) { this.body.pose(this.cart.pilotPose(), dt); return; }
    const run = f.speed / 8.2, stride = f.speed < 0.15 ? 0 : clamp(run * 1.05, 0.18, 1); this.body.pose({ x: f.x, y: f.y - f.landing * 0.08, z: f.z, yaw: f.yaw, stride, airborne: !f.grounded, reach, look: clamp(angleDelta(f.yaw, this.camera.yaw) * 0.3, -0.6, 0.6), stream: this.wind.strength * 0.25 }, dt);
  }
  puff(dt) {
    const p = this.renderer.puffs, c = this.cart; if (this.riding && Math.abs(c.speed) > 2) p.trail([c.x, c.y, c.z], c.yaw, Math.abs(c.speed), this.sailing.onWater, dt); if (this.foot.wading && !this.riding && this.foot.speed > 1 && p.random() < dt * 14) p.emit({ at: [this.foot.x, 0.08, this.foot.z], velocity: [p.random() - 0.5, 1.2, p.random() - 0.5], life: 0.4, size: 0.09, grow: 1.5, alpha: 0.6, gravity: 6 });
    p.windRibbons(this.camera.eye, V3.normalize(V3.sub(this.camera.look, this.camera.eye)), { x: this.wind.x, z: this.wind.z, strength: this.wind.strength }, dt);
    if (this.quests.finished && p.random() < dt * 26) { const s = p.random.sign(), side = p.random() < 0.6; p.emit({ at: side ? [DOOR.x + (p.random() - 0.5) * 22, 1, DOOR.z + 32 + p.random() * 8] : [DOOR.x + s * 52, 1, DOOR.z + 10], velocity: [(p.random() - 0.5) * 5, 4 + p.random() * 5, 3 + p.random() * 5], life: 2.4, size: 2 + p.random() * 2.5, grow: 2.6, color: [0.96, 0.98, 1], alpha: 0.35, drag: 0.5 }); } p.update(dt);
  }

  draw() {
    this.renderer.resize(innerWidth, innerHeight, this.pixelRatio || Math.min(devicePixelRatio || 1, 1.5)); const goal = this.playing && !this.talkingTo ? this.quests.goal(this) : null; this.props.marker = goal && goal[2] < 7 ? [goal[0], (goal[2] > 5.5 ? 0 : 0) + Math.max(this.terrain.heightAt(goal[0], goal[1]), 0) + (goal[2] > 9 ? goal[2] : goal[2] - 0.4), goal[1]] : null;
    const sky = daylightAt(this.hour), view = this.view = this.camera.matrices(this.canvas.width / this.canvas.height), c = this.cart, items = [...this.props.drawables(this.quests, view.eye, this.storm.finds), ...this.sky.drawables(), ...this.folk.drawables(view.eye), ...this.crowd.drawables(view.eye), ...this.traffic.drawables(), { mesh: c.mesh, model: c.model, bones: c.bones, at: [c.x, c.y + 4, c.z], radius: 7, reach: 900 }]; if (c.topmast) items.push({ mesh: this.topsail, model: c.model, bones: c.bones, at: [c.x, c.y + 8, c.z], radius: 5, reach: 500 }); for (const [x, z] of this.planner.pennants()) items.push({ mesh: this.props.pennant, model: M4.place(x, this.terrain.heightAt(x, z), z, this.wind.heading, 1.5), at: [x, 2.5, z], radius: 4, reach: 520 }); if (this.camera.spyglass < 0.4) items.push({ mesh: this.body.mesh, model: this.body.model, bones: this.body.bones, at: V3.add(this.body.at, [0, 0.9, 0]), radius: 1.8 });
    this.renderer.render({ camera: view, sky, wind: this.wind.uniform(), storm: this.storm.uniform(), waters: this.waters, time: this.time, items, lamps: [...this.site.lamps, [c.x - Math.sin(c.yaw) * 2.9, 2.2, c.z - Math.cos(c.yaw) * 2.9, 13]], focus: V3.add(view.eye, V3.scale(view.forward, 14)), cart: [c.x, c.z, this.riding && this.sailing.onWater ? saturate(Math.abs(c.speed) / 12) : 0, 0], fade: this.fade, mirrorWanted: view.eye[1] < 260 });
  }
  // Drop internal resolution when frames run long, raise it again when there is room.
  tuneQuality(ms) { this.frameCost = lerp(this.frameCost, ms, 0.04); if (this.staged || this.time < 4 || this.time - (this.tunedAt || 0) < 2.5) return; const r = this.renderer; if (this.frameCost > 24 && r.renderScale > 0.55) { r.renderScale = Math.max(0.55, r.renderScale - 0.12); this.tunedAt = this.time; } else if (this.frameCost < 13 && r.renderScale < 1) { r.renderScale = Math.min(1, r.renderScale + 0.08); this.tunedAt = this.time; } }
  frame(now) { const ms = Math.min(120, now - (this.last || now - 16)); this.last = now; if (!this.paused) { this.tuneQuality(ms); let left = Math.min(0.1, ms / 1000); while (left > 0 && !(this.holdAt && this.time > this.holdAt)) { const dt = Math.min(1 / 45, left); this.tick(dt); left -= dt; } this.draw(); this.hud.update(ms / 1000, this); } requestAnimationFrame((t) => this.frame(t)); }
}

function fitInterface() { const small = Math.min(innerWidth / 96, innerHeight / 60); document.documentElement.style.setProperty('--u', `${(8 * Math.pow(small / 8, small > 8 ? 0.72 : 1)).toFixed(2)}px`); }

async function launchWhitewake() {
  fitInterface(); addEventListener('resize', fitInterface); const game = window.whitewake = new Whitewake(), note = el('loading-note');
  try { await game.build((t) => { note.textContent = t; }); } catch (e) { note.textContent = e.message; throw e; }
  const saved = SluiceQuests.read(); el('resume').hidden = !saved; el('resume').onclick = () => game.begin(saved); el('start').onclick = () => game.begin(null); if (saved) { el('start').textContent = 'New voyage'; el('start').className = 'plain'; }
  game.hour = 17.3; game.camera.direct({ eye: [-436, 3.4, 392], eyeTo: [-446, 5, 398], look: [-476, 4.4, 446], lookTo: [-478, 4.4, 446], fov: 0.95, seconds: 1e6 }); game.locate(); if (game.staged) stageShot(game, game.staged); addEventListener('beforeunload', () => { if (game.playing && !game.staged) game.quests.save(game); });
  requestAnimationFrame((t) => { game.frame(t); el('loading').classList.add('gone'); });
}
launchWhitewake();
