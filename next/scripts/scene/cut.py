#!/usr/bin/env python3
"""Cuts a thing out of a photograph and prints it in grey, the way every collage piece of the site is made.

    pip install numpy pillow opencv-python-headless onnxruntime
    python3 cut.py PHOTO OUT.webp --model BiRefNet-general-epoch_244.onnx --height 1100 [--crop l,t,r,b] [--turn DEGREES] [--gamma 1.0]

--crop = the part of the photograph that is used, as parts of its width and height; --turn = counter-clockwise; --gamma < 1 opens the darks.
--matte FILE.png keeps the mask that was found (or takes the one that is there, so that the slow step runs once).
--upright 0.1-0.9 turns a long thing so that the middle of its outline, measured between these heights, stands straight: the strings of an instrument.
The model finds the thing (github.com/ZhengPeng7/BiRefNet, MIT licence). Everything after that is arithmetic: the mask is sharpened with the picture itself, the grey goes on a little under the edge, and the greys use the
whole range from black to white. The page adds the grain (cutout in public/scene/js/ink.js)
"""
import argparse, os
import numpy as np
import cv2
from PIL import Image

Image.MAX_IMAGE_PIXELS = None
ap = argparse.ArgumentParser(); add = ap.add_argument
add('photo'); add('out'); add('--model'); add('--matte'); add('--height', type=int, default=1100); add('--crop'); add('--turn', type=float, default=0); add('--gamma', type=float, default=1); add('--upright')
o = ap.parse_args()


def find(im):
    """the mask: 0 = ground, 1 = the thing"""
    if o.matte and os.path.exists(o.matte): return np.asarray(Image.open(o.matte).convert('L').resize(im.size), np.float32) / 255
    import onnxruntime as ort
    net = ort.InferenceSession(o.model, providers=['CPUExecutionProvider']); x = np.asarray(im.resize((1024, 1024), Image.LANCZOS), np.float32) / 255
    x = ((x - [.485, .456, .406]) / [.229, .224, .225]).transpose(2, 0, 1)[None].astype(np.float32)
    y = net.run(None, {net.get_inputs()[0].name: x})[-1].squeeze(); y = 1 / (1 + np.exp(-y)); y = (y - y.min()) / (y.max() - y.min() + 1e-6)
    m = Image.fromarray((y * 255).astype(np.uint8)).resize(im.size, Image.LANCZOS)
    if o.matte: m.save(o.matte)
    return np.asarray(m, np.float32) / 255


def lean(a, t, b):
    """how many degrees the middle of the outline leans"""
    m = a > .5; ys = np.where(m.any(1))[0]; y0, y1 = ys[0], ys[-1]; P = []
    for y in range(int(y0 + (y1 - y0) * t), int(y0 + (y1 - y0) * b), 3): xs = np.where(m[y])[0]; P.append((y, (xs[0] + xs[-1]) / 2))
    P = np.array(P, float); k = np.polyfit(P[:, 0], P[:, 1], 1); r = abs(P[:, 1] - np.polyval(k, P[:, 0])); P = P[r < np.percentile(r, 80)]; return np.degrees(np.arctan(np.polyfit(P[:, 0], P[:, 1], 1)[0]))


box = lambda x, r: cv2.boxFilter(x, -1, (2 * r + 1, 2 * r + 1), borderType=cv2.BORDER_REFLECT)
def guided(I, p, r, e): mI, mp = box(I, r), box(p, r); a = (box(I * p, r) - mI * mp) / (box(I * I, r) - mI * mI + e); return box(a, r) * I + box(mp - a * mI, r)


im = Image.open(o.photo).convert('RGB'); w, h = im.size
if o.crop: l, t, r, b = map(float, o.crop.split(',')); im = im.crop((int(l * w), int(t * h), int(r * w), int(b * h)))
if o.turn: im = im.rotate(o.turn, expand=True)
im.thumbnail((2600, 2600), Image.LANCZOS); a = find(im)
if o.upright:
    d = lean(a, *map(float, o.upright.split('-'))); print('leans', round(d, 2), 'degrees'); a = np.asarray(Image.fromarray((a * 255).astype(np.uint8)).rotate(-d, resample=Image.BICUBIC), np.float32) / 255; im = im.rotate(-d, resample=Image.BICUBIC, fillcolor=im.getpixel((5, 5)))
g = np.asarray(im, np.float32) / 255 @ np.array([.30, .59, .11], np.float32)

f = guided(g, a, 6, 1e-4); a = np.where((a > .02) & (a < .98), f, a); a = np.clip((a - .10) / .80, 0, 1)
_, lab, st, _ = cv2.connectedComponentsWithStats((a > .3).astype(np.uint8), connectivity=8); keep = np.where(st[1:, 4] > max(400, st[1:, 4].max() * .02))[0] + 1      # crumbs go
a *= cv2.dilate(np.isin(lab, keep).astype(np.uint8), np.ones((7, 7), np.uint8))
full = (a > .93).astype(np.float32); w = cv2.GaussianBlur(full, (0, 0), 4); u = cv2.GaussianBlur(g * full, (0, 0), 4) / np.maximum(w, 1e-3); m = np.clip((.96 - a) / .10, 0, 1) * (w > 1e-3); g = g * (1 - m) + u * m
v = np.sort(g[a > .95]); lo, hi = v[int(len(v) * .004)], v[int(len(v) * .992)]; g = np.clip((g - lo) / (hi - lo), 0, 1) ** o.gamma
ys, xs = np.where(a > .08); p = 6; cut = np.s_[max(ys.min() - p, 0):ys.max() + p, max(xs.min() - p, 0):xs.max() + p]; g, a = ((q[cut] * 255).astype(np.uint8) for q in (g, a))
out = Image.merge('RGBA', [Image.fromarray(g)] * 3 + [Image.fromarray(a)]); s = o.height / out.height
if s < 1: out = out.resize((round(out.width * s), o.height), Image.LANCZOS)
out.save(o.out, quality=84, alpha_quality=88, method=6, exact=True); print(o.out, out.size, os.path.getsize(o.out) // 1024, 'KB')
