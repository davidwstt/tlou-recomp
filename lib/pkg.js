// Opens a PS4 .pkg made with the default passcode (32 zeros), without unpacking it: every file inside answers like a File
// (size, stream, arrayBuffer) and is decrypted and inflated only when it is read. No console key is used or included: a
// package that needs one is refused. Our own code, from the public description of the format.
const BLOCK = 0x10000, SECTOR = 0x1000, LOTE = 4 << 20;
const enc = new TextEncoder();
const sha = async (b) => new Uint8Array(await crypto.subtle.digest('SHA-256', b));
const hmac = async (key, data) => new Uint8Array(await crypto.subtle.sign('HMAC', await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), data));
const join = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let p = 0; for (const x of a) { o.set(x, p); p += x.length; } return o; };
const u64 = (v, p, le = true) => Number(v.getBigUint64(p, le));
const view = (b) => new DataView(b.buffer, b.byteOffset, b.byteLength);

// AES-128 of single blocks (the tweak of each sector; the data itself goes through WebCrypto)
const SBOX = (() => {
  const s = new Uint8Array(256);
  let p = 1, q = 1;
  do {
    p = (p ^ (p << 1) ^ (p & 0x80 ? 0x11b : 0)) & 255;
    q ^= q << 1; q ^= q << 2; q ^= q << 4; q &= 255; if (q & 0x80) q ^= 9;
    const r = (n) => ((q << n) | (q >> (8 - n))) & 255;
    s[p] = q ^ r(1) ^ r(2) ^ r(3) ^ r(4) ^ 0x63;
  } while (p !== 1);
  s[0] = 0x63;
  return s;
})();
export function aesBlock(key) {
  const w = new Uint8Array(176);
  w.set(key);
  for (let i = 16, rc = 1; i < 176; i += 4) {
    let t = [w[i - 4], w[i - 3], w[i - 2], w[i - 1]];
    if (i % 16 === 0) { t = [SBOX[t[1]] ^ rc, SBOX[t[2]], SBOX[t[3]], SBOX[t[0]]]; rc = (rc << 1) ^ (rc & 0x80 ? 0x11b : 0); }
    for (let j = 0; j < 4; j++) w[i + j] = w[i + j - 16] ^ t[j];
  }
  const x2 = (a) => ((a << 1) ^ (a & 0x80 ? 0x1b : 0)) & 255, t = new Uint8Array(16);
  return (s) => {
    for (let i = 0; i < 16; i++) s[i] ^= w[i];
    for (let r = 1; r <= 10; r++) {
      for (let i = 0; i < 16; i++) t[i] = SBOX[s[(i + 4 * (i & 3)) & 15]];
      for (let c = 0; c < 16; c += 4) {
        const a = t[c], b = t[c + 1], d = t[c + 2], e = t[c + 3], x = a ^ b ^ d ^ e;
        if (r < 10) { s[c] = a ^ x ^ x2(a ^ b); s[c + 1] = b ^ x ^ x2(b ^ d); s[c + 2] = d ^ x ^ x2(d ^ e); s[c + 3] = e ^ x ^ x2(e ^ a); }
        else { s[c] = a; s[c + 1] = b; s[c + 2] = d; s[c + 3] = e; }
      }
      for (let i = 0; i < 16; i++) s[i] ^= w[16 * r + i];
    }
    return s;
  };
}

// AES-128-XTS over whole sectors, with WebCrypto's CBC doing the heavy part
async function xts(dataKey, tweakKey) {
  const key = await crypto.subtle.importKey('raw', dataKey, 'AES-CBC', false, ['encrypt', 'decrypt']);
  const zero = new Uint8Array(16), one = aesBlock(tweakKey);
  return async (bytes, sector) => {
    const n = bytes.length / 4, c = new Uint32Array(n + 4), t = new Uint32Array(n);
    new Uint8Array(c.buffer).set(bytes);
    const s = new Uint8Array(16), sv = new DataView(s.buffer);
    for (let o = 0; o < n; o += SECTOR / 4, sector++) {
      s.fill(0); sv.setUint32(0, sector >>> 0, true); sv.setUint32(4, Math.floor(sector / 2 ** 32), true);
      one(s);
      let a = sv.getUint32(0, true), b = sv.getUint32(4, true), d = sv.getUint32(8, true), e = sv.getUint32(12, true);
      for (let i = o; i < o + SECTOR / 4; i += 4) {
        t[i] = a; t[i + 1] = b; t[i + 2] = d; t[i + 3] = e;
        c[i] ^= a; c[i + 1] ^= b; c[i + 2] ^= d; c[i + 3] ^= e;
        const up = e >>> 31;
        e = (e << 1) | (d >>> 31); d = (d << 1) | (b >>> 31); b = (b << 1) | (a >>> 31); a = (a << 1) ^ (up ? 0x87 : 0);
      }
    }
    const end = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-CBC', iv: new Uint8Array(c.buffer, bytes.length - 16, 16) }, key, new Uint8Array(0)));
    new Uint8Array(c.buffer).set(end, bytes.length);
    const o = new Uint32Array(await crypto.subtle.decrypt({ name: 'AES-CBC', iv: zero }, key, c));
    for (let i = 0; i < n; i++) o[i] ^= t[i] ^ (i > 3 ? c[i - 4] : 0);
    return new Uint8Array(o.buffer, 0, bytes.length);
  };
}

