#!/usr/bin/env python3
"""The pocket watch, a door of the first page. The case is a photograph (Helen Keller's touch watch, NMAH-99-36645); its dial becomes a narrow ring of enamel with figures set anew, and its middle is open: there the story runs.

    pip install numpy pillow opencv-python-headless fonttools brotli
    python3 cut.py NMAH-99-36645.jpg /tmp/watch.webp --model ... --crop .08,.07,.92,.85 --matte watch_a.png        (only for the mask)
    python3 watch.py NMAH-99-36645.jpg watch_a.png playfair-latin-standard-normal.woff2 ../../public/scene/tex/watch.webp

It prints where the middle of the dial and the hole lie: these numbers stand in DOORS.temporal in public/scene/js/door.js
"""
import sys,io,os,numpy as np,cv2
from PIL import Image,ImageDraw,ImageFont
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
Image.MAX_IMAGE_PIXELS=None
PHOTO,MATTE,FONT,OUT=sys.argv[1:5]; CX,CY,R=826.,1470.,663.5; HOLE=.700; SIZE=1300      # middle and size of the dial in the photograph, found by hand
ph=Image.open(PHOTO).convert('RGB'); w,h=ph.size; ph=ph.crop((int(.08*w),int(.07*h),int(.92*w),int(.85*h))); ph.thumbnail((2400,2400),Image.LANCZOS); im=np.asarray(ph,np.float32)/255; a=np.asarray(Image.open(MATTE).convert('L').resize(ph.size),np.float32)/255; H,W=a.shape
g=im@np.array([.25,.62,.13],np.float32); y,x=np.mgrid[0:H,0:W].astype(np.float32); r=np.hypot(x-CX,y-CY)/R; px=1/R
sm=lambda p,q,v:(lambda t:t*t*(3-2*t))(np.clip((v-p)/(q-p),0,1))
# the case: polished metal, its darks a little open, so that it keeps a form in one ink
m=np.clip((g-.03)/.80,0,1)**.80
a=np.clip((a-.12)/.76,0,1); a*=1-sm(-3*px,3*px,1.0-r)*0
# the print of the dial, four times as large as needed and made smaller
f=instancer.instantiateVariableFont(TTFont(FONT),{'opsz':60,'wght':760,'wdth':87.5}); f.flavor=None; b=io.BytesIO(); f.save(b); Z=2
def font(h): b.seek(0); return ImageFont.truetype(io.BytesIO(b.getvalue()),h)
D=int(2*R*Z)+8; ink=Image.new('L',(D,D),0); c=D/2; RZ=R*Z
def put(text,rad,h,ang,squeeze=1.,big=None):
    F=font(int(h*1.40)); l,t,q,u=F.getbbox(text); T=Image.new('L',(q-l+8,u-t+8),0); ImageDraw.Draw(T).text((4-l,4-t),text,font=F,fill=255)
    T=T.resize((max(1,int(T.width*h/(u-t)*squeeze)),int(T.height*h/(u-t))),Image.LANCZOS); L=Image.new('L',(D,D),0); L.paste(T,(int(c-T.width/2),int(c-rad*RZ-T.height/2))); return L.rotate(-ang,resample=Image.BICUBIC)
acc=np.zeros((D,D),np.float32)
for i,n in enumerate(['XII','I','II','III','IIII','V','VI','VII','VIII','IX','X','XI']): acc=np.maximum(acc,np.asarray(put(n,.838,.150*RZ,i*30,.86 if len(n)<4 else .74),np.float32)/255)
yy,xx=np.mgrid[0:D,0:D].astype(np.float32); xx-=c; yy-=c; rr=np.hypot(xx,yy)/RZ; th=np.arctan2(xx,-yy)/(2*np.pi)*60; e=1/RZ
k=np.abs(th-np.round(th))*2*np.pi/60*rr; five=(np.round(th).astype(int)%5==0); w=np.where(five,.0085,.0032); tick=np.clip((w-k)/e+.5,0,1)*np.clip((rr-.938)/e+.5,0,1)*np.clip((.972-rr)/e+.5,0,1); line=np.maximum(np.clip((.0022-abs(rr-.938))/e+.5,0,1),np.clip((.0022-abs(rr-.972))/e+.5,0,1)); line=np.maximum(line,np.clip((.0030-abs(rr-.722))/e+.5,0,1)); acc=np.maximum(acc,np.maximum(tick,line))
P=Image.fromarray((acc*255).astype(np.uint8)).resize((D//Z,D//Z),Image.LANCZOS); full=Image.new('L',(W,H),0); full.paste(P,(int(round(CX-D/Z/2)),int(round(CY-D/Z/2)))); full=np.asarray(full,np.float32)/255
# enamel: the light of the photograph without its print, a little darker towards the rim
rng=np.random.default_rng(3); en=.955-.10*sm(.90,1.,r)-.05*sm(-.7,.9,(x-CX)/R*.6+(y-CY)/R*.8)+(cv2.GaussianBlur(rng.normal(0,1,(H,W)).astype(np.float32),(0,0),30))*.35; en=en*(1-full)+.075*full
inside=1-sm(1-1.5*px,1+1.5*px,r); L=m*(1-inside)+en*inside; A=np.maximum(a,inside)*sm(HOLE-1.2*px,HOLE+1.2*px,r)
# where glass meets metal lies a thin dark line
L=L*(1-.75*np.exp(-((r-1.0)/.0065)**2))
ys,xs=np.where(A>.06); p=5; Y0,Y1,X0,X1=ys.min()-p,ys.max()+p,xs.min()-p,xs.max()+p; s=SIZE/(Y1-Y0)
out=Image.merge('RGBA',[Image.fromarray((np.clip(L,0,1)[Y0:Y1,X0:X1]*255).astype(np.uint8))]*3+[Image.fromarray((np.clip(A,0,1)[Y0:Y1,X0:X1]*255).astype(np.uint8))]).resize((round((X1-X0)*s),SIZE),Image.LANCZOS)
out.save(OUT,quality=86,alpha_quality=90,method=6,exact=True); h=Y1-Y0; print(out.size,os.path.getsize(OUT)//1024,'KB'); print('middle of the dial from the middle of the picture, in its heights:',round((CX-(X0+X1)/2)/h,4),round(((Y0+Y1)/2-CY)/h,4),'hole',round(2*HOLE*R/h,4),'dial',round(2*R/h,4))
