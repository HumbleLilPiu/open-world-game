// Work and wages: the loads posted at each yard, what every kind of cargo asks of a pilot, and the shells it pays.
'use strict';

const CARGO_KINDS = {
  plain: { label: 'Steady', rule: 'No fuss. Just be on time.', pay: 1 },
  fragile: { label: 'Fragile', rule: 'Knocks and salt storms chip away the pay.', pay: 1.5 },
  fresh: { label: 'Fresh', rule: 'Pay melts with every second.', pay: 1.7 },
  heavy: { label: 'Heavy', rule: 'The Magpie drags. Pick your wind.', pay: 1.6 },
};

const POSTED_LOADS = {
  keelhaven: [['marrow', 'pickled samphire', 'fresh'], ['perpetua', 'lamp glass', 'fragile'], ['windcomb', 'rope and tar', 'heavy']],
  marrow: [['drowned', 'carved whale-bone', 'plain'], ['terraces', 'bone meal', 'heavy'], ['keelhaven', 'ivory buttons', 'plain']],
  perpetua: [['terraces', 'ship’s biscuit', 'plain'], ['needles', 'signal rockets', 'fragile'], ['keelhaven', 'the captain’s piano', 'heavy']],
  terraces: [['windcomb', 'rose salt', 'plain'], ['perpetua', 'jade brine', 'fresh'], ['drowned', 'basin tiles', 'fragile']],
  windcomb: [['needles', 'brass reeds', 'fragile'], ['terraces', 'pipe wax', 'plain'], ['keelhaven', 'one very low C', 'heavy']],
  needles: [['keelhaven', 'pilot’s letters', 'fresh'], ['drowned', 'flag cloth', 'plain'], ['marrow', 'red spire stone', 'heavy']],
  drowned: [['perpetua', 'a very old clock', 'fragile'], ['marrow', 'bell bronze', 'heavy'], ['windcomb', 'tide ledgers', 'plain']],
};

const FREIGHT_YARDS = { keelhaven: [-520, 452], marrow: [-222, 330], perpetua: [118, 408], terraces: [528, 300], windcomb: [560, -192], needles: [166, -124], drowned: [-262, -186] };

const FREIGHT_JOBS = Object.entries(POSTED_LOADS).flatMap(([from, loads]) => loads.map(([to, cargo, kind]) => {
  const [ax, az] = FREIGHT_YARDS[from], [bx, bz] = FREIGHT_YARDS[to], metres = Math.hypot(bx - ax, bz - az) * 1.25;
  return { from, to, cargo, kind, metres, seconds: Math.round((metres / 8.5 + 20) / 5) * 5, pay: Math.round(metres / 26 * CARGO_KINDS[kind].pay) };
}));

class FreightMarket {
  constructor() { this.load = null; this.delivered = 0; this.shells = 0; }
  yardAt(x, z, reach = 7) { return Object.keys(FREIGHT_YARDS).find((id) => Math.hypot(FREIGHT_YARDS[id][0] - x, FREIGHT_YARDS[id][1] - z) < reach); }
  loadsAt(yard) { return FREIGHT_JOBS.filter((j) => j.from === yard); }
  accept(job) { this.load = { job, left: job.seconds, worth: job.pay }; }
  drag() { return this.load && this.load.job.kind === 'heavy' ? 0.82 : 1; }

  // Runs the clock, spoils what spoils, breaks what breaks. Returns 'delivered', 'late', 'cracked' or nothing.
  carry(dt, x, z, knock, scour = 0) {
    const f = this.load; if (!f) return null; const [px, pz] = FREIGHT_YARDS[f.job.to]; f.left -= dt; if (f.job.kind === 'fresh') f.worth = Math.max(f.job.pay * 0.3, f.worth - f.job.pay * 0.7 * dt / f.job.seconds);
    if (Math.hypot(px - x, pz - z) < 9) { const paid = Math.max(1, Math.round(f.worth)); this.shells += paid; this.delivered++; this.load = null; this.lastPaid = paid; return 'delivered'; }
    if (f.left <= 0) { this.load = null; return 'late'; }
    if (f.job.kind === 'fragile' && scour > 0.3) f.worth = Math.max(f.job.pay * 0.3, f.worth - f.job.pay * 0.03 * scour * dt);
    if (f.job.kind === 'fragile' && knock) { f.worth *= 0.75; return 'cracked'; } return null;
  }
}
