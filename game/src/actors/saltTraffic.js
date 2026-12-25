// Other crews on the Pilot's Line: they sail by the same wind, keep to the right, dip a pennant when hailed, and gossip.
'use strict';

const SALT_CREWS = [
  { name: 'The Sable Tern', pilot: 'sefa', livery: 'tern', at: 0.10, way: 1, talk: 'Saw something green winking in the salt.' },
  { name: 'Marigold Debt', pilot: 'bram', livery: 'saffron', at: 0.24, way: -1, talk: 'Nearly rolled over a float back there.' },
  { name: 'Patient Eel', pilot: 'marn', livery: 'kelp', at: 0.41, way: 1, talk: 'My cousin swears she heard one humming.' },
  { name: 'Aunt Vesper', pilot: 'ilo', livery: 'dusk', at: 0.56, way: -1, talk: 'Too heavy laden to stop for it myself.' },
  { name: 'Second Helping', pilot: 'marn', livery: 'saffron', at: 0.70, way: 1, talk: 'Glass, round, not mine. Yours if you like.' },
  { name: 'The Late Reply', pilot: 'sefa', livery: 'dusk', at: 0.88, way: -1, talk: 'Mark this down before I forget it.' },
];
const CREW_PACE = 13, LANE = 3.3, HAIL_REACH = 34;

class SaltTraffic {
  constructor(device, terrain) {
    this.terrain = terrain; this.miles = [0]; for (let i = 1; i < PILOT_LINE.length; i++) this.miles.push(this.miles[i - 1] + Math.hypot(PILOT_LINE[i][0] - PILOT_LINE[i - 1][0], PILOT_LINE[i][1] - PILOT_LINE[i - 1][1])); this.length = this.miles[this.miles.length - 1];
    this.crews = SALT_CREWS.map((c) => ({ ...c, along: c.at * this.length, cart: new SailCart(device, c.livery), body: new Wayfarer(device, c.pilot), pace: 0, quiet: 0, dip: 0, turned: c.way > 0 ? 0 : Math.PI }));
    for (const c of this.crews) this.place(c, 0, { heading: 1, x: 0.8, z: 0.5, strength: 1 });
  }
  // A point and heading at a distance along the road.
  milepost(d) {
    let i = 1; while (i < this.miles.length - 1 && this.miles[i] < d) i++; const a = PILOT_LINE[i - 1], b = PILOT_LINE[i], t = clamp((d - this.miles[i - 1]) / (this.miles[i] - this.miles[i - 1]), 0, 1); return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), headingTo(a[0], a[1], b[0], b[1])];
  }
  mileNear(x, z) { let best = 0; PILOT_LINE.forEach((p, i) => { if (Math.hypot(p[0] - x, p[1] - z) < Math.hypot(PILOT_LINE[best][0] - x, PILOT_LINE[best][1] - z)) best = i; }); return this.miles[best]; }
  place(crew, dt, wind) {
    const [x, z] = this.milepost(crew.along), ahead = this.milepost(clamp(crew.along + crew.way * 9, 0, this.length)), c = crew.cart, road = this.milepost(crew.along)[2] + (crew.way > 0 ? 0 : Math.PI), course = Math.hypot(ahead[0] - x, ahead[1] - z) > 2 ? headingTo(x, z, ahead[0], ahead[1]) : road;
    c.yaw = dt ? dampAngle(c.yaw, course, 1.8, dt) : course; const wantX = x - Math.cos(road) * LANE, wantZ = z + Math.sin(road) * LANE; c.x = dt ? damp(c.x, wantX, 2.2, dt) : wantX; c.z = dt ? damp(c.z, wantZ, 2.2, dt) : wantZ; c.y = this.terrain.heightAt(c.x, c.z); c.speed = crew.pace;
    const lee = angleDelta(c.yaw + Math.PI, wind.heading); c.boom = damp(c.boom, clamp(lee * 0.62, -1.25, 1.25) || 0.12, 2, dt || 9); c.fill = 0.92; c.heel = damp(c.heel, Math.sin(angleDelta(wind.heading, c.yaw)) * 0.07, 2, dt || 9); c.pose(dt, wind); crew.body.pose({ ...c.pilotPose(), wave: crew.dip > 0 ? 1 : 0 }, dt);
  }
  update(dt, world) {
    const { wind, cart, riding, at } = world;
    for (const crew of this.crews) {
      const c = crew.cart, dx = cart.x - c.x, dz = cart.z - c.z, gap = Math.hypot(dx, dz), blocked = gap < 13 && dx * Math.sin(c.yaw) + dz * Math.cos(c.yaw) > 1, off = angleDelta(wind.heading, c.yaw);
      crew.pace = damp(crew.pace, blocked ? 0 : CREW_PACE * (0.55 + 0.45 * sailDrive(off)), blocked ? 3 : 0.7, dt); crew.along += crew.pace * crew.way * dt; crew.dip = Math.max(0, crew.dip - dt); crew.quiet = Math.max(0, crew.quiet - dt);
      if (crew.along > this.length - 30) crew.way = -1; else if (crew.along < 30) crew.way = 1; if (Math.hypot(at[0] - c.x, at[1] - c.z) < 900) this.place(crew, dt, wind);
      if (riding && gap < 3.4 && gap > 0.01) { cart.x += dx / gap * (3.4 - gap); cart.z += dz / gap * (3.4 - gap); if (Math.abs(cart.speed) > 6) world.sailing.bump = 0.5; cart.speed *= 0.97; }
    }
  }
  within(x, z) { return this.crews.find((c) => c.quiet <= 0 && Math.hypot(c.cart.x - x, c.cart.z - z) < HAIL_REACH); }
  hail(crew) { crew.quiet = 150; crew.dip = 3; return crew.talk; }
  drawables() { return this.crews.flatMap(({ cart: c, body }) => [{ mesh: c.mesh, model: c.model, bones: c.bones, at: [c.x, c.y + 4, c.z], radius: 7, reach: 900 }, { mesh: body.mesh, model: body.model, bones: body.bones, at: [c.x, c.y + 2, c.z], radius: 2, reach: 260 }]); }
}
