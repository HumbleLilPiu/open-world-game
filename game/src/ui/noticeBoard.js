// Three cards pinned to a plank: loads to haul at any yard, or fittings to buy from the cartwright. Pick with 1, 2 or 3.
'use strict';

const CARD_DRAWINGS = {
  plain: '<path d="M14 24L50 12L86 24V70L50 86L14 70Z" fill="#c49a6c"/><path d="M14 24L50 36L86 24M50 36V86M32 30V78M68 30V78" fill="none"/>',
  fragile: '<path d="M38 14H62V24Q80 34 80 56Q80 84 50 84Q20 84 20 56Q20 34 38 24Z" fill="#8fc7c0"/><path d="M52 34L44 50L56 58L46 76" fill="none"/>',
  fresh: '<path d="M10 52Q34 22 66 46L88 30V72L66 58Q34 82 10 52Z" fill="#e2705a"/><circle cx="28" cy="49" r="3.4" fill="#33211c"/><path d="M42 40Q50 52 42 64" fill="none"/>',
  heavy: '<path d="M30 34H70L86 84H14Z" fill="#6d7480"/><circle cx="50" cy="24" r="11" fill="none"/><path d="M40 52V72M60 52L50 62L60 72" fill="none"/>',
  topsail: '<path d="M46 10V90" fill="none"/><path d="M52 14L84 42L52 48Z" fill="#dda235"/><path d="M52 54L88 48L84 84L52 80Z" fill="#d8402a"/>',
  wheels: '<circle cx="50" cy="50" r="37" fill="#c49a6c"/><circle cx="50" cy="50" r="26" fill="#f3e6c8"/><path d="M50 24V76M24 50H76M32 32L68 68M68 32L32 68" fill="none"/>',
  shoes: '<path d="M12 40Q50 30 88 40Q78 66 50 66Q22 66 12 40Z" fill="#c8923c"/><path d="M8 80Q20 70 32 80T56 80T80 80T96 78" fill="none" stroke="#2f8a8c"/>',
};
const SHELL_MARK = '<svg class="shell" viewBox="0 0 20 20"><path d="M10 18L2 9Q3 2 10 2T18 9Z" fill="#ffcf4a" stroke="#33211c" stroke-width="1.6"/><path d="M10 18L6 4M10 18V3M10 18L14 4" stroke="#33211c" fill="none"/></svg>';
const clockText = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, '0')}`;

class NoticeBoard {
  constructor() { this.kind = null; this.cards = []; }
  get open() { return !!this.kind; }
  postLoads(yard, market) {
    this.kind = 'loads'; this.cards = market.loadsAt(yard); this.pin(`${landmarkById[yard].name} freight board`, 'One load at a time. Every road there is yours to choose.', market.shells,
      this.cards.map((j) => ({ drawing: j.kind, title: j.cargo, line: `to ${landmarkById[j.to].name}`, tag: CARGO_KINDS[j.kind].label, rule: CARGO_KINDS[j.kind].rule, foot: `${SHELL_MARK}${j.pay}`, side: clockText(j.seconds) })));
  }
  postFittings(story) {
    this.kind = 'fittings'; this.cards = CART_FITTINGS; this.pin('Hob’s cart shed', 'Fitted while you wait. You will not wait long.', story.market.shells,
      this.cards.map((c) => ({ drawing: c.id, title: c.name, line: 'for the Magpie', tag: story.fittings[c.id] ? 'Fitted' : 'New', rule: c.rule, foot: story.fittings[c.id] ? 'Yours' : `${SHELL_MARK}${c.cost}`, side: '', dim: !story.fittings[c.id] && story.market.shells < c.cost })));
  }
  pin(title, sub, shells, cards) {
    el('board-title').textContent = title; el('board-sub').textContent = sub; el('board-shells').innerHTML = SHELL_MARK + shells; el('board').classList.add('show');
    el('board-cards').innerHTML = cards.map((c, i) => `<li class="${c.dim ? 'dim' : ''}"><kbd>${i + 1}</kbd><svg viewBox="0 0 100 100" stroke="#33211c" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${CARD_DRAWINGS[c.drawing]}</svg><b>${c.title}</b><i>${c.line}</i><em class="${c.drawing}">${c.tag}</em><p>${c.rule}</p><strong>${c.foot}<span>${c.side}</span></strong></li>`).join('');
  }
  close() { this.kind = null; el('board').classList.remove('show'); }
  // Returns what was picked, so the world can act on it.
  take(index) { return this.open && this.cards[index] ? { kind: this.kind, card: this.cards[index] } : null; }
}
