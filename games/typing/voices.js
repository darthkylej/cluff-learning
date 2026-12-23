/* ============================================================
   Hero voices: the family's own "ouch" clips.
   They are published encrypted, because this site is public. The
   key comes from the API, for signed-in family members only.
============================================================ */
const bytes = b64 => Uint8Array.from(atob(b64), c => c.charCodeAt(0));

export async function openPack(buf, keyB64) {
  const key = await crypto.subtle.importKey('raw', bytes(keyB64), 'AES-GCM', false, ['decrypt']);
  const all = new Uint8Array(buf);
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: all.slice(0, 12) }, key, all.slice(12));
  return JSON.parse(new TextDecoder().decode(plain)).clips;
}

/* A shuffled deck: every clip gets a turn before any repeats, and a
   new shuffle never starts with the clip that was just heard. */
export function deck(items, rnd = Math.random) {
  let left = [], last = null;
  return () => {
    if (!left.length) {
      left = items.map((x, i) => [rnd(), i, x]).sort((a, b) => a[0] - b[0]).map(x => x[2]);
      if (left.length > 1 && left[0] === last) left.push(left.shift());
    }
    return last = left.shift() ?? null;
  };
}

export function createVoices(getKey, url = new URL('./voices/family.bin', import.meta.url)) {
  let clips = null, hit, down, busy = 0, now = null;
  async function load() {
    try {
      const key = await getKey(); if (!key) return;
      const r = await fetch(url); if (!r.ok) return;
      clips = await openPack(await r.arrayBuffer(), key);
      const a = clips.filter(c => !c.long), b = clips.filter(c => c.long); hit = deck(a.length ? a : b); down = deck(b.length ? b : a);
    } catch (e) { clips = null; } // voices are a bonus
  }
  // Voices never talk over each other, but a knockout cuts in.
  async function say(ctx, out, knockedOut = false) {
    if (!clips?.length || (ctx.currentTime < busy && !knockedOut)) return null;
    const c = (knockedOut ? down : hit)();
    busy = ctx.currentTime + .3;
    try {
      c.buf ??= await ctx.decodeAudioData(bytes(c.d).buffer);
      const n = ctx.createBufferSource(); n.buffer = c.buf; n.playbackRate.value = .97 + Math.random() * .06;
      try { if (knockedOut) now?.stop(); } catch (e) {}
      now = n; n.connect(out); n.start(ctx.currentTime + .05);
      busy = ctx.currentTime + .05 + c.buf.duration;
      return c;
    } catch (e) { return null; }
  }
  return { load, say, get count() { return clips?.length || 0; } };
}
