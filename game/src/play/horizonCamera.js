// A camera that sits low and wide so there is always a landmark on the horizon to steer for.
'use strict';

class HorizonCamera {
  constructor(contact) { this.contact = contact; this.yaw = 0; this.tilt = 0.16; this.zoom = 1; this.eye = [0, 5, 0]; this.look = [0, 1, 0]; this.fov = 0.9; this.shake = 0; this.idle = 0; this.spyglass = 0; this.shot = null; this.fresh = true; }
  steer(dx, dy, zoomBy) { const k = lerp(1, 0.25, this.spyglass); this.yaw -= dx * 0.0032 * k; this.tilt = clamp(this.tilt + dy * 0.0026 * k, -0.30, 1.15); this.zoom = clamp(this.zoom * (1 + zoomBy * 0.0011), 0.55, 2.1); if (dx || dy) this.idle = 0; }
  // A fixed, eased shot for story moments: { eye, look, fov, seconds }
  direct(shot) { this.shot = shot && { ...shot, age: 0 }; }
  update(dt, subject, glass) {
    this.idle += dt; this.spyglass = damp(this.spyglass, glass ? 1 : 0, 9, dt); this.shake = Math.max(0, this.shake - dt * 1.8);
    if (this.shot) { const s = this.shot; s.age += dt; const t = smooth01(s.age / s.seconds), eye = V3.lerp(s.eye, s.eyeTo || s.eye, t), look = V3.lerp(s.look, s.lookTo || s.look, t); this.eye = eye; this.look = look; this.fov = s.fov || 0.85; if (s.age > s.seconds) { this.shot = null; this.fresh = true; } return; }
    const riding = subject.riding, fast = riding ? saturate(Math.abs(subject.speed) / TOP_SPEED) : 0;
    if (riding && this.idle > 1.6) this.yaw = dampAngle(this.yaw, subject.yaw + subject.steer * 0.25, 1.5 * saturate(Math.abs(subject.speed) / 5), dt);
    const away = (riding ? 11.5 + fast * 2.5 : 4.6) * this.zoom * (1 - this.spyglass * 0.93), height = riding ? 3.1 + Math.max(0, this.zoom - 1) * 4.6 : 1.55, tilt = this.tilt, side = (riding ? -Math.max(0, this.zoom - 1) * 2.8 : 0.55) * (1 - this.spyglass);
    const pivot = [subject.x - Math.cos(this.yaw) * side, subject.y + height + this.spyglass * 0.3, subject.z + Math.sin(this.yaw) * side], back = [-Math.sin(this.yaw) * Math.cos(tilt), Math.sin(tilt), -Math.cos(this.yaw) * Math.cos(tilt)];
    let reach = away; for (let d = 1; d <= away; d += 0.5) { const p = V3.add(pivot, V3.scale(back, d)); if (this.contact.terrain.heightAt(p[0], p[2]) > p[1] - 0.45) { reach = Math.max(0.8, d - 0.6); break; } const r = this.contact.resolve(p[0], p[2], 0.25, p[1] - 0.2, 0.4); if (r.hit > 0.1 && !riding) { reach = Math.max(0.9, d - 0.5); break; } }
    this.reach = reach < (this.reach || 0) ? reach : damp(this.reach || reach, reach, 4, dt); const eye = V3.add(pivot, V3.scale(back, this.reach)); eye[1] = Math.max(eye[1], this.contact.terrain.heightAt(eye[0], eye[2]) + 0.45); const wobble = this.shake * 0.25; eye[1] += Math.sin(this.idle * 47) * wobble; eye[0] += Math.sin(this.idle * 39) * wobble;
    const look = V3.add(pivot, V3.scale(back, -14)), ease = this.fresh ? 1 : 1 - Math.exp(-dt * 16); this.fresh = false; this.eye = V3.lerp(this.eye, eye, ease); this.look = V3.lerp(this.look, look, ease); this.fov = lerp(0.88 + fast * 0.16, 0.20, this.spyglass);
  }
  matrices(aspect) { const view = M4.lookAt(this.eye, this.look), proj = M4.perspective(this.fov, aspect, 0.25, 3400); return { view, proj, viewProj: M4.multiply(proj, view), eye: this.eye, forward: V3.normalize(V3.sub(this.look, this.eye)), right: [view[0], view[4], view[8]], up: [view[1], view[5], view[9]] }; }
}
