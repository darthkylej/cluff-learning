/* Space-diner guests, grown from a seed so every one is different. */
(function () {
  function rng(seed) { let s = (seed * 9301 + 49297) % 233280; return () => (s = (s * 9301 + 49297) % 233280) / 233280; }
  const SKIN = [['#7ddc8a', '#4fae62'], ['#8fb8ff', '#5b86dd'], ['#ffb27a', '#e07f3f'], ['#d9a0ff', '#a869dc'], ['#ff9fb6', '#dc6a88'], ['#7fe3dc', '#45b3ab'], ['#ffe07a', '#d9ae2e'], ['#c4cbd8', '#8f99ab']];
  function guestSVG({ seed = 1, mood = 'happy', critic = false }) {
    const r = rng(seed * 7 + 3), pick = a => a[Math.floor(r() * a.length)];
    const [c, d] = critic ? ['#cfc2ff', '#8f7bdc'] : pick(SKIN), shape = Math.floor(r() * 4), eyes = critic ? 2 : 1 + Math.floor(r() * 3), top = Math.floor(r() * 4), wear = Math.floor(r() * 4);
    const body = ['M30 150Q22 40 80 38t50 112z', 'M46 150Q36 20 80 18t34 132z', 'M24 150Q10 66 80 62t56 88z', 'M34 150V74q0-26 26-26h40q26 0 26 26v76z'][shape];
    const y = [82, 66, 98, 86][shape], hat = [38, 18, 62, 48][shape];
    const xs = eyes === 1 ? [80] : eyes === 2 ? [64, 96] : [54, 80, 106], R = eyes === 1 ? 19 : eyes === 2 ? 13 : 10.5;
    const eye = x => mood === 'love' ? `<path transform="translate(${x} ${y}) scale(${R / 12})" d="M0 9C-14-2-8-11-3-9q3 1 3 4 0-3 3-4C8-11 14-2 0 9z" fill="#e8365d"/>`
      : `<circle cx="${x}" cy="${y}" r="${R}" fill="#fff"/><circle cx="${x + (mood === 'wait' ? 2 : 0)}" cy="${y + (mood === 'wait' ? -2 : 1)}" r="${R * .5}" fill="#20223a"/><circle cx="${x + 2}" cy="${y - 3}" r="${R * .18}" fill="#fff"/>` + (mood === 'sad' ? `<path d="M${x - R} ${y - R}l${2 * R} ${-4}" stroke="${d}" stroke-width="4"/>` : '');
    const my = y + R + 13;
    const mouth = { happy: `<path d="M66 ${my}q14 14 28 0" fill="none" stroke="#20223a" stroke-width="4" stroke-linecap="round"/>`, love: `<path d="M62 ${my - 2}h36q-2 20-18 20T62 ${my - 2}z" fill="#5b1f33"/><path d="M71 ${my + 12}q9-7 18 0-9 8-18 0z" fill="#ff7f97"/>`,
      wait: `<path d="M70 ${my + 4}h20" stroke="#20223a" stroke-width="4" stroke-linecap="round"/>`, sad: `<path d="M66 ${my + 8}q14-12 28 0" fill="none" stroke="#20223a" stroke-width="4" stroke-linecap="round"/>` }[mood] || '';
    const tops = [`<path d="M66 ${hat + 6}Q60 ${hat - 16} 52 ${hat - 18}M94 ${hat + 6}q6-22 14-24" stroke="${d}" stroke-width="5" fill="none"/><circle cx="51" cy="${hat - 20}" r="7" fill="#ffd34d"/><circle cx="109" cy="${hat - 20}" r="7" fill="#ffd34d"/>`,
      `<path d="M58 ${hat + 8}l6-24 12 18 6-24 8 24 12-16 2 24z" fill="${d}"/>`, `<path d="M54 ${hat + 6}q26-30 52 0z" fill="#e8365d"/><circle cx="80" cy="${hat - 11}" r="7" fill="#fff"/>`, `<path d="M80 ${hat + 4}V${hat - 18}" stroke="${d}" stroke-width="5"/><circle cx="80" cy="${hat - 22}" r="8" fill="#7df0ff"/>`];
    const extra = critic ? `<path d="M50 ${hat + 6}h60l-6 9H56zM60 ${hat + 6}V${hat - 26}h40v32z" fill="#23253a"/><circle cx="96" cy="${y}" r="16" fill="none" stroke="#e0b64a" stroke-width="3.5"/><path d="M112 ${y}q8 22 2 40" stroke="#e0b64a" stroke-width="2" fill="none"/>` : tops[top];
    const wears = ['', `<path d="m80 132-15-8v16zM80 132l15-8v16z" fill="#e8365d"/>`, `<path d="M44 128q36 14 72 0v9q-36 14-72 0z" fill="#2f7de1"/>`, `<circle cx="80" cy="132" r="4" fill="#fff"/><circle cx="80" cy="144" r="4" fill="#fff"/>`];
    return `<svg class="guest" viewBox="14 -14 132 166" aria-hidden="true">${critic ? '' : extra}<path d="${body}" fill="${c}"/><path d="${body}" fill="url(#none)"/><g fill="${d}" opacity=".45"><circle cx="48" cy="132" r="5"/><circle cx="60" cy="142" r="3.5"/><circle cx="110" cy="128" r="6"/></g>${xs.map(eye).join('')}${mouth}${critic ? extra + wears[1] : wears[wear]}</svg>`.replace(`<path d="${body}" fill="url(#none)"/>`, '');
  }
  window.guestSVG = guestSVG;
})();
