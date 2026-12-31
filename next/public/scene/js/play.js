// What one can do inside a study: a few paper tags at the lower edge of its world. controls(…) returns a function that ends it all when one leaves.
// The tunes and tones are made here, note by note. They are examples of the idea, not the recordings of the study
let audio = null;
const sound = () => { if (!audio) { const c = new AudioContext(), out = c.createGain(), press = c.createDynamicsCompressor(); out.gain.value = .5; out.connect(press).connect(c.destination); audio = { c, out }; } audio.c.resume(); return audio; };
const hertz = midi => 440 * 2 ** ((midi - 69) / 12);

// one note, struck like a small piano: a few partials, the high ones die first
function strike(bus, f, at, long) { const { c } = audio, g = c.createGain(); g.connect(bus); for (const [n, a, d] of [[1, .50, 1.6], [2, .24, 1.0], [3, .11, .6], [4, .05, .4], [6.02, .02, .2]]) { const o = c.createOscillator(), e = c.createGain(); o.frequency.value = f * n; e.gain.setValueAtTime(0, at); e.gain.linearRampToValueAtTime(a, at + .006); e.gain.exponentialRampToValueAtTime(a * .001, at + d + long); o.connect(e).connect(g); o.start(at); o.stop(at + d + long + .05); } g.gain.setValueAtTime(1, at + long); g.gain.linearRampToValueAtTime(.0, at + long + .5); }

// two old tunes everybody knows: the notes and how many beats each lasts
const JOY = [[64, 1], [64, 1], [65, 1], [67, 1], [67, 1], [65, 1], [64, 1], [62, 1], [60, 1], [60, 1], [62, 1], [64, 1], [64, 1.5], [62, .5], [62, 2], [64, 1], [64, 1], [65, 1], [67, 1], [67, 1], [65, 1], [64, 1], [62, 1], [60, 1], [60, 1], [62, 1], [64, 1], [62, 1.5], [60, .5], [60, 2]];
const STAR = [[60, .75], [60, .25], [67, 1], [67, 1], [69, .5], [69, .5], [67, 2], [65, .75], [65, .25], [64, 1], [64, 1], [62, .5], [62, .5], [60, 2], [67, 1], [67, .5], [65, .5], [65, 1], [64, .5], [64, .5], [62, 2], [67, .75], [67, .25], [65, 1], [65, .5], [64, .5], [64, 1], [62, 1], [60, .5], [60, 2.5]];
const cross = (pitch, time) => pitch.map(([p], i) => [p, time[i % time.length][1]]);

const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
// a row of tags of which one is chosen; press(i, on) is told
function choice(el, name, items, press, first = null) {
  const box = make('div', 'choice'); box.setAttribute('role', 'group'); box.setAttribute('aria-label', name); const all = items.map((text, i) => { const [a, b] = [text].flat(), q = make('button', 'leaf', a); q.type = 'button'; if (b) q.append(make('small', '', b)); q.addEventListener('click', () => { const on = !(first == null && q.getAttribute('aria-pressed') === 'true'); mark(on ? i : null); press(i, on); }); box.append(q); return q; }), mark = i => all.forEach((q, n) => q.setAttribute('aria-pressed', n === i)); mark(first); el.append(box); return { mark };
}
function dial(el, name, { min, max, value, say }, turn) {
  const box = make('label', 'dial leaf'), head = make('span', '', name), num = make('output', 'fig'), r = make('input'); Object.assign(r, { type: 'range', min, max, step: 'any' }); r.value = value; const go = () => { num.textContent = say(+r.value); r.style.setProperty('--at', ((r.value - min) / (max - min) * 100).toFixed(2) + '%'); turn(+r.value); }; r.addEventListener('input', go); head.append(num); box.append(head, r); el.append(box); go(); return r;
}

