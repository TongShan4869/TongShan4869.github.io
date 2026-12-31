#!/usr/bin/env python3
"""The nerve cell of the first view, grown like a drawing by Ramon y Cajal: a few stems follow a way that is given, their side branches find their own and keep clear of each other.

    pip install numpy
    python3 cell.py ../../public/scene/cell.json [seed]

All lengths in screen heights, 0,0 = the middle of the window, y upwards; d = how far away a point lies (the page puts it there without changing how it looks from the first place).
The stems are written as they lie in a window of 1512 x 754, see below. public/scene/js/neuron.js reads the file
"""
import base64,json,math,sys
import numpy as np
out=sys.argv[1]; seed=int(sys.argv[2]) if len(sys.argv)>2 else 11
def spline(P,step):
    P=np.asarray(P,float); Q=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]]); out=[]
    for i in range(1,len(Q)-2):
        a,b,c,d=Q[i-1:i+3]; n=max(2,int(np.linalg.norm((c-b)[:2])/step)); t=np.linspace(0,1,n,endpoint=False)[:,None]; out.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t**2+(-a+3*b-3*c+d)*t**3))
    return np.vstack(out+[P[-1:]])
def grow(stems,alive,seed=1,step=.004,gap=.026,stopgap=.0105,noise=.085,maxorder=5,fork=(.055,.13),angle=(24,46),total=16000,curl=.0):
    """stems: dict(way=[(x,y,d)…], side=mean distance between side branches, long=how long these get, first=bare beginning, dz=how far side branches leave in depth)"""
    r=np.random.default_rng(seed); pts=[]; par=[]; own=[]; stem=[]; G={}; cells=.02
    key=lambda x,y:(int(math.floor(x/cells)),int(math.floor(y/cells)))
    def add(p,q,b,s): i=len(pts); pts.append(p); par.append(q); own.append(b); stem.append(s); G.setdefault(key(p[0],p[1]),[]).append(i); return i
    root=add(np.array(stems[0]['way'][0],float),-1,-1,0); tips=[]; nb=0; born={}
    # the stems first, all of them, so that the others make way for them
    for s,q in enumerate(stems):
        C=spline(q['way'],step); wob=r.uniform(0,6.28,3); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(C[:,:2],axis=0),axis=1))]; T=np.gradient(C[:,:2],axis=0); T/=np.linalg.norm(T,axis=1)[:,None]+1e-9; N=np.c_[-T[:,1],T[:,0]]; w=q.get('wob',.006)*np.minimum(L/.12,1)
        C[:,:2]+=N*(w*(np.sin(L*23+wob[0])+.5*np.sin(L*47+wob[1])+.22*np.sin(L*97+wob[2])))[:,None]
        last=root; nxt=q.get('first',.06)+r.uniform(0,.03); side=r.choice([-1,1]); b=nb; nb+=1; end=L[-1]
        for i in range(1,len(C)):
            last=add(C[i].copy(),last,b,s); t=T[i]
            if L[i]>nxt and end-L[i]>.02 and q.get('side'):
                a=math.radians(r.uniform(*q.get('open',(34,62))))*side; side=-side if r.random()<.82 else side; c,e=math.cos(a),math.sin(a); d=np.array([c*t[0]-e*t[1],e*t[0]+c*t[1]]); far=1-.45*L[i]/end
                tips.append(dict(d=d,last=last,left=q['long']*r.uniform(.45,1.1)*far,order=1,next=r.uniform(*fork),b=nb,s=s,z=r.normal()*q.get('dz',6),run=0)); born[nb]=(b,last); nb+=1; nxt=L[i]+q['side']*r.uniform(.6,1.45)
        t=T[-1]                                                                 # its end is a fork
        for a in (r.uniform(12,28),-r.uniform(12,28)):
            c,e=math.cos(math.radians(a)),math.sin(math.radians(a)); tips.append(dict(d=np.array([c*t[0]-e*t[1],e*t[0]+c*t[1]]),last=last,left=q.get('tail',.10)*r.uniform(.7,1.1),order=1,next=r.uniform(*fork)*.7,b=nb,s=s,z=r.normal()*q.get('dz',6),run=0)); nb+=1
    while tips and len(pts)<total:
        new=[]
        for T in tips:
            p=pts[T['last']]; x,y=p[0],p[1]; ph=T.setdefault('ph',(r.uniform(0,6.28),r.uniform(22,44),r.uniform(.03,.08),r.normal()*.012)); v=T['d'].copy(); v=v+np.array([-v[1],v[0]])*(ph[2]*math.sin(T['run']*ph[1]+ph[0])+ph[3]+curl)
            kx,ky=key(x,y); push=np.zeros(2); close=9.
            for i in range(kx-3,kx+4):
                for j in range(ky-3,ky+4):
                    for m in G.get((i,j),()):
                        if own[m]==T['b'] or own[m]==-1: continue
                        q=pts[m][:2]-p[:2]; h=math.hypot(*q)
                        if h<1e-9: continue
                        if T['run']<.02 and h<.02: continue
                        ahead=(q@T['d'])/h
                        if h<gap*2 and ahead>-.35: push-=q/h*max(0,(gap*2-h)/(gap*2))**2
                        if ahead>.2 and h<close: close=h
            n=np.linalg.norm(push)
            if n>1: push/=n
            v=v+push*.17+r.normal(size=2)*noise; v/=np.linalg.norm(v)
            if close<stopgap or not alive(x,y) or T['left']<=0: continue
            T['last']=add(np.array([x+v[0]*step,y+v[1]*step,p[2]+T['z']*step]),T['last'],T['b'],T['s']); T['d']=v; T['left']-=step; T['run']+=step
            if T['run']>T['next'] and T['order']<maxorder and T['left']>.03:
                a1=math.radians(r.uniform(*angle)); s=r.choice([-1,1]); u=r.uniform(.2,.6); near=T['last']
                for q,l in((s*a1*u,T['left']*r.uniform(.85,1.)),(-s*a1*(1.3-u),T['left']*r.uniform(.5,.95))):
                    c,e=math.cos(q),math.sin(q); new.append(dict(d=np.array([c*v[0]-e*v[1],e*v[0]+c*v[1]]),last=near,left=l,order=T['order']+1,next=r.uniform(*fork)*(1+.12*T['order']),b=nb,s=T['s'],z=T['z']+r.normal()*3,run=0)); born[nb]=(T['b'],near); nb+=1
                continue
            new.append(T)
        tips=new
    return np.array(pts),np.array(par),np.array(stem)
