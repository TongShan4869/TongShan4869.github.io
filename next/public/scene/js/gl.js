// Shared pieces: the two inks, the lens, noise, loading, easing. (From the music site, cuinmusic.com, so that both sites are printed on the same paper.)
import * as three from '../lib/three.module.min.js';
three.ColorManagement.enabled = false;            // every colour is meant as it is written, like in a design tool

// The one colour of the site. It is set in one place, --ink and --line in globals.css; what is written here only helps when the style sheet is missing
const css = getComputedStyle(document.documentElement), read = (n, d) => css.getPropertyValue(n).trim() || d;
export const INK = { ink: read('--ink', '#35b5c6'), line: read('--line', '#13879b'), pale: read('--pale', '#f3fbfc'), paper: '#e6e6e9', coal: '#19181d', on: '#f4f4f6' };

export const FOV = 36, WIDE = 16 / 9, tanHalf = Math.tan(FOV * Math.PI / 360);
export const heightAt = d => 2 * d * tanHalf;      // how many units one screen height is at distance d
export const v = x => ({ value: x }), c = x => ({ value: x && x.isColor ? x : new three.Color(x) });

export const U = {                                  // what every material may read
  time: v(0), px: v(1), res: v(new three.Vector2(1, 1)),      // px = how many points of the canvas are one CSS pixel
  frame: v(new three.Vector2(1, 1)),                // how much of a 16:9 picture the window shows; what is more than 1 is extra sky, the lower edge stays where it is
  ink: c(INK.ink), line: c(INK.line), paper: c(INK.paper), coal: c(INK.coal), slide: v(new three.Vector2()),
};

class ShaderMaterial extends three.ShaderMaterial { constructor(p) { super(p); if (p.fragmentShader.includes('uNoise') || p.vertexShader.includes('uNoise')) this.uniforms.uNoise = U.noise; } }
export const THREE = { ...three, ShaderMaterial };

// h21 = a number between 0 and 1 for every point; vn = soft hills between such numbers, read from a table; fbm = five sizes of them on top of each other; stick = grain that keeps its size on the screen while it stays glued to the surface
export const NOISE = /* glsl */`
uniform highp sampler2D uNoise;
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return textureLod(uNoise,(i+f+.5)/512.,0.).r;}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+vec2(17.1,9.2);a*=.5;}return s;}
float stick(vec2 q){float d=max(length(dFdx(q)),length(dFdy(q)));float l=log2(max(d,1e-5));float s=exp2(floor(l));return mix(h21(floor(q/s)+.5),h21(floor(q/(s*2.))+31.5),fract(l));}
`;
function table() {                                  // the table behind vn, 16 bits each: with 8 the edges drawn from soft hills get steps
  const r = Math.fround, n = 512, T = new Uint16Array(n * n), f = new Float32Array(1), b = new Int32Array(f.buffer), part = x => r(x - Math.floor(x)), K = r(.1031), Z = r(33.33);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const X = i < n / 2 ? i : i - n, Y = j < n / 2 ? j : j - n; let x = part(r(X * K)), y = part(r(Y * K)), z = x; const d = r(r(r(x * r(y + Z)) + r(y * r(z + Z))) + r(z * r(x + Z))); x = r(x + d); y = r(y + d); z = r(z + d);
    f[0] = part(r(r(x + y) * z)); const e = (b[0] >> 23 & 255) - 112; T[j * n + i] = e > 0 ? e << 10 | b[0] >> 13 & 1023 : 0;
  }
  const t = new three.DataTexture(T, n, n, three.RedFormat, three.HalfFloatType); t.wrapS = t.wrapT = three.RepeatWrapping; t.magFilter = t.minFilter = three.LinearFilter; t.needsUpdate = true; return t;
}
U.noise = v(table());

export const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const ease = { inOut: t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2, out: t => 1 - (1 - t) ** 3, in: t => t * t * t };
// two layouts, for a wide window (k = 1) and for an upright phone (k = 0); between them every piece sits somewhere on the way from one place to the other
export const between = k => (wide, tall) => typeof wide === 'number' ? lerp(tall, wide, k) : k > .5 ? wide : tall;
// how much of the sheet a window shows: w and y in screen heights, top = how high its upper edge is, px = CSS pixels to one screen height.
// V = how much of the window one really sees: on a phone the bar of the browser may lie over its foot. The picture is laid out for V; foot = what is painted below that, all = both together
export function fit(W, H, V = H) { const A = W / V, k = clamp((A - .72) / .78), y = k < 1 ? lerp(1, WIDE / 1.5, k) : Math.max(1, WIDE / A), px = V / y, foot = (H - V) / px; return { k, y, w: A * y, top: y - .5, px, foot, all: y + foot, tall: k < .5, W, H }; }
// the lens looks at the middle of the lowest screen height of the window; mid = 1: at the middle of the window
export function aim(cam, { w, y, foot = 0 }, mid = 0) { const t = tanHalf * cam.near, r = t * w, m = (y - 1 - foot) * mid; cam.projectionMatrix.makePerspective(-r, r, t * (2 * y - 1 - m), -t * (1 + 2 * foot + m), cam.near, cam.far, cam.coordinateSystem); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); }

const base = new URL('../', import.meta.url);
export async function bring(path) { const url = new URL(path, base); for (let n = 0; ; n++) try { const r = await fetch(url); if (r.ok) return r; throw new Error('missing: ' + url); } catch (e) { if (n === 2) throw e; await new Promise(r => setTimeout(r, 400 * 3 ** n)); } }
const cache = new Map();
export function tex(name, { mip = true } = {}) {
  if (!cache.has(name)) cache.set(name, (async () => {
    const b = await createImageBitmap(await (await bring(`tex/${name}.webp`)).blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
    const t = new three.Texture(b); t.flipY = false; t.generateMipmaps = mip; t.minFilter = mip ? three.LinearMipmapLinearFilter : three.LinearFilter; t.magFilter = three.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; t.userData = { w: b.width, h: b.height }; return t;
  })().catch(e => { cache.delete(name); throw e; }));
  return cache.get(name);
}
