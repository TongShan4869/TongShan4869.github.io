// Temporal integration: a story on one long tape, wound into the depth like the pages of a clock. Every sentence lies on its own ground, so that one sees how far it holds together.
// order 0 = as told, one unbroken line; 1 = the sentences cut apart and pasted in another order; 2 = every word
import { THREE, v, clamp } from '../gl.js';
import { World } from '../world.js';
import { loadLetters, setting, outline } from '../letters.js';

// Lewis Carroll, Alice's Adventures in Wonderland, 1865 (somewhat shortened): a story for children, with a watch in it
export const STORY = `Alice was beginning to get very tired of sitting by her sister on the bank,|and of having nothing to do:|once or twice she had peeped into the book her sister was reading,|but it had no pictures or conversations in it,|“and what is the use of a book,” thought Alice “without pictures or conversation?”|So she was considering in her own mind (as well as she could,|for the hot day made her feel very sleepy and stupid),|whether the pleasure of making a daisy-chain would be worth the trouble|of getting up and picking the daisies,|when suddenly a White Rabbit with pink eyes ran close by her.|There was nothing so very remarkable in that;|nor did Alice think it so very much out of the way|to hear the Rabbit say to itself,|“Oh dear! Oh dear! I shall be late!”|but when the Rabbit actually took a watch out of its waistcoat-pocket,|and looked at it, and then hurried on,|Alice started to her feet,|for it flashed across her mind that she had never before seen a rabbit|with either a waistcoat-pocket, or a watch to take out of it,|and burning with curiosity, she ran across the field after it,|and fortunately was just in time to see it pop down a large rabbit-hole under the hedge.`;

const G = Math.log(1.38);                           // how much larger every turn is than the one inside it. A step along the tape as long as the tape is wide turns by just as much
const CAP = .47, LOW = .285, GAP = .30, AHEAD = 1.5; // the letters on the tape, in its widths: height of a capital, their base line, half a space between two words
const seed = n => { let a = n * 2654435761 >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
function mixed(n, rnd, far) { let a, k = 0; do { a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } } while (a.some((x, i) => i && x === a[i - 1] + 1) && ++k < far); return a; }