const PLAY = {
  chimera(world, el) {
    let bus = null, timers = []; const quiet = () => { timers.forEach(clearTimeout); timers = []; if (bus) { const { c } = audio; bus.gain.cancelScheduledValues(c.currentTime); bus.gain.setTargetAtTime(0, c.currentTime, .05); setTimeout((b => () => b.disconnect())(bus), 400); bus = null; } };
    const tunes = [JOY, STAR, cross(JOY, STAR), cross(STAR, JOY)], row = choice(el, 'Listen', [['Ode to Joy', 'pitch 1, time 1'], ['Ah! vous dirai-je, maman', 'pitch 2, time 2'], ['Chimera', 'pitch 1, time 2'], ['Chimera', 'pitch 2, time 1']], (i, on) => {
      quiet(); if (!on) return; const { c, out } = sound(); bus = c.createGain(); bus.gain.value = .8; bus.connect(out); let t = c.currentTime + .12; const beat = .46; for (const [p, d] of tunes[i]) { strike(bus, hertz(p), t, d * beat); timers.push(setTimeout(() => world.note((p - 58) / 14), (t - c.currentTime) * 1000)); t += d * beat; } timers.push(setTimeout(() => { row.mark(null); quiet(); }, (t - c.currentTime) * 1000 + 900));
    }); return quiet;
  },
  // the voice is that of the browser. It reads a few words at a time, in the order in which they lie there now, and the word it says lights up
  temporal(world, el) {
    const voice = window.speechSynthesis; let turn = 0, on = false, button = null, beat = 0; const quiet = () => { turn++; on = false; clearInterval(beat); voice?.cancel(); world.said = -1; button?.setAttribute('aria-pressed', false); };
    const who = () => { const all = voice.getVoices().filter(q => /^en/i.test(q.lang)), mark = q => (/premium|enhanced|natural/i.test(q.name) ? 8 : 0) + (/samantha|daniel|serena|karen|moira|kate|ava|google uk english female/i.test(q.name) ? 4 : 0) + (q.localService ? 2 : 0) + (q.default ? 1 : 0); return all.sort((a, b) => mark(b) - mark(a))[0]; };
    const read = (i, me) => {
      if (me !== turn) return; const o = world.order[world.mode], ids = [], starts = []; let text = ''; while (ids.length < 16) { const id = o[(i + ids.length) % o.length]; if (ids.length && (world.mode < 2 ? world.words[id].i !== world.words[ids[0]].i : ids.length > 10)) break; starts.push(text.length); text += (world.mode < 2 ? world.words[id].text : world.words[id].text.replace(/[^\w’-]/g, '')) + ' '; ids.push(id); }
      const u = new SpeechSynthesisUtterance(text), at = n => { let k = 0; while (k + 1 < starts.length && starts[k + 1] <= n) k++; world.said = ids[k]; }, v = who(); if (v) u.voice = v; u.lang = v?.lang ?? 'en-GB'; u.rate = .92; let exact = false, t0 = 0;
      u.onstart = () => { if (me !== turn) return; t0 = performance.now(); at(0); clearInterval(beat); beat = setInterval(() => { if (!exact && t0) at((performance.now() - t0) / 1000 * 13.5); }, 60); }; u.onboundary = e => { if (me === turn && e.name !== 'sentence') { exact = true; at(e.charIndex); } }; u.onend = () => { clearInterval(beat); read((i + ids.length) % o.length, me); }; u.onerror = () => { if (me === turn) quiet(); }; voice.speak(u);
    };
    const start = wait => { const me = ++turn; clearInterval(beat); voice.cancel(); world.said = -1; setTimeout(() => { if (me === turn) read(world.next(), me); }, wait); };
    if (voice && window.SpeechSynthesisUtterance) { button = make('button', 'leaf listen', 'Listen'); button.type = 'button'; button.setAttribute('aria-pressed', false); button.addEventListener('click', () => { if (on) return quiet(); on = true; button.setAttribute('aria-pressed', true); start(60); }); }
    choice(el, 'Order of the story', ['Intact', 'Sentences scrambled', 'Words scrambled'], i => { if (i === world.mode) return; world.set(i); if (on) start(1700); }, 0); if (button) el.lastChild.prepend(button); return () => { quiet(); world.set(0); };
  },
  consonance(world, el) {
    const LIST = [['Octave', 2, '2 : 1'], ['Fifth', 3 / 2, '3 : 2'], ['Fourth', 4 / 3, '4 : 3'], ['Major third', 5 / 4, '5 : 4'], ['Tritone', 45 / 32, '45 : 32'], ['Minor second', 16 / 15, '16 : 15']]; let bus = null; const quiet = () => { if (!bus) return; const { c } = audio, b = bus; bus = null; b.gain.cancelScheduledValues(c.currentTime); b.gain.setTargetAtTime(0, c.currentTime, .12); setTimeout(() => b.disconnect(), 900); };
    choice(el, 'Two tones', LIST.map(([n, , r]) => [n, r]), i => { quiet(); world.ratio = LIST[i][1]; const { c, out } = sound(), t = c.currentTime; bus = c.createGain(); bus.gain.setValueAtTime(0, t); bus.gain.linearRampToValueAtTime(.26, t + .12); bus.gain.setTargetAtTime(0, t + 2.6, .7); bus.connect(out); for (const f of [220, 220 * LIST[i][1]]) for (const [n, a] of [[1, 1], [2, .42], [3, .2], [4, .1], [5, .05]]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f * n; g.gain.value = a * .5; o.connect(g).connect(bus); o.start(t); o.stop(t + 7); } }, 1); return quiet;
  },
  abr(world, el) { dial(el, 'Responses averaged', { min: 0, max: 4, value: 2.6, say: x => Math.round(10 ** x).toLocaleString('en') }, x => { world.sum = x / 4; }); return () => { world.sum = null; }; },
  speech(world, el) { dial(el, 'Signal to noise', { min: -15, max: 9, value: -3, say: x => `${x < -.5 ? '−' : x > .5 ? '+' : ''}${Math.abs(Math.round(x))} dB` }, x => { world.clear = (x + 15) / 24; }); return () => { world.clear = .55; }; },
};
export function controls(id, world, el) { if (!el || !PLAY[id]) return () => {}; el.replaceChildren(); const end = PLAY[id](world, el); return () => { end(); el.replaceChildren(); }; }
