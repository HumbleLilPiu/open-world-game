// The people of the salt: where they stand, what they know, and how their talk changes as water returns.
'use strict';

const SALT_FOLK = [
  { id: 'ottoline', name: 'Ottoline Brack', role: 'Harbourmaster', look: 'ottoline', at: [-541, 510], yaw: -1.9, home: 'keelhaven',
    lines: (s) => !s.flags.met ? ['Nineteen years I have logged the tide here, Tamsin. Nineteen years I have written the same word. Out.', 'Your grandmother charted seven sluices along the Pilot’s Line. Open them all and the Headgate has no reason left to stay shut.', 'Start with ours. Some gull of an apprentice left the wheel handle out at the sea end of the long jetty. Fetch it and we will see if she still turns.']
      : !s.flags.handle ? ['The handle, Tamsin. Far end of the long jetty, past the crane. Mind the planks.'] : !s.opened.has(0) ? ['That’s the one. Fit it to the sluice wheel, east of the jetties, and put your back into it.']
      : s.opened.size < 7 ? [`Water under the jetties. I had to look up how to spell “in”.`, `The Magpie is rigged and waiting on the Line. Six sluices left when you started; ${7 - s.opened.size} now. Take them in any order the wind likes.`]
      : !s.opened.has(7) ? ['All seven. The Headgate will feel it. North, Tamsin, as far as the Line goes.'] : ['Write it down with me, Tamsin. One word. In.'] },
  { id: 'pim', name: 'Pim', role: 'Apprentice gull', look: 'child', at: [-548, 489], yaw: 2.6, home: 'keelhaven', lines: (s) => !s.opened.has(0) ? ['I did NOT lose the handle. I put it where I would remember, and then I didn’t.'] : ['I found a fish! It was painted on a plate. But still.', 'There are glass floats all over the salt. Twenty-four, the net-menders say. They hum if you stand close.'] },
  { id: 'bram', name: 'Bram Tolley', role: 'Bone-picker', look: 'bram', at: [-221, 306], yaw: -2.6, home: 'marrow', lines: (s) => !s.opened.has(1) ? ['Old Marrow’s sluice hangs on counterweights. Three brass sounding leads, and my lads used them for bowls.', 'One lies by each flank of him, and the third they rolled out past his nose.'] : ['Look at the coral along his ribs. Red as the day he swam in over it.'] },
  { id: 'sefa', name: 'Sefa Quill', role: 'Ship’s clerk', look: 'sefa', at: [122, 416], yaw: 2.5, home: 'perpetua', lines: (s) => !s.opened.has(2) ? ['The Perpetua’s captain had the sluice pinned to the ship’s own helm, so nobody could drain his anchorage. Clever. Then it drained anyway.', 'Walk up the long gangway on her low side and bring down the wheel from the quarterdeck.'] : ['She floats an inch at the bow now. I have informed the crew. There is no crew. I informed them loudly.'] },
  { id: 'marn', name: 'Marn Oum', role: 'Salt raker', look: 'marn', at: [544, 340], yaw: -2.0, home: 'terraces', lines: (s) => !s.opened.has(3) ? ['Three paddle gates feed our sluice, and they only lift in the raker’s order.', '“Salt before blush, and blush before leaf.” White, then rose, then jade. Get it wrong and they all drop.'] : ['Forty basins and every one of them talking to the sea again. Mind your boots, that pink one stains.'] },
  { id: 'ilo', name: 'Ilo Fenn', role: 'Pipe tuner', look: 'ilo', at: [578, -162], yaw: -1.8, home: 'windcomb', lines: (s) => !s.opened.has(4) ? ['The comb drives the pump, the pump lifts the gate. But the four vanes have rusted every which way.', 'Turn each one until its point looks where the wind is going. Watch the ribbons in the air, or the dial on your chart-case.'] : ['Hear that low one? That is the note for “safe water”. I had only ever read about it.'] },
  { id: 'wick', name: 'Wick Arrowsmith', role: 'Retired pilot', look: 'bram', at: [172, -110], yaw: 1.0, home: 'needles', lines: (s) => !s.opened.has(5) ? ['Needles sluice has a trip-wire run through the flag gates. Thread all seven under the clock and the last gate springs the latch.', 'Forty-five seconds. On a sail-cart. I did it in a frigate, but I was younger and the frigate was insured.'] : [`Through the Needles! ${s.best ? 'Your best is ' + s.best.toFixed(1) + ' seconds. ' : ''}Run it again whenever you like; the flags don’t tire.`] },
  { id: 'neri', name: 'Neri Vasht', role: 'Echo keeper', look: 'sefa', at: [-284, -186], yaw: -0.6, home: 'drowned', lines: (s) => !s.opened.has(6) ? ['The Quarter’s gate listens for its three bells, all sounding at once. One pair of hands, though, and the echo lasts about forty seconds.', 'So don’t walk.'] : ['When it sank they rang those bells to say goodbye. Nobody ever wrote down how to ring hello. That was it, I think.'] },
  { id: 'corro', name: 'Corro', role: 'Lamp-sitter', look: 'ilo', at: [-694, -430], yaw: 0.8, home: 'candle', lines: (s) => !s.flags.candle ? ['You came up in the basket? Nobody comes up in the basket.', 'Set the great lamp going and I will mark your chart from up here. Every glass float on the salt throws back a spark.'] : ['Seven gates, one Line, and the whole empty sea. Best seat in the world. Better with water in it.'] },
];

