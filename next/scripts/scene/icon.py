# python icon.py [OUT] : draws the icon anew (numpy, Pillow, shapely). It is the mark of cuinmusic.com, a black record whose grooves read as C and U, with the ink of this site. Box of 64 units, y points down
import os, sys, numpy as np
from PIL import Image, ImageDraw
from shapely import affinity
from shapely.geometry import Point, Polygon, box
from shapely.ops import unary_union
INK, COAL, ON = '#35b5c6', '#19181d', '#f4f4f6'
rgb = lambda c: np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], float)
# ---- shapes
disc = lambda x, y, r: Point(x, y).buffer(r, 256)
def crescent(x, y, R, w, tip, op, a=0):                                # an arc, open to the right by +-op degrees, thick in the middle, round tips; a = turned left by a
    t = np.linspace(op, 360 - op, 1400); h = tip + (w - tip) * (1 - np.cos(np.radians((t - op) * 360 / (360 - 2 * op)))) / 2; T = np.radians(t); c, s = np.cos(T), -np.sin(T); g = Polygon(np.r_[np.c_[R * c, R * s], np.c_[(R - h) * c, (R - h) * s][::-1]]).buffer(0)
    for i in (0, -1): g = g.union(disc((R - h[i] / 2) * c[i], (R - h[i] / 2) * s[i], h[i] / 2))
    return affinity.translate(affinity.rotate(g, -a, origin=(0, 0)), x, y)
def lay(gs, k, x, y): return [affinity.translate(affinity.scale(g, k, k, origin=(0, 0)), x, y) for g in gs]
# ---- arcs. outer line loud, inner ones soft
def arcs(ws, gap, tip, op, R, a=0):
    o = []
    for w in ws: o.append(crescent(0, 0, R, w, max(4, w * tip), op, a)); R -= w + gap
    return unary_union(o)
# ---- the drawing: large with its fine lines, own ones for 32 and 16 pixels (written in pixels)
def mark(n):
    a = ON; px = lambda gs, x=0, y=0: lay(gs, 64 / n, x * 64 / n, y * 64 / n)
    if n > 48: q = lay([arcs((52, 22), 18, .2, 38, 300), arcs((46, 18), 17, .2, 42, 182, 90), disc(0, 0, 36)], 25.4 / 300, 32, 32)
    else: c, u, dt = ((13, 3.6, 1.3), (7.2, 3, 1.2), 1.9) if n == 32 else ((6.6, 2, .8), (3.4, 1.5, .7), .9); q = px([crescent(n / 2, n / 2, *c, 38), crescent(n / 2, n / 2, *u, 40, 90), disc(n / 2, n / 2, dt)])
    return list(zip(q, (a, INK, a)))
# ---- paint
def cover(g, n, k=1):                                                  # how much of each of n x n pixels the shape covers; k = scale round the middle
    S = max(4, -(-1536 // n)); im = Image.new('L', (n * S, n * S)); d = ImageDraw.Draw(im); f = n * S / 64
    for p in getattr(g, 'geoms', [g]):
        if p.geom_type != 'Polygon' or p.is_empty: continue
        one = Image.new('L', im.size); e = ImageDraw.Draw(one); pts = lambda r: [tuple(v) for v in ((np.array(r.coords) - 32) * k + 32) * f - .5]; e.polygon(pts(p.exterior), fill=255)
        for r in p.interiors: e.polygon(pts(r), fill=0)
        im = Image.fromarray(np.maximum(np.asarray(im), np.asarray(one)))
    return np.asarray(im, float).reshape(n, S, n, S).mean((1, 3)) / 255
def paint(n, full=False, k=1, draw=None):                    # full = to the edges of the square, for phones that cut it themselves
    big = (draw or n) > 48; D = n if big else (draw or n); y = (np.arange(n) + .5) / n; im = np.zeros((n, n, 3)); shape = disc(32, 32, 32); A = np.ones((n, n)) if full else cover(shape, n)
    if big: t, b = ('#27262e', '#121116'); im[:] = (rgb(t) * (1 - y[:, None]) + rgb(b) * y[:, None])[:, None]
    else: im[:] = rgb(COAL)
    def put(c, al): im[:] = im * (1 - al[..., None]) + rgb(c) * al[..., None]
    gs = mark(64 if big else D)
    if big: s = 64 / (n * k); h = max(.0425, .3 * s); [put('#6a6876', .5 * cover(disc(32, 32, r + h).difference(disc(32, 32, r - h)), n, k)) for r in np.arange(26.5, 31.6, max(.45, 3 * s))]      # grooves, never nearer than three pixels, or they shimmer
    if big and not full: rim = cover(shape.difference(shape.buffer(-.25, 64)), n); hi = np.interp(y, [0, .45, 1], [.34, .05, 0]); lo = np.interp(y, [0, .45, 1], [0, 0, .5]); put('#ffffff', rim * hi[:, None]); put('#000000', rim * lo[:, None])
    for g, c in gs: put(c, cover(g, n, k))
    return Image.fromarray(np.dstack([im, A * 255]).round().clip(0, 255).astype('uint8'), 'RGBA')
if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../src/app'); o = lambda f: os.path.join(out, f)
    a, b, c = paint(16), paint(32), paint(48, draw=32); c.save(o('favicon.ico'), sizes=[(16, 16), (32, 32), (48, 48)], append_images=[a, b], bitmap_format='bmp'); paint(192).save(o('icon.png'), optimize=True); paint(180, True, .94).convert('RGB').save(o('apple-icon.png'), optimize=True); print('icon in', out)
