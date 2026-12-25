// Shape of the land: a dead-flat sea bed ringed by a red coast, with mesas, a gorge and the Oum hillside.
'use strict';

const MESAS = [
  { x: -700, z: -440, r: 62, h: 44, id: 'candle' }, { x: 330, z: -300, r: 46, h: 34 }, { x: 392, z: -262, r: 30, h: 22 }, { x: -30, z: -640, r: 52, h: 40 }, { x: 160, z: -610, r: 60, h: 52 },
  { x: -590, z: -40, r: 58, h: 36 }, { x: -640, z: 20, r: 36, h: 24 }, { x: 420, z: 610, r: 60, h: 34 }, { x: -140, z: 620, r: 54, h: 26 }, { x: 760, z: 130, r: 50, h: 40 }, { x: 330, z: 130, r: 26, h: 17 },
  { x: -80, z: -230, r: 24, h: 15 }, { x: -330, z: -520, r: 70, h: 48 }, { x: -250, z: -560, r: 40, h: 30 }, { x: 560, z: -480, r: 66, h: 54 }, { x: 470, z: -560, r: 44, h: 38 },
];

function coastDistance(x, z) {
  // positive inland; an uneven ring with a gorge cut through it behind the Headgate
  const a = Math.atan2(x, z), wobble = 70 * Math.sin(a * 3 + 0.6) + 46 * Math.sin(a * 5 + 2.1) + 90 * (fractalNoise(x * 0.004 + 9, z * 0.004 + 2, 3) - 0.5);
  return Math.hypot(x, z) - (842 + wobble);
}

function landHeight(x, z) {
  let h = 0;
  const inland = coastDistance(x, z);
  if (inland > -30) {
    const beach = smoothstep(-30, 60, inland) * 5, cliff = smoothstep(26, 86, inland + (fractalNoise(x * 0.02, z * 0.02, 3) - 0.5) * 46);
    const hills = 34 + 66 * ridgedNoise(x * 0.0035 + 4, z * 0.0035, 4) + inland * 0.10, tall = 0.42 + 1.15 * smoothstep(0.30, 0.72, fractalNoise(x * 0.0023 + 31, z * 0.0023 + 7, 2));
    h = beach + cliff * hills * tall + (fractalNoise(x * 0.03, z * 0.03, 3) - 0.5) * 5 * smoothstep(-10, 60, inland);
  }
  h *= smoothstep(95, 175, Math.hypot((x + 600) / 1.15, z - 548)); // the cliffs stand back to leave Keelhaven its cove
  for (const m of MESAS) {
    const dx = x - m.x, dz = z - m.z, d = Math.hypot(dx, dz); if (d > m.r * 1.9) continue;
    const a = Math.atan2(dx, dz), edge = m.r * (0.84 + 0.32 * fractalNoise(Math.sin(a) * 2.2 + m.x, Math.cos(a) * 2.2 + m.z, 3));
    const foot = smoothstep(edge * 1.55, edge * 0.92, d) * m.h * 0.24, step = smoothstep(edge * 1.02, edge * 0.90, d) * m.h * 0.40, top = smoothstep(edge * 0.86, edge * 0.74, d) * m.h * 0.36;
    h = Math.max(h, foot + step + top + (d < edge ? (fractalNoise(x * 0.09, z * 0.09, 2) - 0.5) * 1.6 : 0));
  }
  // Keelhaven's old shore: a low shelf the houses stand on
  const town = Math.hypot((x + 585) / 1.25, z - 560);
  h = Math.max(h, 3.4 * smoothstep(92, 72, town) + 5 * smoothstep(60, 10, Math.hypot(x + 620, z - 610)));
  // Oum hillside, facing west
  const oum = Math.hypot((x - 690) / 1.1, z - 372); h = Math.max(h, 40 * Math.pow(smoothstep(150, 12, oum), 1.15));
  // Windcomb ridge
  const ridge = Math.hypot(Math.max(0, Math.abs(z + 190) - 62), (x - 664) * 1.35); h = Math.max(h, 13 * smoothstep(74, 22, ridge));
  // gorge behind the dam, floor kept flat so the flood has a bed
  const gorge = Math.abs(x - 40) - (52 + Math.max(0, -760 - z) * 0.04); if (z < -640) h = lerp(h * smoothstep(-6, 26, gorge), h, 0);
  if (z < -640 && gorge < 60) { const wall = smoothstep(-4, 30, gorge) * smoothstep(-690, -790, z) * 62; h = Math.max(h, wall); }
  // roads always run at sea-bed level
  if (h > 0.02 && inland < 40) { const road = nearestRoadDistance(x, z); if (road < 26) h *= smoothstep(9, 26, road); }
  return h < 0.03 ? 0 : h;
}