const FREIGHT_JOBS = [
  { from: 'keelhaven', to: 'marrow', cargo: 'pickled samphire', seconds: 75 }, { from: 'marrow', to: 'drowned', cargo: 'carved whale-bone', seconds: 110 }, { from: 'perpetua', to: 'terraces', cargo: 'ship’s biscuit', seconds: 80 },
  { from: 'terraces', to: 'windcomb', cargo: 'rose salt', seconds: 85 }, { from: 'windcomb', to: 'needles', cargo: 'brass reeds', seconds: 75 }, { from: 'needles', to: 'keelhaven', cargo: 'pilot’s letters', seconds: 130 }, { from: 'drowned', to: 'perpetua', cargo: 'a very old clock', seconds: 110 },
];

class SaltFolk {
  constructor(device, contact) {
    this.people = SALT_FOLK.map((p) => { const body = new Wayfarer(device, p.look), y = contact.heightAt(...p.at); return { ...p, body, x: p.at[0], y, z: p.at[1], face: p.yaw }; });
    for (const p of this.people) contact.file(contact.colliders, { x: p.x, z: p.z, r: 0.4, top: p.y + 1.7, base: p.y - 0.2 });
  }
  nearest(x, z, reach) { let best = null, d0 = reach; for (const p of this.people) { const d = Math.hypot(p.x - x, p.z - z); if (d < d0) { d0 = d; best = p; } } return best; }
  update(dt, player, talking) {
    for (const p of this.people) { const d = Math.hypot(player.x - p.x, player.z - p.z); if (d > 170) continue; const near = d < 9 && Math.abs(player.y - p.y) < 3, turn = near ? headingTo(p.x, p.z, player.x, player.z) : p.yaw; p.face = dampAngle(p.face, turn, 3, dt); p.body.pose({ x: p.x, y: p.y, z: p.z, yaw: p.face, stride: 0, look: Math.sin(p.body.idle * 0.4) * (near ? 0.05 : 0.35), wave: near && talking !== p && d > 3.5 && d < 9 ? 1 : 0 }, dt); }
  }
  drawables(eye) { return this.people.filter((p) => p.body.at).map((p) => ({ mesh: p.body.mesh, model: p.body.model, bones: p.body.bones, at: [p.x, p.y + 0.9, p.z], radius: 1.6, reach: 160 })); }
}