def tubes(P,par,stem,tip=.00085,expo=1.9,cap=.0125,minlen=.014,step=.006,body=.026,neck=.030):
    n=len(P); kids=[[] for _ in range(n)]
    for i in range(1,n): kids[par[i]].append(i)
    xy=P[:,:2]; long=np.zeros(n)
    for i in range(n-1,0,-1): long[par[i]]=max(long[par[i]],long[i]+np.linalg.norm(xy[i]-xy[par[i]]))
    dead=np.zeros(n,bool)
    for i in range(1,n):
        if dead[par[i]] or (len(kids[par[i]])>1 and long[i]<minlen and long[i]<max(long[k] for k in kids[par[i]])): dead[i]=True
    kids=[[k for k in ks if not dead[k]] for ks in kids]; w=np.zeros(n); t0=tip**expo
    for i in range(n-1,-1,-1):
        if not dead[i]: w[i]=(sum(w[k] for k in kids[i]) if kids[i] else t0)+t0*.010
    rad=np.minimum(w**(1/expo),cap); dist=np.zeros(n)
    for i in range(1,n): dist[i]=dist[par[i]]+np.linalg.norm(xy[i]-xy[par[i]])
    # where a stem grows out of the body it is wide, and narrows quickly
    rad=np.maximum(rad,body*np.exp(-(dist/neck)**1.15))
    out=[]; st=[(k,0) for k in kids[0]]
    while st:
        i,p0=st.pop(); ch=[p0,i]
        while kids[i]:
            ks=sorted(kids[i],key=lambda k:-w[k]); st+=[(k,i) for k in ks[1:]]; i=ks[0]; ch.append(i)
        out.append(np.array(ch))
    res=[]
    for c in out:
        R=rad[c].copy()
        if c[0]!=0: R[0]=min(R[0],R[1]*1.3)
        k=min(11,len(R)//2*2-1)
        if k>=3: R=np.convolve(np.pad(R,k//2,mode='edge'),np.ones(k)/k,'valid')
        X=np.c_[P[c],R,dist[c]]
        if len(c)>7: X=X[np.r_[0:len(X)-1:3,len(X)-1]]
        X=spline(X,step) if len(c)>2 else X; X[:,3]=np.maximum(X[:,3],tip*.8); X[-3:,3]*=np.array([.9,.7,.3])[-len(X[-3:]):]
        res.append((X,int(stem[c[-1]])))
    return res
def spines(T,r,every=.0075,thick=.0042):
    """little thorns on the thinner branches, where other cells dock on"""
    out=[]
    for X,s in T:
        if len(X)<9: continue
        D=np.gradient(X[:,:2],axis=0); D/=np.linalg.norm(D,axis=1)[:,None]+1e-9; l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(X[:,:2],axis=0),axis=1))]; at=.02
        while at<l[-1]-.012:
            j=int(np.searchsorted(l,at)); at+=max(every*.4,r.exponential(every))
            if X[j,3]>thick or X[j,4]<.07: continue
            n=np.array([-D[j,1],D[j,0]])*r.choice([-1,1]); n=n+D[j]*r.normal()*.35; n/=np.linalg.norm(n); h=r.uniform(.0030,.0062); a=X[j,:2]; b=a+n*(X[j,3]+h); m=(a+b)/2; k=r.uniform(.8,1.25)
            out.append((np.c_[np.array([a,m,b-n*.0009,b,b+n*.0009]),np.full(5,X[j,2]),np.array([.0007,.00055,.0009,.0013*k,.0004]),np.full(5,X[j,4])],s))
    return out

