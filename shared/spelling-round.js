/* One spelling round, shared by the games. Twelve words, picked by the
   server for this kid. SpellRound.start({ mount, n, coin, onWord, onDone }).
   While a round is on screen SpellRound.active is true, and that is the
   only time that counts as spelling work.

   LetterKeys is the on-screen keyboard. The tablet's own keyboard offers
   the right spelling above the keys, so ours replaces it. A real keyboard
   still works. */
(function () {
  const API_URL = 'https://cluff-learning-api.kylecluff.workers.dev';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  async function api(method, path, body) {
    try {
      const res = await fetch(API_URL + path, { method, keepalive: true, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + localStorage.getItem('cls_jwt') },
        body: body === undefined ? undefined : JSON.stringify(body) });
      const j = await res.json().catch(() => ({}));
      if (res.status === 401) location.href = location.pathname.includes('/games/') ? '../index.html' : 'index.html';
      return res.ok ? j : { error: j.error || 'Something went wrong.', status: res.status };
    } catch (e) { return { error: 'Could not reach the server. Check the internet connection.' }; }
  }

  const css = document.createElement('style');
  css.textContent = `
  .sr{--c:#ffb930;max-width:680px;margin:0 auto;text-align:center;font-family:Inter,-apple-system,'Segoe UI',Roboto,sans-serif}
  .sr-dots{display:flex;gap:5px;justify-content:center;margin:0 0 14px}
  .sr-dots i{flex:1;max-width:34px;height:10px;border-radius:99px;background:rgba(128,128,160,.28)}
  .sr-dots i.now{background:#fff;box-shadow:0 0 0 2px var(--c)}.sr-dots i.ok{background:#37c978}.sr-dots i.no{background:#ff8a5c}
  .sr-say{appearance:none;border:0;cursor:pointer;width:112px;height:112px;border-radius:50%;font-size:50px;background:linear-gradient(160deg,#fff,#ffe2a0);box-shadow:0 8px 0 #d99a1c,0 16px 30px rgba(0,0,0,.25);transition:transform .1s}
  .sr-say:active{transform:translateY(6px);box-shadow:0 2px 0 #d99a1c}
  .sr-sent{min-height:2.9em;margin:16px 0 8px;font-size:18px;line-height:1.45}
  .sr-in{width:100%;font:800 clamp(26px,7vw,38px)/1.1 inherit;font-family:inherit;letter-spacing:.09em;text-align:center;padding:12px;border-radius:16px;border:3px solid rgba(128,128,160,.4);background:#fff;color:#1d2433;outline:0}
  .sr-in:focus{border-color:var(--c)}.sr-in.no{border-color:#ff6b4a;animation:srSh .3s}.sr-in.ok{border-color:#37c978;background:#e9fff2}
  @keyframes srSh{25%{transform:translateX(-7px)}75%{transform:translateX(7px)}}
  .sr-fb{min-height:2em;margin:10px 0;font-size:18px;font-weight:700}.sr-fb b{letter-spacing:.14em;font-size:1.25em}
  .sr-help{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}
  .sr-help button{font:600 15px inherit;font-family:inherit;padding:10px 16px;border-radius:99px;border:2px solid rgba(128,128,160,.35);background:rgba(255,255,255,.85);color:#2a3145;cursor:pointer}
  .sr-tag{display:inline-block;font-size:13px;font-weight:700;border-radius:99px;padding:3px 11px;background:#fff0c9;color:#7a5200;min-height:22px}.sr-tag:empty{visibility:hidden}
  .lk{user-select:none;-webkit-user-select:none;touch-action:manipulation;margin:12px auto 0;max-width:680px}
  .lk div{display:flex;justify-content:center;gap:5px;margin-bottom:6px}
  .lk button{flex:1 1 0;max-width:62px;min-width:0;height:52px;border:0;border-radius:10px;font:700 21px Inter,-apple-system,'Segoe UI',Roboto,sans-serif;background:#fff;color:#1d2433;box-shadow:0 3px 0 rgba(0,0,0,.28);cursor:pointer;padding:0}
  .lk button:active{transform:translateY(2px);box-shadow:0 1px 0 rgba(0,0,0,.28);background:#ffe9b8}
  .lk .w{max-width:110px;flex:1.7;font-size:17px}.lk .go{background:#37c978;color:#fff}`;
  document.head.appendChild(css);

  /* ── On-screen letters ───────────────────────────────────── */
  const LetterKeys = {
    attach(input, mount, onEnter) {
      input.setAttribute('inputmode', 'none');
      for (const [k, v] of [['autocomplete', 'off'], ['autocorrect', 'off'], ['autocapitalize', 'off'], ['spellcheck', 'false'], ['data-gramm', 'false']]) input.setAttribute(k, v);
      const box = document.createElement('div'); box.className = 'lk';
      const key = (t, cls, val) => `<button type="button" class="${cls || ''}" data-k="${esc(val || t)}">${t}</button>`;
      box.innerHTML = `<div>${[...'qwertyuiop'].map(k => key(k)).join('')}</div><div>${[...'asdfghjkl'].map(k => key(k)).join('')}</div>` +
        `<div>${key("'")}${[...'zxcvbnm'].map(k => key(k)).join('')}${key('⌫', 'w', 'back')}</div><div>${key('-')}${key('space', 'w', ' ')}${key('Enter ✓', 'w go', 'enter')}</div>`;
      box.addEventListener('pointerdown', e => e.preventDefault());
      box.addEventListener('click', e => {
        const k = e.target.closest('[data-k]')?.dataset.k; if (!k) return;
        if (k === 'enter') { onEnter(); return; }
        const s = input.selectionStart ?? input.value.length, t = input.selectionEnd ?? s;
        if (k === 'back') { const a = s === t ? Math.max(0, s - 1) : s; input.value = input.value.slice(0, a) + input.value.slice(t); input.setSelectionRange(a, a); }
        else { input.value = input.value.slice(0, s) + k + input.value.slice(t); input.setSelectionRange(s + 1, s + 1); }
        input.focus({ preventScroll: true });
        input.dispatchEvent(new Event('input', { bubbles: true }));
      });
      input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); onEnter(); } });
      input.addEventListener('paste', e => e.preventDefault());
      mount.appendChild(box);
      return box;
    },
  };

  /* ── Voice ───────────────────────────────────────────────── */
  const Voice = (() => {
    let best = null;
    const rank = v => (/natural|neural|online|enhanced|premium/i.test(v.name) ? 40 : 0) + (/google us|samantha|aria|jenny|ava/i.test(v.name) ? 30 : 0) + (v.lang === 'en-US' ? 20 : /^en/i.test(v.lang) ? 5 : -99);
    const pick = () => { const l = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang)); best = l.sort((a, b) => rank(b) - rank(a))[0] || null; };
    if ('speechSynthesis' in window) { pick(); speechSynthesis.onvoiceschanged = pick; }
    const line = (t, r) => { const u = new SpeechSynthesisUtterance(t); if (best) u.voice = best; u.lang = best?.lang || 'en-US'; u.rate = r; return u; };
    return { say(word, sentence, slow) {
      if (!('speechSynthesis' in window)) return;
      speechSynthesis.cancel(); const r = slow ? .55 : .85;
      speechSynthesis.speak(line(word, r));
      const s = String(sentence || '').replace(/_{2,}/g, ' ' + word + ' ').replace(/\s+/g, ' ').trim();
      if (s) { speechSynthesis.speak(line(s, slow ? .7 : .9)); speechSynthesis.speak(line(word, r)); }
    }, stop() { if ('speechSynthesis' in window) speechSynthesis.cancel(); } };
  })();

  /* ── The round ───────────────────────────────────────────── */
  const same = (a, b) => { const n = s => String(s).toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[’`]/g, "'").replace(/\s+/g, ' ').trim(); return n(a) === n(b); };
  const SpellRound = { active: false, api, Voice };
  SpellRound.start = async function ({ mount, n = 12, onWord, onDone, onError }) {
    mount.innerHTML = '<p style="text-align:center;padding:40px">Picking your words…</p>';
    const r = await api('GET', '/spelling/round?n=' + n);
    if (r.error || !r.words?.length) { mount.innerHTML = `<p style="text-align:center;padding:30px">${esc(r.error || 'There are no words yet.')}</p>`; if (onError) onError(r.error); return; }
    const words = r.words, marks = [], sent = new Set();
    let i = 0, fixing = false, peeked = false, streak = 0, busy = false;
    const outcome = {};
    mount.innerHTML = `<div class="sr"><div class="sr-dots">${words.map(() => '<i></i>').join('')}</div>
      <button type="button" class="sr-say" aria-label="Hear the word again">🔊</button>
      <div class="sr-sent"></div><div class="sr-tag"></div>
      <input class="sr-in" aria-label="Type the word"><div class="sr-fb" role="status"></div>
      <div class="sr-help"><button type="button" data-h="slow">🐢 Slower</button><button type="button" data-h="hint">💡 Hint</button><button type="button" data-h="peek">👀 Show me (no points)</button></div></div>`;
    const q = s => mount.querySelector(s), input = q('.sr-in'), fb = q('.sr-fb');
    const w = () => words[i];

    function flush() {
      const results = Object.entries(outcome).filter(([id]) => !sent.has(id)).map(([word_id, o]) => ({ word_id, outcome: o }));
      results.forEach(x => sent.add(x.word_id));
      return results.length ? api('POST', '/spelling/results', { results }) : null;
    }
    const leave = () => flush();
    addEventListener('pagehide', leave);
    function show() {
      fixing = false; peeked = false; input.value = ''; input.className = 'sr-in'; fb.textContent = '';
      mount.querySelectorAll('.sr-dots i').forEach((d, k) => { d.className = k === i ? 'now' : marks[k] === undefined ? '' : marks[k] ? 'ok' : 'no'; });
      q('.sr-sent').textContent = w().sentence ? w().sentence.replace(/_{2,}/g, '_____') : 'Listen, then type the word.';
      q('.sr-tag').textContent = w().personal ? '✏️ From your own writing' : w().level === 3 ? '🏔️ Expert word' : w().level === 2 ? '⭐ Challenge word' : '';
      input.focus({ preventScroll: true });
      setTimeout(() => Voice.say(w().word, w().sentence), 220);
    }
    async function next() {
      i++;
      if (i < words.length) { busy = false; show(); return; }
      SpellRound.active = false; removeEventListener('pagehide', leave); Voice.stop();
      const saved = await flush();
      const right = marks.filter(Boolean).length;
      onDone({ right, total: words.length, perfect: right === words.length, hard: words.filter((x, k) => marks[k] && (x.level >= 2 || x.personal)).length, level: r.level, saved: !saved?.error });
    }
    function submit() {
      if (busy || !input.value.trim()) { input.focus(); return; }
      if (same(input.value, w().word)) {
        busy = true; input.className = 'sr-in ok';
        const clean = !fixing && !peeked;
        marks[i] = clean; streak = clean ? streak + 1 : 0;
        outcome[w().id] = clean ? 'right' : peeked && !fixing ? 'peeked' : 'wrong';
        fb.style.color = '#1f9d58'; fb.textContent = clean ? (streak >= 3 ? `${streak} in a row!` : ['Yes!', 'Got it!', 'Perfect!', 'Nice!'][i % 4]) : 'Now you know it. It will come back soon.';
        if (onWord) onWord({ ok: clean, streak, word: w(), at: i });
        setTimeout(next, clean ? 650 : 1000);
      } else {
        fixing = true; streak = 0; input.className = 'sr-in'; void input.offsetWidth; input.className = 'sr-in no';
        fb.style.color = '#d9482b'; fb.innerHTML = `It is spelled <b>${esc(w().word)}</b>. Type it that way.`;
        input.value = ''; input.focus({ preventScroll: true });
        if (onWord) onWord({ ok: false, streak: 0, word: w(), at: i });
      }
    }
    q('.sr-say').onclick = () => { Voice.say(w().word, w().sentence); input.focus({ preventScroll: true }); };
    q('.sr-help').onclick = e => {
      const h = e.target.dataset.h; if (!h || busy) return;
      fb.style.color = 'inherit';
      if (h === 'slow') Voice.say(w().word, w().sentence, true);
      if (h === 'hint') fb.textContent = `${w().word.replace(/[^\p{L}]/gu, '').length} letters. Starts with "${w().word[0]}".`;
      if (h === 'peek') { peeked = true; fb.innerHTML = `<b>${esc(w().word)}</b>`; setTimeout(() => { if (peeked && fb.querySelector('b')) fb.textContent = 'Now type it from memory.'; }, 2600); }
      input.focus({ preventScroll: true });
    };
    LetterKeys.attach(input, q('.sr'), submit);
    SpellRound.active = true;
    show();
  };
  Object.assign(window, { SpellRound, LetterKeys });
})();
