// node test/image_node.mjs <game folder with the update applied>: the page's image must be the one the port was tested with
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { loadPyodide } from '../vendor/pyodide/pyodide.mjs';
import { makeImage, INPUTS, SCRIPTS } from '../lib/image.js';
const at = (p) => fileURLToPath(new URL('../' + p, import.meta.url));
const read = (names, base) => Object.fromEntries(names.map((n) => [n, new Uint8Array(readFileSync(base + '/' + n))]));
const t = Date.now();
const { image, sfo } = await makeImage(loadPyodide, at('vendor/pyodide'), read(INPUTS, process.argv[2]), read(SCRIPTS, at('py')));
const sha = createHash('sha256').update(image).digest('hex'), want = JSON.parse(readFileSync(at('game.json'))).image_sha256;
console.log(sfo.TITLE_ID, sfo.APP_VER, image.length, ((Date.now() - t) / 1000).toFixed(1) + ' s', sha === want ? 'IGUAL' : 'DIFERENTE ' + sha);
process.exit(sha === want ? 0 : 1);
