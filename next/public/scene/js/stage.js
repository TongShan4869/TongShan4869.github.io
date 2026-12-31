// A stage is a collage in depth: every piece is placed the way it should look from the first place (x, y and its height in screen heights, 0,0 = the middle of the window) and then pushed back to its own distance d.
import { THREE, U, heightAt, tex, clamp, lerp, smooth, INK } from './gl.js';
import { cutout, shape } from './ink.js';
const quad = new THREE.PlaneGeometry(1, 1, 1, 14), two = new THREE.PlaneGeometry(2, 2);
// air between the eye and a piece: the last thing its shader does is to mix it with the paper
export function misty(m, { mist, clear }) { if (m.uniforms.uMist) return; Object.assign(m.uniforms, { uMist: mist, uClear: clear, uAir: U.paper }); m.fragmentShader = m.fragmentShader.replace('void main', 'uniform float uMist,uClear;uniform vec3 uAir;void main').replace(/\}\s*$/, ' gl_FragColor=vec4(mix(gl_FragColor.rgb,uAir*gl_FragColor.a,uMist),gl_FragColor.a)*uClear; }'); }

export class Stage {
  constructor(fit, first) { this.fit = fit; this.scene = new THREE.Scene(); this.doors = []; this.tick = []; this.pieces = []; this.rooms = []; this.part = null; this.start = -99; this.room(0, first); }
  // One room behind the other: whatever is placed from now on is laid out for an eye that has walked c into the picture and stands at x, y there. leave = [gone, all there, its depth]: it goes back into the paper before one stands too close to it
  room(c, o = {}) { const g = new THREE.Group(), R = this.here = { c, x: 0, y: 0, g, pieces: [], mist: { value: 0 }, clear: { value: 1 }, ...o }; g.position.set(R.x, R.y, -c); this.scene.add(g); this.rooms.push(R); return R; }
  // come = how a piece gets to its place when the page is laid down: from x, y (screen heights away), turned by r, s times as large, a = as dark; t = when, d = how long it takes, hop = it goes a little too far first
  place(o, { x = 0, y = 0, d = 30, r = 0, up = 0, come }) {
    const H = heightAt(d), R = this.here; o.position.set(x * H, y * H, -d); o.rotation.z = r; o.traverse(q => { if (!q.isGroup) q.renderOrder = 1000 - (R.c + d) * 10 + up + (q.userData.up ?? 0); if (q.material) misty(q.material, R); });
    R.g.add(o); Object.assign(o.userData, { home: o.position.clone(), d, c: R.c, come }); this.pieces.push(o); R.pieces.push(o); return o;
  }
  // something that knows its own places in the world, like the nerve cell
  hang(o, d) { misty(o.material, this.here); this.here.g.add(o); Object.assign(o.userData, { home: o.position.clone(), d, c: this.here.c, stay: true }); this.pieces.push(o); this.here.pieces.push(o); return o; }
  async cut(name, p) {                               // a grey cut-out photograph
    const t = await tex(name), m = new THREE.Mesh(quad, cutout(t, p)), H = heightAt(p.d) * p.h; m.scale.set(H * t.userData.w / t.userData.h * (p.flip ? -1 : 1), H, 1); m.name = name; this.place(m, p); if (p.drift) this.float(m, p.drift, p.phase ?? 0); return m;
  }
  shape(kind, p) {                                   // star, disc, ring, ripple, orbits, frames, rays …
    const m = new THREE.Mesh(two, shape(kind, p)), H = heightAt(p.d); m.scale.set((p.w ?? p.h) * H / 2, p.h * H / 2, 1); this.place(m, p); if (p.turn) { const r0 = p.r ?? 0; this.tick.push(t => { m.rotation.z = r0 + t * p.turn; }); } if (p.drift) this.float(m, p.drift, p.phase ?? 0); return m;
  }
  float(o, k, ph) { const x = o.position.x, y = o.position.y, r = o.rotation.z, H = heightAt(-o.position.z); this.tick.push(t => { o.position.x = x + Math.sin(t * .23 + ph) * k * H * .6; o.position.y = y + Math.sin(t * .31 + ph * 1.7) * k * H; o.rotation.z = r + Math.sin(t * .19 + ph) * k * .9; }); }
  lay(q) {                                           // q = seconds since the first piece set off
    let busy = false; const wide = .12 + this.fit.w / 2; for (const o of this.pieces) {
      const u = o.userData, c = u.come; if (!c) continue; const x = clamp((q - c.t) / c.d), e = 1 - (1 - x) ** 4, far = 1 - e, k = c.hop ? e + 2.2 * x * (1 - x) ** 2 : e, H = heightAt(u.d); if (x < 1) busy = true;
      o.position.x += (c.x ?? 0) * wide * H * far; o.position.y += (c.y ?? 0) * H * far; o.rotation.z += (c.r ?? 0) * far; if (c.s != null) o.scale.copy(u.size).multiplyScalar(Math.max(1e-4, lerp(c.s, 1, k)));
      if (c.a != null) { u.dark ??= ((l = []) => { o.traverse(m => { const a = m.material?.uniforms.uAlpha; if (a) l.push([a, a.value]); }); return l; })(); for (const [a, full] of u.dark) a.value = full * lerp(c.a, 1, smooth(0, c.f ?? .8, x)); }
    }
    if (!busy) this.start = -99;
  }
  update(t) {
    const laying = this.start > -50; for (const o of this.pieces) { const u = o.userData; o.position.copy(u.home); if (laying && u.come) { u.size ??= o.scale.clone(); u.turn ??= o.rotation.z; o.rotation.z = u.turn; } }
    for (const f of this.tick) f(t); if (laying) this.lay(t - this.start);
    if (this.part) {                                 // on the way to a door the pieces in front of it slide apart like sheets of paper
      const { k, door, d, eye } = this.part, far = d - eye.c, R = door.parent.position, X = R.x + door.position.x - eye.x, Y = R.y + door.position.y - eye.y; if (k > 0) for (const o of this.pieces) { const at = o.userData.c + o.userData.d - eye.c; if (o === door || at >= far - .2 || at < 1 || o.userData.stay) continue; const Q = o.parent.position, x = Q.x + o.position.x - eye.x - X * at / far, y = Q.y + o.position.y - eye.y - Y * at / far, r = Math.hypot(x, y) || 1, H = heightAt(at); o.position.x += (Math.abs(x) < .04 * H ? Math.sign(x || -1) : x / r) * k * H * .80; o.position.y += y / r * k * H * .30; }
    }
  }
}
export { INK };
