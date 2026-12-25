// The wind over the flats, and what it does to a cart with a sail: reach fast, run steady, beat slowly.
'use strict';

class SeaWind {
  constructor() { this.heading = 1.05; this.strength = 1; this.clock = 0; this.x = Math.sin(this.heading); this.z = Math.cos(this.heading); }
  update(dt) { this.clock += dt; const t = this.clock; this.heading = 1.05 + Math.sin(t * 0.011) * 0.85 + Math.sin(t * 0.037 + 2) * 0.25; this.strength = 0.95 + Math.sin(t * 0.09) * 0.16 + Math.sin(t * 0.31 + 1) * 0.10; this.x = Math.sin(this.heading); this.z = Math.cos(this.heading); }
  uniform() { return [this.x, this.z, this.strength, 0]; }
  name() { return ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(((this.heading + Math.PI) % TAU + TAU) % TAU / TAU * 8 + 4) % 8 ^ 0]; }
}

// Share of the wind's push a sail turns into speed. off = 0 running before the wind, PI = straight into it.
function sailDrive(off) {
  const a = Math.abs(off) / Math.PI, reach = Math.exp(-Math.pow((a - 0.46) / 0.24, 2)), run = 0.74 * (1 - smoothstep(0.35, 0.8, a));
  return Math.max(reach, run, 0.30); // crews always carry a pole: nobody is ever stranded
}
const pointOfSail = (off) => { const a = Math.abs(off) / Math.PI; return a < 0.16 ? 'Running' : a < 0.40 ? 'Broad reach' : a < 0.60 ? 'Beam reach' : a < 0.80 ? 'Close hauled' : 'Into the wind'; };

const TOP_SPEED = 25;
class SailingPhysics {
  constructor(cart, contact, waters) { this.cart = cart; this.contact = contact; this.waters = waters; this.bump = 0; this.onWater = false; this.onRoad = false; this.off = 0; this.fittings = {}; this.drag = 1; this.gust = 1; }
  step(dt, control, wind) {
    const c = this.cart; this.off = angleDelta(wind.heading, c.yaw); const drive = sailDrive(this.off), depth = this.waters.depthAt(c.x, c.z), road = nearestRoadDistance(c.x, c.z);
    this.onWater = depth > 0.004; this.onRoad = road < 7; const ground = this.contact.terrain.heightAt(c.x, c.z), rough = ground > 0.3 ? 0.42 : 1, surface = groundPace(this.onWater, this.onRoad, this.fittings) * this.drag * rough;
    const wanted = control.throttle > 0 ? TOP_SPEED * drive * wind.strength * this.gust * surface * (control.haste ? 1.14 : 0.92) : control.throttle < 0 ? -4 : 0, rate = control.throttle > 0 ? 0.42 : control.throttle < 0 ? (c.speed > 0.5 ? 1.9 : 0.8) : 0.24;
    c.speed = damp(c.speed, wanted, rate, dt); c.fill = damp(c.fill, control.throttle > 0 ? 0.55 + drive * 0.45 : 0.12, 2.4, dt); c.steer = damp(c.steer, control.steer, 5.5, dt);
    const agility = lerp(1.5, 0.62, saturate(Math.abs(c.speed) / TOP_SPEED)); c.yaw += c.steer * agility * dt * clamp(c.speed / 5, -0.7, 1);
    let x = c.x + Math.sin(c.yaw) * c.speed * dt, z = c.z + Math.cos(c.yaw) * c.speed * dt;
    if (this.contact.terrain.slopeAt(x, z) > 0.62 && this.contact.terrain.heightAt(x, z) > c.y + 0.02) { x = c.x; z = c.z; this.bump = Math.max(this.bump, Math.abs(c.speed) / 14); c.speed *= -0.18; }
    for (const reach of [1.5, -1.7]) { const px = x + Math.sin(c.yaw) * reach, pz = z + Math.cos(c.yaw) * reach, r = this.contact.resolve(px, pz, 1.35, c.y + 0.35, 1.2); if (r.hit > 0) { x += r.x - px; z += r.z - pz; const into = -(Math.sin(c.yaw) * r.nx + Math.cos(c.yaw) * r.nz) * Math.sign(c.speed); if (into > 0) { this.bump = Math.max(this.bump, Math.abs(c.speed) * into / 12); c.speed *= 1 - 0.75 * into * Math.min(1, dt * 14); } const glance = Math.sin(c.yaw) * r.nz - Math.cos(c.yaw) * r.nx; c.yaw += -glance * reach * 0.35 * dt * Math.min(8, Math.abs(c.speed)); } }
    const limit = Math.hypot(x, z); if (limit > 1040) { x *= 1040 / limit; z *= 1040 / limit; } c.x = x; c.z = z; this.bump = Math.max(0, this.bump - dt * 2.5);
    const h = this.contact.terrain, fwd = 1.8, side = 1.6, sx = Math.cos(c.yaw), sz = -Math.sin(c.yaw), front = h.heightAt(x + Math.sin(c.yaw) * fwd, z + Math.cos(c.yaw) * fwd), back = h.heightAt(x - Math.sin(c.yaw) * fwd * 1.6, z - Math.cos(c.yaw) * fwd * 1.6), left = h.heightAt(x + sx * side, z + sz * side), right = h.heightAt(x - sx * side, z - sz * side);
    c.y = damp(c.y, Math.max((front + back) / 2, (left + right) / 2) - (this.onWater ? 0.05 : 0), 14, dt); c.pitch = damp(c.pitch, -Math.atan2(front - back, fwd * 2.6), 8, dt); c.roll = damp(c.roll, Math.atan2(left - right, side * 2), 8, dt);
    // the sail swings to leeward and the hull leans with the load
    const lee = angleDelta(c.yaw + Math.PI, wind.heading), set = clamp(lee * 0.62, -1.25, 1.25); c.boom = damp(c.boom, Math.abs(set) < 0.12 ? Math.sign(c.boom || 1) * 0.12 : set, 2.6, dt); const press = Math.sin(this.off) * c.fill * saturate(c.speed / 12); c.heel = damp(c.heel, clamp(press * 0.12 - c.steer * c.speed * 0.0042, -0.17, 0.17), 3, dt);
    c.pose(dt, wind);
  }
}
