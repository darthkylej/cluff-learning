/* ============================================================
   Background music that follows the story.

   Each track plays from its start, then jumps from b back to a. Those
   two spots hold the same beat of the same tune, so a short crossfade
   (x seconds) hides the seam. `once` tracks play one time.
============================================================ */
export const TRACKS = {
  camp:    { a: 0, b: 143.5, x: 3 },
  travel:  { s: .9, a: 10.15, b: 92.442, x: .4 },
  mystery: { a: 13.2, b: 177.77, x: 2 },
  sneak:   { a: 27.8, b: 91.8, x: .3, v: 1.1 },
  fight:   { a: 8.7, b: 44.7, x: .3, v: .85 },
  boss:    { a: 35.1, b: 163.1, x: .4, v: .9 },
  chase:   { a: 21.55, b: 100.997, x: .3, v: .85 },
  tender:  { a: 0, b: 150, x: 3, v: 1.1 },
  hush:    { a: 0, b: 197, x: 4, v: 1.15 },
  lantern: { once: true, v: 1.1 },
};

// The mood of a place when nothing special is going on.
const MYSTERY = new Set(['wood', 'heartwood', 'marsh', 'mine', 'crystal', 'forge', 'rooftops', 'temple', 'glass', 'ruins', 'glasstower', 'ice', 'lair', 'storm']);
const HUSH = new Set(['grey', 'almost', 'lake', 'library', 'stacks', 'study', 'castle', 'throne']);
// Chapters whose quiet moments are the heart of the story.
const TENDER = new Set([34, 45, 53, 59, 72, 78, 81, 87, 92, 94, 98, 99, 105, 107]);

export function moodOf(scene, chapter, place) {
  if (scene?.t === 'fight') return scene.boss ? 'boss' : 'fight';
  if (scene?.t === 'chase') return 'chase';
  if (scene?.t === 'sneak' || scene?.t === 'lock') return 'sneak';
  if (TENDER.has(chapter)) return 'tender';
  return HUSH.has(place) ? 'hush' : MYSTERY.has(place) ? 'mystery' : 'travel';
}
// Logs allow no mistakes and warmups need the ears, so the music steps back.
export const hushFor = scene => scene?.t === 'log' || scene?.t === 'warm' ? .45 : 1;

export function createMusic(settings) {                 // settings() -> { on, vol }
  const files = {}, spot = {};
  let cur = null, fading = [], duck = 1, duckNow = 1, blocked = false;
  const url = k => files[k] ||= fetch(new URL(`./music/${k}.mp4`, import.meta.url)).then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); }).then(b => URL.createObjectURL(b)).catch(e => { delete files[k]; throw e; });
  const level = k => { const s = settings(); return s.on ? s.vol * (TRACKS[k].v || 1) : 0; };
  const start = el => el.play().then(() => { blocked = false; }).catch(e => { if (e.name === 'NotAllowedError') blocked = true; });
  const setVol = (p, el, g) => { el.volume = Math.max(0, Math.min(1, level(p.key) * g * duckNow)); };

  async function play(key, fade = 1.4) {
    if (cur?.key === key) return;
    const old = cur; if (old) { spot[old.key] = old.el?.currentTime || 0; old.out = fade; old.gone = 0; fading.push(old); }
    const me = cur = key ? { key, gain: 0, up: fade, el: null, next: null, mix: 0 } : null;
    if (!key || !settings().on) return;
    try { await load(me); } catch (e) { /* no music is better than no game */ }
  }
  async function load(me) {
    const src = await url(me.key); if (cur !== me || me.el) return;
    const t = TRACKS[me.key]; me.el = new Audio(src); me.next = t.once ? null : new Audio(src); me.el.preload = 'auto';
    const at = spot[me.key]; me.el.currentTime = !t.once && at > 1 && at < t.b - 4 ? at : (t.s || 0);
    setVol(me, me.el, 0); if (document.visibilityState === 'visible') await start(me.el);
    if (t.once) me.el.onended = () => { if (cur === me && me.after) play(me.after, 2); };
  }

  const DT = 40;
  setInterval(() => {
    const dt = DT / 1000; duckNow += (duck - duckNow) * .08;
    fading = fading.filter(p => { p.gone += dt; const g = p.gain * Math.max(0, 1 - p.gone / p.out); if (p.el) setVol(p, p.el, g * (1 - p.mix)); if (p.next) setVol(p, p.next, g * p.mix); if (g > 0) return true; p.el?.pause(); p.next?.pause(); return false; });
    const p = cur; if (!p?.el || p.el.paused && !p.mix) return;
    p.gain = Math.min(1, p.gain + dt / p.up);
    const t = TRACKS[p.key];
    if (p.next) {
      const left = t.b - p.el.currentTime;
      if (left < 4 && left > 0 && !p.ready) { p.ready = true; p.next.currentTime = t.a; }     // cue it up early so it starts on time
      if (p.ready && !p.timer && !p.mix && left < .25) p.timer = setTimeout(() => { p.timer = 0; if (cur !== p && !fading.includes(p)) return; setVol(p, p.next, 0); start(p.next); p.mix = .001; }, Math.max(0, left * 1000));
      if (p.mix) { p.mix = Math.min(1, p.mix + dt / t.x); if (p.mix >= 1) { p.el.pause(); [p.el, p.next] = [p.next, p.el]; p.mix = 0; p.ready = false; } }
      setVol(p, p.next, p.gain * Math.sqrt(p.mix));
    }
    setVol(p, p.el, p.gain * Math.sqrt(1 - p.mix));
  }, DT);

  const wake = () => { if (cur && settings().on && document.visibilityState === 'visible') { if (!cur.el) load(cur).catch(() => {}); else if (cur.el.paused && !cur.mix && !cur.el.ended) start(cur.el); } };
  for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { if (blocked) wake(); }, { capture: true });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { cur?.el?.pause(); if (cur?.mix) { cur.next.pause(); cur.mix = 0; cur.ready = false; cur.el.currentTime = TRACKS[cur.key].a; } } else wake(); });

  return {
    play, once(key, after) { play(key, .6).then(() => {}); if (cur) cur.after = after; },
    duck(x) { duck = x; }, warm(keys) { if (settings().on) keys.forEach(k => url(k).catch(() => {})); },
    refresh() { if (settings().on) wake(); else { cur?.el?.pause(); cur?.next?.pause(); if (cur) { cur.mix = 0; cur.ready = false; } } },
    get state() { return cur ? { key: cur.key, t: cur.el?.currentTime, playing: !!cur.el && !cur.el.paused, vol: cur.el?.volume, mix: cur.mix } : null; },
  };
}
