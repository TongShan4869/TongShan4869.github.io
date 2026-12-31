// Chimeric music: two punched tapes wind round each other like the two strands of a gene. Every rung between them is one note, half of it from the one melody (how high), half from the other (when).
import { THREE, v } from '../gl.js';
import { World } from '../world.js';
const M = 420, TURNS = 5, LONG = 34;
export default async function () {
  const w = new World('chimera'), u = { uAxis: v(1.5708), uGo: v(0), uFar: v(13), uNote: v([0, 1, 2, 3, 4, 5].map(() => new THREE.Vector2(-99, 0))) };
  w.paint(/* glsl */`void main(){ float r=length(p*vec2(.8,1.)); float L=.05+.10*smoothstep(.75,.0,r)+.05*(fbm(p*4.+vec2(0.,uTime*.02))-.5); gl_FragColor=vec4(print(L,p),1.); }`);
  const spin = /* glsl */`uniform float uAxis,uGo,uFar; const float K=${(TURNS * 6.2831853 / LONG).toFixed(5)};
    vec3 at(float s,float strand,float out_){ float th=s*K+uTime*.35+strand*3.14159*.86; return vec3(cos(th)*2.35*out_,s,sin(th)*2.35*out_); }
    vec4 eye(vec3 q){ float c=cos(uAxis-1.5707963),n=sin(uAxis-1.5707963); q.xy=mat2(c,n,-n,c)*q.xy; q.z-=uFar; q.xy+=uLook*uLive*.35; return modelViewMatrix*vec4(q,1.); }`;
  // the tapes
  const a = [], idx = []; for (let i = 0; i <= M; i++) { a.push(i / M, -1, 0, i / M, 1, 0); if (i) { const o = i * 2; idx.push(o - 2, o - 1, o, o - 1, o + 1, o); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(a), 3)); g.setIndex(idx);
  const tape = (strand, side) => { const m = new THREE.Mesh(g, w.ink(spin + /* glsl */`varying vec2 vT; varying float vZ,vF; void main(){ float s=(position.x-.5)*${LONG.toFixed(1)}; vec3 c=at(s,${strand.toFixed(1)},1.),t=normalize(at(s+.02,${strand.toFixed(1)},1.)-c),o=normalize(vec3(c.x,0.,c.z)),b=normalize(cross(t,o)); vec3 q=c+b*position.y*.62; vT=vec2(s,position.y); vZ=c.z; vF=dot(normalize(vec3(0.,0.,1.)),o); gl_Position=projectionMatrix*eye(q); }`,
    /* glsl */`uniform float uGo; varying vec2 vT; varying float vZ,vF; void main(){ if(${side < 0 ? 'vZ>=0.' : 'vZ<0.'}) discard; float s=vT.x+uGo*${strand ? '-1.' : '1.'},y=vT.y,e=fwidth(y); float n=floor(s*2.2),f=fract(s*2.2),lane=floor(h21(vec2(n,${(strand * 9 + 2).toFixed(1)}))*6.),yy=(y*.86+1.)*3.-lane; float hole=step(.30,h21(vec2(n,${(strand * 5 + 4).toFixed(1)})))*step(.16,f)*step(f,.72)*step(.22,yy)*step(yy,.78); float sp=step(abs(abs(y)-.90),.045)*step(abs(fract(s*4.4)-.5),.16); if(hole+sp>.5) discard;
      float L=${strand ? '.97' : '.52'},back=step(vF,0.); L*=mix(1.,.60,back)*mix(.55,1.,smoothstep(-2.4,2.4,vZ)); L-=.22*smoothstep(.965-e,.965+e,abs(y)); gl_FragColor=vec4(print(L,vec2(vT.x,vT.y)*.05),1.); }`, u)); m.frustumCulled = false; m.renderOrder = side < 0 ? 1 : 3; w.scene.add(m); };
  for (const side of [-1, 1]) for (const s of [0, 1]) tape(s, side);
  // the rungs
  const R = 88, q = new THREE.InstancedBufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 0, 1, 0, 1, 1, 0]), 3)); q.setIndex([0, 1, 2, 1, 3, 2]); q.setAttribute('row', new THREE.InstancedBufferAttribute(new Float32Array(R).map((_, i) => i), 1)); q.instanceCount = R;
  const rung = new THREE.Mesh(q, w.ink(spin + /* glsl */`attribute float row; uniform vec2 uNote[6]; varying vec2 vT; varying float vLit; void main(){ float s=(row/${(R - 1).toFixed(1)}-.5)*${(LONG - 1).toFixed(1)}; vec4 A=eye(at(s,0.,.97)),B=eye(at(s,1.,.97)),m=mix(A,B,position.x); vec2 d=normalize(B.xy-A.xy+1e-5); 
      // a note that is played runs along the rungs, from the middle to both ends
      vLit=0.; for(int i=0;i<6;i++){ float t=uTime-uNote[i].x,z=(abs(s)-t*11.)*.9; vLit+=step(0.,t)*exp(-z*z)*exp(-t*.9)*1.3; } m.xy+=vec2(-d.y,d.x)*position.y*(.085+.10*min(vLit,1.)); vT=vec2(position.x,position.y); gl_Position=projectionMatrix*m; }`,
    /* glsl */`varying vec2 vT; varying float vLit; void main(){ float e=fwidth(vT.x); vec3 k=mix(uInk,uPale,max(smoothstep(.5-e,.5+e,vT.x),min(vLit,1.))); float gap=smoothstep(.012,.012+e*1.5,abs(vT.x-.5)); float a=gap*smoothstep(1.,.8,abs(vT.y)); gl_FragColor=vec4(k*a,a); }`, u)); rung.frustumCulled = false; rung.renderOrder = 2; w.scene.add(rung);
  w.frame = (W, y) => { const e = w.live * w.live * (3 - 2 * w.live), wide = Math.min(1, Math.max(0, (W / y - .8) / .8)); u.uAxis.value = 1.5708 - e * (1.32 * wide + .12); u.uFar.value = 15.5 + e * (5.6 - 9.8 * wide); }; w.tick.push((t, dt) => { u.uGo.value += dt * .5; }); let n = 0; w.note = p => { u.uNote.value[n++ % 6].set(w.t, p); }; return w;
}
