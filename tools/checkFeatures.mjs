// Checks what the main voyage does not touch: the title screen, freight, glass floats, earned sails, and saving across a reload.
import { openGame } from './chromeDriver.mjs';

const game = await openGame({ width: 768, height: 480 }), results = [];
const check = (name, ok, detail = '') => { results.push(ok); console.log(ok ? 'ok  ' : 'FAIL', name, detail); };
const ask = async (code) => JSON.parse(await game.run(`JSON.stringify((() => { const G = whitewake, Q = G.quests; ${code} })() ?? null)`));

await game.wait(800);
check('title screen is up and the voyage has not begun', await ask("return !G.playing && document.getElementById('resume').hidden"));
await game.run("document.getElementById('start').click()"); await game.wait(1500);
check('Set out begins the voyage on foot', await ask('return G.playing && !G.riding'));

const stand = '(x, z) => { G.riding = false; G.foot.placeAt(x, z, 0); for (let i = 0; i < 4; i++) G.tick(0.05); }';
const jobs = await ask(`Q.opened.add(0); Q.opened.add(1); Q.flags.met = 1; G.waters.setOpened([0, 1]); G.camera.direct(null); const stand = ${stand};
  return FREIGHT_JOBS.map((job) => { stand(...FREIGHT_YARDS[job.from]); const offer = Q.freightOffer(G), was = Q.freightDone, purse = Q.market.shells; if (offer) offer.act(); const slot = Q.market.loadsAt(job.from).indexOf(job); Q.takeCard(slot, G); const aboard = !!Q.freight && Q.freight.job === job && !G.hud.board.open; stand(...FREIGHT_YARDS[job.to]); return aboard && Q.freightDone === was + 1 && Q.market.shells > purse; });`);
