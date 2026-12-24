/* ============================================================
   Living scenes. Each place is a list of small moving things, drawn on
   two canvases: one behind the characters, one in front for depth.
   Points like chimneys are given in picture coordinates (0 to 1), so
   smoke comes out of the painted chimney at any screen size.
============================================================ */
const R = (a, b) => a + Math.random() * (b - a), TAU = Math.PI * 2;
const PLACES = {
  millbrook: ['cloud 3', 'smoke .158 .235', 'smoke .376 .505', 'smoke .468 .57', 'lamp .878 .33 .03', 'lamp .178 .475 .03', 'lamp .062 .625 .03', 'lamp .224 .605 .03', 'bird', 'leaf 5', 'firefly 7'],
  wood: ['beam', 'leaf 12', 'mote 26', 'firefly 12', 'butterfly 2', 'bird'],
  heartwood: ['glow .68 .42 .3 255,190,70', 'glow .3 .47 .1 255,200,90', 'spark 44', 'firefly 14', 'leaf 5 gold'],
  bridge: ['cloud 3', 'glint .24 .62 .66 .76 34', 'glint .19 .46 .3 .53 8', 'butterfly 3', 'bird', 'leaf 6', 'mote 14'],
  river: ['cloud 3', 'glint .27 .54 .38 .75 30', 'glint .4 .56 .78 .74 22', 'butterfly 2', 'bird', 'leaf 4', 'mote 10'], marsh: ['fog 5', 'glint .3 .56 .72 .73 12', 'glow .13 .3 .14 255,190,90', 'firefly 26', 'bubble 5', 'dragonfly 2', 'leaf 3'],
  foothills: ['cloud 4', 'glow .055 .295 .12 255,215,140', 'bird', 'seed 16', 'leaf 4', 'butterfly 2'], mine: ['fog 2', 'lamp .224 .215 .05', 'lamp .272 .38 .03', 'lamp .385 .405 .02', 'lamp .515 .27 .03', 'lamp .755 .18 .045', 'lamp .72 .285 .02', 'lamp .793 .24 .025', 'lamp .894 .21 .02', 'lamp .949 .19 .02', 'lamp .83 .425 .035', 'lamp .652 .52 .025', 'lamp .6 .39 .04', 'dust 22', 'bat', 'drip 2'],
  crystal: ['glow .36 .42 .3 90,170,255', 'glow .92 .42 .14 90,220,255', 'glow .604 .43 .06 110,230,255', 'twinkle 40 170,215,255', 'glint .3 .67 .9 .74 18', 'mote 16', 'drip 3'], forge: ['glow .33 .5 .34 255,100,30', 'lamp .29 .58 .14', 'lamp .39 .6 .1', 'ember 44', 'dust 10', 'shimmer'],
  road: ['cloud 4', 'glow .128 .176 .12 255,225,150', 'bird', 'butterfly 3', 'leaf 6', 'seed 8'], city: ['cloud 3', 'bird', 'petal 7', 'mote 10'],
  academy: ['dust 24', 'beam', 'lamp .2 .3 .06', 'lamp .8 .3 .06'], arena: ['cloud 3', 'petal 16', 'dust 14', 'bird'],
  rooftops: ['star 50', 'shoot', 'bat', 'lamp .7 .35 .04', 'cloud 2 dim'], clockmarket: ['mote 26', 'lamp .25 .3 .07', 'lamp .6 .25 .07', 'lamp .85 .35 .06', 'dust 10'],
  tower: ['cloud 6 low', 'bird', 'mote 10'], ship: ['cloud 3', 'glow .315 .292 .13 255,240,190', 'lamp .911 .23 .05', 'gull', 'glint .27 .5 .42 .64 24', 'glint .4 .5 .95 .64 16', 'spray'], island: ['cloud 3', 'glow .136 .232 .12 255,240,180', 'gull', 'glint .14 .52 .23 .76 22', 'glint .1 .56 .9 .7 22', 'petal 6', 'butterfly 2'],
  sea: ['cloud 3', 'glow .288 .485 .12 255,200,120', 'smoke .777 .52', 'gull', 'glint .23 .51 .36 .8 30', 'glint 0 .52 1 .8 22', 'spray'], temple: ['glow .46 .02 .3 210,255,250', 'beam', 'bubble 34', 'fish 6', 'glint .05 .78 .95 .95 24', 'mote 16'], storm: ['cloud 5 dim', 'glow .58 .17 .2 150,255,210', 'lamp .911 .23 .06', 'rain 120', 'flash', 'spray', 'spray'],
  shore: ['cloud 3', 'glow .293 .315 .12 255,190,110', 'gull', 'glint .24 .34 .35 .5 20', 'glint 0 .4 1 .76 28', 'bubble 5'], desert: ['dust 46 wind', 'cloud 2', 'bird', 'shimmer'], glass: ['twinkle 44 255,250,225', 'dust 20 wind', 'cloud 2', 'shimmer'],
  oasis: ['cloud 2', 'glint .3 .6 .7 .75 20', 'butterfly 3', 'petal 8', 'bird'], ruins: ['dust 34 wind', 'mote 16', 'beam'], glasstower: ['twinkle 30 255,245,210', 'glow .5 .45 .2 255,215,110', 'dust 24 wind', 'cloud 2'],
  snow: ['snow 90', 'cloud 3'], ice: ['snow 50', 'twinkle 30 210,240,255'], snowvillage: ['snow 80', 'smoke .3 .45', 'smoke .62 .42', 'lamp .35 .6 .05', 'cloud 2'],
  lair: ['twinkle 34 190,255,225', 'glow .5 .6 .25 110,240,170', 'mote 20', 'drip 4'], peak: ['cloud 6 low', 'snow 44', 'bird'],
  grey: ['fog 7', 'paper 9'], almost: ['fog 6', 'paper 7'], lake: ['fog 6', 'glint 0 .6 1 .95 16 pale'], library: ['paper 9', 'mote 26', 'lamp .2 .35 .06', 'lamp .78 .3 .06'],
  stacks: ['paper 7', 'dust 20', 'lamp .5 .3 .08'], study: ['mote 24', 'lamp .5 .5 .14', 'paper 5'], sky: ['cloud 8 low', 'bird', 'spark 10'], castle: ['fog 5', 'cloud 4 dim', 'paper 4'], throne: ['mote 30', 'glow .5 .55 .22 255,225,150', 'spark 14'],
};
const cut = kind => new Set(['leaf', 'snow', 'rain', 'ember', 'petal', 'paper', 'bubble', 'dust', 'fog', 'spark']).has(kind);   // these also pass in front

