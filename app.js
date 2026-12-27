import { T } from './i18n.js';
import { UPDATES } from './updates.js';
import { list, rootOf, merge, missing, sizeAt, textAt, write } from './lib/files.js';
import { INPUTS } from './lib/image.js';
import { openPkg } from './lib/pkg.js';
import { prepareLsfg } from './lib/lsfg.js';
import { sealKey, openFile } from './lib/seal.js';

const $ = (id) => document.getElementById(id);
const cfg = await (await fetch('./game.json')).json();
const s = { base: null, update: null, files: null, bytes: 0, nro: null, sd: null, busy: null, lsfg: null, making: false };
let lang = (localStorage.getItem('lang') || navigator.language || 'pt').startsWith('pt') ? 'pt' : 'en';
const shown = {};

const t = (k, ...a) => T[lang][k].replace(/\{(\d)\}/g, (_, i) => a[i]);
const gb = (n) => (n < 1e9 ? (n / 1e6).toFixed(0) + ' MB' : (n / 1e9).toLocaleString(lang, { maximumFractionDigits: 1 }) + ' GB');
function state(id, kind, key, ...a) {
  shown[id] = [kind, key, a];
  paint(id);
  if (key !== 'copying' && key !== 'reading') log($(id).textContent);
}
function log(line) { $('log').textContent += `${new Date().toISOString().slice(11, 19)} ${line}\n`; $('log').scrollTop = 1e6; }
function paint(id) {
  const [kind, key, a] = shown[id];
  $(id).hidden = false;
  $(id).className = 'detected ' + ({ ok: 'good', bad: 'bad' }[kind] || '');
  $(id).textContent = t(key, ...a.map((x) => (typeof x === 'function' ? x() : x)));
}
function language() {
  document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en';
  for (const e of document.querySelectorAll('[data-i18n]')) e.innerHTML = t(e.dataset.i18n);
  $('upd-list').innerHTML = UPDATES.map((u) => `<h3>v${u.v} <small>${u.d}</small></h3><ul>${(lang === 'pt' ? u.pt : u.en).map((x) => `<li>${x}</li>`).join('')}</ul>`).join('');
  for (const b of document.querySelectorAll('.lang button')) { b.classList.toggle('on', b.dataset.lang === lang); b.setAttribute('aria-pressed', b.dataset.lang === lang); }
  Object.keys(shown).forEach(paint);
}
const ready = () => { $('go').disabled = !(s.files && s.nro && s.sd) || !!s.busy || s.making; };

async function check() {
  s.files = null;
  const files = merge(s.base, s.update);
  if (!files.size) return state('gameState', 'bad', 'noGame');
  const lacks = missing(files, cfg.needs);
  if (lacks.length) return state('gameState', 'bad', 'lacks', lacks.join(', '));
  if ((await files.get('eboot.bin').getFile()).size !== cfg.eboot_size) return state('gameState', 'bad', 'wrong');
  s.bytes = 0;
  for (const h of files.values()) s.bytes += (await h.getFile()).size;
  s.files = files;
  state('gameState', 'ok', 'found', files.size, () => gb(s.bytes));
}

async function pick(id, mode, then) {
  let dir;
  try { dir = await showDirectoryPicker({ id, mode }); } catch (e) { if (e.name === 'AbortError') return; throw e; }
  await then(dir);
  ready();
}
const pickGame = (which) => pick(which, 'read', async (dir) => {
  state('gameState', '', 'reading');
  s[which] = await list(dir);
  if (rootOf(s[which]) === null) { s[which] = null; s.files = null; return state('gameState', 'bad', 'noGame'); }
  await check();
});

// the game and its update as .pkg files, in any order: the page tells them apart (CATEGORY gd = game, gp = update)
async function takePkgs(list) {
  s.base = s.update = s.files = null;
  state('gameState', '', 'reading');
  for (const f of list) {
    let p;
    try { p = await openPkg(f); } catch (e) {
      const key = { notpkg: 'pkgNot', locked: 'pkgLocked', short: 'pkgShort' }[e.message];
      return key ? state('gameState', 'bad', key, f.name) : state('gameState', 'bad', 'pkgErr', f.name, e.message);
    }
    log(`${f.name}: ${p.info.TITLE_ID} ${p.info.APP_VER} ${p.info.CATEGORY} ${p.files.size}`);
    if (p.info.TITLE_ID !== cfg.title_id) return state('gameState', 'bad', 'pkgOther', f.name, p.info.TITLE_ID || '?');
    s[p.info.CATEGORY === 'gp' ? 'update' : 'base'] = p.files;
  }
  await check();
}

// frame generation: the shader cache made here from the player's own Lossless.dll, which goes nowhere
async function takeDll(file) {
  s.lsfg = null;
  s.making = true;
  ready();
  state('lsfgState', '', 'lsfgMaking');
  try {
    s.lsfg = (await prepareLsfg(file, () => {})).filter((f) => f.path.includes('/Performance/'));
    state('lsfgState', 'ok', 'lsfgOk', s.lsfg.length);
  } catch (e) {
    state('lsfgState', 'bad', { notDll: 'lsfgNot', missing: 'lsfgMissing' }[e.message] || 'lsfgErr', e.message);
  } finally {
    s.making = false;
    $('lsfg-remove').hidden = !s.lsfg;
    ready();
  }
}

// a release with the program in it (release/manifest.json, written by tools/release.mjs); without one there is nothing to prepare yet
async function release() {
  try {
    const r = await fetch('./release/manifest.json', { cache: 'no-cache' });
    if (!r.ok) return null;
    return await r.json();
  } catch { return null; }
}
async function download(m, img) {
  const key = await sealKey(img), out = [];
  for (const f of m.files) {
    state('goState', '', 'getting', f.path);
    const parts = [];
    for (const p of f.parts) {
      const r = await fetch('./release/' + p + '?v=' + encodeURIComponent(m.version));
      if (!r.ok) throw new Error(p + ': ' + r.status);
      parts.push(await r.blob());
    }
    out.push([f.path, await openFile(key, f, await new Blob(parts).arrayBuffer()), true]);
  }
  return out;
}

