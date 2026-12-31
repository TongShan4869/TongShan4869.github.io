// What lies behind a door: a dark print in the one ink of the page. Every study has one. Seen through its door it is small and quiet; who walks in has it as a whole window.
// A world draws into a frame of w x h (h = 1 for a wide window) with 0,0 in the middle. open = 0..1 how far its door is open, live = 1 for who stands inside
import { THREE, U, FOV, NOISE, tanHalf, v, lerp, clamp } from './gl.js';

const two = new THREE.PlaneGeometry(2, 2);
export const NIGHT = '#131218';
export class World {
  constructor(id) { this.id = id; this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(FOV, 1, .1, 400); this.u = { uTime: v(0), uFrame: v(new THREE.Vector2(1, 1)), uLay: v(new THREE.Vector2(1, 1)), uUp: v(0), uOff: v(0), uPix: v(1), uOpen: v(0), uLive: v(0), uLook: v(new THREE.Vector2()), uInk: U.ink, uLine: U.line, uPale: v(new THREE.Color('#f6f4f6')), uNight: v(new THREE.Color(NIGHT)) }; this.t = 0; this.open = 0; this.live = 0; this.aside = 0; this.look = { x: 0, y: 0 }; this.tick = []; }
  // a picture that a formula paints: p = where in the frame, returns the colour of that point
  paint(body, uniforms = {}, order = 0) {
    const m = new THREE.Mesh(two, new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { ...this.u, ...uniforms }, vertexShader: 'varying vec2 p;uniform vec2 uFrame;uniform float uUp,uOff;void main(){p=position.xy*uFrame*.5-vec2(uOff,uUp);gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: HEAD + body })); m.frustumCulled = false; m.renderOrder = order; this.scene.add(m); return m;
  }
  ink(vs, fs, uniforms = {}, extra = {}) { return new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, ...extra, vertexShader: 'uniform vec2 uFrame,uLay;uniform float uTime,uPix,uOpen,uLive,uUp,uOff;uniform vec2 uLook;' + vs, fragmentShader: HEAD.replace('varying vec2 p;', '') + fs, uniforms: { ...this.u, ...uniforms } }); }
  // time runs slower behind a door that is shut
  step(dt) { this.t += dt * lerp(.12, 1, this.open); this.u.uTime.value = this.t; this.u.uOpen.value = this.open; this.u.uLive.value = this.live; this.u.uLook.value.set(this.look.x, this.look.y); for (const f of this.tick) f(this.t, dt); }
  // the picture has W x H points and shows w x y of the frame. lay = the window it is laid out for: on the way in more is shown for a while than that window will hold.
  // In an upright window a card covers the lower half: there the middle of the world lies higher. In a wide one it lies in the left corner: there the middle moves by aside to the right
  draw(renderer, target, W, H, w, y = 1, [lw, ly] = [w, y]) { this.u.uFrame.value.set(w, y); this.u.uLay.value.set(lw, ly); this.u.uPix.value = y / H; const e = this.live * this.live * (3 - 2 * this.live), up = this.u.uUp.value = .14 * e * clamp((.80 - lw / ly) / .25), off = this.u.uOff.value = this.aside * e * clamp((lw / ly - 1.3) / .5), t = tanHalf * this.cam.near; this.cam.projectionMatrix.makePerspective(-t * (w + 2 * off), t * (w - 2 * off), t * (y - 2 * up), -t * (y + 2 * up), this.cam.near, this.cam.far, this.cam.coordinateSystem); this.frame?.(lw, ly); this.cam.updateMatrixWorld(); renderer.setRenderTarget(target); renderer.render(this.scene, this.cam); renderer.setRenderTarget(null); }
}
export const HEAD = NOISE + /* glsl */`varying vec2 p; uniform vec2 uFrame,uLay,uLook; uniform float uTime,uPix,uOpen,uLive; uniform vec3 uInk,uLine,uPale,uNight;
// grey 0..1 -> the three inks of a world: night, the ink of the page, paper. The grain is that of a coarse print
vec3 print(float L,vec2 q){ float g=stick(q/uPix*.5)-.5,n=h21(floor(q/uPix*.62)+floor(uTime*9.)*vec2(17.,31.))-.5; L+=(g*.20+n*.10)*(1.-smoothstep(.75,1.,L)*.6); return mix(mix(uNight,uInk,smoothstep(.06,.62,L)),uPale,smoothstep(.62,.98,L)); }
`;