export function startScene(back, front, key, { pos = [.5, .88], ratio = 1500 / 844, onBird, quiet = false } = {}) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cb = back.getContext('2d'), cf = front?.getContext('2d');
  const size = c => { const r = c.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 1.25); const w = Math.max(2, Math.round(c.clientWidth * k)), h = Math.max(2, Math.round(c.clientHeight * k)); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } };
  size(back); if (front) size(front);
  let raf = 0, last = 0, T = 0, stopped = false, gust = 0; const things = [], bursts = [];
  const make = (kind, a) => {
    const n = Number(a[0]) || 1;
    if (['smoke', 'lamp', 'glow', 'beam', 'flash', 'shoot', 'bird', 'gull', 'bat', 'spray', 'shimmer'].includes(kind)) { things.push({ kind, a, next: R(2, 9), bits: [], on: 0 }); return; }
    if (kind === 'glint' || kind === 'twinkle') { const g = kind === 'glint'; const m = g ? Number(a[4]) : n; for (let i = 0; i < m; i++) things.push({ kind, a, p: R(0, TAU), s: R(.6, 1.5), x: Math.random(), y: Math.random(), v: R(1.2, 3) }); return; }
    for (let i = 0; i < n; i++) things.push({ kind, a, x: Math.random(), y: Math.random(), s: R(.55, 1.3), p: R(0, TAU), v: R(.7, 1.4), front: cut(kind) && Math.random() < .28, c: Math.random() });
  };
  for (const line of PLACES[key] || ['mote 14']) { const [kind, ...a] = line.split(' '); make(kind, a); }

  // From picture coordinates to this canvas, the way "object-fit: cover" lays the picture out.
  const at = (px, py, W, H) => { const k = Math.max(W / ratio, H), iw = k * ratio, ih = k; return [(W - iw) * pos[0] + px * iw, (H - ih) * pos[1] + py * ih, k]; };
  const glow = (c, x, y, r, rgb, al) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${al})`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
  const wing = (c, x, y, s, f, col) => { c.strokeStyle = col; c.lineWidth = Math.max(1.2, s * .16); c.lineCap = 'round'; c.beginPath(); c.moveTo(x - s, y - f * s * .7); c.quadraticCurveTo(x - s * .4, y - s * .28 - f * s * .15, x, y); c.quadraticCurveTo(x + s * .4, y - s * .28 - f * s * .15, x + s, y - f * s * .7); c.stroke(); };

  function thing(t, dt) {
    const c = t.front && cf ? cf : cb, W = c.canvas.width, H = c.canvas.height, u = H / 400, big = t.front ? 1.9 : 1; let x = t.x * W, y = t.y * H;
    const wrap = () => { if (t.y > 1.08) { t.y = -.08; t.x = Math.random(); } if (t.y < -.08) { t.y = 1.08; t.x = Math.random(); } if (t.x > 1.1) t.x = -.1; if (t.x < -.1) t.x = 1.1; };
    switch (t.kind) {
      case 'leaf': case 'petal': { t.y += .055 * t.v * big * dt; t.x += (Math.sin(T * 1.1 + t.p) * .035 + gust * .22 * t.v) * dt; wrap(); const s = 6.4 * t.s * u * big, col = t.kind === 'petal' ? ['#ffd1dc', '#ffc0cb', '#fff0f3'][t.c * 3 | 0] : t.a[1] ? ['#ffd97a', '#ffb93d', '#fff0b0'][t.c * 3 | 0] : ['#e0a63a', '#c9782d', '#9fb548', '#d9c24d'][t.c * 4 | 0];
        c.save(); c.translate(x, y); c.rotate(Math.sin(T * 1.3 + t.p) * 1.2 + t.p); c.scale(1, .35 + .65 * Math.abs(Math.cos(T * 1.9 * t.v + t.p))); c.globalAlpha = t.front ? .8 : .95; c.fillStyle = col; c.beginPath(); c.moveTo(-s, 0); c.quadraticCurveTo(0, -s * .85, s, 0); c.quadraticCurveTo(0, s * .85, -s, 0); c.fill(); if (t.kind === 'leaf') { c.strokeStyle = 'rgba(90,50,10,.45)'; c.lineWidth = .8 * u; c.beginPath(); c.moveTo(-s, 0); c.lineTo(s * 1.25, 0); c.stroke(); } c.restore(); break; }
      case 'seed': t.y -= .006 * t.v * dt; t.x += (.02 * t.v + gust * .12) * dt; wrap(); c.globalAlpha = .75; c.strokeStyle = '#fff'; c.lineWidth = .8 * u; c.beginPath(); for (let i = -2; i < 3; i++) { c.moveTo(x, y); c.lineTo(x + i * 2.4 * u * t.s, y - 5.5 * u * t.s); } c.stroke(); break;
      case 'mote': t.x += (Math.sin(T * .35 + t.p) * .009 + gust * .03) * dt; t.y += Math.cos(T * .28 + t.p * 2) * .008 * dt; wrap(); c.globalAlpha = .22 + .4 * Math.abs(Math.sin(T * .7 + t.p)); c.fillStyle = '#fff3c4'; c.beginPath(); c.arc(x, y, 1.7 * t.s * u, 0, TAU); c.fill(); break;
      case 'firefly': { t.x += Math.sin(T * .5 * t.v + t.p) * .022 * dt; t.y = Math.min(.95, Math.max(.35, t.y + Math.cos(T * .7 * t.v + t.p * 3) * .03 * dt)); const l = Math.max(0, Math.sin(T * 1.25 * t.v + t.p)) ** 2; if (l < .02) break; glow(c, x, t.y * H, 14 * u * t.s, '255,236,120', .75 * l); c.globalAlpha = l; c.fillStyle = '#fffde0'; c.beginPath(); c.arc(x, t.y * H, 1.8 * u * t.s, 0, TAU); c.fill(); break; }
      case 'butterfly': case 'dragonfly': { t.x += (.028 * t.v + Math.sin(T * .8 + t.p) * .03) * dt; t.y = .62 + .16 * Math.sin(T * .55 * t.v + t.p) + .03 * Math.sin(T * 3 + t.p); if (t.x > 1.1) t.x = -.1; const s = 6.5 * u * t.s, f = Math.abs(Math.sin(T * 11 + t.p)), col = ['#ff9e4a', '#7fb4ff', '#ffe06a', '#f48fc0'][t.c * 4 | 0]; y = t.y * H; c.save(); c.translate(x, y); c.rotate(.25); c.fillStyle = t.kind === 'butterfly' ? col : 'rgba(200,240,255,.75)'; for (const d of [-1, 1]) { c.beginPath(); c.ellipse(d * s * .5 * f, -s * .3, s * .62 * f + .4, s * .72, d * .5, 0, TAU); c.ellipse(d * s * .4 * f, s * .4, s * .42 * f + .3, s * .5, d * -.4, 0, TAU); c.fill(); } c.fillStyle = '#3a2a1c'; c.fillRect(-.7 * u, -s * .7, 1.4 * u, s * 1.4); c.restore(); break; }
      case 'spark': case 'ember': t.y -= (t.kind === 'ember' ? .13 : .05) * t.v * big * dt; t.x += Math.sin(T * 1.4 + t.p) * .02 * dt; wrap(); c.globalAlpha = Math.min(1, (1.05 - Math.abs(t.y - .5)) * (.45 + .55 * Math.abs(Math.sin(T * 3 * t.v + t.p)))); c.fillStyle = t.kind === 'ember' ? (t.c < .5 ? '#ff8a3a' : '#ffd070') : '#ffe9a0'; c.beginPath(); c.arc(x, y, (t.kind === 'ember' ? 2 : 1.9) * t.s * u * big, 0, TAU); c.fill(); break;
      case 'snow': t.y += .1 * t.v * big * dt; t.x += (Math.sin(T * .8 + t.p) * .02 + gust * .3) * dt; wrap(); c.globalAlpha = t.front ? .65 : .9; c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 2.7 * t.s * u * big, 0, TAU); c.fill(); break;
      case 'rain': t.y += 1.6 * t.v * dt; t.x -= .28 * dt; if (t.y > 1.05) { t.y = -.1; t.x = R(0, 1.3); } c.globalAlpha = .5; c.strokeStyle = '#cfe2ee'; c.lineWidth = 1.3 * u * big; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 4 * u, y - 20 * u * t.s * big); c.stroke(); break;
      case 'dust': { const w = t.a[1] === 'wind'; t.x += (w ? .13 * t.v + gust * .4 : .008 + gust * .04) * dt * big; t.y += Math.sin(T * .9 + t.p) * .012 * dt; wrap(); c.globalAlpha = .18 + .3 * Math.abs(Math.sin(T * .6 + t.p)); c.fillStyle = w ? '#ffe2ad' : '#ffeccb'; c.beginPath(); c.ellipse(x, y, (w ? 4.5 : 1.8) * t.s * u * big, 1.4 * t.s * u * big, 0, 0, TAU); c.fill(); break; }
      case 'bubble': t.y -= .1 * t.v * big * dt; t.x += Math.sin(T * 2 + t.p) * .012 * dt; wrap(); c.globalAlpha = .55; c.strokeStyle = '#d9f7ff'; c.lineWidth = 1.2 * u; c.beginPath(); c.arc(x, y, 4.2 * t.s * u * big, 0, TAU); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x - 1.4 * t.s * u, y - 1.6 * t.s * u, 1 * t.s * u, 0, TAU); c.fill(); break;
      case 'paper': t.y += .045 * t.v * big * dt; t.x += (Math.sin(T * .7 + t.p) * .05 + gust * .15) * dt; wrap(); c.save(); c.translate(x, y); c.rotate(T * .5 * t.v + t.p); c.scale(1, .25 + .75 * Math.abs(Math.cos(T * 1.2 + t.p))); c.globalAlpha = .85; c.fillStyle = '#f6efdc'; { const s = 9 * t.s * u * big; c.fillRect(-s, -s * .7, s * 2, s * 1.4); c.fillStyle = 'rgba(80,70,60,.35)'; for (let i = -1; i < 2; i++) c.fillRect(-s * .7, i * s * .35, s * 1.3, s * .09); } c.restore(); break;
      case 'fog': { t.x += .012 * t.v * dt * (t.front ? 1.6 : 1); if (t.x > 1.4) t.x = -.4; const r = H * .34 * t.s, fy = H * (t.front ? .88 : .35 + t.y * .5); c.save(); c.translate(t.x * W, fy); c.scale(2.6, .62); glow(c, 0, 0, r, '255,255,255', t.front ? .2 : .26); c.restore(); break; }
      case 'cloud': { const low = t.a[1] === 'low', dim = t.a[1] === 'dim'; t.x += .0062 * t.v * (low ? 3 : 1) * dt; if (t.x > 1.35) t.x = -.35; const cy = H * (low ? .12 + t.y * .55 : .02 + t.y * .24), s = H * .16 * t.s; for (let i = 0; i < 5; i++) glow(c, t.x * W + (i - 2) * s * .62, cy + Math.sin(i * 2 + t.p) * s * .16, s * (1 - Math.abs(i - 2) * .17), dim ? '120,130,150' : '255,250,240', dim ? .2 : .2); break; }
      case 'star': c.globalAlpha = .25 + .75 * Math.abs(Math.sin(T * .9 * t.v + t.p)); c.fillStyle = '#fff'; c.beginPath(); c.arc(x, t.y * H * .5, 1.3 * t.s * u, 0, TAU); c.fill(); break;
      case 'glint': { const l = Math.max(0, Math.sin(T * t.v + t.p)) ** 5; if (l < .03) { if (Math.random() < .02) { t.x = Math.random(); t.y = Math.random(); } break; } const [x0, y0, x1, y1] = t.a.map(Number), [gx, gy] = at(x0 + (x1 - x0) * t.x, y0 + (y1 - y0) * t.y, W, H), s = 7 * t.s * u; c.globalAlpha = l * .9; c.fillStyle = '#fff'; c.beginPath(); c.moveTo(gx - s, gy); c.quadraticCurveTo(gx, gy, gx, gy - s * .55); c.quadraticCurveTo(gx, gy, gx + s, gy); c.quadraticCurveTo(gx, gy, gx, gy + s * .55); c.quadraticCurveTo(gx, gy, gx - s, gy); c.fill(); break; }
      case 'twinkle': { const l = Math.max(0, Math.sin(T * t.v * .8 + t.p)) ** 6; if (l < .03) { if (Math.random() < .02) { t.x = Math.random(); t.y = Math.random(); } break; } const s = 9 * t.s * u; c.globalAlpha = l; c.fillStyle = `rgb(${t.a[1]})`; c.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? s * .16 : s, g = i * TAU / 8; c.lineTo(x + Math.cos(g) * r, y * .85 + Math.sin(g) * r); } c.fill(); break; }
      case 'fish': { t.x += .035 * t.v * dt; if (t.x > 1.15) { t.x = -.15; t.y = R(.12, .6); } const s = 12 * t.s * u, fy = (Math.min(.65, t.y)) * H + Math.sin(T * 1.5 + t.p) * 4 * u, w = Math.sin(T * 9 * t.v + t.p) * s * .3; c.globalAlpha = .55; c.fillStyle = ['#ffb35c', '#8fe0ff', '#ffe27a'][t.c * 3 | 0]; c.beginPath(); c.ellipse(x, fy, s, s * .42, 0, 0, TAU); c.moveTo(x - s * .8, fy); c.lineTo(x - s * 1.6, fy - s * .45 + w); c.lineTo(x - s * 1.6, fy + s * .45 + w); c.fill(); break; }
      case 'drip': { t.t = (t.t ?? R(0, 4)) - dt; if (t.t < 0) { t.f = 0; t.t = R(3, 8); t.x = R(.1, .9); } if (t.f !== undefined) { t.f += dt; const fy = t.f * t.f * H * 1.2; if (fy > H * .86) { t.f = undefined; burst('drop', t.x * 100, 14, 5); break; } c.globalAlpha = .8; c.fillStyle = '#d5efff'; c.beginPath(); c.ellipse(t.x * W, fy, 1.7 * u, 4.5 * u, 0, 0, TAU); c.fill(); } break; }
      case 'smoke': { const [sx, sy, k] = at(+t.a[0], +t.a[1], W, H); t.next -= dt; if (t.next < 7.6) { t.next = 8; t.bits.push({ x: 0, y: 0, l: 0, r: R(.8, 1.2), d: R(-1, 1) }); } t.bits = t.bits.filter(b => (b.l += dt / 5) < 1); for (const b of t.bits) glow(c, sx + (b.l * .035 + Math.sin(T * .9 + b.d * 3 + b.l * 5) * .008 * b.l) * k, sy - b.l * .17 * k, (.009 + b.l * .03) * b.r * k, '255,246,235', .42 * (1 - b.l)); break; }
      case 'lamp': { const [sx, sy, k] = at(+t.a[0], +t.a[1], W, H), f = .5 + .16 * Math.sin(T * 7 + sx) + .14 * Math.sin(T * 12.7 + sy) + .1 * Math.sin(T * 2.1 + sx); c.globalCompositeOperation = 'lighter'; glow(c, sx, sy, +t.a[2] * k * 1.7, '255,190,90', .5 * f); c.globalCompositeOperation = 'source-over'; break; }
      case 'glow': { const [sx, sy, k] = at(+t.a[0], +t.a[1], W, H); c.globalCompositeOperation = 'lighter'; glow(c, sx, sy, +t.a[2] * k * (1 + .06 * Math.sin(T * 1.1)), t.a[3], .2 + .1 * Math.sin(T * 1.1)); c.globalCompositeOperation = 'source-over'; break; }
      case 'beam': c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { const bx = W * (.05 + i * .17) + Math.sin(T * .16 + i) * W * .025, w = W * (.045 + .02 * Math.sin(T * .3 + i * 2)), al = .055 + .05 * Math.sin(T * .42 + i * 1.7); if (al <= 0) continue; const g = c.createLinearGradient(bx, 0, bx + H * .7, H); g.addColorStop(0, `rgba(255,232,160,${al * 1.6})`); g.addColorStop(1, 'rgba(255,232,160,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(bx, 0); c.lineTo(bx + w, 0); c.lineTo(bx + w * 2.4 + H * .7, H); c.lineTo(bx + H * .7, H); c.fill(); } c.globalCompositeOperation = 'source-over'; break;
      case 'shimmer': c.globalAlpha = .05 + .03 * Math.sin(T * 2); c.fillStyle = '#fff4d8'; for (let i = 0; i < 5; i++) c.fillRect(0, H * (.5 + i * .045) + Math.sin(T * 3 + i) * 3 * u, W, 2.2 * u); break;
      case 'bird': case 'gull': case 'bat': { t.next -= dt; if (!t.on && t.next < 0) { t.on = 1; t.dir = Math.random() < .5 ? 1 : -1; t.bx = t.dir > 0 ? -.08 : 1.08; t.by = R(.1, .34); t.n = t.kind === 'bird' ? 1 + (Math.random() * 4 | 0) : t.kind === 'bat' ? 2 + (Math.random() * 3 | 0) : 1 + (Math.random() * 2 | 0); onBird?.(t.kind, -t.dir * .7); } if (!t.on) break; t.bx += t.dir * (t.kind === 'bat' ? .19 : .1) * dt; for (let i = 0; i < t.n; i++) { const q = t.bx - t.dir * i * .035, jig = t.kind === 'bat' ? Math.sin(T * 6 + i * 2) * .025 : Math.sin(T * 1.2 + i) * .012; wing(c, q * W, (t.by + (i % 2 ? .03 : 0) + i * .008 + jig) * H, (t.kind === 'gull' ? 13 : t.kind === 'bat' ? 10 : 8.5) * u, Math.sin(T * (t.kind === 'bat' ? 17 : t.kind === 'gull' ? 4 : 8) + i * 1.3), t.kind === 'gull' ? '#fbfdff' : t.kind === 'bat' ? '#120f1c' : 'rgba(45,40,60,.85)'); } if (t.bx > 1.25 || t.bx < -.25) { t.on = 0; t.next = R(9, 24); } break; }
      case 'shoot': t.next -= dt; if (t.next < 0) { t.f = 0; t.sx = R(.2, .8); t.sy = R(.03, .2); t.next = R(7, 18); } if (t.f !== undefined && (t.f += dt * 1.5) < 1) { const px = (t.sx + t.f * .22) * W, py = (t.sy + t.f * .13) * H, g = c.createLinearGradient(px, py, px - W * .1, py - H * .12); g.addColorStop(0, `rgba(255,255,255,${1 - t.f})`); g.addColorStop(1, 'rgba(255,255,255,0)'); c.strokeStyle = g; c.lineWidth = 2 * u; c.beginPath(); c.moveTo(px, py); c.lineTo(px - W * .1, py - H * .12); c.stroke(); } break;
      case 'flash': t.next -= dt; if (t.next < 0) { t.f = .5; t.next = R(6, 14); onBird?.('thunder', 0); } if (t.f > 0) { t.f -= dt; c.globalAlpha = Math.max(0, t.f) * (Math.sin(T * 60) > -.3 ? .9 : .2); c.fillStyle = '#eaf4ff'; c.fillRect(0, 0, W, H); } break;
      case 'spray': t.next -= dt; if (t.next < 0) { burst('drop', R(5, 95), 12, 9); t.next = R(3, 7); } break;
    }
    c.globalAlpha = 1;
  }

  /* Quick bursts, in percent of the stage: sparks from steel, drops, dust, ink, puffs, coins. */
  function burst(kind, x, y, n = 14, color) {
    if (calm) return; const K = { steel: [260, 420, ['#fff', '#ffe9a0', '#ffc24a'], 2, .5], drop: [150, 620, ['#dff4ff', '#a9dcf5', '#fff'], 3, .8], dust: [90, 60, ['#e8cfa4', '#cdb083'], 9, .8], ink: [170, 420, ['#3b1a66', '#5a2f94', '#1f0d38'], 4.5, .7], puff: [80, -40, ['#ffffff', '#e8e6f2'], 14, .8], gold: [190, 480, ['#ffd34d', '#fff0b0', '#f0a500'], 4, .9], heal: [60, -150, ['#9dffb0', '#eafff0'], 3, 1.1], star: [210, 160, ['#fff', '#ffe27a', '#ffb0e0'], 3, .8] }[kind] || [150, 300, ['#fff'], 3, .6];
    for (let i = 0; i < n; i++) { const g = kind === 'dust' ? R(Math.PI, TAU) : R(0, TAU), sp = K[0] * R(.3, 1); bursts.push({ kind, x: x / 100, y: 1 - y / 100, vx: Math.cos(g) * sp, vy: Math.sin(g) * sp - (kind === 'drop' ? 170 : kind === 'gold' ? 150 : 0), g: K[1], c: color || K[2][i % K[2].length], r: K[3] * R(.5, 1.2), l: K[4] * R(.6, 1), t: 0, px: 0, py: 0 }); }
  }
  function drawBursts(dt) { const c = cf || cb, W = c.canvas.width, H = c.canvas.height, u = H / 400; for (let i = bursts.length; i--;) { const b = bursts[i]; b.t += dt; if (b.t > b.l) { bursts.splice(i, 1); continue; } b.vy += b.g * dt; b.px += b.vx * dt; b.py += b.vy * dt; const x = b.x * W + b.px * u, y = b.y * H + b.py * u, k = 1 - b.t / b.l; c.globalAlpha = b.kind === 'dust' || b.kind === 'puff' ? k * .45 : k; c.fillStyle = b.c; if (b.kind === 'steel') { c.strokeStyle = b.c; c.lineWidth = b.r * u; c.beginPath(); c.moveTo(x, y); c.lineTo(x - b.vx * .035 * u, y - b.vy * .035 * u); c.stroke(); } else { c.beginPath(); c.arc(x, y, b.r * u * (b.kind === 'dust' || b.kind === 'puff' ? 2 - k : 1), 0, TAU); c.fill(); } } c.globalAlpha = 1; }

  function frame(t) {
    if (stopped) return; raf = requestAnimationFrame(frame); if (t - last < 30) return; const dt = Math.min(.08, (t - last) / 1000 || .03); last = t; T += dt;
    size(back); if (front) size(front); cb.clearRect(0, 0, back.width, back.height); cf?.clearRect(0, 0, front.width, front.height);
    gust += ((Math.max(0, Math.sin(T * .23) * Math.sin(T * .61)) ** 2) - gust) * Math.min(1, dt * 2);
    for (const x of things) thing(x, dt); drawBursts(dt);
  }
  if (!calm) { for (let i = 0; i < 40; i++) T += .1; raf = requestAnimationFrame(frame); }
  return { stop() { stopped = true; cancelAnimationFrame(raf); cb.clearRect(0, 0, back.width, back.height); cf?.clearRect(0, 0, front.width, front.height); }, burst };
}
export const SCENES = Object.keys(PLACES);

// How far down each picture the view sits, 0 to 1. Lower shows more sky.
const VIEW = { river: .72, marsh: .72, foothills: .68, mine: .66, forge: .7, road: .64, ship: .74, island: .7, sea: .88, temple: .68, storm: .76, shore: .66 };
// Places that rock with the waves: how hard.
export const ROCK = { ship: 'calm', sea: 'calm', storm: 'rough' };
export const viewOf = key => VIEW[key] ?? .88;
