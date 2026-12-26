// The atlas: every named place, the Pilot's Line that joins them, and how water travels from each sluice.
// Terrain, ground paint, the chart, the minimap, quests and guidance all read this one table.
'use strict';

const LANDMARKS = [
  { id: 'keelhaven', name: 'Keelhaven', kind: 'Harbour town', x: -560, z: 520, reach: 110, sluice: 0, sluiceAt: [-508, 470], hue: '#d9a441',
    lore: 'Hulls turned over for roofs. Nineteen years without a tide, and still they paint the waterline.' },
  { id: 'marrow', name: 'Old Marrow', kind: 'Leviathan bones', x: -235, z: 285, reach: 75, sluice: 1, sluiceAt: [-206, 330], hue: '#e8dcc0',
    lore: 'The last great swimmer of the Ambry. It followed the water out and did not turn in time.' },
  { id: 'perpetua', name: 'The Perpetua', kind: 'Stranded flagship', x: 150, z: 455, reach: 80, sluice: 2, sluiceAt: [196, 418], hue: '#b4552d',
    lore: 'Sixty guns, three masts, one very embarrassed captain. She came down gently and never moved again.' },
  { id: 'terraces', name: 'Terraces of Oum', kind: 'Salt raker pools', x: 610, z: 350, reach: 100, sluice: 3, sluiceAt: [536, 322], hue: '#4fb3a9',
    lore: 'Forty basins, each a shade different. The rakers read the weather in them.' },
  { id: 'windcomb', name: 'The Windcomb', kind: 'Organ of the coast', x: 640, z: -190, reach: 90, sluice: 4, sluiceAt: [572, -176], hue: '#c98b3c',
    lore: 'Pipes to warn ships off the shoal. The wind still plays; nobody is left to be warned.' },
  { id: 'needles', name: 'The Needles', kind: 'Red spires and arch', x: 205, z: -165, reach: 110, sluice: 5, sluiceAt: [150, -100], hue: '#a8361f',
    lore: 'Pilots threaded these at high water for a bet. The arch is wide enough. Mostly.' },
  { id: 'drowned', name: 'Drowned Quarter', kind: 'Sunken city', x: -330, z: -130, reach: 95, sluice: 6, sluiceAt: [-276, -168], hue: '#5e8fa8',
    lore: 'It sank long before the sea left. Now anyone may walk in, and hardly anyone does.' },
  { id: 'headgate', name: 'The Headgate', kind: 'Dam of the snowmelt', x: 40, z: -800, reach: 130, sluice: 7, sluiceAt: [40, -700], hue: '#7a6bb0',
    lore: 'Nineteen winters of snowmelt behind one door. It has seven locks and no patience.' },
  { id: 'candle', name: 'Candle Rock', kind: 'High lighthouse', x: -700, z: -430, reach: 70, sluice: -1, sluiceAt: null, hue: '#f0e2c8',
    lore: 'Built for ships below. From up here you can see how large the leaving was.' },
];
const landmarkById = Object.fromEntries(LANDMARKS.map((l) => [l.id, l]));

// The Pilot's Line: a road of crushed red shell laid along the old shipping channel.
const PILOT_LINE = smoothPath([
  [-486, 452], [-420, 420], [-330, 372], [-268, 336], [-190, 318], [-110, 352], [-30, 404], [66, 420], [150, 400], [214, 398], [320, 396], [430, 352],
  [518, 304], [560, 230], [548, 120], [560, 10], [586, -90], [560, -170], [470, -196], [370, -178], [290, -160], [205, -160], [120, -146],
  [20, -150], [-90, -148], [-190, -156], [-262, -196], [-250, -290], [-170, -390], [-80, -470], [0, -560], [40, -680],
], 10);
const CANDLE_TRACK = smoothPath([[-262, -196], [-360, -262], [-470, -300], [-570, -340], [-642, -392]], 10);
const HOME_TRACK = smoothPath([[-486, 452], [-470, 330], [-452, 190], [-430, 60], [-400, -40], [-352, -78]], 10);
const EAST_CUT = smoothPath([[150, 400], [176, 280], [190, 150], [192, 20], [186, -60], [176, -110], [172, -153]], 10);
const ROADS = [PILOT_LINE, CANDLE_TRACK, HOME_TRACK, EAST_CUT];