// a PFS image: read(offset, length) gives its bytes; returns the files under uroot, each as [path, {size, read}]
async function pfs(read, h) {
  const v = view(h), mode = v.getUint16(0x1c, true), signed = mode & 1, wide = mode & 2, bs = v.getUint32(0x20, true);
  if (u64(v, 8) !== 20130315 || bs !== BLOCK) throw new Error('PFS');
  const per = (wide ? 8 : 4) + (signed ? 32 : 0), size = signed ? (wide ? 0x310 : 0x2c8) : wide ? 0xf0 : 0xa8;
  const each = Math.floor(bs / size), cache = new Map();
  const at = (d, p) => { const x = wide ? Number(d.getBigInt64(p + per - 8, true)) : d.getInt32(p + per - 4, true); return x; };
  const inode = async (i) => {
    const b = 1 + Math.floor(i / each);
    if (!cache.has(b)) cache.set(b, view(await read(b * bs, bs)));
    const d = cache.get(b), p = (i % each) * size;
    const length = u64(d, p + 8), base = p + (wide ? 0x68 : 0x64), blocks = Math.ceil(length / bs);
    const db = [], ib = [];
    for (let k = 0; k < 17; k++) (k < 12 ? db : ib).push(at(d, base + k * per));
    // runs of neighbouring blocks: [first block of the file, block of the image, count]
    const runs = [];
    const add = (x) => { const r = runs[runs.length - 1]; if (r && r[1] + r[2] === x) r[2]++; else runs.push([r ? r[0] + r[2] : 0, x, 1]); };
    if (blocks > 1 && (db[1] <= 0 || (blocks > 12 && ib[0] <= 0))) runs.push([0, db[0], blocks]);
    else {
      let left = blocks;
      for (let k = 0; k < 12 && left; k++, left--) add(db[k]);
      const walk = async (x, deep) => {
        const t = view(await read(x * bs, bs));
        for (let k = 0; k < Math.floor(bs / per) && left; k++) {
          if (deep) await walk(at(t, k * per), deep - 1); else { add(at(t, k * per)); left--; }
        }
      };
      for (let k = 0; k < 5 && left; k++) await walk(ib[k], k);
    }
    return {
      dir: (d.getUint16(p, true) & 0xf000) === 0x4000, size: length,
      async read(off, len) {
        const out = [];
        let i = runs.length - 1;
        while (i > 0 && runs[i][0] * bs > off) i--;
        while (len > 0) {
          const [first, block, count] = runs[i++], skip = off - first * bs, n = Math.min(len, count * bs - skip);
          out.push(await read(block * bs + skip, n)); off += n; len -= n;
        }
        return out.length === 1 ? out[0] : join(...out);
      },
    };
  };
  const files = [];
  const walk = async (dir, prefix) => {
    const b = await dir.read(0, dir.size), d = view(b);
    for (let p = 0; p + 16 <= b.length;) {
      const no = d.getUint32(p, true), type = d.getUint32(p + 4, true), nl = d.getUint32(p + 8, true), step = d.getUint32(p + 12, true);
      if (!step) { p = (Math.floor(p / bs) + 1) * bs; continue; }
      const name = new TextDecoder().decode(b.subarray(p + 16, p + 16 + nl));
      if (type === 2) files.push([prefix + name, await inode(no)]);
      else if (type === 3) await walk(await inode(no), prefix + name + '/');
      p += step;
    }
  };
  const root = await inode(u64(v, 0x48));
  if (!root.dir || root.size > 1 << 24) throw new Error('locked');
  await walk(root, '');
  return files.filter(([n]) => n.startsWith('uroot/')).map(([n, f]) => [n.slice(6), f]);
}

