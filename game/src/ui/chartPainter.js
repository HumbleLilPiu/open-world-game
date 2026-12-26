// Paints the sea chart from the same terrain and water the world uses, so map and land always agree.
'use strict';

const CHART_SIZE = 1200, CHART_ZOOM = 1.2;
const chartXY = (x, z, size = CHART_SIZE) => [(x / WORLD_SPAN + 0.5) * size, (z / WORLD_SPAN + 0.5) * size];

class ChartPainter {
  constructor(terrain, waters) { this.terrain = terrain; this.waters = waters; this.base = this.sheet(); this.live = this.sheet(); this.paintLand(); this.waterMark = -1; this.refresh(); }
  sheet() { const c = document.createElement('canvas'); c.width = c.height = CHART_SIZE; return c; }
  paintLand() {
    const g = this.base.getContext('2d'), n = CHART_SIZE, img = g.createImageData(n, n), px = img.data, h = new Float32Array(n * n), step = WORLD_SPAN / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) h[j * n + i] = this.terrain.heightAt((i + 0.5) * step - WORLD_SPAN / 2, (j + 0.5) * step - WORLD_SPAN / 2);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const k = j * n + i, y = h[k], right = h[k + (i < n - 1 ? 1 : 0)], down = h[k + (j < n - 1 ? n : 0)], x = i * step, z = j * step, fibre = (valueNoise(x * 0.35, z * 0.05) - 0.5) * 8 + (fractalNoise(x * 0.012, z * 0.012, 3) - 0.5) * 22; let c = [240, 228, 202];
      if (y > 0.4) { const up = saturate(y / 90); c = [lerp(222, 176, up), lerp(168, 104, up), lerp(120, 72, up)]; const light = clamp((y - right) * 5 + (y - down) * 5, -46, 46); c = c.map((v) => v + light); if (Math.floor(y / 9) !== Math.floor(right / 9) || Math.floor(y / 9) !== Math.floor(down / 9)) c = c.map((v) => v * 0.74); }
      if ((y > 0.4) !== (right > 0.4) || (y > 0.4) !== (down > 0.4)) c = [104, 52, 36]; else if (y <= 0.4) { const d = fractalNoise(x * 0.006 + 3, z * 0.006, 3) * 9; if (Math.floor(d) !== Math.floor(fractalNoise((x + step) * 0.006 + 3, z * 0.006, 3) * 9)) c = [218, 200, 168]; }
      px[k * 4] = c[0] + fibre; px[k * 4 + 1] = c[1] + fibre; px[k * 4 + 2] = c[2] + fibre * 0.8; px[k * 4 + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }
  // Repaint water, routes and stamps. Cheap enough to run whenever a sluice moves.
  refresh() {
    const mark = this.waters.fill.reduce((a, b) => a + Math.round(b * 12), 0); if (mark === this.waterMark) return; this.waterMark = mark; const g = this.live.getContext('2d'), n = 400, wet = document.createElement('canvas'); wet.width = wet.height = n; const w = wet.getContext('2d'), img = w.createImageData(n, n), step = WORLD_SPAN / n;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const d = this.waters.depthAt((i + 0.5) * step - WORLD_SPAN / 2, (j + 0.5) * step - WORLD_SPAN / 2), a = smoothstep(-0.03, 0.03, d), k = (j * n + i) * 4, deep = saturate(d * 3); img.data[k] = lerp(98, 36, deep); img.data[k + 1] = lerp(184, 138, deep); img.data[k + 2] = lerp(180, 148, deep); img.data[k + 3] = a * 235; }
    w.putImageData(img, 0, 0); g.drawImage(this.base, 0, 0); g.imageSmoothingQuality = 'high'; g.drawImage(wet, 0, 0, CHART_SIZE, CHART_SIZE);
    for (const [cx, cz, r] of REEFS) { const [x, y] = chartXY(cx, cz); g.fillStyle = 'rgba(214,84,70,.5)'; for (let i = 0; i < 9; i++) { const a = i * 2.4, d = Math.sqrt(i / 9) * r * 0.42; g.beginPath(); g.arc(x + Math.sin(a) * d, y + Math.cos(a) * d, 2.6, 0, TAU); g.fill(); } }
    const line = (path, color, width, dash = []) => { g.beginPath(); path.forEach(([x, z], i) => { const [a, b] = chartXY(x, z); i ? g.lineTo(a, b) : g.moveTo(a, b); }); g.strokeStyle = color; g.lineWidth = width; g.setLineDash(dash); g.lineJoin = g.lineCap = 'round'; g.stroke(); g.setLineDash([]); };
    for (const road of ROADS.slice(1)) line(road, '#8d4a33', 3, [9, 8]); line(PILOT_LINE, '#f6ead0', 11); line(PILOT_LINE, '#c0341f', 6.5);
  }
  stamp(g, l, x, y, s, open) { // a small drawing for each landmark, in ink
    g.save(); g.translate(x, y); g.scale(s, s); g.lineWidth = 2.2; g.lineJoin = g.lineCap = 'round'; g.strokeStyle = '#33211c'; g.fillStyle = open ? '#3aa39c' : l.hue; g.beginPath(); g.arc(0, 0, 17, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#fbf2dc'; g.beginPath(); const L = (...p) => { p.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); };
    switch (l.id) {
      case 'keelhaven': L([-9, 8], [-9, 0], [0, -9], [9, 0], [9, 8], [-9, 8]); break; case 'marrow': for (let i = -2; i <= 2; i++) { g.moveTo(i * 4.4 - 1, 8); g.quadraticCurveTo(i * 4.4 - 5, -8, i * 4.4 + 3, -9 + Math.abs(i)); } break;
      case 'perpetua': L([-11, 3], [11, 3], [7, 9], [-7, 9], [-11, 3]); g.moveTo(0, 3); g.lineTo(0, -11); L([0, -10], [8, 0], [0, 0]); break; case 'terraces': for (const [a, b, r] of [[-5, 5, 5.5], [5, 2, 5], [0, -6, 4.4]]) { g.moveTo(a + r, b); g.ellipse(a, b, r, r * 0.6, 0, 0, TAU); } break;
      case 'windcomb': [-8, -3, 2, 7].forEach((a, i) => { g.moveTo(a, 9); g.lineTo(a, [-3, -9, -11, -5][i]); g.lineTo(a - 3, [-5, -11, -13, -7][i]); }); break; case 'needles': L([-10, 9], [-6, -10], [-2, 9]); L([2, 9], [6, -7], [10, 9]); break;
      case 'drowned': g.arc(0, 1, 8.5, Math.PI, 0); L([-10, 1], [10, 1]); L([-7, 1], [-7, 8]); L([7, 1], [7, 8]); L([0, -8], [0, -12]); break; case 'headgate': g.arc(0, 0, 9, 0, TAU); g.moveTo(-9, 0); g.lineTo(9, 0); g.moveTo(0, -9); g.lineTo(0, 9); break; default: L([-4, 9], [-2.5, -5], [2.5, -5], [4, 9], [-4, 9]); g.moveTo(-9, -9); g.lineTo(-4, -7); g.moveTo(9, -9); g.lineTo(4, -7);
    } if (['keelhaven', 'perpetua', 'terraces', 'needles'].includes(l.id)) g.fill(); g.stroke(); g.restore();
  }
  arrow(g, x, y, yaw, s, color, edge = '#fff6e0') { g.save(); g.translate(x, y); g.rotate(Math.PI - yaw); g.scale(s, s); g.beginPath(); g.moveTo(0, -11); g.lineTo(7.5, 8.5); g.lineTo(0, 4); g.lineTo(-7.5, 8.5); g.closePath(); g.fillStyle = color; g.strokeStyle = edge; g.lineWidth = 2.6; g.stroke(); g.fill(); g.restore(); }

  // The full sheet is trimmed to the coast so names can be large enough to read.
  drawFull(canvas, world) {
    const g = canvas.getContext('2d'), n = canvas.width * CHART_ZOOM, k = canvas.width / CHART_SIZE * 1.18; g.setTransform(1, 0, 0, 1, 0, 0); g.translate((canvas.width - n) / 2, (canvas.width - n) / 2); this.refresh(); g.clearRect(0, 0, n, n); g.drawImage(this.live, 0, 0, n, n); const t = performance.now() / 1000, q = world.quests, font = 'Palatino Linotype, Palatino, Georgia, serif';
    g.textAlign = 'center'; g.fillStyle = 'rgba(92,58,44,.72)'; for (const r of REGION_NAMES) { if (world.storm.strength > 0.3 && Math.hypot(r.x - world.storm.x, r.z - world.storm.z) < STORM_REACH) continue; const [x, y] = chartXY(r.x, r.z, n); g.font = `italic ${26 * k}px ${font}`; g.fillText(r.name, x, y); }
    const label = (text, x, y, size, color = '#33211c', bold = true) => { g.font = `${bold ? '700 ' : ''}${size * k}px ${font}`; g.lineWidth = 6 * k; g.strokeStyle = 'rgba(246,234,208,.92)'; g.lineJoin = 'round'; g.strokeText(text, x, y); g.fillStyle = color; g.fillText(text, x, y); };
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { const x = (i + 0.5) * n / 5, y = (j + 0.5) * n / 5, a = Math.PI - world.wind.heading, drift = ((t * 0.25 + i * 0.3 + j * 0.17) % 1 - 0.5) * 40 * k; g.save(); g.translate(x, y); g.rotate(a); g.translate(0, -drift); g.strokeStyle = 'rgba(47,111,120,.55)'; g.lineWidth = 2.4 * k; g.beginPath(); g.moveTo(0, 15 * k); g.lineTo(0, -15 * k); g.lineTo(-5 * k, -7 * k); g.moveTo(0, -15 * k); g.lineTo(5 * k, -7 * k); g.stroke(); g.restore(); }
    this.inkConvoy(g, n, k, q.flags); this.inkMill(g, n, k); this.inkStorm(g, n, k, world.storm, t); this.inkRoutes(g, n, k, world.planner); GLASS_FLOATS.forEach(([fx, fz], i) => { if (q.floats.has(i) || (!q.flags.candle && !q.rumours.has(i))) return; const [x, y] = chartXY(fx, fz, n); g.beginPath(); g.arc(x, y, 7 * k, 0, TAU); g.fillStyle = '#2f9a86'; g.fill(); g.strokeStyle = '#fbf2dc'; g.lineWidth = 2.5 * k; g.stroke(); });
    const now = q.current(); for (const l of LANDMARKS) { const [x, y] = chartXY(l.x, l.z, n), open = q.opened.has(l.sluice); if (l.sluice === now && !q.finished) { g.beginPath(); g.arc(x, y, (27 + Math.sin(t * 3) * 3) * k, 0, TAU); g.strokeStyle = '#c0341f'; g.lineWidth = 5 * k; g.stroke(); } this.stamp(g, l, x, y, 1.18 * k, open); label(l.name, x, y + 45 * k, 25); }
    if (q.freight) { const p = FREIGHT_YARDS[q.freight.job.to], [x, y] = chartXY(p[0], p[1], n); label('✕', x, y, 34, '#2e3f74'); } if (!world.riding) { const [x, y] = chartXY(world.cart.x, world.cart.z, n); g.fillStyle = '#d8402a'; g.beginPath(); g.moveTo(x, y - 13 * k); g.lineTo(x + 10 * k, y + 7 * k); g.lineTo(x, y + 7 * k); g.fill(); g.fillStyle = '#33211c'; g.fillRect(x - 11 * k, y + 8 * k, 22 * k, 5 * k); }
    const [px, py] = chartXY(world.at[0], world.at[1], n); this.arrow(g, px, py, world.yaw, 1.5 * k, '#2e3f74');
    g.save(); g.translate(n * 0.845, n * 0.155); g.strokeStyle = g.fillStyle = '#5c3a2c'; g.lineWidth = 2 * k; for (let i = 0; i < 8; i++) { g.rotate(TAU / 8); const r = (i % 2 ? 30 : 58) * k; g.beginPath(); g.moveTo(0, -r); g.lineTo(7 * k, -8 * k); g.lineTo(-7 * k, -8 * k); g.closePath(); i % 2 ? g.stroke() : g.fill(); } g.restore(); if (world.storm.strength > 0.3) { const [x, y] = chartXY(world.storm.x, world.storm.z, n); label('The Grievance', x, y + 8 * k, 24, '#5c3018'); } label('N', n * 0.845, n * 0.155 - 66 * k, 26);
  }
  // The storm as a stippled whirl with an arrow for the way it is walking, and a cross on whatever it has dug up.
  // The Rakers' Mill, the one tower that can be seen from almost anywhere on the flats.
  inkMill(g, n, k) {
    const [x, y] = chartXY(...RAKERS_MILL, n); g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = '#c23f2c'; g.strokeStyle = '#33211c'; g.lineWidth = 2; g.beginPath(); g.moveTo(-6, 12); g.lineTo(-3.4, -7); g.lineTo(3.4, -7); g.lineTo(6, 12); g.closePath(); g.fill(); g.stroke(); g.lineWidth = 2.6; for (const a of [0.4, 1.97]) { g.beginPath(); g.moveTo(-Math.cos(a) * 14, -8 - Math.sin(a) * 14); g.lineTo(Math.cos(a) * 14, -8 + Math.sin(a) * 14); g.stroke(); } g.restore();
  }
  // Wrecks of the lost convoy: a small hull and mast, inked darker once its log is read.
  inkConvoy(g, n, k, flags) {
    for (const ship of CONVOY) { const [x, y] = chartXY(ship.x, ship.z, n); g.save(); g.translate(x, y); g.scale(k, k); g.strokeStyle = g.fillStyle = flags['log-' + ship.id] ? '#2f7d78' : '#7a3b2a'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-11, 2); g.lineTo(11, 2); g.lineTo(6, 8); g.lineTo(-7, 8); g.closePath(); g.fill(); g.beginPath(); g.moveTo(0, 2); g.lineTo(0, -12); g.stroke(); g.beginPath(); g.moveTo(1.5, -11); g.lineTo(9, -1); g.lineTo(1.5, -1); g.closePath(); g.fill(); g.restore(); }
  }
  inkStorm(g, n, k, storm, t) {
    for (const f of storm.finds) { if (f.taken) continue; const [x, y] = chartXY(f.x, f.z, n); g.strokeStyle = '#fbf2dc'; g.lineWidth = 8 * k; for (const edge of [0, 1]) { if (edge) { g.strokeStyle = '#b8720f'; g.lineWidth = 4 * k; } g.beginPath(); g.moveTo(x - 7 * k, y - 7 * k); g.lineTo(x + 7 * k, y + 7 * k); g.moveTo(x + 7 * k, y - 7 * k); g.lineTo(x - 7 * k, y + 7 * k); g.stroke(); } }
    if (storm.strength < 0.05) return; const [x, y] = chartXY(storm.x, storm.z, n), r = STORM_REACH / WORLD_SPAN * n; g.save(); g.translate(x, y); g.globalAlpha = storm.strength; const wash = g.createRadialGradient(0, 0, r * 0.1, 0, 0, r); wash.addColorStop(0, 'rgba(160,88,36,.80)'); wash.addColorStop(0.75, 'rgba(186,118,60,.55)'); wash.addColorStop(1, 'rgba(196,138,84,0)'); g.fillStyle = wash; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
    g.strokeStyle = '#7a4526'; g.lineCap = 'round'; for (let i = 0; i < 4; i++) { g.lineWidth = (6.4 - i * 0.6) * k; g.beginPath(); for (let a = 0; a < 4.2; a += 0.14) { const d = r * (0.10 + 0.17 * a), q = a * 1.15 + i * TAU / 4 - t * 0.6; a ? g.lineTo(Math.cos(q) * d, Math.sin(q) * d) : g.moveTo(Math.cos(q) * d, Math.sin(q) * d); } g.stroke(); }
    g.rotate(Math.PI - storm.heading); g.fillStyle = '#7a4526'; g.beginPath(); g.moveTo(0, -r * 1.42); g.lineTo(15 * k, -r * 1.10); g.lineTo(-15 * k, -r * 1.10); g.closePath(); g.fill(); g.restore();
  }
  // The roads on offer, numbered to match their cards; the chosen one drawn heavier.
  inkRoutes(g, n, k, planner) {
    planner.options.forEach((r, i) => { const chosen = planner.chosen && planner.chosen.id === r.id, points = r.path.map(([x, z]) => chartXY(x, z, n)); for (const [color, width] of [['rgba(251,242,220,.95)', chosen ? 17 : 12], [r.color, chosen ? 10 : 6.5]]) { g.beginPath(); points.forEach(([x, y], j) => (j ? g.lineTo(x, y) : g.moveTo(x, y))); g.strokeStyle = color; g.lineWidth = width * k; g.lineCap = g.lineJoin = 'round'; if (!chosen && color === r.color && i) g.setLineDash([15 * k, 12 * k]); g.stroke(); g.setLineDash([]); }
      const [x, y] = points[Math.floor(points.length * [0.62, 0.5, 0.36][i])]; g.beginPath(); g.arc(x, y, 17 * k, 0, TAU); g.fillStyle = r.color; g.fill(); g.strokeStyle = '#fbf2dc'; g.lineWidth = 4 * k; g.stroke(); g.fillStyle = '#fbf2dc'; g.font = `700 ${25 * k}px Palatino Linotype, Georgia, serif`; g.textBaseline = 'middle'; g.fillText(i + 1, x, y + k); g.textBaseline = 'alphabetic'; });
  }
  drawDial(canvas, world) { // round minimap, north up
    const g = canvas.getContext('2d'), n = canvas.width, r = n / 2, span = world.riding ? 520 : 330, k = n / span; this.refresh(); g.save(); g.clearRect(0, 0, n, n); g.beginPath(); g.arc(r, r, r - 2, 0, TAU); g.clip(); const [cx, cy] = chartXY(world.at[0], world.at[1]), s = CHART_SIZE / WORLD_SPAN * span; g.fillStyle = '#b06a48'; g.fillRect(0, 0, n, n); g.drawImage(this.live, cx - s / 2, cy - s / 2, s, s, 0, 0, n, n);
    const place = (x, z) => { const dx = (x - world.at[0]) * k, dy = (z - world.at[1]) * k, d = Math.hypot(dx, dy), lim = r * 0.84, f = d > lim ? lim / d : 1; return [r + dx * f, r + dy * f, d > lim]; }, u = n / 200, road = world.planner.chosen;
    if (road) { g.beginPath(); road.path.slice(road.passed).forEach(([x, z], i) => { const a = r + (x - world.at[0]) * k, b = r + (z - world.at[1]) * k; i ? g.lineTo(a, b) : g.moveTo(a, b); }); g.lineJoin = 'round'; g.strokeStyle = '#fbf2dc'; g.lineWidth = 7 * u; g.stroke(); g.strokeStyle = road.color; g.lineWidth = 4 * u; g.stroke(); }
    const storm = world.storm, sx = r + (storm.x - world.at[0]) * k, sy = r + (storm.z - world.at[1]) * k; if (storm.strength > 0.05) { const wide = STORM_REACH * k, wash = g.createRadialGradient(sx, sy, 0, sx, sy, wide); wash.addColorStop(0, 'rgba(150,88,42,.8)'); wash.addColorStop(0.7, 'rgba(176,112,58,.5)'); wash.addColorStop(1, 'rgba(176,112,58,0)'); g.fillStyle = wash; g.beginPath(); g.arc(sx, sy, wide, 0, TAU); g.fill(); }
    for (const f of storm.finds) if (!f.taken) { const x = r + (f.x - world.at[0]) * k, y = r + (f.z - world.at[1]) * k; g.fillStyle = '#ffcf4a'; g.strokeStyle = '#33211c'; g.lineWidth = 1.6 * u; g.beginPath(); g.rect(x - 4 * u, y - 3 * u, 8 * u, 6 * u); g.fill(); g.stroke(); }
    for (const c of world.traffic.crews) { const x = r + (c.cart.x - world.at[0]) * k, y = r + (c.cart.z - world.at[1]) * k; if (Math.hypot(x - r, y - r) < r) this.arrow(g, x, y, c.cart.yaw, 0.6 * u, '#7a3b5a'); }
    for (const l of LANDMARKS) { const [x, y, off] = place(l.x, l.z); if (off && Math.hypot(l.x - world.at[0], l.z - world.at[1]) > 620) continue; this.stamp(g, l, x, y, (off ? 0.52 : 0.8) * u, world.quests.opened.has(l.sluice)); }
    const goal = world.quests.goal(world); if (goal) { const [x, y] = place(goal[0], goal[1]); g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.fillStyle = '#ffcf4a'; g.strokeStyle = '#33211c'; g.lineWidth = 2.4 * u; g.beginPath(); g.rect(-6 * u, -6 * u, 12 * u, 12 * u); g.fill(); g.stroke(); g.restore(); } if (!world.riding) { const [x, y] = place(world.cart.x, world.cart.z); g.fillStyle = '#d8402a'; g.strokeStyle = '#fff6e0'; g.lineWidth = 2 * u; g.beginPath(); g.moveTo(x, y - 9 * u); g.lineTo(x + 8 * u, y + 6 * u); g.lineTo(x - 6 * u, y + 6 * u); g.closePath(); g.stroke(); g.fill(); }
    this.arrow(g, r, r, world.yaw, 1.15 * u, '#2e3f74'); g.restore();
  }
}
