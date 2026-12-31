#!/usr/bin/env python3
"""The letters at poster size as outlines, so that they stay sharp at any distance.

    pip install fonttools brotli skia-pathops uharfbuzz
    npm install @fontsource-variable/playfair @fontpkg/jiang-cheng-lv-dong-song     (in the folder FONTS)
    python3 letters.py FONTS ../../public/scene/letters.json

hero  = R & D and the large signs of the pages (Playfair, the cut cuinmusic.com uses for its large C U)
title = the name and the headings (the same face, black); kern = the distances the face itself wants between two letters
story = the tale in the watch, a cut for small sizes; slant = the motto, song = the name in Chinese (Jiangcheng Lüdong Song). All of them are under the SIL Open Font License
"""
import io, json, os, re, sys
import uharfbuzz as hb
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.ttLib import TTFont
from fontTools.ttLib.removeOverlaps import removeOverlaps
from fontTools.varLib import instancer

FONTS, OUT = sys.argv[1:3]
PLAYFAIR = os.path.join(FONTS, 'node_modules/@fontsource-variable/playfair/files/playfair-latin-standard-%s.woff2')
SONG = os.path.join(FONTS, 'node_modules/@fontpkg/jiang-cheng-lv-dong-song/江城律动宋.ttf')
out = {}


def cut(style, **axes):
    return instancer.instantiateVariableFont(TTFont(PLAYFAIR % style), axes)


def kerning(font, chars):
    """a table 'To' -> how much closer or further apart than their widths say, in thousandths"""
    data = io.BytesIO(); font.flavor = None; font.save(data)
    face = hb.Font(hb.Face(data.getvalue())); k = 1000 / font['head'].unitsPerEm; pairs = {}

    def width(text):
        buf = hb.Buffer(); buf.add_str(text); buf.guess_segment_properties()
        hb.shape(face, buf, {'liga': False, 'clig': False, 'calt': False}); return sum(p.x_advance for p in buf.glyph_positions)
    single = {c: width(c) for c in chars}
    for a in chars:
        for b in chars:
            d = round((width(a + b) - single[a] - single[b]) * k)
            if abs(d) > 4: pairs[a + b] = d
    return pairs


def grab(name, font, chars, kern=False):
    pairs = kerning(font, chars) if kern else None
    names = font.getBestCmap(); chars = list(dict.fromkeys(chars))
    removeOverlaps(font, [names[ord(c)] for c in chars if c != ' '], ignoreErrors=True)
    glyphs = font.getGlyphSet(); k = 1000 / font['head'].unitsPerEm; out[name] = {}
    for c in chars:
        pen = DecomposingRecordingPen(glyphs); glyphs[names[ord(c)]].draw(pen); p = []
        for op, args in pen.value:
            pts = [(round(x * k, 1), round(y * k, 1)) for x, y in args] if args else []
            if op == 'moveTo': p += ['M', *pts[0]]
            elif op == 'lineTo': p += ['L', *pts[0]]
            elif op == 'curveTo': p += ['C', *[v for q in pts for v in q]]
            elif op == 'qCurveTo':
                for i in range(len(pts) - 1):
                    a, e = pts[i], pts[i + 1] if i == len(pts) - 2 else ((pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2)
                    p += ['Q', *a, round(e[0], 1), round(e[1], 1)]
        out[name][c] = {'a': round(glyphs[names[ord(c)]].width * k, 1), 'p': p}
    if pairs: out[name]['kern'] = pairs


ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789&.,:;!?-’ '
grab('hero', cut('normal', opsz=1200, wght=560, wdth=87.5), 'R&D§¶*@CV#?')
grab('title', cut('normal', opsz=1200, wght=900, wdth=87.5), ABC, kern=True)
# the story on the tape of the watch: only the letters it needs
TALE = re.search('STORY = `(.*?)`', open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/scene/js/worlds/temporal.js'), encoding='utf8').read(), re.S).group(1).replace('|', ' ')
grab('story', cut('normal', opsz=24, wght=820, wdth=87.5), ''.join(sorted(set(TALE))), kern=True)
grab('slant', cut('italic', opsz=60, wght=520, wdth=100), 'Science is art.')
grab('song', TTFont(SONG, lazy=False), '单彤')
with open(OUT, 'w', encoding='utf8') as f: json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
print({k: len(v) for k, v in out.items()}, os.path.getsize(OUT))