async function inflate(b, want) {
  const o = new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
  if (o.length !== want) throw new Error('PFSC');
  return o;
}
// the compressed image inside (PFSC): 64 KB pieces, each raw or deflated
export async function unpack(file) {
  const h = await file.read(0, 0x30), v = view(h);
  if (v.getUint32(0, true) !== 0x43534650) return (off, len) => file.read(off, len);
  const bs = u64(v, 0x10), total = u64(v, 0x28), n = Math.ceil(total / bs), tab = view(await file.read(u64(v, 0x18), (n + 1) * 8));
  const pos = (i) => u64(tab, i * 8);
  return async (off, len) => {
    const out = new Uint8Array(len), end = Math.min(off + len, total), a = Math.floor(off / bs), z = Math.ceil(end / bs);
    if (z <= a) return out;
    const start = pos(a), src = await file.read(start, pos(z) - start);
    const put = (i, b) => { const at = i * bs - off, s = Math.max(0, -at), e = Math.min(b.length, len - at); if (e > s) out.set(b.subarray(s, e), at + s); };
    const jobs = [];
    for (let i = a; i < z; i++) {
      const p = pos(i) - start, l = pos(i + 1) - pos(i), b = src.subarray(p, p + l);
      if (l === bs) put(i, b);
      else if (l > 0 && l < bs) jobs.push(inflate(b, bs).then((x) => put(i, x)));
    }
    await Promise.all(jobs);
    return out;
  };
}

function sfo(b) {
  const v = view(b), keys = v.getUint32(8, true), data = v.getUint32(12, true), out = {}, dec = new TextDecoder();
  for (let i = 0; i < v.getUint32(16, true); i++) {
    const p = 20 + i * 16, k = keys + v.getUint16(p, true), d = data + v.getUint32(p + 12, true);
    out[dec.decode(b.subarray(k, b.indexOf(0, k)))] = v.getUint16(p + 2, true) === 0x404 ? v.getUint32(d, true) : dec.decode(b.subarray(d, d + v.getUint32(p + 4, true))).replace(/\0.*$/s, '');
  }
  return out;
}

const handle = (f) => {
  const file = {
    size: f.size,
    stream() {
      let off = 0;
      return new ReadableStream({
        async pull(c) {
          if (off >= f.size) return c.close();
          const n = Math.min(LOTE, f.size - off);
          c.enqueue(await f.read(off, n)); off += n;
        },
      }, { highWaterMark: 2 });
    },
    async arrayBuffer() { const b = await f.read(0, f.size); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); },
  };
  return { kind: 'file', getFile: async () => file };
};

// blob: the .pkg; gives { info: {TITLE_ID, APP_VER, CATEGORY...}, files: Map(path -> handle) }
export async function openPkg(blob) {
  const raw = async (off, len) => {
    const b = new Uint8Array(await blob.slice(off, off + len).arrayBuffer());
    if (b.length !== len) throw new Error('short');
    return b;
  };
  if (blob.size < 0x2000) throw new Error('notpkg');
  const h = await raw(0, 0x1000), v = view(h);
  if (v.getUint32(0) !== 0x7f434e54) throw new Error('notpkg');
  let info = {};
  const n = v.getUint32(0x10), table = await raw(v.getUint32(0x18), n * 32), tv = view(table);
  for (let i = 0; i < n; i++) if (tv.getUint32(i * 32) === 0x1000) info = sfo(await raw(tv.getUint32(i * 32 + 16), tv.getUint32(i * 32 + 20)));
  const start = u64(v, 0x410, false), size = u64(v, 0x418, false);
  if (start + size > blob.size) throw new Error('short');
  const id = new Uint8Array(48);
  id.set(h.subarray(0x40, 0x64));
  let ek = await sha(join(await sha(new Uint8Array([0, 0, 0, 1])), await sha(id), enc.encode('0'.repeat(32))));
  const head = await raw(start, BLOCK), hv = view(head), seed = head.slice(0x370, 0x380);
  let outer = (off, len) => raw(start + off, len);
  if (hv.getUint16(0x1c, true) & 4) {
    if (hv.getUint32(0, true) !== 1 && hv.getUint32(0, true) !== 2) throw new Error('PFS');
    if (v.getBigUint64(0x400) & 0x2000000000000000n) ek = await hmac(ek, seed);
    const k = await hmac(ek, join(new Uint8Array([1, 0, 0, 0]), seed)), open = await xts(k.slice(16, 32), k.slice(0, 16));
    outer = async (off, len) => {
      const a = Math.floor(off / SECTOR), z = Math.ceil((off + len) / SECTOR), b = await raw(start + a * SECTOR, (z - a) * SECTOR);
      return (await open(b, a)).subarray(off - a * SECTOR, off - a * SECTOR + len);
    };
  }
  let image;
  try { image = (await pfs(outer, head)).find(([p]) => p === 'pfs_image.dat'); } catch (e) { throw new Error(e.message === 'short' ? 'short' : 'locked'); }
  if (!image) throw new Error('locked');
  const inner = await unpack(image[1]);
  const files = new Map((await pfs(inner, await inner(0, BLOCK))).map(([p, f]) => [p, handle(f)]));
  return { info, files };
}
