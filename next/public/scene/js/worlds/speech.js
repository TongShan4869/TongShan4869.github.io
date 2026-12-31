// Speech in noise: snow on a screen, and somebody talks behind it. The bundle of lines in the middle is how loud a sentence is from moment to moment, upwards and downwards, so that it opens and closes like a mouth.
// How well it can be made out is up to whoever watches: clear 0 = nothing but snow, 1 = nothing but the voice
import { v } from '../gl.js';
import { World } from '../world.js';
export default async function () {
  const w = new World('speech'), u = { uClear: v(.55) }; w.clear = .55; w.aside = .16;
  w.paint(/* glsl */`uniform float uClear;
  float loud(float t){ float s=max(0.,sin(t*7.3)+.35*sin(t*12.7+1.)+.25*sin(t*3.1)); return s*smoothstep(-.75,-.1,sin(t*.62)+.55); }
  void main(){ vec2 q=p; float px=max(uPix*1.7,.0022),wide=min(uLay.x*.40,.74); vec2 cell=floor(q/px); float tick=floor(uTime*14.),snow=h21(cell+vec2(tick*37.,tick*91.)),band=smoothstep(.0,.5,fbm(vec2(q.y*3.+uTime*.7,uTime*.2)));
    float L=pow(snow,mix(1.6,4.6,uClear))*mix(1.02,.86,uClear)*mix(.80,1.,band);
    // the voice: lines one inside the other, from corner to corner
    float x=q.x/wide,e0=max(0.,1.-x*x),a=.20+.62*loud(uTime),half_=pow(e0,1.3)*(.07+.40*a);
    float wave=(vn(vec2(q.x*8.+uTime*1.1,3.5))-.5)*.62+(vn(vec2(q.x*21.-uTime*2.3,9.5))-.5)*.34+(vn(vec2(q.x*47.+uTime*3.1,17.5))-.5)*.16,y=q.y+wave*half_*(.35+.9*a);
    float k=y/max(half_,1e-4)*5.,w=max(fwidth(k),1e-4),in_=smoothstep(5.+w,5.-w,abs(k))*smoothstep(.0,.05,e0),d=abs(fract(k+.5)-.5)/w,far=abs(floor(k+.5))/5.;
    float thick=max(1.,.0016/uPix)*mix(1.25,.70,far),line=smoothstep(thick+.7,thick-.5,d)*smoothstep(.9,.3,w*thick)*step(far,1.),see=min(1.,.40+uClear)*mix(1.,.55+.45*step(.9*(1.-uClear),h21(cell+tick)),.35+.65*far);
    L=mix(L,L*.16,in_*mix(.55,1.,uClear)); L=mix(L,mix(1.02,.56,far*far),line*smoothstep(.0,.03,e0)*see);
    // the picture rolls a little, and it is made of lines
    float roll=smoothstep(.02,0.,abs(fract(q.y*.7-uTime*.11)-.5)-.03); L*=1.-.22*roll; L*=.94+.06*sin(q.y/px*3.14159); gl_FragColor=vec4(print(L,q),1.); }`, u);
  w.tick.push((t, dt) => { u.uClear.value += (w.clear - u.uClear.value) * Math.min(1, dt * 3); }); return w;
}
