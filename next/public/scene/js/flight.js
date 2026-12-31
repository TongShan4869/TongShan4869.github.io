// The way through a door: the camera swings in front of it, the pieces in between slide apart, and the opening grows at a steady rate until it is all there is. Behind it the study is laid out for the whole window by then.
import { THREE, smooth, lerp, tanHalf, aim } from './gl.js';
const M = new THREE.Matrix4(), O = new THREE.Vector3(), up = new THREE.Vector3(), a = new THREE.Vector3(), s = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);

export class Flight {
  // P = the door; from = { p, q } where the eye is now; F = { w, y } how much the window shows, in screen heights (see fit in gl.js)
  constructor(P, from, F) {
    P.group.updateWorldMatrix(true, true); this.P = P; this.F = F; const Y = this.Y = F.all ?? F.y; this.p0 = from.p.clone(); this.q0 = from.q.clone(); const E = P.eye, H = Math.abs(P.group.getWorldScale(s).y), wide = E.w / E.h;
    this.hole = E.h * H; this.wide = wide; this.D = P.group.localToWorld(a.set(E.x ?? 0, E.y ?? 0, 0).clone()); this.n = Z.clone().transformDirection(P.group.matrixWorld); up.set(0, 1, 0).transformDirection(P.group.matrixWorld); this.lean = P.group.rotation.z; // the eye tilts with the door, so that the study stands upright in the end
    // how near the eye has to be for the window to fit into the opening
    const see = 2 * tanHalf; this.d1 = E.shape === 'round' ? this.hole * .97 / (see * Math.hypot(F.w, Y)) : Math.min(this.hole * wide / F.w, this.hole / Y) / see * .95;
    this.dir0 = this.p0.clone().sub(this.D); this.d0 = this.dir0.length(); this.dir0.divideScalar(this.d0); M.lookAt(this.n, O, up); this.q1 = new THREE.Quaternion().setFromRotationMatrix(M); this.a0 = this.hole / P.zoom / (this.d0 * see * Y);
  }
  // g = 0..1. The turn is finished well before the end
  pose(cam, g) {
    const d = this.d = this.d0 * (this.d1 / this.d0) ** g, turn = this.turn = smooth(0, .72, g); a.copy(this.dir0).lerp(this.n, turn).normalize(); cam.position.copy(this.D).addScaledVector(a, d); cam.quaternion.slerpQuaternions(this.q0, this.q1, turn); aim(cam, this.F, turn); this.g = g;
  }
  // what of the study has to be painted now: h = how high the opening is, size = how high the study is, both in windows; w, y = how much of the study can be seen, in its own heights; all = nothing but the study is in the window
  view() {
    const { F, Y, wide, g } = this, A = F.w / Y, h = this.hole / (this.d * 2 * tanHalf * Y), size = this.a0 ** (1 - g), room = this.P.eye.shape === 'round' ? h >= Math.hypot(A, 1) * 1.01 : h * wide >= A * 1.01 && h >= 1.01;
    const r = Math.abs(this.lean) * (1 - this.turn), c = Math.cos(r), n = Math.sin(r);
    return { h, size, w: Math.min(h * wide, A * c + n) / size * 1.04, y: Math.min(h, c + A * n) / size * 1.04, all: room && this.turn > .9995, lay: [lerp(Math.max(1, wide), A, smooth(0, .9, g)), 1], A };
  }
}
