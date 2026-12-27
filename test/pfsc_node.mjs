// node test/pfsc_node.mjs: a compressed image made here (raw, deflated and zero pieces) must read back equal at any offset
import { deflateSync } from 'node:zlib';
import { randomBytes } from 'node:crypto';
import { unpack } from '../lib/pkg.js';
const B = 65536, plain = [], packed = [], pos = [];
let at = B;
for (let i = 0; i < 40; i++) {
  const b = i % 3 === 0 ? randomBytes(B) : i % 3 === 1 ? Buffer.alloc(B, 'texto ' + i) : Buffer.alloc(B);
  const z = i % 3 === 0 ? b : i % 3 === 1 ? deflateSync(b) : Buffer.alloc(2 * B);
  plain.push(b); packed.push(z); pos.push(at); at += z.length;
}
pos.push(at);
const h = Buffer.alloc(B);
h.write('PFSC'); h.writeUInt32LE(B, 12); h.writeBigUInt64LE(BigInt(B), 16); h.writeBigUInt64LE(0x400n, 24); h.writeBigUInt64LE(BigInt(B), 32); h.writeBigUInt64LE(BigInt(40 * B), 40);
pos.forEach((p, i) => h.writeBigUInt64LE(BigInt(p), 0x400 + i * 8));
const img = Buffer.concat([h, ...packed]), all = Buffer.concat(plain);
const read = await unpack({ read: async (o, n) => new Uint8Array(img.subarray(o, o + n)) });
for (let k = 0; k < 300; k++) {
  const o = Math.floor(Math.random() * (all.length - 1)), n = 1 + Math.floor(Math.random() * Math.min(400000, all.length - o));
  if (Buffer.compare(all.subarray(o, o + n), Buffer.from(await read(o, n)))) { console.log('DIFERENTE', o, n); process.exit(1); }
}
console.log('IGUAL: 300 leituras');
