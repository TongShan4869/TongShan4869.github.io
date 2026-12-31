// Neural encoding of music and speech: a range of mountains made of answers from the brainstem. Far away every single one is rough; the nearer, the more of them are taken together, until waves I, III and V stand out.
// The shape is drawn after the textbook, it is not a recording
import { THREE, v } from '../gl.js';
import { World, NIGHT } from '../world.js';
const N = 58, M = 300;
export default async function () {
  const w = new World('abr'), u = { uSum: v(.55), uSpan: v(1), uTall: v(0) };
  w.paint(/* glsl */`uniform float uTall; void main(){ vec2 c=vec2(0.,mix(.13,.150,uTall)); float R=mix(.235,.172,uTall),d=length(p-c),e=fwidth(d),s=smoothstep(R+e,R-e,d); float L=.03+s*(.56-.30*smoothstep(.17,-.15,(p.y-c.y)*.235/R)); L+=.05*(fbm(p*5.+uTime*.03)-.5); gl_FragColor=vec4(print(L,p),1.); }`, u);
  const g = new THREE.InstancedBufferGeometry(), a = new Float32Array((M + 1) * 6), idx = []; for (let i = 0; i <= M; i++) { a.set([i / M, 1, 0, i / M, 0, 0], i * 6); if (i) { const o = i * 2; idx.push(o - 2, o - 1, o, o - 1, o + 1, o); } }
  g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setIndex(idx); g.setAttribute('row', new THREE.InstancedBufferAttribute(new Float32Array(N).map((_, i) => i), 1)); g.instanceCount = N;
  const m = new THREE.Mesh(g, w.ink(/* glsl */`attribute float row; uniform float uSum,uSpan,uTall; uniform highp sampler2D uNoise; varying float vH,vY,vX,vI,vC;
    float n1(float x,float s){ return textureLod(uNoise,vec2((x+.5)/512.,(s*7.+.5)/512.),0.).r-.5; }
    float hill(float x,float c,float s){ x=(x-c)/s; return exp(-x*x); }
    void main(){ float i=row/${(N - 1).toFixed(1)},x=position.x,ms=x*11.-1.2,calm=smoothstep(uSum-.42,uSum+.16,i);
      // I, III, V and the fall behind V; the small ones between them
      float c=.42*hill(ms,1.7,.24)+.16*hill(ms,2.8,.24)+.50*hill(ms,3.9,.32)+.30*hill(ms,5.0,.30)+1.05*hill(ms,5.85,.38)-.42*hill(ms,6.95,.50)+.20*hill(ms,8.4,.6);
      float t=uTime*.35,s=row+3.,r=n1(x*26.+s*13.+t*.8,s)*1.1+n1(x*61.-t*1.7+s*5.,s+20.)*.75+n1(x*140.+t*3.,s+40.)*.38; float env=smoothstep(0.,.10,x)*smoothstep(1.,.90,x); float grow=mix(.45,1.,uOpen);
      float h=(c*mix(.20,1.05,calm)*grow+r*mix(1.10,.05,calm)*(.75+.25*sin(uTime*.7+row)))*env*1.35; float z=-15.-pow(1.-i,1.35)*38.,W=(2.6-z*.30)*uSpan; vec3 q=vec3((x-.5)*2.*W,0.,z); float top=h,y=position.y>.5?top+.4:top-5.; vH=top; vY=y; vX=ms; vI=i; vC=c; q.y=y-4.1+(1.-i)*1.2+uTall*(1.9+3.0*(1.-i)); gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.); }`,
    /* glsl */`varying float vH,vY,vX,vI,vC; void main(){ float d=vH-vY,g=length(vec2(dFdx(d),dFdy(d))),px=d/max(g,1e-6),k=uPix*900.; float wide=mix(.75,1.5,vI)/k*1.0; wide=max(mix(.6,1.25,vI)*(1./(uPix*760.)),.55); float line=smoothstep(wide+.6,wide-.4,abs(px)),fill=step(0.,d); vec2 q=gl_FragCoord.xy*uPix; float glow=smoothstep(.2,1.,vC)*smoothstep(.35,.9,vI); vec3 body=print(.015+.20*glow*smoothstep(2.6,0.,d),q),k3=mix(mix(uInk,uPale,.25+.75*vI),uInk,glow*.0); vec3 col=mix(body,k3,line*mix(.45,1.,vI)); float a=max(fill,line); if(a<.004) discard; gl_FragColor=vec4(col*a,a); }`, u));
  m.frustumCulled = false; m.renderOrder = 1; w.scene.add(m); w.aside = .16; w.frame = (W, y) => { u.uSpan.value = Math.max(.42, Math.min(1.25, W * .62)); u.uTall.value = w.live * w.live * (3 - 2 * w.live) * Math.max(0, Math.min(1, (.80 - W / y) / .25)); };
  w.tick.push((t, dt) => { const to = w.sum ?? .55; u.uSum.value += (1.30 - 1.32 * to - u.uSum.value) * Math.min(1, dt * 4); }); return w;
}
