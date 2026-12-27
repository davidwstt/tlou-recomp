// node test/pkg_node.mjs <file.pkg> <folder with the same files>: every file read from the package must equal the folder's
import { openAsBlob, readFileSync, readdirSync, statSync } from 'node:fs';
import { createHash, createCipheriv } from 'node:crypto';
import { openPkg, aesBlock } from '../lib/pkg.js';
const k = Buffer.from('000102030405060708090a0b0c0d0e0f', 'hex'), x = new Uint8Array(16).map((_, i) => i * 17), c = createCipheriv('aes-128-ecb', k, null);
if (Buffer.compare(c.update(x), Buffer.from(aesBlock(k)(x.slice())))) throw new Error('AES');
const [pkg, dir] = process.argv.slice(2), t = Date.now();
const { info, files } = await openPkg(await openAsBlob(pkg));
console.log(info.TITLE_ID, info.APP_VER, info.CATEGORY, files.size, 'files');
let bad = 0, bytes = 0, seen = 0;
for (const [p, h] of files) {
  if (p.startsWith('sce_sys/')) continue;
  const f = await h.getFile(), s = createHash('sha256');
  for await (const b of f.stream()) { s.update(b); bytes += b.length; }
  const same = s.digest('hex') === createHash('sha256').update(readFileSync(dir + '/' + p)).digest('hex') && f.size === statSync(dir + '/' + p).size;
  seen++; if (!same) bad++;
  console.log(same ? 'IGUAL    ' : 'DIFERENTE', p, f.size);
}
const want = readdirSync(dir, { recursive: true }).filter((p) => statSync(dir + '/' + p).isFile() && !p.startsWith('sce_sys')).length;
console.log(bad || seen < want ? 'FALHOU' : 'TUDO IGUAL', (bytes / 1e6 / ((Date.now() - t) / 1000)).toFixed(0) + ' MB/s');
process.exit(bad || seen < want ? 1 : 0);