export default async function () {
  await loadLetters(); const w = new World('temporal'), rnd = seed(7), list = STORY.split('|').flatMap((s, i) => s.split(' ').map(text => ({ text, i })));
  // the words, one after the other: first their ground, then their letters, so that a word covers the one it is pasted over
  const at = [], idx = []; list.forEach((q, id) => {
    const line = setting('story', [...q.text]), half = q.half = line.w * CAP / 2 + GAP, n = Math.ceil(half * 10), b = at.length / 3; for (let i = 0; i <= n; i++) { const x = (i / n * 2 - 1) * (half + .006); at.push(x, 0, id, x, 1, id); if (i) { const o = b + i * 2; idx.push(o - 2, o, o - 1, o - 1, o, o + 1); } }
    outline(line, 4, (P, I) => { const o = at.length / 3; for (let i = 0; i < P.length; i += 3) at.push((P[i] - line.w / 2) * CAP, P[i + 1] * CAP + LOW, id + .5); for (const i of I) idx.push(o + i); });
  });
  // where every word lies on the tape, in the three orders
  const N = list.length, data = new Float32Array(N * 8), pieces = [...Array(list.at(-1).i + 1).keys()], chance = list.map(() => rnd()), askew = pieces.map(() => rnd()), order = [list.map((_, i) => i), mixed(pieces.length, rnd, 400).flatMap(p => list.flatMap((q, i) => q.i === p ? [i] : [])), mixed(N, rnd, 400)]; let long = 0;
  w.words = list; w.order = order; w.place = order.map(o => { const p = new Float32Array(N); let s = 0; for (const i of o) { s += list[i].half; p[i] = s; s += list[i].half; } long = s; return p; });
  list.forEach((q, i) => { data.set([w.place[0][i], w.place[1][i], w.place[2][i], q.i % 3, askew[q.i], chance[i], rnd(), 0], i * 8); });
  const map = new THREE.DataTexture(data, 2, N, THREE.RGBAFormat, THREE.FloatType); map.needsUpdate = true;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(at), 3)); g.setIndex(idx);
  const u = { uWords: v(map), uLong: v(long), uFlow: v(0), uTurn: v(0), uWas: v(new THREE.Vector3(1, 0, 0)), uNow: v(new THREE.Vector3(1, 0, 0)), uMix: v(1), uSaid: v(-1), uLit: v(0), uSide: v(0) };
  const tape = new THREE.Mesh(g, w.ink(/* glsl */`uniform highp sampler2D uWords; uniform float uLong,uFlow,uTurn,uMix,uSaid,uLit,uSide; uniform vec3 uWas,uNow; varying vec4 vT; varying float vDeep; const float G=${G.toFixed(5)},DOWN=G*G/6.2831853;
    void main(){ float id=floor(position.z+.25),e=uLive*uLive*(3.-2.*uLive); vec4 a=texelFetch(uWords,ivec2(0,int(id)),0),b=texelFetch(uWords,ivec2(1,int(id)),0); float lit=step(abs(id-uSaid),.5)*uLit; vec2 q=position.xy; q=(q-vec2(0.,.5))*(1.+.14*lit)+vec2(0.,.5);
      // on the way from its place in one order to its place in the other: round the middle by the shorter side, and in or out
      float k=clamp(uMix*1.7-b.y*.7,0.,1.); k=k*k*(3.-2.*k); vec2 s=mod(vec2(dot(a.xyz,uWas),dot(a.xyz,uNow))+uFlow,uLong)-${AHEAD.toFixed(1)}; float turn=(s.y-s.x)*G; turn-=6.2831853*floor(turn/6.2831853+.5); float th=s.x*G+turn*k+uTurn,la=-mix(s.x,s.y,k)*DOWN;
      // what was cut is not pasted straight again
      vec2 cut=vec2(b.x,b.z)-.5; float off=mix(dot(cut,uWas.yz),dot(cut,uNow.yz),k); la+=off*G*.30; float slope=-G/6.2831853+off*.10;
      th+=q.x*G; la+=(q.y-1.)*G+q.x*slope*G; float R=.5*mix(1.,length(uLay+vec2(2.*uSide,0.)),e)*exp(G),r=R*exp(la); vec2 P=r*vec2(sin(th),cos(th)),lean=(uLook*.10+vec2(sin(uTime*.23),cos(uTime*.19))*.025)*e; P+=lean*(1.-min(r/R,1.)); P.x+=uSide*e;
      float wide=r*G/uPix; vT=vec4(q.y,a.w,fract(position.z)>.25?smoothstep(5.,11.,wide):0.,lit); vDeep=max(0.,log(R*exp(-G)/r)); gl_Position=vec4((P+vec2(0.,uUp))/(uFrame*.5),0.,1.); }`,
    /* glsl */`varying vec4 vT; varying float vDeep; void main(){ float n=floor(vT.y+.5),ground=n<.5?.97:n<1.5?.53:.05,ink=n>1.5?.97:.03; ground=mix(ground,n<.5?.04:1.,vT.w); ink=mix(ink,n<.5?1.:.02,vT.w); float L=mix(ground,ink,vT.z);
      // the next turn of the tape throws its shade on this one, and the depth is dark
      L*=mix(mix(.50,1.,smoothstep(1.02,.74,vT.x))*mix(1.,exp(-vDeep*.30),.92)*mix(.93,1.,uOpen),1.,vT.w); gl_FragColor=vec4(print(L,gl_FragCoord.xy*uPix),1.); }`, u));
  tape.frustumCulled = false; w.paint('void main(){ gl_FragColor=vec4(print(.03,p),1.); }'); tape.renderOrder = 1; w.scene.add(tape);

  // it runs towards the eye and hardly turns. While somebody reads aloud it runs as fast as they read, so that the word that is said stays as far from the middle as it was and goes round like the hand of a clock
  let run = 3, mode = 0; w.mode = 0; w.said = -1; w.spot = 60; w.where = i => ((w.place[mode][i] + u.uFlow.value) % long + long) % long - AHEAD; // in a wide window the card with the title lies on the left: there the middle of the tape is moved to the free side
  w.frame = (W, y) => { const a = u.uSide.value = .27 * clamp((W / y - 1.3) / .5); w.spot = Math.log(.5 * Math.hypot(W + 2 * a, y) * Math.exp(G) / (.43 * Math.min(W, y))) / (G * G / 6.2831853); };
  w.tick.push((t, dt) => {
    const go = w.said < 0 ? 1.6 + 2.6 * w.live : clamp((w.where(w.said) - w.spot) * 1.2, 0, 18); run += (go - run) * (1 - Math.exp(-dt * 2.5)); u.uFlow.value = (u.uFlow.value - dt * run) % long; u.uTurn.value = (u.uTurn.value + dt * (run * G - .06 - .03 * w.live)) % 6.2831853;
    if (u.uMix.value < 1) u.uMix.value = Math.min(1, u.uMix.value + dt / 1.9); u.uLit.value += ((w.said >= 0 ? 1 : 0) - u.uLit.value) * (1 - Math.exp(-dt * 9)); if (w.said >= 0) u.uSaid.value = w.said;
  });
  const pick = (o, i) => o.set(...[0, 1, 2].map(n => +(n === i))); w.set = m => { if (m === mode) return; pick(u.uWas.value, mode); pick(u.uNow.value, m); mode = w.mode = m; u.uMix.value = 0; };
  // the place in the present order at which one goes on reading: the first word, or the first of a sentence, that lies where one reads
  w.next = () => { const o = order[mode]; let best = 0, near = 1e9; o.forEach((id, i) => { const far = w.where(id) - w.spot; if (far > 0 && far < near && (mode === 2 || list[o.at(i - 1)].i !== list[id].i)) { near = far; best = i; } }); return best; };
  return w;
}