# ---- this cell
q=lambda x,y,d=41:((x-756)/754,(377-y)/754,d)                                  # places in a window of 1512 x 754
B=(598,486)
way=lambda *p:[q(*B,41)]+[q(*a) for a in p]
stems=[
 # through & and into D, the strongest one
 dict(way=way((640,540,40),(700,560,39),(776,550,39),(856,508,40),(930,452,41),(1010,404,43),(1090,384,46),(1172,346,49),(1250,284,51),(1330,214,51)),side=.066,long=.27,first=.10,dz=7,tail=.12,wob=.0045),
 # left over R's leg and through R
 dict(way=way((556,456,40),(500,420,39),(436,384,37),(364,362,34),(290,344,31),(206,316,28),(112,296,26)),side=.054,long=.24,first=.07,dz=8,tail=.10,wob=.0045),
 # up through & and out between the two names
 dict(way=way((616,440,40),(646,386,39),(694,332,38),(738,276,37),(764,206,36),(768,130,35),(746,64,34)),side=.085,long=.22,first=.13,dz=6,tail=.11,wob=.0045),
 # down left, over the foot of R
 dict(way=way((566,526,41),(520,566,39),(456,598,36),(378,614,33),(300,612,31)),side=.050,long=.18,first=.07,dz=7,tail=.09,wob=.0045),
 # short ones round the body
 dict(way=way((582,430,42),(560,376,43),(524,326,44),(480,292,45)),side=.045,long=.15,first=.06,dz=6,tail=.08,wob=.004),
 dict(way=way((612,552,40),(606,612,38),(622,662,37),(610,706,35)),side=.050,long=.14,first=.06,dz=7,tail=.07,wob=.004),
]
px=lambda x,y:(x*754+756,377-y*754)
def alive(x,y):
    X,Y=px(x,y); return -.99<x<.97 and -.47<y<.475 and not (712<X<1112 and 566<Y<760) and not (X>1080 and Y>400)

P,par,st=grow(stems,alive,seed=seed,noise=.05,fork=(.045,.11),angle=(26,50)); T=tubes(P,par,st,tip=.0008,cap=.0118,body=.027,neck=.034); r=np.random.default_rng(seed+9); T+=spines(T,r,every=.011,thick=.0036)
X=np.vstack([t for t,_ in T]); n=np.array([len(t) for t,_ in T]); print(len(T),'branches',len(X),'points','d',X[:,2].min().round(1),X[:,2].max().round(1),'r',X[:,3].min(),X[:,3].max(),'long',X[:,4].max())
# head: number of branches; per branch its points and its stem; then x, y, d, radius, distance from the body as whole numbers
K=np.array([12000,12000,500,400000,12000]); D=np.clip(np.round(X*K),-32767,32767).astype('<i2')
raw=np.array([len(T)]+[v for t,s in T for v in (len(t),s)],'<i2').tobytes()+D.tobytes()
with open(out,'w') as f: json.dump(base64.b64encode(raw).decode(),f)      # as text, because not every host passes on a file of bare numbers
