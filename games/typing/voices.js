/* ============================================================
   Hero voices: the family's own "ouch" clips, in voices/.
   To add one, save it there and list its name here.
============================================================ */
export const HIT = Array.from({ length: 12 }, (_, i) => `hit-${i + 1}`);
export const DOWN = ['down-1']; // when a hero is knocked out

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

export function createVoices(base = new URL('./voices/', import.meta.url)) {
  const files = new Map(), hit = deck(HIT), down = deck(DOWN);
  let busy = 0, now = null;
  const get = name => fetch(new URL(name + '.m4a', base)).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(d => files.set(name, { d })).catch(() => {}); // voices are a bonus
  const load = () => Promise.all([...HIT, ...DOWN].map(get));
  // Voices never talk over each other, but a knockout cuts in.
  async function say(ctx, out, knockedOut = false) {
    if (!files.size || (ctx.currentTime < busy && !knockedOut)) return;
    const c = files.get((knockedOut ? down : hit)()); if (!c) return;
    busy = ctx.currentTime + .3;
    try {
      c.buf ??= await ctx.decodeAudioData(c.d.slice(0));
      const n = ctx.createBufferSource(); n.buffer = c.buf; n.playbackRate.value = .97 + Math.random() * .06;
      try { if (knockedOut) now?.stop(); } catch (e) {}
      now = n; n.connect(out); n.start(ctx.currentTime + .05);
      busy = ctx.currentTime + .05 + c.buf.duration;
    } catch (e) {}
  }
  return { load, say, get count() { return files.size; } };
}
