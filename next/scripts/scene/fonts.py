#!/usr/bin/env python3
"""The fonts of the site, cut down to the signs and the weights it uses.

    pip install fonttools brotli
    npm install @fontsource-variable/playfair @fontsource/old-standard-tt @fontsource/b612-mono      (in the folder FONTS)
    python3 fonts.py FONTS ../../public/fonts

Playfair, Old Standard TT and B612 Mono are under the SIL Open Font License, see public/fonts/LICENSE.txt. The large letters are not type but outlines: letters.py
"""
import os,sys
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
N=os.path.join(sys.argv[1],'node_modules'); O=sys.argv[2]; os.makedirs(O,exist_ok=True)
LATIN=list(range(0x20,0x7f))+list(range(0xa0,0x180))+[0x2013,0x2014,0x2018,0x2019,0x201c,0x201d,0x2022,0x2026,0x2116,0x2190,0x2191,0x2192,0x2193,0x2197,0x2212,0x00b7]
def save(f,name,chars=LATIN):
    o=subset.Options(); o.flavor='woff2'; o.layout_features=['kern','liga','onum','lnum','tnum','pnum','smcp','c2sc','case','locl','mark','mkmk','ccmp','swsh','ss01','ss02']; o.name_IDs=[0,1,2,3,4,5,6,13,14]; s=subset.Subsetter(o); s.populate(unicodes=chars); s.subset(f); f.flavor='woff2'; f.save(f'{O}/{name}.woff2'); print(name,os.path.getsize(f'{O}/{name}.woff2')//1024,'KB',len(f.getGlyphOrder()))
P=N+'/@fontsource-variable/playfair/files/playfair-latin-standard-'
inst=lambda s,**l:instancer.instantiateVariableFont(TTFont(P+s+'.woff2'),l)
save(inst('normal',opsz=90,wght=850,wdth=92),'playfair'); save(inst('italic',opsz=60,wght=500,wdth=96),'playfair-i')
F=N+'/@fontsource/old-standard-tt/files/old-standard-tt-latin-'; save(TTFont(F+'400-normal.woff2'),'oldstandard'); save(TTFont(F+'400-italic.woff2'),'oldstandard-i'); save(TTFont(F+'700-normal.woff2'),'oldstandard-b')
save(TTFont(N+'/@fontsource/b612-mono/files/b612-mono-latin-400-normal.woff2'),'b612mono')
