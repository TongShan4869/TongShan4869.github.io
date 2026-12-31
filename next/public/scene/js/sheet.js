// The pieces of an ordinary page: its large word, the sign behind it, the thing cut out of an old photograph. The page itself says where they lie: every element with data-word, data-sign, data-cut or data-door
// only keeps the place, laid out by the style sheet; here the real piece is hung at that place, nearer to the eye or further away than the text, so that it moves a little slower or faster than the page when one scrolls.
import { THREE, U, FOV, INK, heightAt, tex, clamp, smooth, lerp } from './gl.js';
import { cutout, shape, letter, Behind } from './ink.js';
import { setting, word, figure, extent, has } from './letters.js';
import { misty } from './stage.js';
import { Door, DOORS } from './door.js';

export const D = 40;                                // how far the page itself lies from the eye
const quad = new THREE.PlaneGeometry(1, 1, 1, 14), two = new THREE.PlaneGeometry(2, 2);
// the things: near = how much closer than the text; around = the thin lines that belong to it, their middle in the picture (0..1 from its upper left corner), their size in heights of the thing
export const THINGS = {
  typewriter: { near: 3, look: { gain: 1.12, lift: .02 }, around: { kind: 'orbits', at: [.50, .40], h: 2.3, rings: [.33, .46, -.60, .75], from: .3, star: [1, .78, .15], tall: { rings: [.33, .46, -.60] } } },
  microphone: { near: 3, look: { gain: 1.1, lift: .0 }, around: { kind: 'orbits', at: [.54, .80], h: 1.9, rings: [.20, .33, -.47, .70], from: .3, star: [1, .62, .10], tall: { rings: [.20, .31, -.42] } } },
  inkstand: { near: 3, look: { gain: 1.12, lift: .0 }, around: { kind: 'orbits', at: [.505, .76], h: 2.3, rings: [.20, .32, -.45, .62], from: .3, star: [2, 3.86, .15], tall: { star: [2, 5.64, .13] } } },
  microscope: { near: 3, look: { gain: 1.1, lift: .0 }, around: { kind: 'orbits', at: [.23, .67], h: 1.7, rings: [.20, .32, -.45, .58], from: .3, star: [1, 2.6, .10] } },
  photo: { around: { kind: 'orbits', at: [.5, .5], h: 2.9, rings: [.40, -.52, .66, .84], from: .3, to: .52, top: .47, star: [0, 3.39, .15], tall: { to: 3, top: 9, foot: -.37, star: [1, 3.68, .20] }, upright: { to: 3, top: .43, foot: -.37, star: [2, 2.75, .20] } } },
  letterbox: { near: 3, look: { gain: 1.2, lift: .03 }, around: { kind: 'orbits', at: [.48, .42], h: 2.1, rings: [.31, .42, -.51, .60], top: .39, from: .3, star: [1, .62, .12], tall: { top: .33 } } },
};
const MAPS = new Map(), pics = el => [...el.querySelectorAll('[data-cut], [data-around]')].map(e => e.dataset.cut ?? e.dataset.around).filter(n => THINGS[n]?.look);

