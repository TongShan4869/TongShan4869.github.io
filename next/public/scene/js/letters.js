// Lettering at poster size, as real outlines: letters.json is made by scripts/scene/letters.py
import { THREE, bring, U, NOISE, v, c } from './gl.js';
let G = null;
export const loadLetters = async () => { G ??= await (await bring('letters.json')).json(); };
const CAP = 571;                                    // height of a capital in font units, the same in all cuts of Playfair
function draw(p, path) {                            // the outline goes into a path of three.js or into one of a canvas: both understand the same words
  let i = 0; while (i < p.length) switch (p[i++]) {
    case 'M': path.moveTo(p[i++], p[i++]); break; case 'L': path.lineTo(p[i++], p[i++]); break;
    case 'Q': path.quadraticCurveTo(p[i++], p[i++], p[i++], p[i++]); break; case 'C': path.bezierCurveTo(p[i++], p[i++], p[i++], p[i++], p[i++], p[i++]); break;
  }
}
const geos = new Map();
function geometry(face, ch, fine = 12) { const k = face + ch; if (!geos.has(k)) { const path = new THREE.ShapePath(); draw(G[face][ch].p, path); geos.set(k, new THREE.ShapeGeometry(path.toShapes(false), fine)); } return geos.get(k); }
// where the letters of a line stand, in units of its capital height: from 0 to its width. set = [letter, how far it is moved from where the face would put it, how much larger it is]
export function setting(face, set, track = 0) { let x = 0, last = ''; const at = [], kern = G[face].kern ?? {}; for (const s of set) { const [ch, dx = 0, k = 1, dy = 0] = [s].flat(); { const z = kern[last + ch] ?? 0; x += (z > 0 ? z * .3 : z) / CAP; } last = ch; at.push({ ch, x: x + dx / CAP, y: dy / CAP, k }); x += (G[face][ch].a * k + dx + track) / CAP; } return { face, at, w: x - track / CAP }; }
// are all of these letters there? A heading with one that is missing stays an ordinary heading
export const has = (face, text) => [...text].every(ch => G[face][ch]?.p);
// what a letter really covers, in units of its capital height: left, bottom, right, top
export function extent(face, ch) { const g = geometry(face, ch); g.computeBoundingBox(); const { min, max } = g.boundingBox; return [min.x / CAP, min.y / CAP, max.x / CAP, max.y / CAP]; }
export function word(line, h, material) {           // h = capital height; 0,0 = the left end of its base line
  const g = new THREE.Group(); for (const { ch, x, y, k } of line.at) if (G[line.face][ch].p.length) { const m = new THREE.Mesh(geometry(line.face, ch), material); m.position.set(x * h, y * h, 0); m.scale.setScalar(h / CAP * k); g.add(m); } return g;
}
// the same line as bare triangles, in units of its capital height: put(corners, order) is called once for every letter
export function outline(line, fine, put) { for (const { ch, x, y, k } of line.at) { if (!G[line.face][ch].p.length) continue; const g = geometry(line.face, ch, fine), P = g.attributes.position.array, q = new Float32Array(P.length); for (let i = 0; i < P.length; i += 3) { q[i] = P[i] / CAP * k + x; q[i + 1] = P[i + 1] / CAP * k + y; } put(q, g.index.array); } }
// a whole line as a picture, white where it is, for whoever has to know what lies behind it. px = how high a capital is in it; at = the part of the line's sheet it shows, in capital heights: left, bottom, width, height
export function figure(line, px, room = [-.12, -.55, .24, 1.75]) {
  const at = [room[0], room[1], line.w + room[2], room[3]], k = Math.min(px, 3072 / at[2]), el = Object.assign(document.createElement('canvas'), { width: Math.ceil(at[2] * k), height: Math.ceil(at[3] * k) }), g = el.getContext('2d'); g.fillRect(0, 0, el.width, el.height); g.fillStyle = '#fff';
  for (const { ch, x, y, k: s } of line.at) { const z = k / CAP * s; g.setTransform(z, 0, 0, -z, (x - at[0]) * k, el.height - (y - at[1]) * k); g.beginPath(); draw(G[line.face][ch].p, g); g.fill(); }
  const map = new THREE.Texture(el); map.format = THREE.RedFormat; map.generateMipmaps = true; map.minFilter = THREE.LinearMipmapLinearFilter; map.needsUpdate = true; return { map, at };
}
// signs one above the other as a picture, for the seal; each is moved to the middle of its field
export function stack(face, signs, w = 256, h = 460, size = 200) {
  const el = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = el.getContext('2d'); g.fillRect(0, 0, w, h); g.fillStyle = '#fff';
  signs.forEach((ch, i) => { const { p } = G[face][ch], z = size / 1000; let a = 1e9, b = -1e9, d = 1e9, e = -1e9; draw(p, new Proxy({}, { get: () => (...q) => { for (let j = 0; j < q.length; j += 2) { a = Math.min(a, q[j]); b = Math.max(b, q[j]); d = Math.min(d, q[j + 1]); e = Math.max(e, q[j + 1]); } } })); g.setTransform(z, 0, 0, -z, w / 2 - (a + b) / 2 * z, h * (i + .5) / signs.length + (d + e) / 2 * z); g.beginPath(); draw(p, g); g.fill(); g.lineWidth = 16; g.strokeStyle = '#fff'; g.stroke(); });
  const map = new THREE.Texture(el); map.format = THREE.RedFormat; map.generateMipmaps = true; map.minFilter = THREE.LinearMipmapLinearFilter; map.needsUpdate = true; return map;
}
