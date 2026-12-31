// The first page is a way into the picture. Rolling down walks: past the big name and the two doors beside it, on to the three doors that stand further in, and out to the works.
// A stop = { at: how far the page has been rolled there, in windows; c, x, y: where the eye stands then (c = how deep); doors: the ones that are seen from there }
import { smooth, clamp, lerp } from './gl.js';

const AIR = 44, GONE = [118, 84];                  // how thick the mist is; how far off a room can just be seen, and from where on it is all there. A room can have its own: air, seen
export class Walk {
  constructor(stage, stops) { Object.assign(this, { stage, stops, inner: 0, c: 0, eye: 0, x: 0, y: 0, dx: 0, dy: 0, stop: stops[0], near: 1 }); }
  get range() { return this.stops.at(-1).at; }
  // s = how far the page has been rolled, in windows. Near a stop the walk is slower. stop = the one that is nearest, near = 1 there, 0 out of reach
  to(s) {
    const L = this.stops; s = clamp(s, 0, this.range); this.inner = s; const i = Math.max(0, L.findIndex((q, n) => n && s <= q.at) - 1), A = L[i], B = L[i + 1], w = B.at - A.at, u = (s - A.at) / w, slow = q => q.slow ?? .42, m = B.c - A.c;
    const h = u * u * (3 - 2 * u); this.c = A.c * (1 - h) + B.c * h + (u * (1 - u) ** 2 * slow(A) - u * u * (1 - u) * slow(B)) * m;
    const v = clamp((this.c - A.c) / m), e = v * v * (3 - 2 * v), de = 6 * v * (1 - v) / m; this.x = lerp(A.x, B.x, e); this.y = lerp(A.y, B.y, e); this.dx = (B.x - A.x) * de; this.dy = (B.y - A.y) * de;
    this.stop = u < .5 ? A : B; this.near = clamp(1 - Math.abs(this.c - this.stop.c) / 17);
  }
  // more = further straight ahead, on the way to the next page
  pose(p, q, more = 0) { p.x += this.x; p.y += this.y; p.z -= this.c + more; q.y += -Math.atan(this.dx) * .55; q.x += Math.atan(this.dy) * .55; }
  // how much air there is before every room. way = how far it is to the next page, 0 to 1: rooms that lie further in than the place one leaves stay out of its picture
  // fly = through a door instead of along the way. leave = [gone, all there, its depth]: a room that goes back into the paper before one stands too close to it
  air(more = 0, way = 0, fly = false) {
    this.fly = fly; const eye = this.eye = this.c + more, off = smooth(.62, .12, way); for (const R of this.stage.rooms) {
      const x = R.c - eye, [a, b, d] = R.leave ?? []; R.mist.value = x > 0 ? 1 - Math.exp(-x / (R.air ?? AIR)) : 0; R.clear.value = smooth(...(R.seen ?? GONE), x) * (R.c > this.c + .5 ? off : 1) * (R.leave && !fly ? smooth(a, b, x + d) : 1);
      R.deep ??= Math.max(0, ...R.pieces.map(o => o.userData.d)) + 1; R.g.visible = R.clear.value > .002 && x + R.deep > 0;
    }
  }
}
