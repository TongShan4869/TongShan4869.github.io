// A door: a cut-out thing with a hole in it, and in the hole the world of one study. All sizes in heights of the door: eye = the hole, where its middle is, how large, which shape; tag = where the paper tag with its name begins;
// reach = how far from its middle the pointer finds it: to either side, up and down (and where that middle is). zoom = how much of the study fits into the hole
import { THREE, U, INK, heightAt, tex, v, clamp, lerp, smooth, tanHalf } from './gl.js';
import { mat, cutout, shape, VS } from './ink.js';
import { World } from './world.js';

const quad = new THREE.PlaneGeometry(1, 1), disc = new THREE.PlaneGeometry(2, 2), TAU = Math.PI * 2;
const HOLE = { round: 'length(q)-.5', box: 'box(abs(q)-vec2(uAsp,1.)*.5+uRound)', slit: 'abs(q.x)-uAsp*.5' };
export function opening({ shape: kind, w, h, round = .1 }) {
  return mat(VS.replace('vP=position.xy;', 'vP=position.xy*vec2(uAsp,1.);').replace('vNear=smoothstep(.6,4.,-m.z);', 'vNear=1.;').replace('void main', 'uniform float uAsp; void main'), /* glsl */`varying vec2 vP; varying float vNear; uniform sampler2D uWorld; uniform vec2 uFrame; uniform float uScale,uOpen,uAsp,uRound,uAlpha; float box(vec2 k){ return length(max(k,0.))+min(max(k.x,k.y),0.)-uRound; }
  void main(){ vec2 q=vP; float d=${HOLE[kind]},e=fwidth(d),a=smoothstep(e*.8,-e*.8,d)*uAlpha*vNear; if(a<.003) discard; vec2 s=q*uScale/uFrame+.5; vec3 k=texture2D(uWorld,s).rgb; k=mix(k,uPaper,.10*(1.-uOpen)); float rim=smoothstep(-.05,0.,d); k*=1.-.35*rim*(1.-uOpen*.5); gl_FragColor=vec4(k*a,a); }`,
  { uWorld: v(null), uFrame: v(new THREE.Vector2(1, 1)), uScale: v(1), uOpen: v(0), uAsp: v(w / h), uRound: v(round), uAlpha: v(1), uSway: v(0), uPhase: v(0) });
}
export class Door {
  constructor(stage, { id, x, y, d, h, r = 0, eye, zoom = 1, tag = [0, 0], reach = [.5, .5], build, come }) {
    Object.assign(this, { stage, id, d, h, eye, zoom, tag, reach, open: 0, want: 0, room: stage.here, group: new THREE.Group(), parts: {}, tick: [], hits: [] });
    const H = heightAt(d) * h; this.group.scale.setScalar(H); const m = this.hole = new THREE.Mesh(quad, opening(eye)); m.position.set(eye.x ?? 0, eye.y ?? 0, 0); m.scale.set(eye.w, eye.h, 1); m.userData.up = -.4; this.group.add(m); this.ready = Promise.resolve(build?.(this)).then(() => { stage.place(this.group, { x, y, d, r, come }); }); stage.doors.push(this); this.wide = eye.w; this.last = 0;
  }
  add(o, { x = 0, y = 0, w, h, r = 0, up = 0 }) { o.position.set(x, y, 0); o.scale.set(w, h ?? w, 1); o.rotation.z = r; o.userData.up = up; this.group.add(o); return o; }
  async cut(name, { h, flip, ...p }, o) { const t = await tex(name), m = new THREE.Mesh(quad, cutout(t, o)); return this.add(m, { ...p, h, w: h * t.userData.w / t.userData.h * (flip ? -1 : 1) }); }
  // its picture is painted small, and less often as long as nobody looks at it
  look(renderer, dt, t, { force = false, go = 0 } = {}) {
    this.open += (this.want - this.open) * (1 - Math.exp(-dt * 3.2)); if (Math.abs(this.want - this.open) < .002) this.open = this.want; for (const f of this.tick) f(t, this.open, dt, go); this.hole.material.uniforms.uOpen.value = this.open; const w = this.world; if (!w) return;
    w.open = this.open; w.live = 0; w.step(dt); const every = this.open > .02 ? 1 / 40 : 1 / 12; if (!force && t - this.last < every) return; this.last = t; this.paint(renderer);
  }
  paint(renderer) { const w = Math.max(1, this.eye.w / this.eye.h), h = this.size ?? 384; this.rt ??= new THREE.WebGLRenderTarget(Math.round(h * w), h, { samples: 4, depthBuffer: false }); this.world.draw(renderer, this.rt, this.rt.width, h, w, 1); this.show(this.rt, w, 1, this.zoom); }
  // what the hole shows: a picture of w x y of the frame of its world, and how many of these are as high as the hole
  show(rt, w, y, scale) { const u = this.hole.material.uniforms; u.uWorld.value = rt.texture; u.uFrame.value.set(w, y); u.uScale.value = scale; }
}
// ---- the five
export const DOORS = {
  // a pocket watch. Its two hands are speaking trumpets and show what time it is where the page is read; round its middle runs a story
  temporal: { tag: [-.587, -.48], reach: [.36, .36, 0, -.146], eye: { x: .002, y: -.146, w: .432, h: .432, shape: 'round' }, zoom: 1, async build(D) {
    await D.cut('watch', { h: 1, up: .1 }, { gain: 1.06, lift: -.02, gamma: 1.12, grain: .24 }); const t = await tex('trumpet'), rim = t.userData.w / t.userData.h, hand = (long, up) => { const arm = new THREE.Group(), m = new THREE.Mesh(quad, cutout(t, { gain: 1.25, lift: -.02, gamma: .92, grain: .22 })); m.scale.set(long * rim, long, 1); m.position.y = long * .5 - .012; m.rotation.z = Math.PI; m.userData.up = up; arm.position.set(.002, -.146, 0); arm.add(m); D.group.add(arm); return arm; };
    const h = hand(.200, .2), m = hand(.268, .3), cap = [[INK.coal, .017, .4], ['#d9d9dd', .0055, .5]].map(([col, w, up]) => D.add(new THREE.Mesh(disc, shape('disc', { col })), { x: .002, y: -.146, w, up }));
    D.tick.push((t, open, dt, go = 0) => { const d = new Date(), q = d.getMinutes() + d.getSeconds() / 60 + d.getMilliseconds() / 6e4, apart = smooth(.10, .55, go); m.rotation.z = -q / 60 * TAU - apart * 1.2; h.rotation.z = -(d.getHours() % 12 + q / 60) / 12 * TAU + apart * 1.2; for (const o of [m, h]) { o.scale.setScalar(1 + apart * 2.4); o.children[0].material.uniforms.uAlpha.value = 1 - smooth(.25, .5, go); } for (const o of cap) o.visible = go < .2; }); } },
  // two instruments grown together along their strings: the left half of a cello, the right half of a banjo
  chimera: { tag: [.10, .02], reach: [.26, .52], eye: { w: .34, h: 1.06, shape: 'slit' }, zoom: .92, async build(D) {
    const half = async (name, middle, side) => { const t = await tex(name), h = 1, w = h * t.userData.w / t.userData.h, m = new THREE.Mesh(quad, cutout(t, { cut: side < 0 ? [-1, middle] : [middle, 2], gain: name === 'cello' ? 1.42 : 1.16, lift: name === 'cello' ? .02 : -.02, gamma: name === 'cello' ? .74 : 1.05, grain: .26 })); m.scale.set(w, h, 1); m.userData.up = .2; m.userData.x = w * (.5 - middle); D.group.add(m); return m; };
    const L = await half('cello', .4976, -1), R = await half('banjo', .5093, 1); D.tick.push((t, open) => { const slit = lerp(.040, .34, open * open * (3 - 2 * open)), b = Math.sin(t * .7) * .004; L.position.set(L.userData.x - slit / 2, b + open * .012, 0); R.position.set(R.userData.x + slit / 2, -b - open * .012, 0); D.hole.scale.x = slit; D.hole.material.uniforms.uAsp.value = slit / 1.06; }); } },
  // an oscilloscope; its glass is the hole
  abr: { tag: [-.36, -.42], eye: { x: -.1817, y: .0516, w: .452, h: .452, shape: 'round' }, zoom: 1, build: D => D.cut('scope', { h: 1, up: .1 }, { gain: 1.2, lift: -.03, grain: .28 }) },
  // a tuning fork on its box, and behind its prongs a round hole in the paper. Whoever walks in passes the fork: it goes aside
  consonance: { tag: [-.36, -.60], reach: [.32, .60, 0, -.14], eye: { w: .60, h: .60, shape: 'round' }, zoom: 1, async build(D) { const m = await D.cut('fork', { h: 1, x: .0115, y: -.185, up: .2 }, { gain: 1.12, lift: -.02, grain: .28 }); D.tick.push((t, open, dt, go) => { m.position.y = -.185 - 1.1 * smooth(.10, .62, go); m.material.uniforms.uAlpha.value = 1 - smooth(.30, .60, go); }); } },
  // a television set
  speech: { tag: [-.42, -.40], reach: [.54, .42, 0, -.08], eye: { x: -.0953, y: -.1029, w: .690, h: .516, round: .10, shape: 'box' }, zoom: 1.02, build: D => D.cut('tv', { h: 1, up: .1 }, { gain: 1.32, lift: -.06, grain: .28 }) },
};
