// The returning sea. Bakes, for each sluice, how soon every spot is reached, then answers "is it wet here now?"
'use strict';

const FIELD_SIZE = 1024;

class SluiceWaters {
  constructor(terrain) {
    this.terrain = terrain;
    this.a = new Uint8Array(FIELD_SIZE * FIELD_SIZE * 4); this.b = new Uint8Array(FIELD_SIZE * FIELD_SIZE * 4); this.ground = new Uint8Array(FIELD_SIZE * FIELD_SIZE * 4);
    this.fill = new Float32Array(8); this.target = new Float32Array(8);
    WATERWAYS.forEach((way, i) => this.bakeWaterway(way, i));
    this.bakeFlood(); this.bakeGround();
  }
  // The Pilot's Line runs on a low causeway: water comes right up to the red shell but never over it.
  causeway(x, z) { const road = nearestRoadDistance(x, z); return road < 11 ? smoothstep(5.6, 10.5, road) : 1; }
  store(sluice, texel, value) { const field = sluice < 4 ? this.a : this.b, k = texel * 4 + sluice % 4; field[k] = Math.max(field[k], saturate(value) * 255); }
  // Visit texels inside a box, handing back their world position.
  eachTexel(x0, z0, x1, z1, visit) {
    const cell = WORLD_SPAN / FIELD_SIZE, to = (v) => clamp(Math.floor((v + WORLD_SPAN / 2) / cell), 0, FIELD_SIZE - 1);
    for (let j = to(z0); j <= to(z1); j++) for (let i = to(x0); i <= to(x1); i++) visit((i + 0.5) * cell - WORLD_SPAN / 2, (j + 0.5) * cell - WORLD_SPAN / 2, j * FIELD_SIZE + i);
  }
  bakeWaterway(way, sluice) {
    const [sx, sz] = LANDMARKS.find((l) => l.sluice === sluice).sluiceAt;
    for (const [points, half] of way.channels) {
      const path = smoothPath(points, 6), xs = path.map((p) => p[0]), zs = path.map((p) => p[1]), pad = half * 2.2;
      this.eachTexel(Math.min(...xs) - pad, Math.min(...zs) - pad, Math.max(...xs) + pad, Math.max(...zs) + pad, (x, z, t) => {
        const near = nearestOnPath(path, x, z), width = half * (0.72 + 0.56 * fractalNoise(x * 0.03 + 5, z * 0.03, 3));
        this.store(sluice, t, (1 - near.distance / (width * 2)) * (1 - 0.62 * near.along) * this.causeway(x, z));
      });
    }
    for (const [cx, cz, rx, rz] of way.basins) this.eachTexel(cx - rx * 1.8, cz - rz * 1.8, cx + rx * 1.8, cz + rz * 1.8, (x, z, t) => {
      const d = Math.hypot((x - cx) / rx, (z - cz) / rz) * (0.80 + 0.4 * fractalNoise(x * 0.022, z * 0.022 + 8, 3));
      this.store(sluice, t, (1 - d * 0.55) * (1 - 0.55 * saturate(Math.hypot(x - sx, z - sz) / 260)) * this.causeway(x, z));
    });
  }
  bakeFlood() {
    this.eachTexel(-1200, -1200, 1200, 1200, (x, z, t) => {
      if (coastDistance(x, z) > 10 && !(z < -640 && Math.abs(x - 40) < 70)) return;
      const road = nearestRoadDistance(x, z), dry = fractalNoise(x * 0.008 + 3, z * 0.008 + 1, 3);
      const cover = saturate(0.95 - smoothstep(0.52, 0.72, dry) * 0.75 - 0.95 * (1 - this.causeway(x, z)));
      this.store(7, t, cover * (1 - 0.68 * saturate(Math.hypot(x - 40, z + 760) / 1500)));
    });
  }
  bakeGround() {
    const cell = WORLD_SPAN / FIELD_SIZE;
    for (const road of ROADS) for (let i = 1; i < road.length; i++) {
      const [ax, az] = road[i - 1], [bx, bz] = road[i], main = road === PILOT_LINE, half = main ? 6.4 : 3.6;
      this.eachTexel(Math.min(ax, bx) - 14, Math.min(az, bz) - 14, Math.max(ax, bx) + 14, Math.max(az, bz) + 14, (x, z, t) => {
        const dx = bx - ax, dz = bz - az, k = saturate(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)), d = Math.hypot(x - ax - dx * k, z - az - dz * k);
        this.ground[t * 4] = Math.max(this.ground[t * 4], saturate(1 - d / (half * 2)) * 255);
      });
    }
    for (const [cx, cz, rx, rz] of LASTING_POOLS) this.eachTexel(cx - rx * 2, cz - rz * 2, cx + rx * 2, cz + rz * 2, (x, z, t) => {
      const d = Math.hypot((x - cx) / rx, (z - cz) / rz) * (0.76 + 0.48 * fractalNoise(x * 0.026 + 2, z * 0.026, 3)), road = nearestRoadDistance(x, z);
      this.ground[t * 4 + 1] = Math.max(this.ground[t * 4 + 1], saturate(1 - d / 2 - (road < 12 ? 0.6 * (1 - road / 12) : 0)) * 255);
    });
    const trodden = [[-560, 520, 84], [-508, 470, 20], [610, 330, 30], [150, 420, 34], [-235, 300, 30], [-330, -130, 60], [40, -706, 40], [-700, -430, 26]];
    for (const [cx, cz, r] of trodden) this.eachTexel(cx - r * 1.5, cz - r * 1.5, cx + r * 1.5, cz + r * 1.5, (x, z, t) => {
      this.ground[t * 4 + 2] = Math.max(this.ground[t * 4 + 2], smoothstep(1.3, 0.55, Math.hypot(x - cx, z - cz) / r + (fractalNoise(x * 0.12, z * 0.12, 3) - 0.5) * 0.7) * 255);
    });
    this.eachTexel(540, 230, 840, 520, (x, z, t) => { const d = Math.hypot((x - 690) / 1.1, z - 372); this.ground[t * 4 + 3] = smoothstep(142, 112, d + (fractalNoise(x * 0.05, z * 0.05, 3) - 0.5) * 34) * 255; }); // pale travertine of Oum
    this.cell = cell;
  }
  upload(device) { this.textures = { uWaterA: device.createDataTexture(FIELD_SIZE, this.a), uWaterB: device.createDataTexture(FIELD_SIZE, this.b), uGroundMask: device.createDataTexture(FIELD_SIZE, this.ground) }; }

  open(sluice) { this.target[sluice] = 1; }
  setOpened(list) { list.forEach((i) => { this.target[i] = 1; this.fill[i] = 1; }); }
  update(dt) { for (let i = 0; i < 8; i++) if (this.fill[i] < this.target[i]) this.fill[i] = Math.min(1, this.fill[i] + dt / (i === 7 ? 26 : 13)); }
  uniforms() { return { ...this.textures, uFillA: this.fill.subarray(0, 4), uFillB: this.fill.subarray(4, 8) }; }

  // Same rule as the shader: positive means under water.
  depthAt(x, z) {
    if (this.terrain.heightAt(x, z) > 0.2) return -1;
    const i = Math.floor((x / WORLD_SPAN + 0.5) * FIELD_SIZE), j = Math.floor((z / WORLD_SPAN + 0.5) * FIELD_SIZE); if (i < 0 || j < 0 || i >= FIELD_SIZE || j >= FIELD_SIZE) return -1;
    const t = (j * FIELD_SIZE + i) * 4; let depth = this.ground[t + 1] / 255 - 0.5;
    for (let s = 0; s < 8; s++) if (this.fill[s] > 0) depth = Math.max(depth, (s < 4 ? this.a : this.b)[t + s % 4] / 255 - (1.02 - 0.87 * this.fill[s]));
    return depth;
  }
  share() { let sum = 0; for (let i = 0; i < 7; i++) sum += this.fill[i]; return sum / 7; }
}