const roadBins = new Map();
(function indexRoads() {
  for (const road of ROADS) for (let i = 1; i < road.length; i++) {
    const seg = [road[i - 1][0], road[i - 1][1], road[i][0], road[i][1]];
    for (let bx = Math.floor((Math.min(seg[0], seg[2]) - 30) / 60); bx <= Math.floor((Math.max(seg[0], seg[2]) + 30) / 60); bx++)
      for (let bz = Math.floor((Math.min(seg[1], seg[3]) - 30) / 60); bz <= Math.floor((Math.max(seg[1], seg[3]) + 30) / 60); bz++) {
        const key = bx + ',' + bz; if (!roadBins.has(key)) roadBins.set(key, []); roadBins.get(key).push(seg);
      }
  }
})();
function nearestRoadDistance(x, z) {
  let best = 1e9; const list = roadBins.get(Math.floor(x / 60) + ',' + Math.floor(z / 60)); if (!list) return best;
  for (const [ax, az, bx, bz] of list) { const dx = bx - ax, dz = bz - az, t = saturate(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)); best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t)); }
  return best;
}

const TERRAIN_STEP = 3, TERRAIN_CELLS = 800, CHUNK_CELLS = 40;

class DrySeaTerrain {
  constructor() {
    const n = this.size = TERRAIN_CELLS + 1; this.heights = new Float32Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) this.heights[j * n + i] = landHeight((i - TERRAIN_CELLS / 2) * TERRAIN_STEP, (j - TERRAIN_CELLS / 2) * TERRAIN_STEP);
  }
  sample(i, j) { const n = this.size; return this.heights[clamp(j, 0, n - 1) * n + clamp(i, 0, n - 1)]; }
  heightAt(x, z) {
    const fx = x / TERRAIN_STEP + TERRAIN_CELLS / 2, fz = z / TERRAIN_STEP + TERRAIN_CELLS / 2, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
    return lerp(lerp(this.sample(i, j), this.sample(i + 1, j), u), lerp(this.sample(i, j + 1), this.sample(i + 1, j + 1), u), v);
  }
  slopeAt(x, z) { return Math.hypot(this.heightAt(x + 1.5, z) - this.heightAt(x - 1.5, z), this.heightAt(x, z + 1.5) - this.heightAt(x, z - 1.5)) / 3; }

  // One shared vertex buffer per chunk at three levels of detail; skirts hide the seams.
  buildChunks(device) {
    const chunks = [], per = TERRAIN_CELLS / CHUNK_CELLS;
    for (let cj = 0; cj < per; cj++) for (let ci = 0; ci < per; ci++) {
      const i0 = ci * CHUNK_CELLS, j0 = cj * CHUNK_CELLS; let top = 0;
      for (let j = 0; j <= CHUNK_CELLS; j += 2) for (let i = 0; i <= CHUNK_CELLS; i += 2) top = Math.max(top, this.sample(i0 + i, j0 + j));
      const flat = top < 0.05, levels = (flat ? [10] : [1, 2, 4]).map((step) => this.chunkMesh(device, i0, j0, step));
      const span = CHUNK_CELLS * TERRAIN_STEP;
      chunks.push({ levels, flat, x: (i0 - TERRAIN_CELLS / 2) * TERRAIN_STEP + span / 2, z: (j0 - TERRAIN_CELLS / 2) * TERRAIN_STEP + span / 2, y: top / 2, radius: Math.hypot(span * 0.71, top / 2) + 4 });
    }
    return chunks;
  }
  chunkMesh(device, i0, j0, step) {
    const m = CHUNK_CELLS / step, w = m + 3, data = new ArrayBuffer(w * w * VERTEX_STRIDE), f = new Float32Array(data), b = new Int8Array(data), index = [];
    for (let r = 0; r < w; r++) for (let c = 0; c < w; c++) {
      const i = i0 + clamp(c - 1, 0, m) * step, j = j0 + clamp(r - 1, 0, m) * step, skirt = c === 0 || r === 0 || c === w - 1 || r === w - 1, k = r * w + c;
      const h = this.sample(i, j), nx = this.sample(i - 1, j) - this.sample(i + 1, j), nz = this.sample(i, j - 1) - this.sample(i, j + 1), l = Math.hypot(nx, 2 * TERRAIN_STEP, nz);
      f[k * 8] = (i - TERRAIN_CELLS / 2) * TERRAIN_STEP; f[k * 8 + 1] = h - (skirt ? 1.5 * step : 0); f[k * 8 + 2] = (j - TERRAIN_CELLS / 2) * TERRAIN_STEP;
      b[k * 32 + 12] = nx / l * 127; b[k * 32 + 13] = 2 * TERRAIN_STEP / l * 127; b[k * 32 + 14] = nz / l * 127;
      if (r < w - 1 && c < w - 1) index.push(k, k + w, k + 1, k + 1, k + w, k + w + 1);
    }
    return device.createMesh(data, new Uint32Array(index), { center: [0, 0, 0], radius: 0 });
  }
}
