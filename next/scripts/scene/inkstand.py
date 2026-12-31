#!/usr/bin/env python3
"""The inkstand of the blog with a quill standing in it: two photographs made one (Susan B. Anthony's inkstand, NMAH-JN2013-1553, and a quill pen, NMAH-JN2014-3979).

    python3 inkstand.py NMAH-JN2013-1553.jpg inkstand_a.png NMAH-JN2014-3979.jpg quill_a.png ../../public/scene/tex/inkstand.webp

The two masks come from cut.py --matte (the quill with --crop .02,.26,.99,.66)
"""
import sys,os,numpy as np,cv2
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
STAND,STAND_A,QUILL,QUILL_A,OUT=sys.argv[1:6]
def piece(photo,matte,lo,hi,g,crop=None,edge=(.12,.76)):
    im=Image.open(photo).convert('RGB'); w,h=im.size
    if crop: im=im.crop((int(crop[0]*w),int(crop[1]*h),int(crop[2]*w),int(crop[3]*h)))
    im.thumbnail((2400,2400),Image.LANCZOS); c=np.asarray(im,np.float32)/255; a=np.asarray(Image.open(matte).convert('L').resize(im.size),np.float32)/255; l=c@np.array([.30,.59,.11],np.float32)
    a=np.clip((a-edge[0])/edge[1],0,1); L=np.sort(l[a>.95]); p,q=L[int(len(L)*lo)],L[int(len(L)*hi)]; l=np.clip((l-p)/(q-p),0,1)**g; return Image.merge('RGBA',[Image.fromarray((l*255).astype(np.uint8))]*3+[Image.fromarray((a*255).astype(np.uint8))])
K=piece(STAND,STAND_A,.004,.995,.72); Q=piece(QUILL,QUILL_A,.01,.99,1.05,(.02,.26,.99,.66)); W,H=K.size; up=900; Z=Image.new('RGBA',(W,H+up),(0,0,0,0))
# the quill: nib down in the round recess in the middle of the stand, its feather leaning to the right
Q=Q.crop(Q.getchannel('A').getbbox()); s=.70; Q=Q.resize((round(Q.width*s),round(Q.height*s)),Image.LANCZOS); ang=-66.; w,h=Q.size; nib=np.array([w*.995,h*.60]); R=Q.rotate(ang,expand=True,resample=Image.BICUBIC); t=np.radians(-ang); c=np.array([w/2,h/2]); d=nib-c; e=np.array([d[0]*np.cos(t)-d[1]*np.sin(t),d[0]*np.sin(t)+d[1]*np.cos(t)])+np.array(R.size)/2
at=np.array([1190.,775.+up]); Z.alpha_composite(K,(0,up)); L=Image.new('RGBA',Z.size,(0,0,0,0)); L.paste(R,(int(at[0]-e[0]),int(at[1]-e[1])))
# the part of the quill that is behind the handle and down in the recess is hidden
m=np.asarray(L.getchannel('A'),np.float32)/255; ka=np.asarray(Z.getchannel('A'),np.float32)/255; kl=np.asarray(Z.convert('RGB'),np.float32)[...,0]/255; y,x=np.mgrid[0:Z.height,0:Z.width]
bar=(ka>.4)&(y>up+330)&(y<up+500)&(x>820)&(x<1560); m=np.where(bar,0,m); deep=np.clip((at[1]-6-y)/10,0,1); m=m*deep; L.putalpha(Image.fromarray((m*255).astype(np.uint8))); 
Z.alpha_composite(L); a=np.asarray(Z.getchannel('A')); ys,xs=np.where(a>20); p=6; Z=Z.crop((max(xs.min()-p,0),max(ys.min()-p,0),min(xs.max()+p,Z.width),min(ys.max()+p,Z.height))); HH=1100; Z=Z.resize((round(Z.width*HH/Z.height),HH),Image.LANCZOS); Z.save(OUT,quality=84,alpha_quality=88,method=6,exact=True); print(Z.size,os.path.getsize(OUT)//1024,'KB')
