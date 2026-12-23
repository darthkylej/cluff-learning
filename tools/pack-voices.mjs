/* Locks a folder of short voice clips into one encrypted file.
     node tools/pack-voices.mjs <folder of .m4a clips> [existing key]
   Names starting with "long" play when the hero is knocked out.
   Writes games/typing/voices/family.bin and prints the key for families.voice_key. */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { webcrypto as wc } from 'node:crypto';
import { join } from 'node:path';

const [dir, given] = process.argv.slice(2);
const raw = given ? Buffer.from(given, 'base64') : Buffer.from(wc.getRandomValues(new Uint8Array(32)));
const clips = readdirSync(dir).filter(f => f.endsWith('.m4a')).sort()
  .map(f => ({ long: f.startsWith('long'), d: readFileSync(join(dir, f)).toString('base64') }));
const iv = wc.getRandomValues(new Uint8Array(12));
const key = await wc.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt']);
const box = await wc.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify({ clips })));
const out = new URL('../games/typing/voices/family.bin', import.meta.url);
writeFileSync(out, Buffer.concat([iv, Buffer.from(box)]));
console.log(`${clips.length} clips, ${clips.filter(c => c.long).length} long, ${box.byteLength + 12} bytes`);
if (!given) console.log(raw.toString('base64'));
