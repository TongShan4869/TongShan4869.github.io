// The few kinds of ink and paper everything is made of: grey cut-out photographs, big letters, thin shapes drawn by formula, the sheet itself.
import { THREE, U, NOISE, INK, v, c } from './gl.js';

export const PRINT = { transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
const HEAD = NOISE + 'uniform float uTime,uPx; uniform vec2 uRes; uniform vec3 uInk,uLine,uPaper,uCoal;\n';
// colours leave every shader already multiplied by their alpha
export const mat = (vs, fs, uniforms = {}, extra = {}) => new THREE.ShaderMaterial({ ...PRINT, ...extra, vertexShader: vs, fragmentShader: HEAD + fs, uniforms: { uTime: U.time, uRes: U.res, uPx: U.px, uInk: U.ink, uLine: U.line, uPaper: U.paper, uCoal: U.coal, ...uniforms } });
// what comes close to the eye fades instead of being cut by the lens
export const VS = /* glsl */`varying vec2 vUv,vP; varying float vNear; varying vec3 vEye; uniform float uTime,uSway,uPhase;
void main(){ vUv=uv; vP=position.xy; vec3 p=position; float b=uv.y*uv.y; p.x+=uSway*b*(sin(uTime*.55+uPhase)+.35*sin(uTime*1.27+uPhase*2.1)); vec4 m=modelViewMatrix*vec4(p,1.); vEye=m.xyz; vNear=smoothstep(.6,4.,-m.z); gl_Position=projectionMatrix*m; }`;

// ---- what lies behind a point, seen from the eye. A line of big letters is kept as a picture (figure in letters.js); whoever prints over it asks it here and changes its ink where the two meet
export const BEHIND = /* glsl */`uniform sampler2D uFig[2]; uniform mat4 uTo[2]; uniform vec2 uHas;
float seen(sampler2D fig,mat4 to,vec3 eye){ vec3 o=to[3].xyz,d=mat3(to)*eye; vec2 q=o.xy-d.xy*o.z/d.z; float w=max(1.,.7/(fwidth(q.y)*float(textureSize(fig,0).y))); return clamp((texture2D(fig,q,-.8).r-.5)*w+.5,0.,1.)*step(0.,q.x)*step(q.x,1.)*step(0.,q.y)*step(q.y,1.); }
float behind(int n,vec3 eye){ return n==0?(uHas.x>.5?seen(uFig[0],uTo[0],eye):0.):(uHas.y>.5?seen(uFig[1],uTo[1],eye):0.); }`;
const back = new THREE.Matrix4(), blank = new THREE.DataTexture(new Uint8Array([0]), 1, 1, THREE.RedFormat); blank.needsUpdate = true;
// two lines of letters at the most: 0 = the coloured one, 1 = the black one. add(n, {map, at}, object, size) with size = one capital height of that object in its own units
export class Behind {
  constructor() { this.list = []; this.uniforms = { uFig: v([blank, blank]), uTo: v([new THREE.Matrix4(), new THREE.Matrix4()]), uHas: v(new THREE.Vector2()) }; this.frame = -1; }
  add(n, { map, at }, o, size) { this.list.push({ n, o, at: at.map(q => q * size) }); this.uniforms.uFig.value[n] = map; this.uniforms.uHas.value.setComponent(n, 1); }
  look(cam) { for (const { n, o, at: [x, y, w, h] } of this.list) this.uniforms.uTo.value[n].makeScale(1 / w, 1 / h, 1).multiply(back.makeTranslation(-x, -y, 0)).multiply(back.copy(o.matrixWorld).invert()).multiply(cam.matrixWorld); }
}

// ---- big letters, a little worn. on = the ink they change to where they cross the coloured line
export function letter({ col, on, behind, alpha = 1 } = {}) {
  return mat(VS, (behind ? BEHIND : '') + /* glsl */`varying vec2 vP; varying float vNear; varying vec3 vEye; uniform vec3 uCol,uOn; uniform float uAlpha;
  void main(){ float a=uAlpha*vNear,n=stick(vP*2.2); a*=1.-.55*smoothstep(.90,.97,n)*smoothstep(.42,.62,fbm(vP*.026)); if(a<.003) discard; vec3 k=uCol; ${behind ? 'k=mix(k,uOn,behind(0,vEye));' : ''} gl_FragColor=vec4(k*a,a); }`,
  { uCol: col ? c(col) : U.ink, uOn: c(on ?? INK.on), uAlpha: v(alpha), uSway: v(0), uPhase: v(0), ...(behind?.uniforms ?? {}) });
}

// ---- grey cut-out photographs. flat = printed in one ink; cut = [left, right] of the picture that is shown, 0..1
export function cutout(map, o = {}) {
  return mat(VS, /* glsl */`varying vec2 vUv; varying float vNear; uniform sampler2D map; uniform vec2 uSize,uFoot,uCut; uniform vec3 uShadow,uLight; uniform float uFade,uGrain,uGain,uLift,uGamma,uAlpha,uFlat;
  void main(){ vec4 t=texture2D(map,vUv); float a=t.a*step(uCut.x,vUv.x)*step(vUv.x,uCut.y),L=pow(clamp(t.r,0.,1.),uGamma); L=(L-.5)*uGain+.5+uLift; float g=stick(vUv*uSize/uPx)-.5; L=clamp(L+g*uGrain*(.18+.82*smoothstep(0.,.45,L)*smoothstep(1.,.5,L)),0.,1.);
    vec3 k=mix(uShadow,uLight,L); k=mix(k,mix(uInk,vec3(1.),L*.9),uFlat); k=mix(k,uPaper,uFade); a*=uAlpha*vNear; if(uFoot.y>0.) a*=smoothstep(uFoot.x,uFoot.y,vUv.y+(fbm(vUv*uSize/uSize.y*5.)-.5)*(uFoot.y-uFoot.x)*.7); if(a<.003) discard; gl_FragColor=vec4(k*a,a); }`,
  { map: v(map), uSize: v(new THREE.Vector2(map.userData.w, map.userData.h)), uFoot: v(new THREE.Vector2(...(o.foot ?? [0, 0]))), uCut: v(new THREE.Vector2(...(o.cut ?? [-1, 2]))), uShadow: c(o.shadow ?? INK.coal), uLight: c(o.light ?? '#fafafb'), uFade: v(o.fade ?? 0), uGrain: v(o.grain ?? .26), uGain: v(o.gain ?? 1.1), uLift: v(o.lift ?? .02), uGamma: v(o.gamma ?? 1), uAlpha: v(o.alpha ?? 1), uFlat: v(o.flat ?? 0), uSway: v(o.sway ?? 0), uPhase: v(o.phase ?? 0) });
}

// ---- flat shapes drawn by formula, sharp at any distance. The plane is 2 x 2, p runs from -1 to 1
const SHAPE = {
  // a four-point star between four circles; its points run out into hairlines
  star: `vec2 q=abs(p); float d=length(q-vec2(1.))-1.,w=fwidth(d); a=smoothstep(0.,w*1.2,d)*step(q.x,1.)*step(q.y,1.); if(uHollow>.5){ float e=abs(d); a=(1.-smoothstep(w*.6*uPx*uHollow,w*.6*uPx*uHollow+w,e))*step(max(q.x,q.y),1.); }`,
  disc: `float r=length(p),w=fwidth(r); a=1.-smoothstep(1.-w,1.,r);`,
  ring: `float r=length(p),w=fwidth(r),h=uPx*uWide*.5*w; a=smoothstep(h+w*.6,h-w*.4,abs(r-(1.-h-w))); if(uDash>0.){float t=atan(p.y,p.x)/6.2831853+uTime*uSpin,k=fract(t*uDash),fw=min(fwidth(t*uDash),.2); a*=smoothstep(0.,fw,k)*smoothstep(.56+fw,.56,k);}`,
  hair: `float w=fwidth(p.y); a=smoothstep(uPx*uWide*.5+.6,uPx*uWide*.5-.4,abs(p.y)/w)*smoothstep(1.,.9,abs(p.x));`,
  // rings of sound running outwards
  ripple: `float r=length(p),k=r*uN-uTime*uSpin,w=fwidth(k); a=smoothstep(uPx*uWide*.5*w+w*.7,uPx*uWide*.5*w-w*.3,abs(fract(k)-.5))*smoothstep(1.,.35,r)*smoothstep(uFrom,uFrom+.12,r)*smoothstep(uTop,uTop-.06,p.y);`,
  // thin rings round one middle, each at its own distance, so that they never cross: uR = up to six of them in halves of the plane, a negative one is dashed. A bead runs along every full one
  orbits: `float r=length(p),px=length(vec2(dFdx(p.x),dFdy(p.y))),th=atan(p.y,p.x),hw=uPx*uWide*.5*px;
    for(int i=0;i<6;i++){ float R=abs(uR[i]); if(R<.0001) continue; float f=float(i),l=smoothstep(hw+px*.7,hw-px*.3,abs(r-R)); if(uR[i]<0.) l*=step(fract(th*R*uN),.5);
      if(uHollow>0.&&uR[i]>0.){ float u=fract(h21(vec2(f,3.))+uTime*uSpin*(.7+.6*h21(vec2(f,7.)))),b=6.2831853*(uM+uDash*(1.-u)),B=uHollow*uPx*px; l=max(l,smoothstep(B+px*.6,B-px*.6,length(p-R*vec2(cos(b),sin(b))))*smoothstep(0.,.05,u)*smoothstep(1.,.95,u)); } a=max(a,l*mix(1.,1.-uGlow,smoothstep(uFrom,1.,R))); } a*=smoothstep(uTop,uTop-.05,p.y)*smoothstep(uTo,uTo-.22,p.x)*smoothstep(uFoot,uFoot+.22,p.y);`,
  // nested frames running outwards, one inside the other
  frames: `vec2 q=abs(p); float d=max(q.x,q.y),k=log2(max(d,1e-3))*uN-uTime*uSpin,w=fwidth(k); a=smoothstep(uPx*uWide*.5*w+w*.7,uPx*uWide*.5*w-w*.3,abs(fract(k)-.5))*smoothstep(1.,.6,d)*smoothstep(uFrom,uFrom+.06,d);`,
  // rays round a middle: uN of them from uFrom outwards, most stay short, a few run far and end in a bead
  rays: `float r=length(p),t=atan(p.y,p.x)/6.2831853+uTime*uSpin,g=t*uN,j=mod(floor(g),uN),x=fract(g)-.5-(h21(vec2(j,5.))-.5)*.56,px=length(vec2(dFdx(p.x),dFdy(p.y))),w=px*uN/6.2831853/max(r,.02); float e=h21(vec2(j,7.)),top=mix(.97,uFrom+.07+(.90-uFrom)*pow(e,1.9),uGlow),lit=.55+.45*h21(vec2(j,3.)),keep=smoothstep(uTo,uTo-.12,p.y);
    a=smoothstep(uPx*uWide*.5*w+w*.6,uPx*uWide*.5*w-w*.4,abs(x))*smoothstep(uFrom,uFrom+.04,r)*smoothstep(top,top-px,r)*lit; float R=uHollow*.011*(.6+.8*h21(vec2(j,11.)))*step(.45,h21(vec2(j,13.))); a=max(a,smoothstep(R+px,R-px*.4,length(vec2(x*6.2831853/uN*r,r-top)))*step(.002,R))*keep;`,
  scale: `float g=(p.x*.5+.5)*uN,k=abs(fract(g+.5)-.5),w=fwidth(g),j=floor(g+.5); float big=step(mod(j,10.),.5),mid=step(mod(j,5.),.5); a=smoothstep(uPx*uWide*.5*w+w*.6,uPx*uWide*.5*w-w*.4,k)*step(-p.y,mix(mix(-.35,.25,mid),1.,big));`,
};
export function shape(kind, o = {}) {
  return mat(VS, /* glsl */`varying vec2 vUv,vP; varying float vNear; uniform vec3 uCol; uniform float uHollow,uWide,uDash,uSpin,uAlpha,uFrom,uTo,uTop,uFoot,uGlow,uN,uM; uniform float uR[6];
  void main(){ vec2 p=vP; float a=0.; ${SHAPE[kind]} a*=uAlpha*vNear; if(a<.003) discard; gl_FragColor=vec4(uCol*a,a); }`,
  { uCol: o.col ? c(o.col) : U.line, uHollow: v(o.hollow ?? 0), uWide: v(o.wide ?? 1.1), uDash: v(o.dash ?? 0), uSpin: v(o.spin ?? 0), uAlpha: v(o.alpha ?? 1), uFrom: v(o.from ?? 0), uTo: v(o.to ?? 3), uTop: v(o.top ?? 9), uFoot: v(o.foot ?? -9), uR: v([0, 1, 2, 3, 4, 5].map(i => o.rings?.[i] ?? 0)), uGlow: v(o.glow ?? 0), uN: v(o.n ?? 12), uM: v(o.m ?? 0), uSway: v(0), uPhase: v(0) });
}

// ---- the sheet everything is printed on, and a last pass of paper tooth over everything
const two = new THREE.PlaneGeometry(2, 2);
export function ground() {
  const m = new THREE.Mesh(two, new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vUv;uniform vec2 uFrame;void main(){vUv=vec2((uv.x-.5)*uFrame.x+.5,uv.y*uFrame.y);gl_Position=vec4(position.xy,1.,1.);}',
    fragmentShader: NOISE + 'varying vec2 vUv;uniform vec3 uPaper;uniform vec2 uSlide;void main(){ vec2 p=(vUv-.5)*vec2(1.7777,1.); float m=fbm((p+uSlide)*2.2+3.)-.5; gl_FragColor=vec4(uPaper*(1.+.03*m)+vec3(.014)*(1.-smoothstep(.1,.9,length(p-vec2(-.1,.12)))),1.); }', uniforms: { uFrame: U.frame, uPaper: U.paper, uSlide: U.slide } }));
  m.frustumCulled = false; m.renderOrder = -1e6; m.name = 'ground'; return m;
}
export function tooth(strength = .045) {
  const m = new THREE.Mesh(two, new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: NOISE + 'uniform float uPx,uK;void main(){vec2 p=gl_FragCoord.xy/uPx;float g=h21(floor(p*1.6))-.5,f=vn(p*.42)*.6+vn(p.yx*.15+7.)*.4-.5,m=fbm(p*.006)-.5; gl_FragColor=vec4(vec3(1.-uK*.35+g*uK*1.5+f*uK*.6+m*uK*.9),1.);}', uniforms: { uPx: U.px, uK: v(strength) } }));
  m.frustumCulled = false; m.renderOrder = 1e6; m.name = 'tooth'; return m;
}

// ---- a seal: the name cut into a stone and stamped, white signs on the colour of the page. Its edge is worn, the ink a little uneven. The plane is 2 x 2
export function seal(map, tall) {
  return mat(VS, /* glsl */`varying vec2 vP; varying float vNear; uniform sampler2D uMap; uniform float uAlpha,uTall; float box(vec2 q,vec2 b,float r){ q=abs(q)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
  void main(){ vec2 P=vP*vec2(1.,uTall); float n=fbm(P*3.1+4.)-.5,m=fbm(P*11.)-.5,d=box(P,vec2(.93,uTall-.07),.16)+n*.10+m*.06,e=fwidth(d); float a=smoothstep(e,-e,d),t=texture2D(uMap,vP*.5+.5,-.7).r,w=fwidth(t)*.7+.05; t=smoothstep(.5-w,.5+w,t+m*.22); float worn=smoothstep(.62,.72,fbm(P*5.+9.))*.75; a*=(1.-t)*(1.-worn)*uAlpha*vNear; if(a<.004) discard; gl_FragColor=vec4(uLine*a,a); }`, { uMap: v(map), uTall: v(tall), uAlpha: v(1), uSway: v(0), uPhase: v(0) });
}
