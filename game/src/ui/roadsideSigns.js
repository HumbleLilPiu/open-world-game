// What a pilot reads without unfolding the chart: names standing over far landmarks, and the roads on offer from here.
'use strict';

const SIGHT_HEIGHT = { keelhaven: 26, marrow: 20, perpetua: 42, terraces: 50, windcomb: 50, needles: 48, drowned: 26, headgate: 62, candle: 76 };
const SIGHTS_SHOWN = 4, SIGHT_NEAR = 95, SIGHT_FAR = 1050, ROADS_REFRESH = 9, TOP_LINE = 0.19; // no name climbs into the compass

class RoadsideSigns {
  constructor() { this.sights = el('sights'); this.roads = el('roads'); this.signs = LANDMARKS.map((l) => { const d = document.createElement('div'); d.className = 'sight'; d.innerHTML = `<b>${l.name}</b><span></span>`; this.sights.appendChild(d); return { l, d, far: d.lastChild }; }); this.stormSign = document.createElement('div'); this.stormSign.className = 'sight storm'; this.stormSign.innerHTML = '<b>The Grievance</b><span>salt storm</span>'; this.sights.appendChild(this.stormSign); this.millSign = document.createElement('div'); this.millSign.className = 'sight'; this.millSign.innerHTML = '<b>Rakers’ Mill</b>'; this.sights.appendChild(this.millSign); this.clock = 0; this.drawn = ''; this.asked = ''; }

  // Is there nothing but air between the traveller's eye and the top of a landmark?
  inSight(world, x, y, z) { const e = world.view.eye, land = world.contact.terrain; for (let i = 1; i < 24; i++) { const t = i / 25; if (land.heightAt(lerp(e[0], x, t), lerp(e[2], z, t)) > lerp(e[1], y, t)) return false; } return true; }

  // Where on the screen a point in the world falls, in shares of width and height, or nothing if it is out of the frame.
  onScreen(world, x, y, z) { const q = M4.project(world.view.viewProj, [x, y, z]); return q[3] > 0 && Math.abs(q[0]) < 0.94 && q[1] < 0.96 && q[1] > -0.4 ? [q[0] * 0.5 + 0.5, 0.5 - q[1] * 0.5] : null; }

  nameSights(world) {
    const quiet = world.hud.speech || world.hud.chartOpen || world.hud.board.open || (world.camera.shot && !world.staged) || !world.playing, taken = [[0, 0, 0.265, 0.34], [0.80, 0, 1, 0.47]], goal = world.quests.goal(world);
    const place = (sign, x, y, z, half) => { const at = !quiet && this.onScreen(world, x, y, z); if (at) at[1] = Math.max(at[1], TOP_LINE); const box = at && [at[0] - half, at[1] - 0.085, at[0] + half, at[1] + 0.012], clear = box && box[1] > 0.10 && !taken.some((b) => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1]) && this.inSight(world, x, y, z); sign.style.opacity = clear ? 1 : 0; if (clear) { taken.push(box); sign.style.left = `${at[0] * 100}%`; sign.style.top = `${at[1] * 100}%`; } return clear; };
    if (goal) { const at = this.onScreen(world, goal[0], goal[2], goal[1]); if (at) taken.push([at[0] - 0.09, at[1] - 0.12, at[0] + 0.09, at[1] + 0.01]); }
    let shown = 0; for (const s of this.signs.map((q) => ({ ...q, away: Math.hypot(q.l.x - world.at[0], q.l.z - world.at[1]) })).sort((a, b) => a.away - b.away)) {
      if (s.away < SIGHT_NEAR || s.away > SIGHT_FAR || shown >= SIGHTS_SHOWN) { s.d.style.opacity = 0; continue; } const ground = Math.max(0, world.contact.terrain.heightAt(s.l.x, s.l.z)); if (place(s.d, s.l.x, Math.max(SIGHT_HEIGHT[s.l.id], ground + 8), s.l.z, 0.085)) { shown++; s.far.textContent = `${Math.round(s.away / 10) * 10} m`; s.d.classList.toggle('home', world.quests.opened.has(s.l.sluice)); }
    }
    const storm = world.storm, away = Math.hypot(storm.x - world.at[0], storm.z - world.at[1]); if (storm.strength > 0.4 && away > STORM_REACH * 1.2 && away < 1000) place(this.stormSign, storm.x, STORM_TOP * 0.80, storm.z, 0.08); else this.stormSign.style.opacity = 0;
    const [mx, mz] = RAKERS_MILL, mile = Math.hypot(mx - world.at[0], mz - world.at[1]); if (mile > SIGHT_NEAR && mile < SIGHT_FAR) place(this.millSign, mx, 104, mz, 0.06); else this.millSign.style.opacity = 0;
  }

  // The same three roads the chart offers, kept fresh while sailing, so a choice never means stopping.
  listRoads(world, dt) {
    const goal = world.quests.goal(world), wanted = world.playing && world.riding && world.quests.opened.has(0) && goal && !world.hud.speech && !world.hud.chartOpen && !world.hud.board.open && !(world.camera.shot && !world.staged); this.roads.classList.toggle('show', !!wanted && world.planner.options.length > 1); if (!wanted) { this.clock = 0; return; }
    const asked = `${Math.round(goal[0])},${Math.round(goal[1])}`; this.clock -= dt; if (this.clock <= 0 || asked !== this.asked) { this.clock = ROADS_REFRESH; this.asked = asked; world.planner.propose(world); }
    const chosen = world.planner.chosen, list = world.planner.options, quickest = Math.min(...list.map((r) => r.seconds)), html = list.map((r, i) => `<li style="--ink-line:${r.color}" class="${chosen && chosen.id === r.id ? 'chosen' : ''}"><kbd>${i + 1}</kbd><span>${r.name}<i>${r.storm ? 'through the storm' : r.finds ? `${r.finds} glass float${r.finds > 1 ? 's' : ''}` : r.id === 'line' ? 'crews to hail' : 'open salt'}</i></span><b class="${r.seconds === quickest ? 'best' : ''}">${clockText(r.seconds)}</b></li>`).join(''); if (html !== this.drawn) { this.drawn = html; this.roads.innerHTML = html; }
  }
  update(world, dt) { this.nameSights(world); this.listRoads(world, dt); }
}