check('every posted load can be taken, delivered and paid', jobs.every(Boolean), `${jobs.filter(Boolean).length} of ${jobs.length}`);
const spoiled = await ask(`const M = new FreightMarket(), load = (kind) => { const job = FREIGHT_JOBS.find((j) => j.kind === kind); M.accept(job); return job; }; load('fragile'); const whole = M.load.worth, cracked = M.carry(0.1, 0, 0, true) === 'cracked' && M.load.worth < whole; const fish = load('fresh'); M.carry(20, 0, 0, false); const melts = M.load.worth < fish.pay; load('heavy'); const drags = M.drag() < 1; const late = M.carry(9999, 0, 0, false) === 'late' && !M.load; return { cracked, melts, drags, late };`);
check('fragile cracks, fresh melts, heavy drags, late is lost', Object.values(spoiled).every(Boolean), JSON.stringify(spoiled));
const shed = await ask(`const stand = ${stand}; Q.market.shells = 95; const hob = G.folk.people.find((p) => p.id === 'hob'); stand(hob.x + 1.5, hob.z); const label = G.offer && G.offer.label; Q.talk(hob, G); for (let i = 0; i < 9 && G.hud.speech; i++) G.hud.nextLine(); const open = G.hud.board.open; Q.takeCard(0, G); Q.takeCard(1, G); Q.takeCard(2, G); G.hud.board.close(); return { label, open, owned: Object.keys(Q.fittings), left: Q.market.shells, faster: groundPace(false, true, Q.fittings) > groundPace(false, true, {}) };`);
check('Hob sells fittings for shells, and refuses when short', shed.open && shed.owned.join() === 'topsail,wheels' && shed.left === 0 && shed.faster, JSON.stringify(shed));
const roads = await ask(`const stand = ${stand}; Q.tracked = 4; stand(G.cart.x + 6, G.cart.z); G.hud.toggleChart(true, G); const list = G.planner.options.map((r) => [r.name, Math.round(r.seconds), Math.round(r.metres), r.finds]), dry = G.planner.options.every((r) => r.path.slice(1, -1).every(([x, z]) => G.terrain.heightAt(x, z) < 2.5)); G.planner.choose(1); G.hud.toggleChart(false, G); return { list, dry, pennants: G.planner.pennants().length };`);
check('the chart offers three clear roads and pennants mark the chosen one', roads.list.length === 3 && roads.dry && roads.pennants > 4, JSON.stringify(roads));
const storm = await ask(`const stand = ${stand}, S = G.storm, wind = G.wind; S.rest = 0; G.tick(0.05); const up = S.awake; for (let i = 0; i < 1400 && S.finds.filter((f) => !f.taken).length < 2; i++) S.update(0.1, G); const dug = S.finds.filter((f) => !f.taken).length, purse = Q.market.shells, f = S.finds.find((q) => !q.taken); if (f) stand(f.x, f.z); const gain = Q.market.shells - purse; const heart = S.gustAt(S.x, S.z), calm = S.gustAt(S.x + 400, S.z); const M = new FreightMarket(); M.accept(FREIGHT_JOBS.find((j) => j.kind === 'fragile')); const whole = M.load.worth; M.carry(2, 0, 0, false, 1); return { up, dug, gain, heart, calm, scoured: M.load.worth < whole };`);
check('the salt storm walks, quickens sails, scours glass and digs up chests', storm.up && storm.dug > 0 && storm.gain > 0 && storm.heart > 1.4 && storm.calm === 1 && storm.scoured, JSON.stringify(storm));
await ask('G.board(true); G.planner.chosen = null; Q.tracked = 4; return 1'); await game.wait(700); const listed = await game.run("document.querySelectorAll('#roads li').length"); await game.tap('Digit2'); await game.wait(200); const saddle = await ask("return { pick: G.planner.chosen && G.planner.chosen.id, shown: document.getElementById('roads').classList.contains('show'), names: [...document.querySelectorAll('.sight')].filter((s) => s.style.opacity === '1').length }");
const logs = await ask(`const stand = ${stand}, before = Q.market.shells, open = []; for (const s of CONVOY) { stand(s.x + Math.cos(s.yaw) * 10, s.z - Math.sin(s.yaw) * 10); const o = Q.offer(G); if (o && o.label.includes(s.name)) { open.push(s.id); o.act(); } } return { open, paid: Q.market.shells - before, again: !!convoyNear(CONVOY[0].x, CONVOY[0].z, Q.flags) }`);
check('the four wrecks of the convoy can be reached and their logs read once', logs.open.length === 4 && logs.paid === 32 && !logs.again, JSON.stringify(logs));
// The route search once re-opened cells without end under some winds; every trip must now settle quickly.
const trips = await game.run(`(() => {
  const G = whitewake, P = G.planner, spot = (n) => { const turn = n * 2.399, far = 780 * Math.sqrt((n * 0.618) % 1); return [Math.sin(turn) * far, Math.cos(turn) * far]; };
  let slowest = 0, broken = 0;
  for (let n = 1; n <= 200; n++) {
    const wind = { heading: n * 0.71, strength: 0.8 + (n % 7) * 0.08 }, began = performance.now();
    const path = P.search(spot(n), spot(n * 3 + 1), { wind, storm: G.storm, riding: n % 5 > 0, fittings: {} }, n % 2 ? 1 : 9);
    slowest = Math.max(slowest, performance.now() - began); if (path.length < 2 || path.flat().some((v) => !isFinite(v))) broken++;
  }
  return { slowest: Math.round(slowest), broken };
})()`);
check('two hundred trips under any wind are planned without a stall', !trips.broken && trips.slowest < 400, JSON.stringify(trips));
check('a road can be chosen from the saddle', listed === 3 && saddle.shown && saddle.pick === 'wind', JSON.stringify({ listed, ...saddle }));
const hailed = await ask(`const stand = ${stand}, c = G.traffic.crews[0]; stand(c.cart.x + 9, c.cart.z); const near = G.passing && G.passing.name; if (G.passing) Q.hearRumour(G.passing, G); return { near, rumours: Q.rumours.size, moved: G.traffic.crews.map((q) => Math.round(q.pace)) };`);
check('a passing crew can be hailed and marks a float', !!hailed.near && hailed.rumours === 1, JSON.stringify(hailed));
const missed = await ask(`const stand = ${stand}; GLASS_FLOATS.forEach(([x, z]) => stand(x, z)); return GLASS_FLOATS.map((f, i) => Q.floats.has(i) ? null : i).filter((i) => i !== null);`);
check('all 24 glass floats can be gathered', missed.length === 0, `missed ${JSON.stringify(missed)}`);
const sail = await ask('const a = G.cart.livery; G.changeSail(); return [a, G.cart.livery];');
check('a new sail is earned and changes', sail[0] !== sail[1], sail.join(' to '));
const before = await ask('Q.save(G); return { opened: [...Q.opened], floats: Q.floats.size, freight: Q.freightDone, livery: Q.livery, shells: Q.market.shells, fittings: Q.fittings, rumours: Q.rumours.size };');
await game.send('Page.reload'); for (let i = 0; i < 80; i++) { await game.wait(300); if (await game.run("!!(window.whitewake && document.body && !document.getElementById('resume').hidden)").catch(() => false)) break; }
await game.wait(600); await game.run("document.getElementById('resume').click()"); await game.wait(1200);
const after = await ask('return { opened: [...Q.opened], floats: Q.floats.size, freight: Q.freightDone, livery: Q.livery, shells: Q.market.shells, fittings: Q.fittings, rumours: Q.rumours.size };');
check('Continue voyage restores the save', JSON.stringify(before) === JSON.stringify(after), JSON.stringify(after));
check('no page errors', game.errors.length === 0, game.errors.slice(0, 3).join(' | '));
await game.close(); process.exit(results.every(Boolean) ? 0 : 1);
