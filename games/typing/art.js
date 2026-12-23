/* Stand-in art, drawn in code, for anything that has no picture yet. */
import { PICTURES } from './img/list.js';
const has = k => PICTURES.has(k);
export const picture = k => has(k) ? new URL(`./img/${k}.webp`, import.meta.url).href : null;

// sky top, sky bottom, far, middle, near, props, weather
const P = {
  millbrook: ['#2b3a67', '#f3a56b', '#5d5a86', '#4a5d4f', '#33473a', '🏠🏡🌳', ''], wood: ['#12302f', '#4f8a6b', '#2d5a4a', '#1f4336', '#142d25', '🌲🌳🌲🍄', 'leaf'],
  heartwood: ['#3a1d0a', '#f0a436', '#a55f1c', '#7a4213', '#4d2a0c', '🌳✨🍂', 'spark'], bridge: ['#7fb4d6', '#e4eed0', '#8aa58c', '#6b8a5d', '#4d6b45', '🌿🪨🌾', ''],
  river: ['#6db3df', '#dff1ee', '#86b39a', '#3f88ad', '#2a6a8f', '🌾🦆🪵', ''], marsh: ['#2a3f33', '#9fb06a', '#56704a', '#3e5a3c', '#27402b', '🌾🪷🌾', 'fog'],
  foothills: ['#7ea6cf', '#f4e3b8', '#a3a58d', '#b7a45c', '#8d7c42', '🪨🌾🌾', ''], mine: ['#0d0d16', '#33283a', '#2a2233', '#1f1a28', '#14111b', '🪨⛏️🕯️', 'dust'],
  crystal: ['#0c1636', '#3d6fc0', '#2c4c94', '#22387a', '#142253', '💎🔮💎', 'spark'], forge: ['#1f0b07', '#b5401a', '#5a2214', '#3d1810', '#250e0a', '🔥⚙️⚒️', 'ember'],
  road: ['#79b3e2', '#f7ebc6', '#a8c08e', '#8fae68', '#c2a469', '🌳🌾🛖', ''], city: ['#4b6fae', '#f6d9b4', '#b7a7b8', '#9a8a9c', '#6f6478', '🏛️🏠🏛️', ''],
  academy: ['#2f2440', '#a87f5a', '#6d5145', '#54403a', '#7b5a3c', '🏆🕯️🎏', ''], arena: ['#5b9bd8', '#fbe7b5', '#c9a77a', '#b08c5f', '#e2c58c', '🎏🚩🎏', ''],
  rooftops: ['#0f1536', '#3e4a86', '#262f5c', '#1d2347', '#12172f', '🏠🌙🏠', 'star'], clockmarket: ['#3c2a1c', '#d8a45a', '#8a6236', '#6b4b2b', '#4a331d', '🕰️⚙️🎪', ''],
  tower: ['#5a7fc0', '#e9eef8', '#aeb7ce', '#8f9ab7', '#6d7794', '☁️☁️', 'cloud'], ship: ['#58a9de', '#d8f1f7', '#5fa6c8', '#2f7ba6', '#7a5433', '⛵🪝🛢️', ''],
  island: ['#4fb6e6', '#fdf0c4', '#6cc3b5', '#e7cf8d', '#d3b56b', '🌴🐚🌴', ''], sea: ['#4a93c9', '#cfe8ee', '#4c90b4', '#2f749c', '#1e5a80', '🌊🐋🌊', ''],
  temple: ['#04202e', '#1f6f7a', '#17505c', '#113d49', '#0a2832', '🏛️🐠🪸', 'bubble'], storm: ['#1b2530', '#58707a', '#3a4d59', '#2a3d49', '#1a2a34', '🌊⚡🌊', 'rain'],
  shore: ['#6fbfe4', '#fff1cd', '#74c0c4', '#ecd59a', '#d8bb77', '🐚🌾⚓', ''], desert: ['#5aa6d8', '#fdd99b', '#e5ae62', '#d99a4c', '#c07f38', '🌵🦴🌵', 'dust'],
  glass: ['#6fb7e4', '#fdeccb', '#bfe0e2', '#a5d3d8', '#8cc1c9', '💠✨💠', 'spark'], oasis: ['#5cb0dc', '#fff0c2', '#9ccf96', '#64b3a8', '#d9b66c', '🌴⛺🌴', ''],
  ruins: ['#8a7bb0', '#f6cf98', '#c39a6c', '#a8835b', '#8a6a48', '🏛️🦁🏺', 'dust'], glasstower: ['#4e9ddb', '#fff3cf', '#c6e6ee', '#a4d4e2', '#d9ad66', '🗼✨', 'spark'],
  snow: ['#8fb0d2', '#f1f6fb', '#c9d9ea', '#e4edf6', '#ffffff', '🌲⛄🌲', 'snow'], ice: ['#4a7fb8', '#dcf2fb', '#a5cfe8', '#8abfe0', '#c8e8f5', '🧊❄️🧊', 'snow'],
  snowvillage: ['#5d7fb0', '#f8e3cf', '#c2d0e4', '#e2eaf4', '#fbfdff', '🏠🌲🏠', 'snow'], lair: ['#12202e', '#5c8f8b', '#2f5057', '#243f47', '#172b32', '🧊🥚❄️', 'spark'],
  peak: ['#3f7ac2', '#fbe4d6', '#c5d7ec', '#dfeaf6', '#ffffff', '🏔️☁️', 'snow'], grey: ['#d6d8da', '#f2f3f3', '#dcdedf', '#e6e8e8', '#f0f1f1', '', 'fog'],
  almost: ['#c3c6c9', '#ebeceb', '#c9cccd', '#d5d8d8', '#e2e4e4', '🏚️🏚️', 'fog'], lake: ['#7d868c', '#d6dadb', '#9ba3a7', '#aab2b6', '#8d969b', '', 'fog'],
  library: ['#1b1a22', '#5a5666', '#3b3846', '#2f2c39', '#22202a', '📚🕯️📚', 'paper'], stacks: ['#15110f', '#54402f', '#35281e', '#291f18', '#1c1511', '📚⛓️📚', 'paper'],
  study: ['#120e0b', '#6b4a22', '#3c2b18', '#2c2013', '#1e160e', '🕯️📜🪑', 'spark'], sky: ['#3a5fb0', '#fbd2b8', '#c7b4d6', '#e8d6e4', '#8a6a48', '☁️🕊️☁️', 'cloud'],
  castle: ['#4a4f5c', '#b9bcc2', '#7f848f', '#6a6f7a', '#50545e', '🏰🚩🏰', 'fog'], throne: ['#1a1826', '#e0b45a', '#5a4a4e', '#443840', '#2e2630', '👑✨', 'spark'],
};
let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export function drawPlace(cv, key) {
  const [a, b, far, mid, near, props] = P[key] || P.wood;
  const w = cv.width, h = cv.height, c = cv.getContext('2d');
  seed = [...key].reduce((n, x) => n * 31 + x.charCodeAt(0) | 0, 7); seed = Math.abs(seed) % 2147483646 + 1;
  const g = c.createLinearGradient(0, 0, 0, h * .8); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, w, h);
  const glow = c.createRadialGradient(w * .7, h * .5, 5, w * .7, h * .5, h * .7); glow.addColorStop(0, 'rgba(255,240,200,.45)'); glow.addColorStop(1, 'rgba(255,240,200,0)'); c.fillStyle = glow; c.fillRect(0, 0, w, h);
  const hill = (base, amp, col, step) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, h); let y = base; c.lineTo(0, y); for (let x = 0; x <= w + step; x += step) { const ny = base - rnd() * amp; c.quadraticCurveTo(x - step / 2, y, x, ny); y = ny; } c.lineTo(w, h); c.fill(); };
  const row = (y, size, n, alpha) => { const list = [...new Intl.Segmenter().segment(props)].map(s => s.segment); if (!list.length) return; c.globalAlpha = alpha; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; for (let i = 0; i < n; i++) { const s = size * (.75 + rnd() * .5); c.font = `${s}px "Segoe UI Emoji","Noto Color Emoji","Apple Color Emoji",sans-serif`; c.fillText(list[Math.floor(rnd() * list.length)], (i + .2 + rnd() * .6) * w / n, y + rnd() * h * .03); } c.globalAlpha = 1; };
  hill(h * .58, h * .24, far, w / 6); row(h * .63, h * .13, 7, .55);
  hill(h * .72, h * .13, mid, w / 5); row(h * .78, h * .2, 6, .9);
  hill(h * .86, h * .04, near, w / 3);
}
export const weatherOf = key => (P[key] || P.wood)[6];

