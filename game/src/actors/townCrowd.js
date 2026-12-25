// Keelhaven's passers-by: they stroll between stalls, doors and jetties, stop to look about, and carry the shopping home.
'use strict';

const TOWN_STOPS = [[-583, 524], [-577, 542], [-567, 530], [-590, 532], [-585, 545], [-565, 519], [-549, 507], [-571, 522], [-546, 495], [-538, 500], [-556, 527], [-579, 516], [-528, 490], [-562, 540]];
const TOWN_LOOKS = ['sefa', 'marn', 'child', 'ilo', 'bram', 'fisher', 'widow', 'child', 'baker', 'fisher', 'widow'];

class TownCrowd {
  constructor(device, contact) {
    this.contact = contact; this.random = seededRandom(88); this.basket = forgeMesh(device, (f) => { f.paint(PAINT.pale, SURFACE.rope).lathe([[0.15, 0], [0.24, 0.16], [0.22, 0.17], [0.02, 0.1]], 14); for (let i = 0; i < 7; i++) { f.paint([0xd9502f, 0xe8a13a, 0x7d9a72][i % 3], SURFACE.plain, 0.2); f.push(M4.translate(Math.sin(i * 0.9) * 0.12, 0.17, Math.cos(i * 0.9) * 0.12)).ellipsoid(0.075, 0.07, 0.075, 7, 5).pop(); } });
    this.people = TOWN_LOOKS.map((look, i) => { const [x, z] = TOWN_STOPS[i]; return { body: new Wayfarer(device, look), x, z, y: contact.heightAt(x, z), yaw: this.random() * TAU, to: TOWN_STOPS[(i * 5 + 3) % TOWN_STOPS.length], rest: this.random() * 5, pace: look === 'child' ? 2.4 : 1.15 + this.random() * 0.4, carries: i % 4 === 1, stale: 0 }; });
  }
  update(dt, eye) {
    if (Math.hypot(eye[0] + 566, eye[1] - 520) > 190) return;
    for (const p of this.people) {
      const d = Math.hypot(p.to[0] - p.x, p.to[1] - p.z); if (p.rest > 0) p.rest -= dt; else if (d < 1.4 || p.stale > 1.2) this.sendOn(p);
      const going = p.rest <= 0; if (going) { p.yaw = dampAngle(p.yaw, headingTo(p.x, p.z, ...p.to), 3, dt); const x = p.x + Math.sin(p.yaw) * p.pace * dt, z = p.z + Math.cos(p.yaw) * p.pace * dt, free = this.contact.resolve(x, z, 0.35, p.y); const moved = Math.hypot(free.x - p.x, free.z - p.z); p.stale = moved < p.pace * dt * 0.4 ? p.stale + dt : 0; p.x = free.x; p.z = free.z; p.y = damp(p.y, this.contact.heightAt(p.x, p.z, p.y), 12, dt); }
      p.body.pose({ x: p.x, y: p.y, z: p.z, yaw: p.yaw, stride: going ? clamp(p.pace / 5.4, 0.24, 0.5) : 0, look: going ? 0 : Math.sin(p.body.idle * 0.7) * 0.5, stream: 0.1 }, dt);
    }
  }
  sendOn(p) { p.stale = 0; p.rest = this.random() * 5; p.to = TOWN_STOPS[Math.floor(this.random() * TOWN_STOPS.length)]; }
  drawables(eye) {
    if (Math.hypot(eye[0] + 566, eye[2] - 520) > 260) return []; const list = [];
    for (const p of this.people) { if (!p.body.at) continue; list.push({ mesh: p.body.mesh, model: p.body.model, bones: p.body.bones, at: [p.x, p.y + 0.9, p.z], radius: 1.6, reach: 200 }); if (p.carries) list.push({ mesh: this.basket, model: M4.place(p.x, p.y + 1.79 * p.body.size, p.z, p.yaw), at: [p.x, p.y + 1.8, p.z], radius: 0.5, reach: 160 }); } return list;
  }
}