async function image() {
  const files = {};
  for (const n of INPUTS) files[n] = new Uint8Array(await (await s.files.get(n).getFile()).arrayBuffer());
  const w = new Worker('./worker.js', { type: 'module' });
  try {
    return await new Promise((ok, no) => {
      w.onmessage = ({ data }) => (data.error ? no(new Error(data.error)) : ok(data));
      w.onerror = (e) => no(new Error(e.message || 'worker'));
      w.postMessage({ files });
    });
  } finally { w.terminate(); }
}

const INI = 'resolution=540\nfps_cap=30\nframe_gen=0\nlight_mode=1\n';
// the player's settings stay as they are; the first time the generator goes in, it is turned on (4: the game free, the screen filled up to an even 30)
async function settings() {
  const path = cfg.sd_folder + '/tlou_nx.ini', had = await textAt(s.sd, path), old = had ?? INI;
  const text = s.lsfg ? (/^frame_gen=/m.test(old) ? old.replace(/^frame_gen=0\s*$/m, 'frame_gen=4') : old + '\nframe_gen=4\n') : old;
  if (text !== had) await write(s.sd, path, new Blob([text]));
}

async function run() {
  const stop = (s.busy = new AbortController());
  let lock = null, now = '';
  ready();
  $('stop').hidden = false;
  $('bar').hidden = false;
  $('bar').removeAttribute('value');
  try {
    lock = await navigator.wakeLock?.request('screen').catch(() => null);
    state('goState', '', 'image');
    let img;
    try { img = await image(); } catch (e) { return state('goState', 'bad', 'imageErr', e.message); }
    if (img.sha !== cfg.image_sha256) return state('goState', 'bad', 'imageBad');
    let port;
    try { port = await download(s.nro, img.image); } catch (e) { return state('goState', 'bad', 'getErr', e.message || e.name); }
    const jobs = [...port, ['boot-linked.bin', new Blob([img.image]), true]];
    for (const [p, h] of s.files) jobs.push(['game/' + p, await h.getFile(), false]);
    for (const f of s.lsfg || []) jobs.push(['/config/lsfg/Cache/Deko3D/' + f.path.slice('lsfg/Cache/'.length), new Blob([f.data]), true]);
    const total = jobs.reduce((n, j) => n + j[1].size, 0), t0 = performance.now();
    let done = 0, copied = 0, last = 0;
    const show = (n) => {
      done += n;
      const at = performance.now();
      if (at - last < 500) return;
      last = at;
      $('bar').value = done / total;
      const min = copied > 2e8 ? Math.max(1, Math.round(((total - done) * (at - t0)) / copied / 60000)) : 0;
      state('goState', '', 'copying', () => gb(done), () => gb(total), () => (min ? t('left', min) : ''));
    };
    for (const [path, blob, always] of jobs) {
      if (stop.signal.aborted) throw new DOMException('', 'AbortError');
      now = path;
      const to = path[0] === '/' ? path.slice(1) : cfg.sd_folder + '/' + path;
      if (!always && (await sizeAt(s.sd, to)) === blob.size) { show(blob.size); continue; }
      await write(s.sd, to, blob, (n) => { copied += n; show(n); }, stop.signal);
    }
    now = 'tlou_nx.ini';
    await settings();
    $('bar').value = 1;
    state('goState', 'ok', 'done');
  } catch (e) {
    if (e.name === 'AbortError') state('goState', '', 'stopped');
    else if (e.name === 'QuotaExceededError') state('goState', 'bad', 'full');
    else state('goState', 'bad', 'fail', now, e.message || e.name);
  } finally {
    lock?.release();
    s.busy = null;
    $('stop').hidden = true;
    ready();
  }
}

for (const b of document.querySelectorAll('.lang button')) b.onclick = () => { lang = b.dataset.lang; localStorage.setItem('lang', lang); language(); };
$('copy-log').onclick = async () => {
  await navigator.clipboard.writeText('```\n' + navigator.userAgent + '\n' + $('log').textContent + '```');
  $('copy-log').textContent = t('copied');
  setTimeout(() => { $('copy-log').textContent = t('help_copy'); }, 2000);
};
$('pkg').onchange = async (e) => { const l = [...e.target.files]; e.target.value = ''; if (l.length && !s.busy) { await takePkgs(l); ready(); } };
$('dll').onchange = (e) => { const f = e.target.files[0]; e.target.value = ''; if (f && !s.busy && !s.making) takeDll(f); };
$('lsfg-remove').onclick = () => { if (s.busy) return; s.lsfg = null; $('lsfg-remove').hidden = true; state('lsfgState', '', 'lsfgNo'); };
$('game').onclick = () => pickGame('base');
$('update').onclick = () => pickGame('update');
$('sd').onclick = () => pick('sd', 'readwrite', async (dir) => { s.sd = dir; state('sdState', 'ok', 'sdOk', dir.name); });
$('go').onclick = run;
$('stop').onclick = () => s.busy?.abort();
addEventListener('beforeunload', (e) => { if (s.busy) e.preventDefault(); });

language();
if (!window.showDirectoryPicker) {
  $('browser').hidden = false;
  for (const id of ['game', 'update', 'sd']) $(id).disabled = true;
}
const m = await release();
$('already').hidden = !!m;
if (m) { s.nro = m; $('version').removeAttribute('data-i18n'); $('version').textContent = 'v' + m.version; }
ready();