export class Sheet {
  // everything it needs, before it is hung
  static ready(el) { return Promise.all([...pics(el).map(async n => MAPS.set(n, await tex(n))), document.fonts.load('800 60px Playfair', 'Aa').catch(() => {})]); }
  constructor(el, W, H, { from = 0, world } = {}) {
    Object.assign(this, { el, W, H, from, scene: new THREE.Scene(), g: new THREE.Group(), here: { mist: { value: 0 }, clear: { value: 1 } }, there: { mist: { value: 0 }, clear: { value: 1 } }, list: [], tick: [], doors: [], k: heightAt(D) / H, waits: [] });
    this.cam = new THREE.PerspectiveCamera(FOV, W / H, .1, 400); this.scene.add(this.g); this.behind = new Behind(); const dpr = Math.min(devicePixelRatio || 1, 2), B = this.behind; let order = 0;
    for (const e of el.querySelectorAll('[data-sign]')) this.sign(e, B, dpr);
    for (const e of el.querySelectorAll('[data-cut], [data-around]')) this.thing(e, order++);
    for (const e of el.querySelectorAll('[data-word]')) this.word(e, B, dpr);
    if (world) for (const e of el.querySelectorAll('i[data-world]')) this.door(e, world);
    this.measure(); this.eyes = new ResizeObserver(() => this.measure()); this.eyes.observe(el);      // type that arrives late moves everything below it
  }
  // o = the piece, made so that its middle is 0,0 and its height is 1 CSS pixel for every pixel; near = how far before the text; put = where in the box its middle belongs (from the middle of the box, in pixels)
  hang(o, e, { near = 0, order = 0, put = [0, 0], drift = 0, phase = 0, air = this.here }) {
    o.traverse(q => { if (!q.isGroup) q.renderOrder = 1000 + near * 10 + order + (q.userData.up ?? 0); if (q.material) misty(q.material, air); }); this.g.add(o); const p = { o, e, near, put, f: (D - near) / D, drift, phase, s: o.scale.clone() }; this.list.push(p); return p;
  }
  sign(e, B, dpr) {
    const ch = e.dataset.sign; if (!has('hero', ch)) return; const line = setting('hero', [...ch]), a = extent('hero', ch[0]), z = extent('hero', ch.at(-1)), x1 = line.at.at(-1).x + z[2], lo = Math.min(a[1], z[1]), hi = Math.max(a[3], z[3]), box = e.getBoundingClientRect(), h = Math.min(box.height / (hi - lo), box.width / (x1 - a[0])), near = -13; if (h < 4) return;
    const g = new THREE.Group(), o = word(line, h, letter()); o.position.set(-(a[0] + x1) / 2 * h, -(lo + hi) / 2 * h, 0); g.add(o); this.hang(g, e, { near, drift: .006 }); B.add(0, figure(line, h * dpr * .8, [-.3, -.6, .6, 2]), o, h);
  }
  word(e, B, dpr) {
    const text = e.dataset.word; if (!has('title', text)) { e.style.color = 'inherit'; return; } const css = getComputedStyle(e), px = parseFloat(css.fontSize), cap = px * .571, lh = parseFloat(css.lineHeight) || px, r = e.getBoundingClientRect(), ctx = document.createElement('canvas').getContext('2d'); ctx.font = `800 ${px}px Playfair`; const m = ctx.measureText('H'), up = m.fontBoundingBoxAscent ?? px * 1.082, down = m.fontBoundingBoxDescent ?? px * .251, base = parseFloat(css.paddingTop) + (lh - up - down) / 2 + up;      // where the first line of the text stands in its box
    const words = text.split(' '), mat = letter({ col: INK.coal, on: INK.on, behind: this.el.querySelector('[data-sign]') ? B : null }), line = setting('title', [...text], -12), rows = r.height - parseFloat(css.paddingTop) > lh * 1.7 && words.length > 1 ? words : [text], g = new THREE.Group();
    rows.forEach((t, i) => { const o = word(rows.length > 1 ? setting('title', [...t], -12) : line, cap, mat); o.position.set(-r.width / 2, r.height / 2 - base - i * lh, 0); g.add(o); }); this.hang(g, e, { near: 0, order: 4 });
  }
  // the thing itself, and round it one family of thin circles with a star on one of them
  thing(e, i) {
    const name = e.dataset.cut ?? e.dataset.around, T = THINGS[name]; if (!T) return; const bw = e.offsetWidth, bh = e.offsetHeight, t = MAPS.get(name), w = t?.userData.w ?? bw, h = t?.userData.h ?? bh, k = Math.min(bw / w, bh / h), hh = h * k, ww = w * k, up = 1; if (hh < 4) return;
    if (t) { const m = new THREE.Mesh(quad, cutout(t, { grain: .28, ...T.look })); m.scale.set(ww, hh, 1); this.hang(m, e, { near: T.near, order: 2, drift: .005, phase: i * 2 }); } const A = 'bare' in e.dataset || !T.around ? null : { ...T.around, ...(this.W <= 760 ? T.around.tall : this.H >= this.W ? T.around.upright : null) }; if (!A) return;
    const cx = (A.at[0] - .5) * ww * up, cy = -(A.at[1] - .5) * hh, near = -9, s = new THREE.Mesh(two, shape(A.kind, { rings: A.rings, wide: 1.1, alpha: .62, n: 34, m: .13, dash: .34, hollow: 2.6, spin: .016, glow: .35, from: A.from, to: A.to, top: A.top, foot: A.foot })); s.scale.setScalar(A.h * hh / 2); this.hang(s, e, { near, put: [cx, cy] });
    if (A.star) { const [ring, a, size] = A.star, R = A.rings[ring] * A.h * hh / 2, b = new THREE.Mesh(two, shape('star', { col: INK.coal })); b.scale.set(size * hh / 2, size * hh * .72, 1); this.hang(b, e, { near: near + .2, put: [cx + Math.cos(a) * R, cy + Math.sin(a) * R], drift: .004, phase: 1 }); }
  }
  // a door into a study that stands in the list of projects
  door(e, world) {
    const id = e.dataset.world, r = e.getBoundingClientRect(); if (!DOORS[id]) return; const S = this, H = Math.min(r.height, r.width / (DOORS[id].broad ?? 1.12)), stage = { here: null, doors: this.doors, place: (g, o) => { g.scale.setScalar(H); g.position.set(0, 0, 0); S.hang(g, e, { near: 2, order: 1, air: S.there }); S.measure(); } };
    const P = new Door(stage, { id, ...DOORS[id], x: 0, y: 0, d: D, h: 1 }); P.el = e; P.H = H; world(id).then(w => { P.world = w; }).catch(() => {}); this.waits.push(P.ready); return P;
  }
  // where the boxes lie now. Every piece meets its box when that is in the middle of the window, or as near to it as the page can be scrolled
  measure() {
    const near = this.el.querySelector('.about'), moved = near?.style.transform; if (moved) near.style.transform = '';      // while one walks towards it, that part of the page is not in its place
    const y0 = scrollY, most = Math.max(this.from, document.documentElement.scrollHeight - this.H), k = this.k; for (const p of this.list) {
      const r = p.e.getBoundingClientRect(), x = r.left + r.width / 2 + p.put[0], y = r.top + y0 + r.height / 2 - p.put[1], s0 = clamp(y - this.H / 2, this.from, most); p.x = (x - this.W / 2) * k * p.f; p.y = -(s0 * k) - (y - s0 - this.H / 2) * k * p.f; p.r ??= Math.hypot(...(b => [b.max.x - b.min.x, b.max.y - b.min.y])(new THREE.Box3().setFromObject(p.o))) || r.height;
      p.o.position.set(p.x, p.y, p.near); p.o.scale.copy(p.s).multiplyScalar(k * p.f);
    }
    if (moved) near.style.transform = moved;
  }
  // y = how far the page is scrolled; look = where the pointer is; pass: -1 = not yet here, far away in the mist, 0 = here, 1 = the eye has walked past it; fly = on the way through one of its doors everything else steps back
  update(t, y, look, pass = 0, fly = 0) {
    const { cam, k, here, there } = this, H2 = heightAt(D) / 2; cam.position.set(look.x * .5, -y * k + look.y * .3, D + (pass < 0 ? -pass * 30 : -pass * 26)); cam.rotation.set(0, 0, 0); cam.lookAt(look.x * .12, -y * k + look.y * .08, 0); here.mist.value = there.mist.value = pass < 0 ? 1 - Math.exp(pass * 2.2) : 0; there.clear.value = pass < 0 ? smooth(-.92, -.25, pass) : smooth(.80, .12, pass); here.clear.value = there.clear.value * (1 - fly);
    let any = false; for (const p of this.list) { const off = Math.abs(p.y + y * k) / p.f, on = there.clear.value > .003 && off < H2 + p.r * k * .75 + 1; p.o.visible = on; if (!on) continue; any = true; if (p.drift) { const a = p.drift * p.r * k; p.o.position.set(p.x + Math.sin(t * .23 + p.phase) * a * .6, p.y + Math.sin(t * .31 + p.phase * 1.7) * a, p.near); p.o.rotation.z = Math.sin(t * .19 + p.phase) * p.drift * .9; } }
    for (const f of this.tick) f(t); this.any = any; if (!any) return false; cam.updateMatrixWorld(); this.scene.updateMatrixWorld(); this.behind.look(cam); return true;
  }
  dispose() { this.eyes.disconnect(); this.scene.traverse(o => { o.material?.dispose(); }); for (const P of this.doors) P.rt?.dispose(); for (const f of this.behind.uniforms.uFig.value) if (f.image?.getContext) f.dispose(); }
}
