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
  return FREIGHT_JOBS.map((job) => { stand(...FREIGHT_YARDS[job.from]); const offer = Q.freightOffer(G), was = Q.freightDone; if (offer) offer.act(); const aboard = !!Q.freight; stand(...FREIGHT_YARDS[Q.freight ? Q.freight.job.to : job.to]); return aboard && Q.freightDone === was + 1; });`);
check('every freight yard offers a load and pays on delivery', jobs.every(Boolean), `${jobs.filter(Boolean).length} of ${jobs.length}`);
const missed = await ask(`const stand = ${stand}; GLASS_FLOATS.forEach(([x, z]) => stand(x, z)); return GLASS_FLOATS.map((f, i) => Q.floats.has(i) ? null : i).filter((i) => i !== null);`);
check('all 24 glass floats can be gathered', missed.length === 0, `missed ${JSON.stringify(missed)}`);
const sail = await ask('const a = G.cart.livery; G.changeSail(); return [a, G.cart.livery];');
check('a new sail is earned and changes', sail[0] !== sail[1], sail.join(' to '));
const before = await ask('Q.save(G); return { opened: [...Q.opened], floats: Q.floats.size, freight: Q.freightDone, livery: Q.livery };');
await game.send('Page.reload'); for (let i = 0; i < 80; i++) { await game.wait(300); if (await game.run("!!(window.whitewake && document.body && !document.getElementById('resume').hidden)").catch(() => false)) break; }
await game.wait(600); await game.run("document.getElementById('resume').click()"); await game.wait(1200);
const after = await ask('return { opened: [...Q.opened], floats: Q.floats.size, freight: Q.freightDone, livery: Q.livery };');
check('Continue voyage restores the save', JSON.stringify(before) === JSON.stringify(after), JSON.stringify(after));
check('no page errors', game.errors.length === 0, game.errors.slice(0, 3).join(' | '));
await game.close(); process.exit(results.every(Boolean) ? 0 : 1);
