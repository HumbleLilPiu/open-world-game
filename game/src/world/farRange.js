// The snow range beyond the coast: the weather of the whole story, and a compass you can see from anywhere.
'use strict';

function rangeHeight(angle, t) { // angle 0 is south; the highest peaks stand to the north, behind the Headgate
  const north = 0.5 - 0.5 * Math.cos(angle), groups = smoothstep(0.34, 0.66, fractalNoise(Math.sin(angle) * 2.6 + 9, Math.cos(angle) * 2.6 + 4, 2)), massif = lerp(0.20, 1, Math.pow(north, 0.8)) * lerp(0.34, 1.12, Math.max(groups, smoothstep(0.93, 1, north))), x = Math.sin(angle) * 5.2 + 20, z = Math.cos(angle) * 5.2 + 20, reach = 1 + t * 0.32, ridge = ridgedNoise(x * 0.8 * reach, z * 0.8 * reach, 5), spur = ridgedNoise(x * 1.9 * reach + t * 1.1, z * 1.9 * reach - t * 0.8, 3), rib = fractalNoise(x * 6 * reach, z * 6 * reach, 3);
  return massif * (Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.62) * (170 + 620 * ridge * ridge) * (0.50 + 0.42 * spur + 0.30 * rib));
}

function buildFarRange(site) {
  const f = site.forge, rings = [], around = 420, rows = 30; f.paint(0xffffff, SURFACE.range);
  for (let i = 0; i <= around; i++) { const a = i / around * TAU, ring = []; for (let j = 0; j <= rows; j++) { const t = j / rows, r = lerp(1750, 2650, t); ring.push([Math.sin(a) * r, rangeHeight(a, t) - 40, Math.cos(a) * r]); } rings.push(ring); }
  f.loft(rings, false, true);
}
