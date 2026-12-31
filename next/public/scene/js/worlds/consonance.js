// Consonance in midbrain neurons: two tones draw one line, the way Jules Lissajous did it with tuning forks in 1857. Simple ratios close into a quiet figure, all others never come to rest.
import { THREE, v } from '../gl.js';
import { World } from '../world.js';
const M = 2600;
export default async function () {
  const w = new World('consonance'), u = { uRatio: v(1.5), uTurn: v(0), uSize: v(.36), uWide: v(1.2) };
  w.paint(/* glsl */`void main(){ float r=length(p),e=fwidth(r),rings=0.; for(int i=1;i<6;i++){ float R=float(i)*.0935; rings=max(rings,smoothstep(e*1.1,0.,abs(r-R))); } float L=.02+.05*smoothstep(.6,0.,r)+rings*.17; L+=.04*(fbm(p*6.)-.5); gl_FragColor=vec4(print(L,p),1.); }`);
  const a = new Float32Array((M + 1) * 6), idx = []; for (let i = 0; i <= M; i++) { a.set([i / M, 1, 0, i / M, -1, 0], i * 6); if (i) { const o = i * 2; idx.push(o - 2, o - 1, o, o - 1, o + 1, o); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setIndex(idx);
  const mat = w.ink(/* glsl */`uniform float uRatio,uTurn,uSize,uWide; varying float vE,vS,vZ,vW;
    vec3 fig(float s){ float T=s*6.2831853*6.; vec3 q=vec3(sin(T*uRatio+uTurn),sin(T),cos(T*.5+uTurn*.31)*.55); float b=uTurn*.17+uLook.x*.5; q.xz=mat2(cos(b),-sin(b),sin(b),cos(b))*q.xz; float d=1./(1.+q.z*.28); return vec3(q.xy*d*uSize*mix(1.,.93,s),q.z); }
    void main(){ float s=position.x,wob=1.; vec3 A=fig(s),B=fig(s+.00035); vec2 t=normalize(B.xy-A.xy+1e-7); vZ=A.z*.5+.5; vS=s; float px=uPix,r=uWide*mix(1.5,.55,vZ)*(uPix>.0021?.72:1.)*max(1.,.0013/uPix*.8),wd=r+1.; vE=position.y*wd; vW=r; gl_Position=vec4((A.xy+vec2(uOff,uUp)+vec2(-t.y,t.x)*position.y*wd*px)*2./uFrame,0.,1.); }`,
    /* glsl */`varying float vE,vS,vZ,vW; void main(){ float a=clamp(vW-abs(vE)+.5,0.,1.); float head=fract(vS*3.-uTime*.22),lit=pow(head,3.); vec3 k=mix(uInk,uPale,smoothstep(.75,.15,vZ)); k=mix(k*mix(.42,1.,1.-vZ),uPale,lit*.6); a*=mix(.5,1.,uOpen); if(a<.004) discard; gl_FragColor=vec4(k*a,a); }`, u);
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 1; w.scene.add(m);
  w.ratio = 1.5; w.aside = .22; w.frame = (W, y) => { u.uSize.value = Math.min(.40 * y, .42 * W); }; w.tick.push((t, dt) => { u.uRatio.value += (w.ratio - u.uRatio.value) * Math.min(1, dt * 3); u.uTurn.value += dt * .42; }); return w;
}
