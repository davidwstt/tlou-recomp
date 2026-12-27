// node tools/release.mjs <version> <boot-linked.bin> <name on the card>=<file> ...   writes release/ (parts of 45 MB, manifest.json)
// Every file is AES-GCM under a key made from the game's own program image: it only opens next to a copy of the game.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, unlinkSync } from 'node:fs';
import { sealKey, sha256 } from '../lib/seal.js';
const [version, image, ...files] = process.argv.slice(2), out = new URL('../release/', import.meta.url), PART = 45e6;
const img = readFileSync(image), want = JSON.parse(readFileSync(new URL('../game.json', import.meta.url))).image_sha256;
if ((await sha256(img)) !== want) throw new Error('image');
const key = await sealKey(img);
mkdirSync(out, { recursive: true });
for (const f of readdirSync(out)) unlinkSync(new URL(f, out));
const m = { version, files: [] };
for (const [i, a] of files.entries()) {
  const at = a.indexOf('='), path = a.slice(0, at), data = readFileSync(a.slice(at + 1)), iv = crypto.getRandomValues(new Uint8Array(12));
  const box = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, data)), parts = [];
  for (let o = 0; o < box.length; o += PART) { const n = `f${i}.${parts.length}.bin`; writeFileSync(new URL(n, out), box.subarray(o, o + PART)); parts.push(n); }
  m.files.push({ path, size: data.length, sha256: await sha256(data), iv: Buffer.from(iv).toString('hex'), parts });
  console.log(path, data.length, parts.length);
}
writeFileSync(new URL('manifest.json', out), JSON.stringify(m, null, 1) + '\n');
