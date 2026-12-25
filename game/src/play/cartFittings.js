// What Hob the cartwright can do to the Magpie, and how each fitting changes the ground she is good on.
'use strict';

const CART_FITTINGS = [
  { id: 'topsail', name: 'Flying topsail', cost: 40, rule: 'More canvas: 12% faster everywhere.' },
  { id: 'wheels', name: 'Broad felloes', cost: 55, rule: 'Open salt rolls as well as road.' },
  { id: 'shoes', name: 'Copper shoes', cost: 70, rule: 'Skims flooded basins far faster.' },
];

// How the surface under the wheels scales speed: the reason to choose road, salt or water.
function groundPace(wet, road, fittings) {
  const base = wet ? (fittings.shoes ? 1.42 : 1.18) : road ? 1.10 : fittings.wheels ? 1.10 : 0.94; return base * (fittings.topsail ? 1.12 : 1);
}

function shapeTopsail(f) { // a second little sail above the gaff, on its own topmast
  f.bone(CART_PART.sail); f.paint(PAINT.oak, SURFACE.wood); f.beam([0, 6.0, 0.08], [0, 9.0, 0.08], 0.09); f.surface = SURFACE.cloth; f.gloss = 0; const foot = [0, 5.15, -0.1], head = [0, 8.8, -0.05], peak = [0, 7.3, -2.8];
  f.sheet((u, v) => { const p = V3.lerp(V3.lerp(foot, peak, u), head, v); p[0] = Math.sin(u * Math.PI) * (1 - v) * 0.4; return p; }, 14, 16, (u, v) => u * (1 - v) * 0.04, (u, v) => hexColor(Math.floor(v * 5) % 2 ? 0xdda235 : 0xf3e6cb)); f.bone(0);
}

function buyFitting(story, fitting) {
  if (story.fittings[fitting.id]) return 'owned'; if (story.market.shells < fitting.cost) return 'short'; story.market.shells -= fitting.cost; story.fittings[fitting.id] = 1; return 'fitted';
}
