// The first page: a sheet of paper that one can walk into. Two places to stand at, the name with two doors and further in three more, then the way out to the page about Tong.
// Every number is a place as it looks from where one stands: x and y in window heights from the middle, d = how far away. P(wide, tall) = one for a wide window, one for an upright phone;
// X(a, b) = one for 16 : 9, one for a window twice as wide as high
import { THREE, U, INK, between, heightAt, smooth, clamp, lerp, v } from './gl.js';
import { Stage } from './stage.js';
import { letter, Behind, seal } from './ink.js';
import { setting, word, figure, stack } from './letters.js';
import { loadCell, ribbons, cellInk } from './neuron.js';
import { Door, DOORS } from './door.js';
import { nerve } from './nerve.js';
import { Walk } from './walk.js';

export const PICS = ['cello', 'banjo', 'watch', 'trumpet', 'scope', 'fork', 'tv'];
const IN = 62, OUT = 118;                           // how deep the second place lies, and the end of the way

// early = called as soon as there is something to see, the nerve cell: the rest is still being fetched
export async function home(fit, early) {
  const s = Object.assign(new Stage(fit, { leave: [6, 17, 46] }), { id: 'home' }), T = fit.tall, P = between(fit.k), broad = clamp((fit.w - 16 / 9) / .227), X = (a, b) => lerp(a, b, broad), more = fit.top - .5, dpr = Math.min(devicePixelRatio || 1, 2), B = s.behind = new Behind(), q = (x, y) => ({ x: (x - 756) / 754, y: (377 - y) / 754 });

  const near = [], far = []; s.walk = new Walk(s, [{ at: 0, c: 0, x: 0, y: 0, slow: 0, doors: near }, { at: 1, c: IN, x: 0, y: 0, slow: .2, doors: far }, { at: 2, c: OUT, x: 0, y: 0, slow: 0, doors: [] }]);
  // the nerve cell
  const low = smooth(620, 430, fit.px), k = P(1 - .15 * low, .56), cx = P(0, .115), cy = P(-.012 * low, -.035); // in a low window the cell stays under the menu
  { const g = ribbons(await loadCell('cell.json'), { put: (x, y, d) => { const H = heightAt(d); return [(x * k + cx) * H, (y * k + cy) * H, -d]; }, thick: d => heightAt(d) * P(1, .72) }); s.cell = [-1, 1].map(side => { const m = new THREE.Mesh(g, cellInk({ behind: B, side })); m.frustumCulled = false; m.renderOrder = side < 0 ? 530 : 560; return s.hang(m, 46); }); }
  early?.(s);
  // ---- the first place. R & D in the colour of the page, set so close that the three hold on to each other; on a phone they run down the sheet
  { const line = setting('hero', ['R', ['&', -150], ['D', -175]]), h = T ? Math.min(.372, fit.w * .80, (.90 + more) / line.w) : P(.565, .30), d = 46, H = heightAt(d), o = word(line, h * H, letter());
    s.place(o, T ? { x: -h / 2 + .004, y: line.w * h / 2 + more / 2 - .015, r: -Math.PI / 2, d, come: { y: -1.05, t: .45, d: 1.5 } } : { x: -line.w * h / 2, y: P(-.300 + more * .5, -.20), d, come: { y: -1.05, t: .45, d: 1.5 } }); B.add(0, figure(line, h * fit.px * dpr * 1.2), o, h * H); }
  // the name in black across it, in two rows on a phone
  { const rows = T ? ['Tong', 'Shan'] : ['Tong Shan'], line = rows.map(r => setting('title', [...r], P(2, 0))), w = Math.max(...line.map(l => l.w)), h = T ? Math.min(.112, (fit.w - .045) / w) : P(X(.2085, .2225), .13), d = 45.5, H = heightAt(d);
    line.forEach((l, i) => { const o = word(l, h * H, letter({ col: INK.coal, on: INK.on, behind: B })); s.place(o, { x: T ? -fit.w / 2 + .022 + i * (fit.w - .044 - l.w * h) : -l.w * h / 2, y: T ? .245 + more * .8 - i * h * 1.30 : P(.165 + more * .55, .22), d, come: { y: .62, t: .25 + i * .12, d: 1.4 } }); if (!i && !T) B.add(1, figure(l, h * fit.px * dpr * 1.4), o, h * H); }); }
  const door = (id, p) => new Door(s, { id, ...DOORS[id], ...p }).ready;
  await Promise.all([ door('chimera', T ? { x: -.115, y: -.110, d: 33, h: .40, r: .05, come: { x: -1.2, r: .5, t: 1.05, d: 1.3 } } : { x: P(X(-.690, -.765), -.42), y: P(-.170, -.20), d: 33, h: P(.600, .42), r: .05, come: { x: -.9, r: .4, t: 1.05, d: 1.3 } }), door('temporal', T ? { x: .085, y: -.255 - more * .5, d: 34, h: .30, r: -.16, tag: [-.885, -.446 + .075 * smooth(810, 670, fit.px) + .05 * smooth(670, 540, fit.px)], come: { x: 1.2, r: -1.4, t: 1.15, d: 1.4 } } : { x: Math.min(P(X(.655, .715), .40), fit.w / 2 - .185), y: P(-.175, -.22), d: 34, h: P(.590, .42), r: -.16, come: { x: .9, r: -1.4, t: 1.15, d: 1.4 } }) ]);
  near.push(...s.doors);
  // one family of thin circles round the body of the cell; stars and beads sit on them
  { const O = q(598, 486), edge = Math.max(fit.w / 2, .82); s.shape('orbits', { x: O.x * k + cx, y: O.y * k + cy, d: 60, h: 2.6 * P(1, .62), top: (.425 + more - O.y * k - cy) / (1.3 * P(1, .62)), wide: 1.1, alpha: .62, rings: [.235, .40, -.585, .80], n: 34, m: .13, dash: .34, hollow: 2.6, spin: .016, glow: .35, from: .2, come: { a: 0, s: .72, t: .75, d: 1.9, f: .5 } });
    for (const [p, h, d, r] of T ? [[{ x: fit.w / 2 - .046, y: .035 }, .07, 36, -.1]] : [[{ x: Math.max(X(-.832, -.894), .045 - (fit.w > 1.6 ? edge : 1)), y: .224 + more * .5 }, .075, 37, .12], [{ x: Math.min(X(.808, .8966), edge - .058), y: .062 + more * .5 }, .098, 36, -.10], [q(486, 700), .046, 30, .2]]) s.shape('star', { ...p, d, h: h * 1.5, w: h, r, col: INK.coal, drift: .004, phase: p.x * 9, come: { s: 0, r: 1.6, t: 1.35 + d * .012, d: 1.0, hop: true } }); }
  // five nerve fibres into the depth
  s.nerve = nerve(s, { from: 7, step: 16, thick: .036, knots: [[P(-.72, .42), -2.35 - fit.foot * 4.6, 0, P(.40, .20)], [P(-2.10, .95), -4.7, 0, P(.70, .34)], [P(-1.5, 1.1), -6.0, .05, P(1.0, .5)], [-1.0, -7.2, .15, P(1.2, .7)], [-5.2, -8.2, .2, P(1.2, .8)], [-7.6, -8.2, .25, 1.1], [-6.6, -7.6, .2, 1.1], [-2, -7.4, 0, 1.2], [0, -8.0, 0, 1.4]] });
  if (T) s.nerve.all[0].renderOrder = 640; // on a phone they pass behind the two doors
  // what Tong says about it all, on a wide sheet across the foot of D
  { const line = setting('slant', [...'Science is art.'], 6), h = P(X(.0445, .0490), .0215), d = 24, o = word(line, h * heightAt(d), letter({ col: INK.coal, on: INK.on, behind: B })); s.place(o, { ...(T ? { x: -fit.w / 2 + .022, y: -.462 - more * .1 } : { x: X(-.034, -.0186), y: -.305 }), d, up: 60, come: { a: 0, x: -.03, t: 1.75, d: .9 } }); }
  // the name once more, in Chinese, as a seal
  { const h = P(.118, .068), tall = 1.72, H = heightAt(40), o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), seal(stack('song', ['单', '彤']), tall)); o.scale.set(h / tall * H / 2, h * H / 2, 1); s.place(o, { ...(T ? { x: fit.w / 2 - .046, y: .318 + more * .8 } : { x: Math.min(X(.818, .886), fit.w / 2 - .046), y: .330 + more * .55 }), d: 40, r: -.02, come: { a: 0, s: 1.7, r: .1, t: 2.05, d: .5, f: .5 } }); }

  // ---- the second place, further in: each of its three doors sends its own thin lines out into the paper
  s.room(IN, { seen: [58, 38], leave: [5, 15, 40] });
  const at = { abr: T ? { x: -.045, y: .235 + more * .5, d: 34, h: .262, tag: [(.067 - fit.w / 2) / .262, -.42] } : { x: P(X(-.545, -.640), -.36), y: P(.020 + more * .4, .10), d: 34, h: P(X(.505, .545), .36), r: .03 }, consonance: T ? { x: .055, y: -.030, d: 45, h: .30 } : { x: P(.030, .02), y: P(.120 + more * .4, .10), d: 45, h: P(.700, .42) }, speech: T ? { x: -.022, y: -.315 - more * .4, d: 36, h: .235 } : { x: P(X(.560, .655), .36), y: P(-.070 + more * .4, -.16), d: 36, h: P(X(.470, .505), .34), r: -.035 } };
  await Promise.all(Object.entries(at).map(([id, p]) => door(id, p)));
  far.push(...s.doors.slice(near.length)); const c = at.consonance;
  s.shape('ripple', { x: c.x, y: c.y, d: 56, h: c.h * 3.9, top: (.425 + more - c.y) / (c.h * 1.95), n: 8, from: .17, spin: .16, alpha: .8, wide: 1.1 });
  s.shape('star', { ...(T ? { x: .160, y: .115 } : { x: P(X(.355, .415), .20), y: P(.205 + more * .4, .30) }), d: 52, h: P(.44, .13), w: P(.30, .087), r: .08, col: INK.coal, drift: .004, phase: 3 });

  return s;
}
