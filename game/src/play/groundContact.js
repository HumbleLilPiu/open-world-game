// Feet and wheels against the world: standing height on terrain or planks, and sliding along walls.
'use strict';

const CONTACT_CELL = 40;

class GroundContact {
  constructor(terrain, site) {
    this.terrain = terrain; this.colliders = new Map(); this.decks = new Map();
    for (const c of site.colliders) this.file(this.colliders, c); for (const d of site.decks) this.file(this.decks, d);
  }
  file(grid, item) {
    for (let i = Math.floor((item.x - item.r) / CONTACT_CELL); i <= Math.floor((item.x + item.r) / CONTACT_CELL); i++) for (let j = Math.floor((item.z - item.r) / CONTACT_CELL); j <= Math.floor((item.z + item.r) / CONTACT_CELL); j++) { const key = i + ':' + j; if (!grid.has(key)) grid.set(key, []); grid.get(key).push(item); }
  }
  near(grid, x, z) { return grid.get(Math.floor(x / CONTACT_CELL) + ':' + Math.floor(z / CONTACT_CELL)) || []; }
  local(item, x, z) { const c = Math.cos(item.yaw), s = Math.sin(item.yaw), dx = x - item.x, dz = z - item.z; return [dx * c - dz * s, dx * s + dz * c]; }

  // Highest surface no more than a step above the feet.
  heightAt(x, z, feet = 1e9, step = 0.65) {
    let y = this.terrain.heightAt(x, z);
    for (const d of this.near(this.decks, x, z)) { const [lx, lz] = this.local(d, x, z); if (Math.abs(lx) > d.hw || Math.abs(lz) > d.hd) continue; const h = lerp(d.y0, d.y1, (lz + d.hd) / (2 * d.hd)) + lx * d.lean; if (h > y && h <= feet + step) y = h; }
    return y;
  }
  // Pushes a round body out of everything solid it overlaps. Returns the corrected spot and how hard it hit.
  resolve(x, z, radius, feet, tall = 1.7) {
    let hit = 0, nx = 0, nz = 0;
    for (let pass = 0; pass < 2; pass++) for (const c of this.near(this.colliders, x, z)) {
      if (feet > c.top - 0.05 || feet + tall < c.base) continue;
      if (c.hw === undefined) { const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz), over = c.r + radius - d; if (over > 0 && d > 1e-4) { x += dx / d * over; z += dz / d * over; nx = dx / d; nz = dz / d; hit = Math.max(hit, over); } continue; }
      const [lx, lz] = this.local(c, x, z), qx = clamp(lx, -c.hw, c.hw), qz = clamp(lz, -c.hd, c.hd); let ox = lx - qx, oz = lz - qz, d = Math.hypot(ox, oz), over = radius - d; if (over <= 0) continue;
      if (d < 1e-4) { const px = c.hw - Math.abs(lx), pz = c.hd - Math.abs(lz); if (px < pz) { ox = Math.sign(lx) || 1; oz = 0; over = px + radius; } else { ox = 0; oz = Math.sign(lz) || 1; over = pz + radius; } d = 1; }
      ox /= d; oz /= d; const s = Math.sin(c.yaw), k = Math.cos(c.yaw); nx = ox * k + oz * s; nz = -ox * s + oz * k; x += nx * over; z += nz * over; hit = Math.max(hit, over);
    }
    return { x, z, hit, nx, nz };
  }
}
