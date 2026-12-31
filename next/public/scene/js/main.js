// The engine. One canvas lies behind every page; here it is decided what is painted on it, how one gets from page to page, and how one walks through a door into a study.
import { THREE, U, FOV, INK, fit, aim, clamp, lerp, smooth, ease } from './gl.js';
import { ground, tooth } from './ink.js';
import { loadLetters } from './letters.js';
import { home as buildHome, PICS } from './home.js';
import { Sheet } from './sheet.js';
import { Flight } from './flight.js';
import { Steps } from './steps.js';
import { Route } from './route.js';
import { controls } from './play.js';

const root = document.documentElement, view = document.getElementById('view'), calm = matchMedia('(prefers-reduced-motion: reduce)'), WAIT = 1e9, pause = ms => new Promise(r => setTimeout(r, ms));
// without WebGL, or when something cannot be fetched, the page is printed as it stands: see .flat in globals.css
const flat = e => { if (e) console.error(e); root.classList.remove('gl', 'going'); root.classList.add('flat'); };
if (root.classList.contains('gl')) start().catch(flat);

async function start() {
  const renderer = new THREE.WebGLRenderer({ canvas: view, antialias: true, depth: false, powerPreference: 'high-performance' }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = false; renderer.debug.checkShaderErrors = 'test' in root.dataset; renderer.setClearColor(INK.paper, 1);
  view.addEventListener('webglcontextlost', e => { e.preventDefault(); S.lost = true; }); view.addEventListener('webglcontextrestored', () => location.reload());
  const cam = new THREE.PerspectiveCamera(FOV, 1, .1, 400), flatCam = new THREE.Camera(), low = new THREE.Scene().add(ground()), top = new THREE.Scene().add(tooth()), veil = curtain(), look = { x: 0, y: 0, tx: 0, ty: 0 }, ray = new THREE.Raycaster(), mouse = new THREE.Vector2(9, 9), tmp = new THREE.Vector3(), eye = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
  // view = the page that is shown: { main, home, sheet, world, id }; pass = -1 not there yet, 0 there, 1 left behind; flight = on the way through a door, g = how far
  const S = { view: null, pass: 0, flight: null, door: null, g: 0, t: 6, slow: 1, F: null, W: 1, H: 1, V: 1, dpr: 1, hot: null, asked: null, turn: null, row: null, before: null, grow: 0, load: 0, run: null, going: false, later: null, live: 0, still: 0, over: false, lost: false, tags: [] }; window.scene = { S, U, renderer };
  const steps = new Steps(), route = new Route(go), worlds = new Map(), openWorld = id => { if (!worlds.has(id)) worlds.set(id, import(`./worlds/${id}.js`).then(m => m.default()).then(async w => { await renderer.compileAsync(w.scene, w.cam).catch(() => {}); return w; }).catch(e => { worlds.delete(id); throw e; })); return worlds.get(id); };

  // ---- size: never more points than the machine can paint. The canvas is as high as the window of a phone gets when the bar of the browser is folded away, seen = as high as it is with the bar
  const seen = Object.assign(document.createElement('i'), { className: 'seen' }); document.body.append(seen);
  function size() {
    const W = S.W = view.clientWidth || innerWidth, H = S.H = view.clientHeight || innerHeight, V = S.V = Math.min(H, seen.offsetHeight || H), fine = Math.min(devicePixelRatio || 1, 2), most = Math.min(4.4e6, W * H * fine * fine) * S.slow; S.dpr = 'test' in root.dataset ? devicePixelRatio : Math.max(.75, Math.min(fine, Math.sqrt(most / (W * H)))); renderer.setPixelRatio(S.dpr); renderer.setSize(W, H, false);
    const F = S.F = fit(W, H, V); U.frame.value.set(F.w / (16 / 9), F.all); U.px.value = S.dpr; U.res.value.set(view.width, view.height); root.style.setProperty('--u', F.px.toFixed(2) + 'px'); S.hall?.dispose(); S.hall = null; S.fresh = true;
  }
  // fewer points for a machine that is late with its pictures. If two such steps win no time, they are taken back: then it is not the number of points that holds things up
  const pace = { took: [], cuts: 0, from: 1, was: 0 };
  function keepPace(dt) { if (dt > .2) return; const p = pace; if (p.took.push(dt) < 60) return; const mid = p.took.sort((a, b) => a - b)[30]; p.took = []; if (mid < .0215 || p.cuts > 2) return; if (p.cuts === 2) { p.cuts = 3; if (mid > p.was * .85) { S.slow = p.from; size(); } return; } if (!p.cuts) { p.was = mid; p.from = S.slow; } p.cuts++; S.slow *= .7; size(); }

  // ---- pages
  const homes = { F: null, stage: null, making: null };
  function makeHome(early) {
    const F = S.F; if (homes.stage && homes.F === F) return Promise.resolve(homes.stage); if (homes.making?.F === F) return homes.making; const m = buildHome(F, early).then(async s => { if (homes.making === m) { homes.stage = s; homes.F = F; homes.making = null; } renderer.compileAsync(s.scene, cam).catch(() => {}); (async () => { for (const D of s.doors) { try { D.world = await openWorld(D.id); D.paint(renderer); } catch {} await pause(60); } })(); return s; }); m.F = F; return homes.making = m;
  }
  // everything a page needs before it can be shown
  const prepare = main => Promise.all([Sheet.ready(main), main.querySelector('.walk') && makeHome(), main.querySelector('.cover[data-world]') && openWorld(main.querySelector('.cover').dataset.world)]);
  async function lay(main) {
    const walk = !!main.querySelector('.walk'), cover = main.querySelector('.cover[data-world]'), id = cover?.dataset.world ?? null, V = { main, id, walk, home: walk ? homes.stage : null, world: id && await openWorld(id), sheet: null }; S.view?.sheet?.dispose(); S.view?.quiet?.(); S.view = V; if (!id) V.sheet = new Sheet(main, S.W, S.H, { from: walk ? 2 * S.H : 0, world: openWorld }); if (V.sheet) await Promise.all(V.sheet.waits);
    S.tags = walk ? [...main.querySelectorAll('.door[data-door]')].map(el => ({ el, id: el.dataset.door, w: el.offsetWidth, h: el.offsetHeight })) : []; steps.use(walk, S.H); S.row = S.turn = S.hot = S.asked = null; S.about = main.querySelector('.about'); S.up = null; V.door = d => (V.home?.doors ?? V.sheet?.doors ?? []).find(D => D.id === d); if (V.world) V.quiet = controls(id, V.world, cover.querySelector('.play')); S.fresh = true; return V;
  }

  // ---- from page to page
  const run = (seconds, f) => new Promise(done => { S.run?.done(); S.run = { t: 0, T: seconds, f, done }; });
  async function go(key, { from = null, back = false, y = 0 } = {}) {
    const menu = document.getElementById('menu'); if (menu) menu.checked = false; if (from?.classList.contains('back') && S.before != null) key = S.before;      // out of a study one comes to where one went in
    if (S.going) { S.later = () => go(key, { from, back, y }); return; } if (key === route.here && !back) { steps.on && scrollY <= steps.end + 1 ? steps.to(0) : scrollTo({ top: 0, behavior: calm.matches ? 'instant' : 'smooth' }); return; }
    S.going = steps.locked = true; root.classList.add('going'); const V = S.view, id = from?.dataset.door ?? from?.querySelector('[data-world]')?.dataset.world ?? null, P = id && V.door(id), quick = calm.matches, doc = route.page(key).then(async d => { await prepare(d.querySelector('main')); return d; }); doc.catch(() => {}); if (from?.dataset.page) route.mark(from.dataset.page);
    try {
      const through = P?.world && !quick; if (through) await enter(P); else await run(quick ? .16 : V.world ? .5 : .55, u => { S.pass = V.world || quick ? u : ease.in(u) * .55 + u * .45; }); const d = await doc, was = V.id; const old = route.here, main = route.show(key, d, !back); let N = await lay(main); if (N.world && !V.world) S.before = old; const D = was && N.door(was), at = D ? (N.home ? N.home.walk.stops.find(q => q.doors.includes(D)).at * S.H : place(D)) : 0; if (D) D.world ??= V.world;
      if (D?.world && !quick) { steps.jump(at); steps.use(N.walk, S.H); S.pass = 0; await leave(D); }
      else { steps.jump(back ? y : at); steps.use(N.walk, S.H); if (through) { S.flight = S.door = null; S.pass = 0; } else { S.pass = -1; S.live = 1; const w = run(quick ? .2 : N.world ? .7 : .95, u => { S.pass = quick || N.world ? u - 1 : -((1 - u) ** 3); }); setTimeout(() => root.classList.remove('going'), quick ? 0 : 260); await w; } S.pass = 0; }
      main.closest('#page').focus?.({ preventScroll: true });
    } catch (e) { console.error(e); location.assign(route.address(key)); return; }
    root.classList.remove('going'); S.going = steps.locked = false; const next = S.later; S.later = null; next?.();
  }
  const place = D => clamp(D.el.getBoundingClientRect().top + scrollY + D.el.offsetHeight / 2 - S.H / 2, 0, root.scrollHeight - S.H);
  function takeOff(D) { const V = S.view; S.door = D; pose(V, steps.y); const c = V.home ? cam : V.sheet.cam; eye.p.copy(c.position); eye.q.copy(c.quaternion); S.flight = new Flight(D, eye, V.home ? S.F : { w: S.W / S.H, y: 1 }); S.live = 0; }
  const enter = D => { takeOff(D); return run(2.5, u => { S.g = u * u * (3 - 2 * u); }); };
  const leave = async D => { takeOff(D); S.g = 1; setTimeout(() => root.classList.remove('going'), 1300); await run(2.0, u => { const w = 1 - u; S.g = w * w * (3 - 2 * w); }); S.flight = S.door = null; S.g = 0; D.want = 0; D.open = 1; };

  // ---- pointing
  addEventListener('pointermove', e => { mouse.set(e.clientX / S.W * 2 - 1, 1 - e.clientY / S.H * 2); if (e.pointerType === 'mouse') { look.tx = mouse.x; look.ty = mouse.y; } S.over = !e.target.closest?.('a, button, input, .leaf'); S.asked = hand(e.target); }); root.addEventListener('pointerleave', () => { S.over = false; look.tx = look.ty = 0; });
  addEventListener('focusin', e => { S.asked = hand(e.target); }); addEventListener('focusout', () => { S.asked = null; });
  const hand = el => { const a = el?.closest?.('.door[data-door], .studies a'); return a ? a.dataset.door ?? a.querySelector('[data-world]')?.dataset.world ?? null : null; };
  // which door is under the pointer: the ray meets the plane of the door, and there its reach is asked
  const find = () => { ray.setFromCamera(mouse, cam); for (const D of S.view.home.walk.near > .5 ? S.view.home.walk.stop.doors : []) { const { group: g } = D, z = g.getWorldPosition(tmp).z, k = (z - ray.ray.origin.z) / ray.ray.direction.z; tmp.copy(ray.ray.direction).multiplyScalar(k).add(ray.ray.origin); g.worldToLocal(tmp); const [w, h, x = 0, y = 0] = D.reach; if (Math.abs(tmp.x - x) < w && Math.abs(tmp.y - y) < h) return D; } return null; };
  addEventListener('click', e => { if (S.going || !S.view?.home || e.target.closest('a, button, input, .leaf') || scrollY > steps.end - S.H * .5 || !steps.still) return; mouse.set(e.clientX / S.W * 2 - 1, 1 - e.clientY / S.H * 2); const D = find(), tag = D && S.tags.find(q => q.id === D.id); if (tag) go(route.key(tag.el.href), { from: tag.el }); });

  addEventListener('keydown', e => { if (e.key !== 'Escape' || S.going) return; const menu = document.getElementById('menu'); if (menu?.checked) menu.checked = false; else S.view?.main.querySelector('.cover .back')?.click(); });

  // ---- one picture
  function pose(V, y) {
    if (V.home) { const w = V.home.walk, u = S.pass; w.to(y / S.H); cam.position.set(look.x * .55, look.y * .35, 0); cam.up.set(0, 1, 0); cam.lookAt(look.x * .16, look.y * .1, -30); w.pose(cam.position, cam.rotation, u > 0 ? u * 42 : u * 34); aim(cam, S.F); cam.updateMatrix(); cam.updateMatrixWorld(); }
  }
  function doors(V, t, dt) {
    const h = V.home, here = h ? h.walk.near > .42 && steps.y < steps.end - 2 ? h.walk.stop.doors : [] : V.sheet?.doors ?? []; let hot = null; if (!S.going) { if (S.asked) hot = here.find(D => D.id === S.asked) ?? null; else if (h && S.over && steps.still && here.length) hot = find(); } if (h) document.body.style.cursor = hot && !S.asked ? 'pointer' : ''; S.hot = hot;
    // the doors one stands before open by themselves in turn, about five seconds each; the turn begins when the first of them has something to show
    if (h) { if (here !== S.row) { S.row = here; S.turn = null; } if (here.length && S.turn == null && here[0].world && h.start < -50 && steps.still) S.turn = t + .7; } const n = h && here.length && S.turn != null ? (t - S.turn) / 5.2 : -1, own = n > 0 && n % 1 < .78 && !hot && !calm.matches ? here[Math.floor(n) % here.length] : null;
    for (const D of h?.doors ?? here) { const seen = here.includes(D) && (h || D.group.visible); if (D === S.door) continue; D.want = D === hot || D === own ? 1 : 0; if (!seen && D.open < .01) continue; D.look(renderer, dt, t); }
  }
  function labels(V) {
    const h = V.home; if (!h) return; const on = !S.going && h.start < -50 && h.walk.near > .55 && steps.y < steps.end - 2 ? h.walk.stop.doors : []; for (const q of S.tags) { const D = on.find(D => D.id === q.id); if (q.on !== !!D) q.el.classList.toggle('on', q.on = !!D); if (!D && !h.walk.stop.doors.some(d => d.id === q.id)) continue; const d = D ?? h.doors.find(d => d.id === q.id); if (!d || S.flight) continue;
      tmp.set(...d.tag, 0).applyMatrix4(d.group.matrixWorld).project(cam); const x = clamp((tmp.x * .5 + .5) * S.W, 10, S.W - q.w - 10), y = clamp((.5 - tmp.y * .5) * S.H, 60, S.V - q.h - 12); q.el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`; }
  }
  function draw(t, dt) {
    const V = S.view, y = steps.y, k = r => 1 - Math.exp(-dt * r); U.time.value = t; look.x += (look.tx - look.x) * k(3.6); look.y += (look.ty - look.y) * k(3.6); if (!V) return;
    if (V.world && !S.flight) return study(V, t, dt, y);
    const h = V.home, near = h && y < steps.end + 2; if (h) about(y); let fl = S.flight, all = null, D = S.door;
    doors(V, t, dt); if (h && near) { pose(V, y); if (h.start > -50 || S.grow < 1.3) opening(h, t, dt); }
    if (fl) {
      const c = h ? cam : V.sheet.cam; if (!h) V.sheet.update(t, y, look, 0, smooth(.02, .6, S.g)); fl.pose(c, S.g); c.updateMatrixWorld(); const v = fl.view(), w = D.world; D.want = D.open = 1; w.open = 1; w.live = smooth(.12, .98, S.g); w.look = look; w.step(dt); for (const f of D.tick) f(t, 1, dt, S.g); D.hole.material.uniforms.uOpen.value = 1;
      if (v.all) { all = v; w.draw(renderer, null, view.width, view.height, v.A / v.size, 1 / v.size, v.lay); }
      else { const q = .8; S.hall ??= new THREE.WebGLRenderTarget(Math.round(view.width * q), Math.round(view.height * q), { samples: 4, depthBuffer: false }); w.draw(renderer, S.hall, S.hall.width, S.hall.height, v.w, v.y, v.lay); D.show(S.hall, v.w, v.y, v.h / v.size); }
    }
    if (!all) {
      renderer.render(low, flatCam);
      if (h && near) { const wk = h.walk; wk.air(fl ? -cam.position.z - wk.c : S.pass > 0 ? S.pass * 42 : S.pass * 34, fl ? 0 : Math.max(0, S.pass), !!fl); h.part = fl ? { k: smooth(.10, .85, S.g), door: D.group, d: wk.stops.find(q => q.doors.includes(D)).c + D.d, eye: wk } : null; if (h.nerve) h.nerve.uAlpha.value = smooth(1.86, 1.35, y / S.H) * smooth(.8, .1, S.pass) * (fl ? 1 - smooth(.3, .9, S.g) : 1); h.update(t); h.scene.updateMatrixWorld(); h.behind.look(cam); renderer.render(h.scene, cam); }
      if (V.sheet && (!h || y > steps.end - S.H) && !(h && fl)) { const s = V.sheet, u = h ? Math.max(S.pass, 0) || (y < steps.end ? (y - steps.end) / S.H : 0) : S.pass; if (h && y < steps.end) s.lift = y; if (fl || s.update(t, h ? Math.max(y, steps.end) : y, look, u)) { if (fl) { s.scene.updateMatrixWorld(); s.behind.look(s.cam); } renderer.render(s.scene, s.cam); } }
      renderer.render(top, flatCam);
    }
    if (fl && D.world && S.g > .999 && !S.going) S.flight = null; labels(V);
  }
  // inside a study its world is the whole window. While somebody reads on below, it nearly stands still
  function study(V, t, dt, y) {
    const w = V.world, read = smooth(.25, .95, y / S.H); S.live = Math.min(1, S.live + dt / 1.2); w.open = 1; w.live = 1; w.look = look; w.step(dt * lerp(1, .10, read) * (calm.matches ? .12 : 1)); if (read === 1 && S.pass === 0 && (S.still = (S.still + 1) % 3)) return; const A = S.W / S.H; w.draw(renderer, null, view.width, view.height, A, 1, [A, 1]); if (S.pass) { veil.material.uniforms.uAlpha.value = Math.abs(S.pass); renderer.render(veil.scene, flatCam); }
  }
  // the page about Tong lies at the end of the walk: it comes nearer in its place while one takes the last step
  function about(y) { const el = S.about; if (!el) return; const u = clamp(y / S.H - 1), on = u > .55; if (S.up === u) return; S.up = u; const e = smooth(.58, 1, u); el.style.visibility = on ? '' : 'hidden'; el.style.opacity = u === 1 ? '' : e.toFixed(3); el.style.transform = u === 1 ? '' : `translateY(${(y - steps.end).toFixed(2)}px) scale(${lerp(.80, 1, e).toFixed(4)})`; }
  // the first thing one sees: the nerve cell grows as fast as the page comes in. Then the letters are set, and the collage is laid down
  function opening(h, t, dt) { const to = h.start === WAIT ? .18 + .52 * S.load : 1.35; S.grow = calm.matches ? 1.35 : Math.min(to, S.grow + dt * (h.start === WAIT ? .5 : .75)); for (const m of h.cell) m.material.uniforms.uGrow.value = S.grow; h.nerve && (h.nerve.uDraw.value = h.start === WAIT ? 0 : h.start < -50 ? 1e4 : 150 * ease.inOut(clamp((t - h.start - .7) / 1.9))); }

  let last = performance.now(); function frame(now) {
    const took = (now - last) / 1000, dt = clamp(took, 0, .05); last = now; if (document.hidden || S.lost) return; if (S.view) keepPace(took); S.t += calm.matches ? 0 : dt; const y = steps.update(dt, now); const rolled = y > (steps.on ? steps.end : 0) + 12; if (rolled !== S.rolled) root.classList.toggle('rolled', S.rolled = rolled);
    if (S.run) { const r = S.run; r.t = Math.min(r.T, r.t + dt); r.f(r.t / r.T); if (r.t === r.T) { S.run = null; draw(S.t, dt); r.done(); return; } } draw(S.t, dt);
  }

  // ---- the window changed: fill it at once, and lay everything out again when it has come to rest
  let later; const again = () => { clearTimeout(later); later = setTimeout(async () => { if (S.going || S.run) return again(); if (!S.view || (S.view.F === S.F)) return; const V = S.view, at = steps.on ? steps.s : null; if (V.walk) await makeHome(); const N = await lay(V.main); N.F = S.F; if (at != null && at <= 2) steps.jump(Math.round(at) * S.H); }, 200); };
  const watch = new ResizeObserver(() => { if (Math.abs(view.clientWidth - S.W) < 1 && Math.abs(view.clientHeight - S.H) < 1 && Math.abs(Math.min(S.H, seen.offsetHeight || S.H) - S.V) < 1) return; const same = S.view?.F === S.F, at = !steps.on ? null : held && performance.now() - held.t < 300 ? held.s : steps.s; held = null; size(); if (S.view && same) S.view.F = null; if (at != null && at <= 2.01 && !S.going) { steps.use(true, S.H); steps.jump(Math.round(at) * S.H); } again(); }); watch.observe(view); watch.observe(seen);
  let held = null; addEventListener('resize', () => { held = steps.on ? { s: steps.s, t: performance.now() } : null; });      // a phone that is turned moves the page by itself: here is kept where one stood addEventListener('load', () => S.view?.sheet?.measure(), true); steps.leap = async y => { await run(.16, u => { S.pass = u; }); steps.jump(y); await run(.2, u => { S.pass = u - 1; }); S.pass = 0; };

  // ---- the beginning
  size(); steps.calm = calm.matches; const main = await route.first(), first = !!main.querySelector('.walk'), saved = history.state?.y ?? 0; let n = 0; const all = PICS.length + 2, one = p => p.then(x => { S.load = ++n / all; return x; }); await loadLetters();
  if (first) {
    const begin = saved > S.H * .5 ? saved : 0, made = makeHome(s => { s.start = WAIT; if (!begin) { S.view = { main, walk: true, home: s, door: () => null }; steps.use(false, S.H); renderer.setAnimationLoop(frame); } }); for (const p of PICS) one(import('./gl.js').then(m => m.tex(p))).catch(() => {}); const s = await made; one(Promise.resolve()); await Sheet.ready(main); const V = await lay(main); V.F = S.F; if (begin) { steps.jump(begin); steps.use(true, S.H); s.start = -99; S.grow = 2; } else { await Promise.race([Promise.all(s.doors.slice(0, 2).map(D => openWorld(D.id).catch(() => {}))), pause(1500)]); s.start = calm.matches ? S.t - 40 : S.t + .1; }
  } else { await prepare(main); const V = await lay(main); V.F = S.F; steps.jump(saved); S.pass = -1; run(calm.matches ? .2 : 1.0, u => { S.pass = V.world || calm.matches ? u - 1 : -((1 - u) ** 3); }).then(() => { S.pass = 0; }); }
  renderer.setAnimationLoop(frame); root.classList.add('ready'); if (!first) setTimeout(() => makeHome().catch(() => {}), 1200);
}
// paper, or night, drawn over a study while it comes and goes
function curtain() { const material = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uAlpha: { value: 0 }, uPaper: U.paper }, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform float uAlpha;uniform vec3 uPaper;void main(){gl_FragColor=vec4(uPaper,uAlpha);}' }), m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material), scene = new THREE.Scene(); m.frustumCulled = false; scene.add(m); return { scene, material }; }