// Where water runs when each sluice opens: channels [path, half width] and basins [x, z, rx, rz].
const WATERWAYS = [
  { channels: [[[[-508, 470], [-520, 424], [-566, 400], [-640, 420], [-700, 470]], 26], [[[-508, 470], [-440, 470], [-360, 410], [-280, 360]], 15]], basins: [[-560, 412, 96, 46], [-338, 322, 66, 36], [-300, 402, 56, 30]] },
  { channels: [[[[-206, 330], [-200, 270], [-240, 222], [-310, 200], [-380, 240]], 17], [[[-206, 330], [-120, 300], [-40, 340], [40, 372]], 13]], basins: [[-196, 262, 66, 50], [-184, 388, 84, 46]] },
  { channels: [[[[196, 418], [160, 372], [90, 352], [20, 356]], 18], [[[196, 418], [290, 430], [400, 420], [470, 380]], 14]], basins: [[126, 356, 74, 34], [236, 470, 46, 30]] },
  { channels: [[[[536, 322], [500, 262], [490, 180], [510, 90], [530, 10]], 17]], basins: [[486, 268, 74, 60]] },
  { channels: [[[[572, -176], [520, -120], [440, -110], [360, -124]], 15], [[[572, -176], [560, -260], [500, -330], [420, -360]], 17]], basins: [[532, -130, 60, 46], [470, -340, 80, 46]] },
  { channels: [[[[150, -100], [90, -90], [0, -100], [-90, -96], [-180, -110]], 15], [[[150, -100], [210, -70], [260, -20], [250, 60], [200, 120]], 17]], basins: [[120, -78, 66, 34], [214, 110, 74, 50]] },
  { channels: [[[[-276, -168], [-330, -200], [-420, -190], [-470, -130], [-440, -50]], 19], [[[-276, -168], [-230, -250], [-150, -340], [-60, -430], [10, -540]], 14]], basins: [[-330, -186, 86, 40], [-452, -90, 50, 60]] },
];
// Shallow mirrors that never dried: they show what the sluices will do before the first one is opened.
const LASTING_POOLS = [[-90, 214, 84, 40], [360, 268, 66, 34], [-560, 180, 70, 46], [40, -300, 92, 48], [-150, -20, 60, 30], [372, -30, 58, 34], [-420, 396, 34, 16], [300, -470, 70, 40], [-420, -420, 60, 36], [720, 90, 50, 60], [60, 610, 80, 36]];

const REGION_NAMES = [
  { name: 'Ambry Flats', x: -40, z: 130 }, { name: 'Mirrorwake', x: 380, z: 150 }, { name: 'Coral Barrens', x: -480, z: 150 }, { name: 'The Long Ebb', x: 20, z: -360 },
  { name: 'Redwater Shelf', x: 420, z: -500 }, { name: 'Hollow Shoal', x: -520, z: -560 },
];

// Reefs left standing by the sea: coral gardens that regain colour as the water nears.
const REEFS = [[-380, 300, 70], [-120, 250, 60], [-20, 460, 62], [286, 330, 70], [440, 470, 70], [452, 230, 58], [600, 60, 66], [470, -70, 56], [300, 40, 66], [90, -40, 60], [-40, -60, 52], [-180, -60, 60],
  [-440, -120, 66], [-400, -250, 56], [-120, -280, 62], [40, -470, 70], [-470, 60, 80], [-640, 330, 60], [400, -400, 60], [-60, 40, 76], [160, 200, 66], [-560, -260, 60], [-300, 500, 60], [330, 560, 56], [-250, 90, 60],
  [-226, 388, 44], [-262, 398, 26], [-196, 292, 24]];

function regionAt(x, z) {
  let place = null, near = 1e9;
  for (const l of LANDMARKS) { const d = Math.hypot(x - l.x, z - l.z) / l.reach; if (d < 1.15 && d < near) { near = d; place = l; } }
  if (place) return { name: place.name, kind: place.kind, landmark: place };
  const r = REGION_NAMES.reduce((a, b) => (Math.hypot(x - a.x, z - a.z) < Math.hypot(x - b.x, z - b.z) ? a : b));
  return { name: r.name, kind: 'Open salt', landmark: null };
}