export function weather(cv, kind) {
  const c = cv.getContext('2d'); let bits = [], raf = 0, t0 = 0;
  const N = { snow: 70, rain: 90, ember: 34, spark: 26, leaf: 16, dust: 26, bubble: 26, paper: 12, fog: 7, star: 50, cloud: 5 }[kind] || 0;
  if (!N || matchMedia('(prefers-reduced-motion: reduce)').matches) { c.clearRect(0, 0, cv.width, cv.height); return () => {}; }
  const up = kind === 'ember' || kind === 'bubble' || kind === 'spark';
  for (let i = 0; i < N; i++) bits.push({ x: Math.random(), y: Math.random(), s: .4 + Math.random() * .9, p: Math.random() * 6 });
  const col = { snow: '#fff', rain: 'rgba(190,215,235,.55)', ember: '#ffb347', spark: '#ffe9a0', leaf: '#d9a441', dust: 'rgba(255,225,170,.6)', bubble: 'rgba(200,245,255,.6)', paper: '#f4efe0', star: '#fff' }[kind];
  function step(t) {
    raf = requestAnimationFrame(step); if (t - t0 < 33) return; const dt = Math.min(.1, (t - t0) / 1000); t0 = t;
    const w = cv.width, h = cv.height; c.clearRect(0, 0, w, h);
    for (const b of bits) {
      const v = { snow: .09, rain: 1.5, ember: .12, spark: .035, leaf: .09, dust: .015, bubble: .12, paper: .06, fog: 0, star: 0, cloud: 0 }[kind] * b.s;
      b.y += (up ? -v : v) * dt; b.x += (kind === 'fog' || kind === 'cloud' ? .012 * b.s : kind === 'dust' ? .05 : Math.sin(t / 900 + b.p) * .012) * dt;
      if (b.y > 1.05) b.y = -.05; if (b.y < -.05) b.y = 1.05; if (b.x > 1.25) b.x = -.25;
      const x = b.x * w, y = b.y * h;
      if (kind === 'fog' || kind === 'cloud') { const r = h * .32 * b.s, g = c.createRadialGradient(x, h * (.35 + b.y * .6), 0, x, h * (.35 + b.y * .6), r); g.addColorStop(0, 'rgba(255,255,255,.26)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.save(); c.translate(x, 0); c.scale(2.4, 1); c.translate(-x, 0); c.fillRect(x - r, 0, r * 2, h); c.restore(); continue; }
      c.fillStyle = col; c.globalAlpha = kind === 'star' || kind === 'spark' ? .4 + .6 * Math.abs(Math.sin(t / 700 + b.p)) : .85;
      if (kind === 'rain') c.fillRect(x, y, 1.6, 15 * b.s);
      else if (kind === 'paper' || kind === 'leaf') { c.save(); c.translate(x, y); c.rotate(t / 700 + b.p); c.scale(1, Math.cos(t / 400 + b.p)); c.fillRect(-7 * b.s, -5 * b.s, 14 * b.s, 10 * b.s); c.restore(); }
      else { c.beginPath(); c.arc(x, y, (kind === 'snow' ? 3.2 : 2.4) * b.s, 0, 7); c.fill(); }
      c.globalAlpha = 1;
    }
  }
  raf = requestAnimationFrame(step);
  return () => { cancelAnimationFrame(raf); c.clearRect(0, 0, cv.width, cv.height); };
}

// ── The hero ─────────────────────────────────────────────────────
export const SKIN = ['#ffe0c4', '#f3c69b', '#c98d5e', '#8a5a3a'];
export const HAIR = ['#3a2418', '#7a4a22', '#c98b3a', '#e8c667', '#b5482a', '#1d1d24'];
export const CLOAK = ['#2f7d5b', '#2f5fa8', '#a83a3a', '#7a4aa8', '#c98a1f', '#2b2f3d', '#d0588a', '#e9edf2'];
export function heroSVG(h, { hat = '', glow = 1 } = {}) {
  const sk = SKIN[h.skin ?? 1], ha = HAIR[h.hair ?? 1], cl = CLOAK[h.cloak ?? 0], girl = h.kind === 'girl', st = 'stroke="#1c1420" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
  const hats = {
    feather: `<path d="M58 43 q32-24 64 0 l8 5 h-80z" fill="#6b3f22" ${st}/><path d="M112 34 q22-26 26-6 q-8 12-24 14z" fill="#e8503a" ${st}/>`,
    helm: `<path d="M57 52 q2-38 33-38 t33 38z" fill="#aeb8c6" ${st}/><path d="M90 14 v38" ${st}/>`,
    crown: `<path d="M62 44 l-4-26 14 12 18-18 18 18 14-12-4 26z" fill="#ffd34d" ${st}/>`,
    goggles: `<path d="M58 44 h64" ${st}/><circle cx="76" cy="43" r="10" fill="#8fd6e8" ${st}/><circle cx="102" cy="43" r="10" fill="#8fd6e8" ${st}/>`,
  };
  return `<svg viewBox="0 0 220 230" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <ellipse cx="92" cy="220" rx="52" ry="8" fill="rgba(0,0,0,.28)"/>
  <path class="cape" d="M66 98 Q24 150 34 206 Q64 214 92 200 L112 98z" fill="${cl}" ${st}/>
  <path d="M74 168 L62 214 h22 L94 176 z M98 176 L112 214 h22 L118 164 z" fill="#4a3a52" ${st}/><path d="M58 206 h28 v12 h-32z M108 206 h28 l6 12 h-34z" fill="#5b3a22" ${st}/>
  <path d="M64 100 Q90 88 118 100 L124 176 Q92 186 62 176z" fill="${girl ? '#e9dcc0' : '#d9c8a4'}" ${st}/><path d="M62 146 h62" stroke="#5b3a22" stroke-width="9"/><rect x="86" y="140" width="14" height="13" rx="2" fill="#ffd34d" ${st}/>
  ${girl ? `<path d="M58 60 Q44 100 56 122 L74 100z M122 60 Q136 100 124 122 L106 100z" fill="${ha}" ${st}/>` : ''}
  <circle cx="90" cy="64" r="33" fill="${sk}" ${st}/>
  <path d="M57 62 Q54 26 90 26 T123 60 Q112 46 98 48 Q78 52 57 62z" fill="${ha}" ${st}/>
  <circle cx="82" cy="68" r="4.4" fill="#1c1420"/><circle cx="106" cy="68" r="4.4" fill="#1c1420"/><path d="M88 82 q8 6 15 0" fill="none" ${st}/><circle cx="74" cy="78" r="5" fill="#f28a7a" opacity=".45"/><circle cx="112" cy="78" r="5" fill="#f28a7a" opacity=".45"/>
  ${hats[hat] || ''}
  <g class="arm"><path d="M116 108 Q138 116 150 128" fill="none" stroke="${cl}" stroke-width="17" stroke-linecap="round"/><circle cx="152" cy="130" r="9" fill="${sk}" ${st}/>
  <path d="M150 140 L163 118" stroke="#7a5a2a" stroke-width="7" stroke-linecap="round"/><path d="M148 118 L172 132" stroke="#ffd34d" stroke-width="7" stroke-linecap="round"/>
  <path class="blade" d="M162 118 L206 40 L210 34 L209 43 L171 123z" fill="#eef6ff" stroke="#8fd0ff" stroke-width="2.5" style="filter:drop-shadow(0 0 ${5 * glow}px #9fdcff)"/></g></svg>`;
}

// ── Creatures of ink and fog, which no emoji can do ─────────────
export function foeSVG(k) {
  const ink = { inkling: ['#241a3a', '#4b3a78', '#b9a8ff'], blot: ['#120d1e', '#33264f', '#ff8fb0'], hush: ['#8d939c', '#d5d9de', '#ffffff'], wraith: ['#5d8fb8', '#cfeaf8', '#ffffff'] }[k];
  if (!ink) return '';
  const [a, b, eye] = ink;
  return `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><radialGradient id="g${k}" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="${b}"/><stop offset="1" stop-color="${a}"/></radialGradient></defs>
  <ellipse cx="100" cy="190" rx="78" ry="9" fill="rgba(0,0,0,.35)"/>
  <path fill="url(#g${k})" d="M28 188 Q12 176 30 160 Q38 150 36 128 Q10 124 8 96 Q8 84 18 88 Q26 104 44 100 Q46 40 100 34 Q152 38 156 98 Q176 100 184 80 Q194 76 193 90 Q188 122 164 128 Q162 150 172 162 Q190 178 170 188 Q152 194 140 184 Q124 196 104 186 Q84 198 66 184 Q46 196 28 188z"><animate attributeName="d" dur="2.4s" repeatCount="indefinite" values="M28 188 Q12 176 30 160 Q38 150 36 128 Q10 124 8 96 Q8 84 18 88 Q26 104 44 100 Q46 40 100 34 Q152 38 156 98 Q176 100 184 80 Q194 76 193 90 Q188 122 164 128 Q162 150 172 162 Q190 178 170 188 Q152 194 140 184 Q124 196 104 186 Q84 198 66 184 Q46 196 28 188z;M26 188 Q14 174 32 162 Q36 148 34 132 Q8 134 4 108 Q4 94 14 98 Q26 112 42 106 Q48 46 98 42 Q150 44 158 104 Q180 98 188 72 Q198 70 197 84 Q190 118 166 134 Q160 150 170 164 Q188 180 168 188 Q150 192 138 186 Q122 194 106 188 Q86 196 64 186 Q44 194 26 188z;M28 188 Q12 176 30 160 Q38 150 36 128 Q10 124 8 96 Q8 84 18 88 Q26 104 44 100 Q46 40 100 34 Q152 38 156 98 Q176 100 184 80 Q194 76 193 90 Q188 122 164 128 Q162 150 172 162 Q190 178 170 188 Q152 194 140 184 Q124 196 104 186 Q84 198 66 184 Q46 196 28 188z"/></path>
  <path d="M62 78 Q76 54 100 52" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".35"/>
  ${k === 'inkling' ? '' : `<ellipse cx="78" cy="96" rx="9" ry="14" fill="${eye}"/><ellipse cx="120" cy="96" rx="9" ry="14" fill="${eye}"/>`}
  <circle cx="52" cy="40" r="7" fill="${a}"/><circle cx="160" cy="46" r="5" fill="${a}"/><circle cx="36" cy="60" r="4" fill="${a}"/></svg>`;
}

// ── Faces for speakers with no portrait yet ──────────────────────
export const WHO = {
  pip: ['Pip', '🦔', '#8a6a4a'], bram: ['Bram', '👨‍🍳', '#a8683a'], wren: ['Wren', '👩‍🔧', '#3a8a8a'], corin: ['Corin', '🤺', '#5a6fb8'], scribe: ['The Pale Scribe', '🧙‍♂️', '#6a6a78'],
  mosstooth: ['Old Mosstooth', '🧌', '#5a7a3a'], croak: ['Baron Croak', '🐸', '#4a8a3a'], bandit: ['Bandit chief', '🏹', '#7a4a3a'], orla: ['Queen Orla', '👵', '#a85a2a'], warden: ['The Iron Warden', '🤖', '#7a7f8a'],
  isolde: ['Madame Finch', '👩‍🏫', '#7a3a6a'], silver: ['The Silver Mask', '👺', '#8a8f9a'], sable: ['Captain Finch', '👩‍✈️', '#2a5a8a'], turtle: ['The Great Turtle', '🐢', '#3a8a6a'], zahra: ['Zahra', '🧕', '#c07a2a'],
  lion: ['Stone Lion', '🦁', '#b0884a'], sun: ['The Sunlight', '🌞', '#e0a020'], elder: ['Village Elder', '👴', '#6a7a9a'], giant: ['Frost Giant', '🧊', '#5a9ac0'], vorrn: ['Vorrn', '🐉', '#8ab0c8'],
  shadow: ['Your Shadow', '👤', '#3a3a44'], theo: ['Theo', '💂‍♂️', '#3a5aa8'], hush: ['The Hush', '🌫️', '#9a9ea4'],
};
