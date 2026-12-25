// Walking, running, jumping and wading for the wayfarer, relative to where the camera looks.
'use strict';

class FootTravel {
  constructor(contact, waters) { this.contact = contact; this.waters = waters; this.x = -545; this.z = 524; this.y = contact.heightAt(-545, 524); this.yaw = 2.4; this.speed = 0; this.vy = 0; this.grounded = true; this.stamina = 1; this.landing = 0; this.stepClock = 0; }
  placeAt(x, z, yaw = this.yaw, y = null) { this.x = x; this.z = z; this.yaw = yaw; this.y = y === null ? this.contact.heightAt(x, z) : y; this.vy = 0; this.speed = 0; }
  step(dt, control, cameraYaw) {
    const ix = control.right, iz = control.forward, push = Math.min(1, Math.hypot(ix, iz)), wading = this.waters.depthAt(this.x, this.z) > 0.03 && this.y < 0.3;
    const sprint = control.haste && push > 0 && this.stamina > 0.02; this.stamina = saturate(this.stamina + dt * (sprint ? -0.09 : 0.22)); this.wading = wading;
    const top = (sprint ? 8.2 : 4.3) * (wading ? 0.8 : 1); this.speed = damp(this.speed, push * top, this.grounded ? 9 : 2, dt);
    if (push > 0.05) this.yaw = dampAngle(this.yaw, cameraYaw + Math.atan2(-ix, iz), this.grounded ? 11 : 4, dt);
    let x = this.x + Math.sin(this.yaw) * this.speed * dt, z = this.z + Math.cos(this.yaw) * this.speed * dt;
    // cliffs stop you; ramps, stairs and decks do not
    const land = this.contact.terrain, ahead = this.contact.heightAt(x, z, this.y), onLand = Math.abs(ahead - land.heightAt(x, z)) < 0.01; if (onLand && ahead > land.heightAt(this.x, this.z) + 0.01 && land.slopeAt(x, z) > 1.15 && ahead > this.y - 0.4) { x = this.x; z = this.z; this.speed *= 0.6; }
    const r = this.contact.resolve(x, z, 0.36, this.y + 0.1); x = r.x; z = r.z; const limit = Math.hypot(x, z); if (limit > 1060) { x *= 1060 / limit; z *= 1060 / limit; } this.x = x; this.z = z;
    const floor = this.contact.heightAt(x, z, this.y);
    if (this.grounded) { if (control.jump) { this.vy = 6.1; this.grounded = false; } else if (this.y - floor > 0.55) this.grounded = false; else this.y = damp(this.y, floor, 18, dt); }
    if (!this.grounded) { this.vy -= 16.5 * dt; this.y += this.vy * dt; if (this.y <= floor && this.vy <= 0) { this.y = floor; this.grounded = true; this.landing = Math.min(1, -this.vy / 12); this.vy = 0; } }
    this.landing = Math.max(0, this.landing - dt * 3); this.stepClock += this.speed * dt;
  }
}
