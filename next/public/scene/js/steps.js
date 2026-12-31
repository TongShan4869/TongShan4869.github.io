// The first page is not scrolled, it is walked: one push of the wheel, of a finger or of a key is one step to the next place, and the eye never rests half way. What lies below the last place is scrolled as usual.
// (The feel of it, and most of the numbers, come from the sheet of cuinmusic.com.)
import { clamp, smooth } from './gl.js';
const STEP = 3.8, SLOW = .7;                         // how strongly the eye is drawn to its place, on its way and when it sets off
const NEW = 170, LONG = 1000, HALT = 450, LITTLE = 20;      // milliseconds: what comes after so much rest is a new push; a push that goes on and on counts again; the least time one stays at a place. LITTLE = pixels that are no push yet

export class Steps {
  constructor() {
    Object.assign(this, { on: false, last: 2, H: 1, y: 0, z: 0, v: 0, goal: null, soft: 0, since: 0, put: 0, was: 0, moved: 0, dir: 1, finger: null, touch: false, locked: false, calm: false, came: 0, landed: -1e4 }); this.push = { last: -1e4, since: -1e4, dir: 0, sum: 0, peak: 0, low: 1e9, faded: false, spent: false, free: -1e4 };
    addEventListener('wheel', e => this.wheel(e), { passive: false }); addEventListener('keydown', e => this.key(e));
    // within the walk the finger moves the page only through here (touch-action in globals.css). At its last place the finger decides: pushed up it scrolls on as usual, pulled down it goes one step back (gate)
    addEventListener('pointerdown', e => { const walk = e.target.closest?.('.walk'), gate = !walk && e.target.closest?.('.about') && this.goal == null && Math.abs(scrollY - this.end) < 2; if (e.pointerType !== 'mouse' && e.isPrimary && this.on && !this.locked && (walk || gate)) this.finger = { y: e.clientY, from: this.y, moved: false, gate, track: [[e.timeStamp, e.clientY]] }; });
    addEventListener('pointermove', e => this.drag(e)); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => this.drop(e)); addEventListener('click', e => { if (e.timeStamp - (this.let ?? -1e4) < 120) { e.preventDefault(); e.stopPropagation(); } }, true);      // a finger that has moved the page has not pressed anything
    addEventListener('touchstart', () => { this.touch = true; }, { passive: true }); for (const n of ['touchend', 'touchcancel']) addEventListener(n, e => { this.touch = e.touches.length > 0; }, { passive: true });
  }
  // on = the page that is shown begins with a walk; H = how high the window is
  use(on, H) { const el = on && document.querySelector('.about'); if (el && el !== this.gate) { this.gate = el; let y0 = 0; el.addEventListener('touchstart', e => { y0 = e.touches[0].clientY; }, { passive: true }); el.addEventListener('touchmove', e => { if (this.finger?.gate && e.cancelable && e.touches.length === 1 && e.touches[0].clientY > y0) e.preventDefault(); }, { passive: false }); }
    this.on = on; this.H = H; this.goal = this.finger = null; this.y = this.z = this.was = this.put = scrollY; this.v = 0; }
  get end() { return this.last * this.H; }
  get s() { return this.y / this.H; }
  get still() { return this.goal == null && !this.finger?.moved; }
  jump(y) { scrollTo({ top: y, behavior: 'instant' }); this.goal = null; this.y = this.z = this.was = this.put = y; this.v = 0; }
  to(i) { const goal = clamp(i, 0, this.last) * this.H; if (this.calm) { this.leap?.(goal); return; } if (Math.abs(goal - this.y) < 1) return; if (this.goal == null) { this.z = this.y; this.v = 0; } this.dir = Math.sign(goal - this.y); this.goal = goal; this.since = 0; this.push.spent = true; }
  step(dir) { const i = (this.goal ?? this.y) / this.H; this.to(dir > 0 ? Math.floor(i + .02) + 1 : Math.ceil(i - .02) - 1); }

  wheel(e) {
    if (!this.on || e.ctrlKey || e.target.closest?.('.top') || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; const now = e.isTrusted ? e.timeStamp : performance.now(), d = e.deltaY * (e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? innerHeight : 1), a = Math.abs(d), dir = Math.sign(d), P = this.push; if (!dir) return;
    const w = Math.abs(e.wheelDeltaY ?? 0), part = a / 4.000244140625, notch = e.deltaMode !== 0 || (w >= 120 && w % 120 === 0 && a >= 50) || (!Number.isInteger(d) && Math.abs(part - Math.round(part)) < 1e-4);      // one click of a wheel: always the same step, and on a Mac this odd number
    // a trackpad goes on sending smaller and smaller steps for a second after the fingers have left it: only steps that grow again are a new push
    if (now - P.last > NEW || dir !== P.dir || (P.faded && a > P.low * 2 + 12 && now - P.since > 350) || (P.spent && !P.faded && now - P.since > LONG && now - P.free > (notch ? 200 : 600))) Object.assign(P, { dir, since: now, sum: 0, peak: 0, low: 1e9, faded: false, spent: false });
    P.last = now; P.peak = Math.max(P.peak, a); if (a < P.peak * .6) P.faded = true; if (P.faded) P.low = Math.min(P.low, a);
    if (this.locked) { e.preventDefault(); P.spent = true; return; } const y = this.goal == null ? scrollY : this.y;
    if (this.goal == null && (y > this.end + 1 || (dir > 0 && y >= this.end - 1))) {      // below the walk, or about to leave it
      if (P.spent) e.preventDefault(); else if (dir < 0 && y + d < this.end) { e.preventDefault(); this.jump(this.end); P.spent = true; } return;
    }
    e.preventDefault(); if (P.spent || this.finger) return; P.sum += d;
    if (this.goal != null) { if (Math.abs(P.sum) > 14 && dir !== this.dir) this.step(dir); P.free = now; if (dir === this.dir) P.spent = true; return; }
    if (dir === this.came && now - this.landed < HALT) { P.spent = true; P.free = now; return; }
    if (notch || Math.abs(P.sum) > LITTLE) this.step(dir);
  }
  key(e) {
    if (!this.on || this.locked || e.altKey || e.ctrlKey || e.metaKey || e.target.closest?.('input, textarea')) return; const k = e.key, free = !e.target.closest?.('a, button'), dir = k === 'ArrowDown' || k === 'PageDown' || (k === ' ' && free && !e.shiftKey) ? 1 : k === 'ArrowUp' || k === 'PageUp' || (k === ' ' && free) ? -1 : 0; if (!dir) return;
    const y = this.goal ?? scrollY; if (dir > 0 ? y >= this.end - 1 : y > this.end + 1) return; e.preventDefault(); if (this.goal == null || dir !== this.dir) this.step(dir);
  }
  drag(e) {
    const f = this.finger; if (!f || e.pointerType === 'mouse' || !e.isPrimary) return; const y = e.clientY; if (!f.moved) { if (Math.abs(y - f.y) < 7) return; if (f.gate && y < f.y) { this.finger = null; return; } f.moved = true; f.y = y; f.from = this.y; this.goal = null; }
    f.track.push([e.timeStamp, y]); while (f.track.length > 2 && e.timeStamp - f.track[0][0] > 90) f.track.shift(); f.to = clamp(f.from - (y - f.y), 0, this.end);
  }
  drop(e) {
    const f = this.finger; if (!f || !e.isPrimary) return; this.finger = null; if (!f.moved) return; this.let = e.timeStamp; const [t0, y0] = f.track[0], [t1, y1] = f.track.at(-1), v = e.timeStamp - t1 > 60 || t1 - t0 < 8 ? 0 : (y0 - y1) / (t1 - t0) * 1000, r = this.y / this.H, from = Math.round(f.from / this.H), way = r - from;
    const i = Math.abs(v) > 220 ? (v > 0 ? Math.floor(r) + 1 : Math.ceil(r) - 1) : Math.abs(way) > .18 ? from + Math.sign(way) : from; this.to(clamp(i, from - 1, from + 1)); this.v = clamp(v, -3000, 3000);
  }
  // one moment later; says where the page is
  update(dt, now) {
    const at = scrollY; if (!this.on) return this.y = at; const f = this.finger;
    if (f?.moved) { this.y += (f.to - this.y) * (1 - Math.exp(-dt * 40)); this.z = this.y; scrollTo(0, this.y); this.put = this.y; }
    else if (this.goal != null) {
      if (Math.abs(at - this.put) > 4 && this.since > .05) { this.goal = null; this.moved = now; return this.y = at; }      // the bar at the side of the window: whoever holds it decides
      this.since += dt; const w = SLOW + (STEP - SLOW) * smooth(0, .6, this.since), d = this.z - this.goal, c = this.v + w * d, e = Math.exp(-w * dt); this.z = this.goal + (d + c * dt) * e; this.v = (this.v - w * c * dt) * e; this.y += (this.z - this.y) * (1 - Math.exp(-dt * 16)); this.push.free = now;
      if (Math.abs(this.goal - this.y) < .5) { this.y = this.goal; this.goal = null; this.came = this.dir; this.landed = now; } scrollTo(0, this.y); this.put = this.y;
    } else {
      this.y = this.z = at; if (Math.abs(at - this.was) > .5) { this.dir = Math.sign(at - this.was); this.moved = now; }
      else if (at < this.end - 1 && Math.abs(at / this.H - Math.round(at / this.H)) * this.H > 1 && now - this.moved > 110 && !this.touch) { const r = at / this.H; this.to(this.dir > 0 ? Math.ceil(r - .12) : Math.floor(r + .12)); }
    }
    this.was = scrollY; return this.y;
  }
}
