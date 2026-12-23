/* ============================================================
   Daily goals, on every page.

   Three jobs:
   1. Counts WORK time. The page says when real work is happening
      (CLSGoals.working = () => true/false) and this adds it up, but
      only while the page is on screen and someone is there. The
      server has the final say and never credits more than real time.
   2. Shows the goal filling up, in the page's #goalPill.
   3. Throws the gold confetti when a goal is reached.

   <script src="shared/goals.js" data-tool="essay-coach"></script>
============================================================ */
window.CLSGoals = (function () {
  const API_URL = 'https://cluff-learning-api.kylecluff.workers.dev';
  const tool = document.currentScript?.dataset.tool || null;
  const EVERY = 20000;
  const self = { working: () => true, idleMs: 60000, touch, celebrate, burst, goal: null, onGoal: null };

  /* ── Confetti, fanfare, banner ───────────────────────────── */
  const css = document.createElement('style');
  css.textContent = `
  .clsg-canvas{position:fixed;inset:0;z-index:9998;pointer-events:none;width:100%;height:100%}
  .clsg-wrap{position:fixed;inset:0;z-index:9999;display:flex;justify-content:center;pointer-events:none;padding:16px;box-sizing:border-box}
  .clsg-wrap.big{align-items:center;background:radial-gradient(circle at 50% 45%,rgba(120,80,0,.55),rgba(4,7,15,.82));pointer-events:auto;cursor:pointer}
  .clsg-wrap.small{align-items:flex-start;padding-top:76px}
  .clsg-banner{text-align:center;color:#2a1c00;font-family:Inter,-apple-system,'Segoe UI',Roboto,sans-serif;
    background:linear-gradient(160deg,#fff3c4,#ffd34d 45%,#f0a500);border:2px solid #fff6d8;border-radius:18px;
    box-shadow:0 0 60px rgba(255,200,60,.65),0 20px 60px rgba(0,0,0,.5);animation:clsgIn .55s cubic-bezier(.2,1.6,.4,1)}
  .big .clsg-banner{padding:34px 40px;max-width:560px}
  .small .clsg-banner{padding:12px 24px;border-radius:999px;height:max-content}
  .clsg-icon{font-size:64px;line-height:1.1;animation:clsgWob 1.4s ease-in-out infinite}
  .small .clsg-icon{font-size:26px;display:inline-block;vertical-align:middle;margin-right:10px}
  .clsg-title{font-weight:900;letter-spacing:-.01em;font-size:clamp(28px,6vw,46px);line-height:1.05;margin:6px 0}
  .small .clsg-title{font-size:19px;display:inline-block;vertical-align:middle;margin:0}
  .clsg-sub{font-size:17px;font-weight:600;opacity:.85}
  .small .clsg-sub{display:none}
  .clsg-tap{margin-top:16px;font-size:12px;letter-spacing:.14em;text-transform:uppercase;opacity:.6;font-weight:700}
  @keyframes clsgIn{from{transform:scale(.3) rotate(-6deg);opacity:0}to{transform:none;opacity:1}}
  @keyframes clsgWob{50%{transform:rotate(9deg) scale(1.12)}}
  #goalPill{display:inline-flex;align-items:center;gap:8px;white-space:nowrap;font:700 12.5px/1 Inter,-apple-system,'Segoe UI',Roboto,sans-serif;
    color:#ffe9a8;background:rgba(245,185,50,.10);border:1px solid rgba(245,185,50,.38);border-radius:999px;padding:5px 12px 5px 6px}
  #goalPill:empty{display:none}
  #goalPill svg{width:22px;height:22px;flex:none}
  #goalPill.full{color:#2a1c00;background:linear-gradient(160deg,#ffe48a,#f5b932);border-color:#ffe9a8}
  #goalPill.resting{opacity:.62}
  @media (prefers-reduced-motion:reduce){.clsg-banner,.clsg-icon{animation:none}}`;
  document.head.appendChild(css);

  let cv, cx, bits = [], raf = 0, lastT = 0;
  const GOLD = ['#ffd34d', '#ffe9a8', '#f0a500', '#fff6d8', '#e8b923', '#ffc400'];
  function burst(n, from) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) n = Math.min(n, 40);
    if (!cv) { cv = document.createElement('canvas'); cv.className = 'clsg-canvas'; document.body.appendChild(cv); cx = cv.getContext('2d'); }
    cv.width = innerWidth; cv.height = innerHeight;
    for (let i = 0; i < n; i++) {
      const rain = from === 'rain';
      bits.push({ x: rain ? Math.random() * cv.width : cv.width / 2 + (Math.random() - .5) * cv.width * .3,
        y: rain ? -20 - Math.random() * cv.height * .9 : cv.height * .32,
        vx: (Math.random() - .5) * (rain ? 80 : 760), vy: rain ? 60 + Math.random() * 120 : -200 - Math.random() * 520,
        r: 4 + Math.random() * 7, a: Math.random() * 6.3, va: (Math.random() - .5) * 12, f: Math.random() * 6.3,
        c: GOLD[i % GOLD.length], star: i % 6 === 0, life: rain ? 7 : 3.4 });
    }
    if (!raf) { lastT = performance.now(); raf = requestAnimationFrame(step); }
  }
  function step(t) {
    const dt = Math.min(.05, (t - lastT) / 1000); lastT = t;
    cx.clearRect(0, 0, cv.width, cv.height);
    bits = bits.filter(b => (b.life -= dt) > 0 && b.y < cv.height + 30);
    for (const b of bits) {
      b.vy = Math.min(b.vy + 520 * dt, 260); b.vx *= 1 - .8 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt; b.f += 9 * dt;
      cx.save(); cx.translate(b.x, b.y); cx.rotate(b.a); cx.globalAlpha = Math.min(1, b.life); cx.fillStyle = b.c;
      if (b.star) { cx.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? b.r * .5 : b.r * 1.2; cx.lineTo(Math.cos(i * .628) * r, Math.sin(i * .628) * r); } cx.fill(); }
      else { cx.scale(1, Math.abs(Math.cos(b.f)) * .9 + .1); cx.fillRect(-b.r, -b.r * .6, b.r * 2, b.r * 1.2); }
      cx.restore();
    }
    if (bits.length) raf = requestAnimationFrame(step); else { raf = 0; cx.clearRect(0, 0, cv.width, cv.height); }
  }

  let ac;
  function fanfare(big) {
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume();
      const notes = big ? [[523, 0, .16], [523, .17, .1], [523, .28, .1], [698, .4, .3], [880, .72, .2], [1046, .94, .7], [698, .94, .7], [1396, 1.0, .6]]
                        : [[784, 0, .12], [1046, .12, .12], [1318, .24, .35]];
      for (const [f, at, d] of notes) {
        const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
        o.type = 'triangle'; o.frequency.value = f;
        g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.2, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + d + .15);
        o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + .2);
      }
    } catch (e) { /* sound is a bonus */ }
  }

  // One party at a time; the next waits its turn.
  let queue = Promise.resolve();
  function celebrate({ title, sub = '', icon = '🏆', big = false }) {
    queue = queue.then(() => new Promise(done => {
      const wrap = document.createElement('div');
      wrap.className = 'clsg-wrap ' + (big ? 'big' : 'small');
      wrap.setAttribute('role', 'status');
      const b = document.createElement('div'); b.className = 'clsg-banner';
      for (const [cls, text] of [['clsg-icon', icon], ['clsg-title', title], ['clsg-sub', sub], ...(big ? [['clsg-tap', 'Tap to keep going']] : [])]) {
        if (!text) continue;
        const e = document.createElement('div'); e.className = cls; e.textContent = text; b.appendChild(e);
      }
      wrap.appendChild(b); document.body.appendChild(wrap);
      fanfare(big); burst(big ? 170 : 80);
      let rain; if (big) rain = setTimeout(() => burst(190, 'rain'), 500);
      let over = false;
      const end = () => { if (over) return; over = true; clearTimeout(rain); wrap.remove(); setTimeout(done, 250); };
      if (big) wrap.addEventListener('click', end);
      setTimeout(end, big ? 8000 : 3600);
    }));
    return queue;
  }

  /* ── Work clock ──────────────────────────────────────────── */
  let work = 0, lastInput = Date.now(), lastTick = Date.now(), lastBeat = 0, sending = false;
  function touch() { lastInput = Date.now(); }
  for (const e of ['pointerdown', 'keydown', 'input', 'wheel', 'touchmove']) addEventListener(e, touch, { passive: true, capture: true });
  const isWorking = () => document.visibilityState === 'visible' && Date.now() - lastInput < self.idleMs && !!self.working();

  const mine = () => self.goal?.subjects.find(s => s.slug === tool);
  // Seconds left before something worth celebrating happens.
  function left() {
    const s = mine(); if (!s) return Infinity;
    if (self.goal.is_school_day && !s.full) return s.target - s.filled;
    return s.owed > 0 ? s.owed : Infinity;
  }

  async function beat() {
    const token = localStorage.getItem('cls_jwt');
    if (!token || !tool || sending) return;
    const secs = Math.floor(work); work -= secs; lastBeat = Date.now(); sending = true;
    try {
      const res = await fetch(API_URL + '/activity/beat', { method: 'POST', keepalive: true,
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify({ tool, work: secs }) });
      if (!res.ok) throw new Error(res.status);
      const r = await res.json();
      if (r.goal) { self.goal = r.goal; notice(r.goal); if (self.onGoal) self.onGoal(r.goal); }
    } catch (e) { work = Math.min(70, work + secs); }        // try again next time
    sending = false; draw();
  }

  /* ── What just happened? Remember it, so each party happens once
        even if the goal was reached as the last page was closing. ── */
  const who = () => { try { return JSON.parse(atob(localStorage.getItem('cls_jwt').split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).session_id.slice(0, 8); } catch (e) { return 'x'; } };
  function once(key) {
    const k = 'cls_party'; let m = {};
    try { m = JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { }
    const id = who() + key; if (m[id]) return false;
    const keep = Object.entries(m).slice(-60); keep.push([id, 1]);
    try { localStorage.setItem(k, JSON.stringify(Object.fromEntries(keep))); } catch (e) { }
    return true;
  }
  let owedBefore = null;
  function notice(g) {
    const s = mine();
    if (s && s.full && s.worked > 0 && !g.day_complete && once(`${g.today}:${s.slug}`)) celebrate({ title: `${s.name} complete!`, icon: '⭐' });
    if (g.day_complete && g.subjects.some(x => x.worked > 0) && once(`${g.today}:day`)) {
      if (s) once(`${g.today}:${s.slug}`);
      celebrate({ big: true, icon: '🏆', title: 'All goals done!', sub: g.streak > 1 ? `That is ${g.streak} school days in a row!` : 'You finished every goal for today.' });
    }
    if (owedBefore > 0 && g.owed_seconds === 0 && once(`${g.today}:owed`)) celebrate({ big: !g.is_school_day, icon: '🌟', title: 'All caught up!', sub: 'Every short day this week is filled in.' });
    owedBefore = g.owed_seconds;
    if (g.family_done && once(`${g.today}:family`)) celebrate({ big: true, icon: '🍿', title: 'The whole crew did it!', sub: 'One more day on the trail to the movie!' });
  }

  const mmss = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  function draw() {
    const el = document.getElementById('goalPill'); const s = mine();
    if (!el || !s) return;
    const makeup = !self.goal.is_school_day || s.full;
    let frac, text;
    if (makeup && s.owed > 0) { const l = Math.max(0, s.owed - work); frac = 1 - Math.min(1, l / s.target); text = `${mmss(l)} to make up`; }
    else if (!self.goal.is_school_day) { el.textContent = ''; return; }
    else if (s.full) { frac = 1; text = 'Goal done!'; }
    else { const have = Math.min(s.target, s.filled + work); frac = have / s.target; text = `${mmss(have)} of ${Math.round(s.target / 60)} min`; }
    const c = 2 * Math.PI * 8;
    el.innerHTML = `<svg viewBox="0 0 22 22"><circle cx="11" cy="11" r="8" fill="none" stroke="rgba(255,233,168,.22)" stroke-width="4"/>` +
      `<circle cx="11" cy="11" r="8" fill="none" stroke="${s.full && !(s.owed > 0) ? '#7a5200' : '#ffd34d'}" stroke-width="4" stroke-linecap="round" stroke-dasharray="${(frac * c).toFixed(1)} ${c}" transform="rotate(-90 11 11)"/></svg><span></span>`;
    el.lastChild.textContent = text;
    el.classList.toggle('full', s.full && !(s.owed > 0));
    el.classList.toggle('resting', !s.full && !isWorking());
  }

  if (tool) {
    setInterval(() => {
      const now = Date.now(), dt = Math.min(2, (now - lastTick) / 1000); lastTick = now;
      if (isWorking()) work += dt;
      draw();
      if (document.visibilityState !== 'visible') return;
      if (now - lastBeat >= EVERY || work >= left() + .5) { if (now - lastBeat > 2500) beat(); }
    }, 1000);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') beat(); else { touch(); beat(); } });
    addEventListener('pagehide', beat);
    beat();
  }
  self.once = once;
  return self;
})();
