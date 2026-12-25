// The Grievance: a wall of salt that walks downwind across the sea bed, quickens every sail inside it, and digs up what it passes over.
'use strict';

const STORM_REACH = 150, STORM_TOP = 120, STORM_PACE = 8.5, STORM_REST = 95, STORM_EDGE = 900;

const STORM_FINDS = [
  { name: 'A purser’s chest', note: 'Paid in full, nineteen years late.', shells: 14 },
  { name: 'Eleven blue plates', note: 'The twelfth is somewhere under Keelhaven.', shells: 9 },
  { name: 'A brass sextant', note: 'Still insists there is a horizon.', shells: 12 },
  { name: 'Somebody’s good boots', note: 'Both of them, which is the surprising part.', shells: 7 },
  { name: 'A crate of lamp wicks', note: 'Hob will want these.', shells: 10 },
  { name: 'The Late Reply’s last mail', note: 'It is all bills.', shells: 8 },
];

class SaltStorm {
  constructor(contact) { this.contact = contact; this.random = seededRandom(1907); this.awake = false; this.x = 0; this.z = 0; this.heading = 1; this.strength = 0; this.rest = 45; this.walked = 0; this.finds = []; this.found = 0; this.within = 0; }

  // It rises upwind and a little to one side, so it always crosses some part of the voyage.
  rise(wind) { const aside = (this.random() - 0.5) * 900; this.awake = true; this.heading = wind.heading; this.x = -wind.x * STORM_EDGE * 0.85 + wind.z * aside; this.z = -wind.z * STORM_EDGE * 0.85 - wind.x * aside; this.strength = 0; this.walked = 0; this.finds = []; }

  // How deep in the storm a place is: 0 outside, 1 in the heart of it.
  depthAt(x, z) { return this.strength * (1 - smoothstep(0.45, 1, Math.hypot(x - this.x, z - this.z) / STORM_REACH)); }
  gustAt(x, z) { return 1 + 0.55 * this.depthAt(x, z); }
  crosses(path) { return path.some(([x, z]) => this.depthAt(x, z) > 0.35); }

  update(dt, world) {
    if (!world.playing || !world.quests.opened.has(0)) return;
    if (!this.awake) { this.rest -= dt; if (this.rest <= 0) { this.rise(world.wind); world.quests.tell('hint', 'The Grievance is up', 'A salt storm is walking the flats. Look for the white wall, or press M.'); } return; }
    this.heading = dampAngle(this.heading, world.wind.heading, 0.06, dt); const step = STORM_PACE * dt; this.x += Math.sin(this.heading) * step; this.z += Math.cos(this.heading) * step; this.walked += step;
    const spent = Math.hypot(this.x, this.z) > STORM_EDGE && this.walked > STORM_EDGE * 0.5; this.strength = clamp(this.strength + dt * (spent ? -0.10 : 0.16), 0, 1);
    if (spent && this.strength <= 0) { this.awake = false; this.rest = STORM_REST; return; }
    this.uncover(); this.greet(world);
  }
  // Every so often the wind lifts enough salt to show what the sea dropped.
  uncover() {
    if (this.walked < (this.finds.length + 1) * 170 || this.finds.length >= STORM_FINDS.length) return; const side = (this.random() - 0.5) * 110, back = -STORM_REACH * 0.7, x = this.x + Math.sin(this.heading) * back + Math.cos(this.heading) * side, z = this.z + Math.cos(this.heading) * back - Math.sin(this.heading) * side;
    const buried = this.contact.terrain.heightAt(x, z) > 0.3 || this.contact.resolve(x, z, 2.5, 0.4).hit > 0 || Math.hypot(x, z) > 820; this.finds.push({ ...STORM_FINDS[(this.found + this.finds.length) % STORM_FINDS.length], x, z, turn: this.random() * TAU, taken: buried });
  }
  greet(world) {
    const was = this.within, now = this.depthAt(world.at[0], world.at[1]); this.within = now; if (was < 0.2 && now >= 0.2) world.quests.tell('hint', 'Into the Grievance', world.quests.freight && world.quests.freight.job.kind === 'fragile' ? 'Half again the wind. Your cargo is glass.' : 'Half again the wind, and no horizon.');
    if (now > 0.2 && world.riding) world.camera.shake = Math.max(world.camera.shake, now * 0.22);
  }
  // Walk or roll over a find to claim it.
  gather(world) {
    for (const f of this.finds) { if (f.taken || Math.hypot(f.x - world.at[0], f.z - world.at[1]) > (world.riding ? 3.4 : 2)) continue; f.taken = true; this.found++; world.quests.market.shells += f.shells; world.quests.tell('item', `${f.name}: ${f.shells} shells`, f.note); world.sound.pickup(); }
  }
  uniform() { return [this.x, this.z, STORM_REACH, this.strength]; }
}

function shapeStormFind(f) { // a chest half out of the salt, with the lid thrown back and a glint inside
  f.push(M4.translate(0, 0.28, 0), M4.rotateX(-0.22), M4.rotateZ(0.14)); f.paint(PAINT.oak, SURFACE.wood).box(1.7, 0.9, 1.05); f.paint(PAINT.brass, SURFACE.brass, 0.6); for (const s of [-0.62, 0.62]) f.push(M4.translate(s, 0, 0)).box(0.16, 0.95, 1.1).pop();
  f.push(M4.translate(0, 0.72, -0.62), M4.rotateX(-0.95)); f.paint(PAINT.oak, SURFACE.wood).box(1.7, 0.16, 1.0); f.paint(PAINT.brass, SURFACE.brass, 0.6); for (const s of [-0.62, 0.62]) f.push(M4.translate(s, 0, 0)).box(0.16, 0.2, 1.05).pop(); f.pop();
  f.paint(0xffd26a, SURFACE.lamp); for (let i = 0; i < 7; i++) f.push(M4.translate(-0.55 + i * 0.18, 0.50 + (i % 3) * 0.05, (i % 2 - 0.5) * 0.34)).ellipsoid(0.14, 0.11, 0.14, 8, 6).pop(); f.pop();
}
