// Three ways to anywhere: the safe road, the fastest road under this wind, and the long way round past things worth finding.
'use strict';

const PLAN_CELL = 16, PLAN_SIDE = 130, WALK_PACE = 7.4;
const ROUTE_STYLES = [
  { id: 'line', name: 'The Pilot’s Line', color: '#c0341f', note: 'Red shell road. Crews to hail.' },
  { id: 'wind', name: 'The wind’s road', color: '#2e3f74', note: 'Open salt, best point of sail.' },
  { id: 'comb', name: 'The beachcomber', color: '#7a3b5a', note: 'Slower. Past things left behind.' },
];
const pathLength = (path) => path.reduce((sum, p, i) => (i ? sum + Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1]) : 0), 0);

class RoutePlanner {
  constructor(contact, waters) { this.contact = contact; this.waters = waters; this.cells = null; this.chosen = null; this.options = []; }

  // One look over the whole sea bed: what is rock, what is road, what is in the way.
  survey() {
    this.cells = Array.from({ length: PLAN_SIDE * PLAN_SIDE }, (_, k) => {
      const [x, z] = this.centre(k), height = this.contact.terrain.heightAt(x, z);
      return { shut: height > 0.9 || Math.hypot(x, z) > 1020, road: nearestRoadDistance(x, z) < 10, clutter: this.contact.resolve(x, z, 4, 0.3).hit > 0 ? 2.6 : 1 };
    });
  }
  centre(k) { return [((k % PLAN_SIDE) + 0.5 - PLAN_SIDE / 2) * PLAN_CELL, (Math.floor(k / PLAN_SIDE) + 0.5 - PLAN_SIDE / 2) * PLAN_CELL]; }
  cellAt(x, z) { const i = clamp(Math.floor(x / PLAN_CELL + PLAN_SIDE / 2), 0, PLAN_SIDE - 1), j = clamp(Math.floor(z / PLAN_CELL + PLAN_SIDE / 2), 0, PLAN_SIDE - 1); return j * PLAN_SIDE + i; }

  // Metres a second the Magpie makes here, on this heading, in this wind.
  paceOver(x, z, heading, trip) {
    if (!trip.riding) return WALK_PACE;
    const wet = this.waters.depthAt(x, z) > 0.004, road = this.cells[this.cellAt(x, z)].road;
    return TOP_SPEED * 0.92 * sailDrive(angleDelta(trip.wind.heading, heading)) * trip.wind.strength * trip.storm.gustAt(x, z) * groundPace(wet, road, trip.fittings);
  }
  secondsAlong(path, trip) {
    let total = 0; for (let i = 1; i < path.length; i++) { const [ax, az] = path[i - 1], [bx, bz] = path[i]; total += Math.hypot(bx - ax, bz - az) / this.paceOver((ax + bx) / 2, (az + bz) / 2, headingTo(ax, az, bx, bz), trip); } return total;
  }

