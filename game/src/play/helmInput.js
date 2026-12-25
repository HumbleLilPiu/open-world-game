// Keyboard and mouse, turned into intentions the wayfarer and the cart both understand.
'use strict';

class HelmInput {
  constructor(canvas) {
    this.down = new Set(); this.pressed = new Set(); this.dx = 0; this.dy = 0; this.wheel = 0; this.locked = false; this.dragging = false; this.glass = false;
    addEventListener('keydown', (e) => { if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); if (!e.repeat) this.pressed.add(e.code); this.down.add(e.code); });
    addEventListener('keyup', (e) => this.down.delete(e.code)); addEventListener('blur', () => { this.down.clear(); this.glass = false; });
    canvas.addEventListener('mousedown', (e) => { if (e.button === 2) this.glass = true; else { this.dragging = true; if (this.wantsLock && !this.locked && canvas.requestPointerLock) { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } } });
    addEventListener('mouseup', (e) => { if (e.button === 2) this.glass = false; else this.dragging = false; }); canvas.addEventListener('contextmenu', (e) => e.preventDefault()); document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === canvas; });
    addEventListener('mousemove', (e) => { if (this.locked || this.dragging) { this.dx += e.movementX; this.dy += e.movementY; } }); addEventListener('wheel', (e) => { this.wheel += e.deltaY; }, { passive: true });
  }
  hit(...codes) { return codes.some((c) => this.pressed.has(c)); }
  held(...codes) { return codes.some((c) => this.down.has(c)); }
  axis(plus, minus) { return (this.held(...plus) ? 1 : 0) - (this.held(...minus) ? 1 : 0); }
  intent() { const forward = this.axis(['KeyW', 'ArrowUp'], ['KeyS', 'ArrowDown']), right = this.axis(['KeyD', 'ArrowRight'], ['KeyA', 'ArrowLeft']), haste = this.held('ShiftLeft', 'ShiftRight'); return { forward, right, haste, jump: this.hit('Space'), throttle: forward, steer: -right }; }
  release() { if (document.exitPointerLock && this.locked) document.exitPointerLock(); }
  endFrame() { this.pressed.clear(); this.dx = this.dy = this.wheel = 0; }
}
