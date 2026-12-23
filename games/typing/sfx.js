/* ============================================================
   Sound effects, built from noise and tones. No files to load.
   makeSfx(ctx, out) works on a live or an offline audio context.
============================================================ */
// How much each sound is raised so they sit evenly above the music.
const LEVEL = { key: 4, miss: 2.2, step: 4, swish: 1.8, clang: 3, dodge: 3, ouch: 2, splash: 1.6, coin: 1.5, coins: 1.5, poof: 3, lock: 1.7, stomp: 2, ink: 2, thunder: 1.5, chirp: 1.6, gull: 1.8, cheer: 1.9, creak: 2, alarm: .9 };
const FOE_LEVEL = { beast: 2, blot: 1.5, flyer: 4, archer: 2, giant: 1.2, huge: 1.1 };

export function makeSfx(ctx, out) {
  let level = 0;
  const R = (a, b) => a + Math.random() * (b - a);
  const len = ctx.sampleRate * 2, noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate), nd = noiseBuf.getChannelData(0);
  for (let i = 0; i < len; i++) nd[i] = Math.random() * 2 - 1;
  const now = () => ctx.currentTime + .005;

  function chain(pan) { if (!pan || !ctx.createStereoPanner) return out; const p = ctx.createStereoPanner(); p.pan.value = pan; p.connect(out); return p; }
  function env(t, v, a, d) { const g = ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v * (level || 1), t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); return g; }
  // Filtered noise whose pitch can glide: air, water, cloth, crowds.
  function air({ at = 0, v = .2, a = .01, d = .2, type = 'bandpass', f = 1000, to = f, mid, q = 1, pan = 0 }) {
    const t = now() + at, n = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = env(t, v, a, d);
    n.buffer = noiseBuf; n.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t);
    if (mid) { b.frequency.exponentialRampToValueAtTime(mid, t + (a + d) * .4); b.frequency.exponentialRampToValueAtTime(to, t + a + d); } else if (to !== f) b.frequency.exponentialRampToValueAtTime(to, t + a + d);
    n.connect(b).connect(g).connect(chain(pan)); n.start(t, R(0, 1.5)); n.stop(t + a + d + .02);
  }
  function tone({ at = 0, v = .1, a = .004, d = .2, type = 'sine', f = 440, to = f, pan = 0, lp, wob, wobDepth = 0 }) {
    const t = now() + at, o = ctx.createOscillator(), g = env(t, v, a, d); o.type = type; o.frequency.setValueAtTime(f, t); if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t + a + d);
    let last = o; if (lp) { const b = ctx.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = lp; b.Q.value = 1.4; o.connect(b); last = b; }
    if (wob) { const m = ctx.createOscillator(), k = ctx.createGain(), am = ctx.createGain(); m.frequency.value = wob; k.gain.value = wobDepth; am.gain.value = 1 - wobDepth; m.connect(k).connect(am.gain); last.connect(am); last = am; m.start(t); m.stop(t + a + d + .02); }
    last.connect(g).connect(chain(pan)); o.start(t); o.stop(t + a + d + .02);
  }
  const steel = (at, base, v, d, pan) => { [1, 1.483, 2.092, 2.756, 3.61, 4.83].forEach((r, i) => tone({ at, f: base * r * R(.994, 1.006), v: v / (1 + i * .55), d: d / (1 + i * .35), a: .001, pan })); air({ at, type: 'highpass', f: 5200, v: v * 1.6, a: .001, d: .035, pan }); };
  const thud = (at, v, f = 150, pan = 0) => { tone({ at, f, to: f * .33, v, d: .17, a: .002, pan }); air({ at, type: 'lowpass', f: 900, to: 220, v: v * .8, d: .09, a: .001, pan }); };
  const bubbles = (n, at, v, lo = 260, hi = 700) => { for (let i = 0; i < n; i++) { const f = R(lo, hi); tone({ at: at + R(0, .45), f, to: f * R(1.5, 2.3), v: v * R(.4, 1), d: R(.04, .1), a: .004 }); } };

  const S = {
    key() { air({ type: 'bandpass', f: R(2300, 3600), q: 1.5, v: .035, a: .001, d: .014 }); tone({ f: R(210, 270), v: .012, d: .02 }); },
    miss() { tone({ type: 'triangle', f: 165, to: 105, v: .09, d: .09 }); air({ type: 'lowpass', f: 500, v: .05, d: .05, a: .001 }); },
    step(p = 0) { const f = R(260, 420); air({ type: 'lowpass', f, v: .1, a: .003, d: .06, pan: p }); air({ at: .035, type: 'bandpass', f: R(1500, 2300), v: .018, a: .004, d: .05, pan: p }); },
    swish(v = 1, pan = -.2) { air({ f: 520, mid: 3400, to: 800, q: 1.3, v: .3 * v, a: .05, d: .17, pan }); air({ type: 'highpass', f: 4200, v: .05 * v, a: .06, d: .1, pan }); },
    hit() { S.swish(.9); thud(.12, .34, 165, .25); air({ at: .115, type: 'bandpass', f: 2600, to: 1200, v: .16, a: .001, d: .07, pan: .25 }); },
    crit() { S.swish(1.2); steel(.11, 1180, .055, .7, .2); thud(.12, .42, 140, .25); [1047, 1319, 1568, 2093].forEach((f, i) => tone({ at: .16 + i * .055, f, v: .06, d: .32, type: 'triangle' })); },
    whiff() { S.swish(.6); },
    clang() { steel(0, R(1050, 1350), .075, .55, -.15); air({ at: .02, f: 3000, to: 1400, v: .08, a: .002, d: .12 }); },
    dodge() { air({ f: 380, mid: 1500, to: 420, q: .9, v: .22, a: .04, d: .2, pan: -.35 }); S.step(-.4); },
    ouch() { thud(0, .4, 190, -.25); air({ type: 'bandpass', f: 1500, to: 600, v: .14, a: .001, d: .1, pan: -.25 }); },
    arrow() { tone({ f: 2100, to: 950, v: .03, a: .02, d: .2, pan: .3 }); air({ f: 3600, to: 1500, q: 2.5, v: .16, a: .02, d: .2, pan: .2 }); thud(.24, .22, 330, -.4); tone({ at: .245, f: 240, v: .05, d: .22, type: 'triangle', wob: 34, wobDepth: .45, pan: -.4 }); },
    splash() { air({ type: 'lowpass', f: 3600, to: 420, v: .42, a: .006, d: .5 }); air({ at: .05, type: 'bandpass', f: 1800, to: 700, v: .18, a: .03, d: .5 }); bubbles(9, .12, .09); },
    coin() { [[1568, 0], [2093, .075]].forEach(([f, at]) => { tone({ at, f, v: .07, d: .26, a: .001 }); tone({ at, f: f * 2.76, v: .022, d: .12, a: .001 }); }); },
    coins(n = 4) { for (let i = 0; i < n; i++) { const f = R(1900, 3100); tone({ at: i * .06 + R(0, .02), f, v: .045, d: .14, a: .001 }); tone({ at: i * .06, f: f * 1.51, v: .02, d: .09, a: .001 }); } },
    win() { [[523, 0], [659, .1], [784, .2], [1047, .32]].forEach(([f, at], i) => { tone({ at, f, v: .055, d: i === 3 ? .6 : .2, type: 'sawtooth', lp: 1900 }); tone({ at, f, v: .07, d: i === 3 ? .65 : .22, type: 'triangle' }); }); },
    heal() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone({ at: i * .07, f, v: .055, d: .42 })); air({ type: 'highpass', f: 6500, v: .02, a: .1, d: .5 }); },
    gulp() { bubbles(5, 0, .1, 160, 330); S.heal(); },
    alarm() { [0, .16].forEach(at => { tone({ at, f: 988, v: .08, d: .14, type: 'square', lp: 2600 }); tone({ at, f: 1480, v: .04, d: .14 }); }); },
    quick() { [0, .13, .26].forEach((at, i) => tone({ at, f: [660, 660, 990][i], v: .075, d: .12, type: 'square', lp: 3000 })); },
    lock() { thud(0, .22, 420); steel(.03, 1900, .025, .12, 0); steel(.12, 1500, .03, .2, 0); },
    creak() { tone({ f: 130, to: 210, v: .05, d: .4, a: .05, type: 'sawtooth', lp: 900, wob: 23, wobDepth: .5 }); },
    poof() { air({ type: 'lowpass', f: 1500, to: 260, v: .3, a: .01, d: .35, pan: .25 }); },
    heart() { thud(0, .24, 78); thud(.17, .16, 70); },
    thunder() { air({ type: 'lowpass', f: 320, to: 70, v: .5, a: .03, d: 1.7 }); air({ type: 'lowpass', f: 1400, to: 160, v: .16, a: .004, d: .4 }); },
    chirp(pan = 0) { const b = R(2600, 3500); for (let i = 0; i < 3; i++) tone({ at: i * .11 + R(0, .02), f: b * R(.95, 1.1), to: b * R(1.15, 1.4), v: .022, d: .06, a: .01, pan }); },
    gull(pan = 0) { [0, .3].forEach(at => tone({ at, f: 1500, to: 1050, v: .024, d: .2, a: .03, type: 'sawtooth', lp: 2600, pan })); },
    // A crowd is many voices and many hands.
    cheer(v = 1) { [620, 980, 1500].forEach((f, i) => air({ f, to: f * 1.15, q: .8, v: .15 * v / (1 + i * .4), a: .25, d: 1.5, pan: (i - 1) * .5 })); for (let i = 0; i < 46; i++) air({ at: R(.1, 1.6), f: R(1100, 2300), q: 1.2, v: .05 * v * R(.4, 1), a: .001, d: .02, pan: R(-.8, .8) }); for (let i = 0; i < 4; i++) tone({ at: R(.1, .7), f: R(500, 700), to: R(900, 1200), v: .012 * v, d: .4, a: .06, type: 'sawtooth', lp: 1900, pan: R(-.7, .7) }); },
    // Each kind of foe has its own voice.
    foe(kind) {
      const p = .35;
      if (kind === 'beast') { tone({ f: 118, to: 72, v: .17, a: .05, d: .5, type: 'sawtooth', lp: 720, wob: 31, wobDepth: .48, pan: p }); air({ f: 620, to: 380, q: 1.6, v: .12, a: .06, d: .45, pan: p }); }
      else if (kind === 'giant' || kind === 'huge') { const h = kind === 'huge'; tone({ f: h ? 74 : 92, to: h ? 42 : 58, v: .26, a: .08, d: h ? 1 : .65, type: 'sawtooth', lp: 480, wob: 19, wobDepth: .42, pan: p }); air({ type: 'lowpass', f: 520, to: 170, v: .28, a: .08, d: h ? 1 : .65, pan: p }); if (h) air({ f: 900, to: 420, q: 1.2, v: .12, a: .1, d: .8, pan: p }); }
      else if (kind === 'blot') { bubbles(8, 0, .09, 110, 300); air({ type: 'lowpass', f: 700, to: 240, v: .13, a: .05, d: .4, pan: p }); }
      else if (kind === 'flyer') { for (let i = 0; i < 5; i++) air({ at: i * .085, type: 'lowpass', f: 800, v: .13, a: .015, d: .045, pan: p }); tone({ at: .1, f: 2100, to: 1450, v: .02, a: .02, d: .22, type: 'sawtooth', lp: 3600, pan: p }); }
      else if (kind === 'archer') { S.creak(); }
      else { S.step(.3); S.step(.2); air({ f: 800, mid: 2600, to: 900, q: 1.2, v: .12, a: .05, d: .14, pan: p }); }
    },
    stomp() { thud(0, .5, 88, .2); air({ type: 'lowpass', f: 260, to: 90, v: .3, a: .01, d: .5, pan: .2 }); },
    ink() { air({ type: 'lowpass', f: 1300, to: 300, v: .24, a: .004, d: .18, pan: -.1 }); bubbles(4, .03, .08, 130, 280); },
  };
  // The sound that was asked for sets the level, even when it is built from others.
  for (const name of Object.keys(S)) {
    const play = S[name];
    S[name] = (...a) => { if (level) return play(...a); level = name === 'foe' ? FOE_LEVEL[a[0]] || 4 : LEVEL[name] || 1; try { play(...a); } finally { level = 0; } };
  }
  return S;
}
export const NAMES = ['swish', 'hit', 'crit', 'clang', 'dodge', 'ouch', 'arrow', 'splash', 'coin', 'win', 'gulp', 'step', 'stomp', 'cheer', 'thunder'];