  // Least time across the grid, each cell settled once. Straying from the road can be made dear, which is how the safe road is found.
  search(from, to, trip, stray = 1) {
    const start = this.cellAt(...from), end = this.cellAt(...to), best = new Float64Array(PLAN_SIDE * PLAN_SIDE).fill(Infinity), settled = new Uint8Array(best.length), came = new Int32Array(best.length).fill(-1), open = new SoonestFirst(), fastest = TOP_SPEED * 1.6; best[start] = 0; open.add(start, 0);
    while (open.size) {
      const k = open.take(); if (k === end) break; if (settled[k]) continue; settled[k] = 1; const [x, z] = this.centre(k), i = k % PLAN_SIDE, j = Math.floor(k / PLAN_SIDE);
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if ((!di && !dj) || i + di < 0 || j + dj < 0 || i + di >= PLAN_SIDE || j + dj >= PLAN_SIDE) continue; const n = k + dj * PLAN_SIDE + di, cell = this.cells[n]; if (settled[n] || (cell.shut && n !== end)) continue;
        const cost = best[k] + Math.hypot(di, dj) * PLAN_CELL / this.paceOver(x, z, Math.atan2(di, dj), trip) * cell.clutter * (cell.road ? 1 : stray); if (cost >= best[n]) continue;
        best[n] = cost; came[n] = k; const [nx, nz] = this.centre(n); open.add(n, cost + Math.hypot(nx - to[0], nz - to[1]) / fastest);
      }
    }
    if (came[end] < 0 && start !== end) return [from, to]; const path = [to]; for (let k = came[end]; k >= 0 && k !== start; k = came[k]) path.unshift(this.centre(k)); path.unshift(from); return path;
  }
  // Cut corners wherever the straight way is open and no slower.
  tauten(path, trip) {
    const out = [path[0]]; let i = 0;
    while (i < path.length - 1) { let j = Math.min(path.length - 1, i + 14); for (; j > i + 1; j--) if (this.clear(path[i], path[j]) && this.secondsAlong([path[i], path[j]], trip) <= this.secondsAlong(path.slice(i, j + 1), trip) * 1.02) break; out.push(path[j]); i = j; }
    return out.length > 2 ? smoothPath(out, 5) : out;
  }
  clear(a, b) { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 9); for (let i = 1; i < n; i++) { const c = this.cells[this.cellAt(lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n))]; if (c.shut || c.clutter > 1) return false; } return true; }
  hugRoad(path) { // pull grid steps onto the red shell itself
    const points = ROADS.flat(), out = path.map(([x, z], i) => { if (!i || i === path.length - 1) return [x, z]; const p = points.reduce((a, b) => (Math.hypot(b[0] - x, b[1] - z) < Math.hypot(a[0] - x, a[1] - z) ? b : a)); return Math.hypot(p[0] - x, p[1] - z) < 16 ? p : [x, z]; });
    return smoothPath(out.filter((p, i) => !i || i === out.length - 1 || (i % 2 === 0 && Math.hypot(p[0] - out[i - 1][0], p[1] - out[i - 1][1]) > 4)), 4);
  }
  // Up to two unfound glass floats that lie least out of the way.
  floatsNear(from, to, story) {
    const straight = Math.hypot(to[0] - from[0], to[1] - from[1]), along = (p) => ((p[0] - from[0]) * (to[0] - from[0]) + (p[1] - from[1]) * (to[1] - from[1])) / (straight * straight || 1);
    return GLASS_FLOATS.filter((p, i) => !story.floats.has(i) && this.contact.terrain.heightAt(...p) < 0.6 && Math.hypot(p[0] - from[0], p[1] - from[1]) > 40)
      .map((p) => ({ p, extra: Math.hypot(p[0] - from[0], p[1] - from[1]) + Math.hypot(p[0] - to[0], p[1] - to[1]) - straight })).filter((f) => f.extra < straight * 0.8 + 160).sort((a, b) => a.extra - b.extra).slice(0, 2).map((f) => f.p).sort((a, b) => along(a) - along(b));
  }

  // The cards shown beside the chart, for wherever the story points next.
  propose(world) {
    const goal = world.quests.goal(world); this.options = []; if (!goal) return this.options; if (!this.cells) this.survey();
    const from = [world.at[0], world.at[1]], to = [goal[0], goal[1]], trip = { wind: world.wind, storm: world.storm, riding: world.riding || Math.hypot(world.cart.x - from[0], world.cart.z - from[1]) < 60, fittings: world.quests.fittings }; if (Math.hypot(to[0] - from[0], to[1] - from[1]) < 90) return this.options;
    const finds = this.floatsNear(from, to, world.quests), stops = [from, ...finds, to], legs = stops.slice(1).map((p, i) => this.tauten(this.search(stops[i], p, trip), trip));
    const paths = [this.hugRoad(this.search(from, to, trip, 9)), legs.length > 1 ? this.tauten(this.search(from, to, trip), trip) : legs[0], legs.length > 1 ? legs.flatMap((leg, i) => (i ? leg.slice(1) : leg)) : null];
    this.options = ROUTE_STYLES.map((style, i) => paths[i] && { ...style, path: paths[i], seconds: this.secondsAlong(paths[i], trip), metres: pathLength(paths[i]), finds: i === 2 ? finds.length : 0, storm: world.storm.crosses(paths[i]), to }).filter(Boolean); return this.options;
  }
  choose(index) { const pick = this.options[index]; if (!pick) return null; this.chosen = this.chosen && this.chosen.id === pick.id ? null : { ...pick, passed: 0 }; return this.chosen; }

  // Forget the ground already covered, and the whole route once its end is reached or no longer wanted.
  follow(world) {
    const r = this.chosen; if (!r) return; const goal = world.quests.goal(world); if (!goal || Math.hypot(goal[0] - r.to[0], goal[1] - r.to[1]) > 150) { this.chosen = null; return; }
    for (let i = r.passed; i < Math.min(r.path.length, r.passed + 12); i++) if (Math.hypot(r.path[i][0] - world.at[0], r.path[i][1] - world.at[1]) < 26) r.passed = i; if (r.passed >= r.path.length - 2) this.chosen = null;
  }
  // Where the way-pennants stand: evenly spaced, a little ahead of the traveller.
  pennants(count = 12, gap = 34) {
    const r = this.chosen, spots = []; if (!r || r.id === 'line') return spots; let next = gap, run = 0; // measured from the start of the route, so they never slide underfoot
    for (let i = 1; i < r.path.length && spots.length < count; i++) { const [ax, az] = r.path[i - 1], [bx, bz] = r.path[i], d = Math.hypot(bx - ax, bz - az); for (; next <= run + d && spots.length < count; next += gap) { const t = (next - run) / d; if (i > r.passed) spots.push([lerp(ax, bx, t), lerp(az, bz, t), headingTo(ax, az, bx, bz)]); } run += d; } return spots;
  }
}

// A small binary heap, so the search always looks at the soonest arrival next.
class SoonestFirst {
  constructor() { this.items = []; }
  get size() { return this.items.length; }
  add(key, when) { const a = this.items; let i = a.push([when, key]) - 1; while (i) { const up = (i - 1) >> 1; if (a[up][0] <= a[i][0]) break; [a[up], a[i]] = [a[i], a[up]]; i = up; } }
  take() { const a = this.items, top = a[0], last = a.pop(); if (a.length) { a[0] = last; for (let i = 0; ;) { let k = i * 2 + 1; if (k >= a.length) break; if (k + 1 < a.length && a[k + 1][0] < a[k][0]) k++; if (a[i][0] <= a[k][0]) break; [a[k], a[i]] = [a[i], a[k]]; i = k; } } return top[1]; }
}
