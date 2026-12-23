/* What this kid knows, fact by fact, and which one to ask next.
   Weak and slow facts come up often, gold ones now and then, and a missed
   one returns a few problems later instead of straight away. */
window.FactBrain = (function () {
  const API_URL = 'https://cluff-learning-api.kylecluff.workers.dev';
  const stats = new Map(); let pending = [], later = [], recent = [], asked = 0;
  const key = p => `${p.op}:${p.a}:${p.b}`;
  const call = (m, path, body) => fetch(API_URL + path, { method: m, keepalive: true, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + localStorage.getItem('cls_jwt') }, body: body && JSON.stringify(body) }).then(r => r.ok ? r.json() : Promise.reject(r.status));
  // Bigger sums need more thinking time before they can count as fast.
  const fast = p => (p.op === 'mul' || p.op === 'div') ? 4500 : Math.max(Math.abs(p.a), Math.abs(p.b)) <= 20 ? 4500 : 9000;
  function level(p) {                              // 0 new, 1 learning, 2 good, 3 gold
    const s = stats.get(key(p)); if (!s || !s.attempts) return 0;
    if (s.streak >= 3 && s.avg_ms != null && s.avg_ms <= fast(p)) return 3;
    return s.streak >= 2 ? 2 : 1;
  }
  const rand = r => r.min + Math.floor(Math.random() * (r.max - r.min + 1));
  function make(op, x, y) {
    if (op === 'mul') return { op, a: x, b: y, answer: x * y };
    if (op === 'div') return { op, a: x * y, b: x, answer: y };
    if (op === 'add') return { op, a: x, b: y, answer: x + y };
    return { op, a: x, b: y, answer: x - y };
  }
  const fields = (op, s) => op === 'div' ? [s.divisor, s.quotient] : [s.a, s.b];
  // Every fact in a set when it is small enough to list, else null.
  function list(op, s) {
    const [f, g] = fields(op, s);
    if ((f.max - f.min + 1) * (g.max - g.min + 1) > 450) return null;
    const out = [];
    for (let x = f.min; x <= f.max; x++) for (let y = g.min; y <= g.max; y++) {
      if (op === 'sub' && !s.negatives && x < y) continue;
      out.push(make(op, x, y));
    }
    return out.length ? out : null;
  }
  function sample(op, s) {
    const [f, g] = fields(op, s); let x = rand(f), y = rand(g);
    if (op === 'sub' && !s.negatives && x < y) [x, y] = [y, x];
    return make(op, x, y);
  }
  function next(settings) {
    asked++;
    const ready = later.findIndex(l => l.at <= asked);
    if (ready >= 0) { const [l] = later.splice(ready, 1); return remember({ ...l.p, again: true }); }
    const ops = Object.keys(settings).filter(o => settings[o].on), op = ops[Math.floor(Math.random() * ops.length)];
    const pool = list(op, settings[op]) || Array.from({ length: 14 }, () => sample(op, settings[op]));
    const learning = pool.filter(p => level(p) === 1).length;
    const W = [learning >= 8 ? .25 : 2.2, 6, 2, .55];     // do not pile on new facts while many are shaky
    let total = 0; const w = pool.map(p => { const v = recent.includes(key(p)) ? 0 : W[level(p)]; total += v; return v; });
    let r = Math.random() * total;
    for (let i = 0; i < pool.length; i++) { r -= w[i]; if (r < 0) return remember({ ...pool[i] }); }
    return remember({ ...pool[Math.floor(Math.random() * pool.length)] });
  }
  function remember(p) { recent.push(key(p)); if (recent.length > 4) recent.shift(); return p; }
  function record(p, ok, ms) {
    const k = key(p), s = stats.get(k) || { attempts: 0, correct: 0, streak: 0, avg_ms: null }, was = level(p);
    s.attempts++;
    if (ok) { s.correct++; s.streak++; s.avg_ms = s.avg_ms == null ? ms : Math.round(s.avg_ms * .6 + ms * .4); }
    else { s.streak = 0; if (!later.some(l => key(l.p) === k)) later.push({ at: asked + 3 + Math.floor(Math.random() * 2), p: { op: p.op, a: p.a, b: p.b, answer: p.answer } }); }
    stats.set(k, s);
    pending.push({ op: p.op, a: p.a, b: p.b, ok, ms: Math.round(ms) });
    if (pending.length >= 8) flush();
    return { newGold: ok && was < 3 && level(p) === 3 };
  }
  async function flush() {
    if (!pending.length) return; const send = pending; pending = [];
    try { await call('POST', '/math/results', { results: send }); } catch (e) { pending = send.concat(pending).slice(-80); }
  }
  addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  async function load() { const r = await call('GET', '/math/stats'); for (const f of r.facts || []) stats.set(key(f), { ...f }); }
  const golds = settings => { let gold = 0, all = 0; for (const op in settings) if (settings[op].on) { const l = list(op, settings[op]); if (l) { all += l.length; gold += l.filter(p => level(p) === 3).length; } } return { gold, all }; };
  const pace = () => { const v = [...stats.values()].filter(s => s.avg_ms).map(s => s.avg_ms).sort((a, b) => a - b); return v.length >= 8 ? v[Math.floor(v.length / 2)] : 6000; };
  const goldTotal = () => { let n = 0; for (const [k] of stats) { const [op, a, b] = k.split(':'); if (level({ op, a: +a, b: +b }) === 3) n++; } return n; };
  return { load, next, record, flush, level, list, golds, goldTotal, pace, make };
})();
