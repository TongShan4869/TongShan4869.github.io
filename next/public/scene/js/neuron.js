// The nerve cell, drawn in black ink. Its branches are grown once (scripts/scene/cell) and kept as points: where they lie seen from the first place, how far away, how thick, how far from the body.
// Here each becomes a ribbon that always turns its broad side to the eye. Signals run along them towards the body.
import { THREE, U, heightAt, v, c, bring, INK } from './gl.js';
import { mat, BEHIND } from './ink.js';

export async function loadCell(name) {
  const b = new Int16Array(Uint8Array.from(atob(await (await bring(name)).json()), q => q.charCodeAt(0)).buffer), n = b[0], T = []; let at = 1 + 2 * n;
  for (let i = 0; i < n; i++) { const k = b[1 + 2 * i], stem = b[2 + 2 * i], p = new Float32Array(k * 5); for (let j = 0; j < k; j++, at += 5) { p[j * 5] = b[at] / 12000; p[j * 5 + 1] = b[at + 1] / 12000; p[j * 5 + 2] = b[at + 2] / 500; p[j * 5 + 3] = b[at + 3] / 400000; p[j * 5 + 4] = b[at + 4] / 12000; } T.push({ p, k, stem }); }
  return T;
}
// ribbons out of branches; put(x, y, d) -> a place in the world
export function ribbons(T, { put = (x, y, d) => { const H = heightAt(d); return [x * H, y * H, -d]; }, thick = d => heightAt(d) } = {}) {
  const N = T.reduce((a, t) => a + t.k, 0), pos = new Float32Array(N * 6), dir = new Float32Array(N * 6), more = new Float32Array(N * 8), idx = new Uint32Array(6 * T.reduce((a, t) => a + t.k - 1, 0)); let n = 0, m = 0;
  for (const { p, k, stem } of T) {
    const W = []; for (let j = 0; j < k; j++) W.push(put(p[j * 5], p[j * 5 + 1], p[j * 5 + 2]));
    for (let j = 0; j < k; j++, n++) {
      const a = W[Math.max(j - 1, 0)], b = W[Math.min(j + 1, k - 1)], r = p[j * 5 + 3] * thick(p[j * 5 + 2]);
      for (const s of [0, 1]) { const q = n * 2 + s; pos.set(W[j], q * 3); dir.set([b[0] - a[0], b[1] - a[1], b[2] - a[2]], q * 3); more.set([r, s * 2 - 1, p[j * 5 + 4], stem], q * 4); }
      if (j) { const o = n * 2; idx.set([o - 2, o - 1, o, o - 1, o + 1, o], m); m += 6; }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('dir', new THREE.BufferAttribute(dir, 3)); g.setAttribute('more', new THREE.BufferAttribute(more, 4)); g.setIndex(new THREE.BufferAttribute(idx, 1)); return g;
}
export const LINE = /* glsl */`attribute vec3 dir; attribute vec4 more; uniform float uTime,uPx,uSway,uThin; uniform vec2 uRes; varying vec4 vMore; varying vec2 vSide; varying vec3 vEye; varying float vNear,vD;
void main(){ vec3 p=position; float far=more.z; vD=-p.z; float H=-p.z*.65; p.xy+=uSway*H*min(far*far*1.4,.9)*vec2(sin(uTime*.41+p.y/H*4.+p.x/H*2.),.7*sin(uTime*.33+p.x/H*3.6+1.7));
  vec4 m=modelViewMatrix*vec4(p,1.); vec3 t=normalize((modelViewMatrix*vec4(dir,0.)).xyz),n=cross(t,m.xyz); n=normalize(n+vec3(1e-6,0.,0.)); float px=max(-m.z,.01)*2./(projectionMatrix[1][1]*uRes.y),r=max(more.x,uThin*uPx*px),w=r+px; m.xyz+=n*more.y*w;
  vSide=vec2(more.y*w,r)/px; vMore=more; vEye=m.xyz; vNear=smoothstep(1.2,9.,-m.z); gl_Position=projectionMatrix*m; }`;
// side = -1: only what lies behind the big letters, 1: only what lies in front of them
export function cellInk({ behind, side = 0, plane = 46, sway = .010, col = INK.coal, on = INK.on, signal = 1, thin = .42 } = {}) {
  return mat(LINE, (behind ? BEHIND : '') + /* glsl */`varying vec4 vMore; varying vec2 vSide; varying vec3 vEye; varying float vNear,vD; uniform vec3 uCol,uOn; uniform float uAlpha,uGrow,uSide,uPlane,uSignal;
  void main(){ if(uSide*(uPlane-vD)<0.) discard; float a=clamp(vSide.y-abs(vSide.x)+.5,0.,1.); a*=uAlpha*vNear*smoothstep(uGrow,uGrow-.05,vMore.z); if(a<.004) discard;
    float s=${behind ? 'max(behind(0,vEye),behind(1,vEye))' : '0.'}; vec3 k=mix(uCol,uOn,s);
    // signals: they run from the tips to the body, every stem in its own time
    float f=vMore.w,u=vMore.z*.9+uTime*(.16+.05*h21(vec2(f,2.)))+h21(vec2(f,9.)),q=fract(u),on=step(.42,h21(vec2(f,floor(u)))),g=on*smoothstep(.10,.0,abs(q-.5))*uSignal; k=mix(k,mix(uInk,uCol,s),g);
    gl_FragColor=vec4(k*a,a); }`,
  { uCol: c(col), uOn: c(on), uAlpha: v(1), uGrow: v(9), uSide: v(side), uPlane: v(plane), uSignal: v(signal), uSway: v(sway), uThin: v(thin), ...(behind?.uniforms ?? {}) });
}
