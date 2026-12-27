// The player's folders: every file by its path from the folder that holds eboot.bin (or patch.psarc), the update over the base.
export async function list(dir, prefix = '', out = new Map()) {
  for await (const [name, h] of dir.entries()) {
    if (h.kind === 'directory') await list(h, prefix + name + '/', out);
    else out.set(prefix + name, h);
  }
  return out;
}

export function rootOf(files) {
  const near = [...files.keys()].filter((p) => /(^|\/)(eboot\.bin|patch\.psarc|data\.psarc)$/.test(p));
  if (!near.length) return null;
  return near.map((p) => p.slice(0, p.lastIndexOf('/') + 1)).sort((a, b) => a.length - b.length)[0];
}

export function merge(...maps) {
  const all = new Map();
  for (const m of maps) {
    if (!m) continue;
    const root = rootOf(m);
    if (root === null) continue;
    for (const [p, h] of m) if (p.startsWith(root)) all.set(p.slice(root.length), h);
  }
  return all;
}

export const missing = (files, needs) => needs.filter((n) => !files.has(n));

export async function folder(dir, path) {
  for (const part of path.split('/').filter(Boolean)) dir = await dir.getDirectoryHandle(part, { create: true });
  return dir;
}

export async function sizeAt(dir, path) {
  try {
    const parts = path.split('/'), name = parts.pop();
    for (const p of parts) dir = await dir.getDirectoryHandle(p);
    return (await (await dir.getFileHandle(name)).getFile()).size;
  } catch { return -1; }
}

export async function textAt(dir, path) {
  try {
    const parts = path.split('/'), name = parts.pop();
    for (const p of parts) dir = await dir.getDirectoryHandle(p);
    return await (await (await dir.getFileHandle(name)).getFile()).text();
  } catch { return null; }
}

export async function write(dir, path, blob, onBytes = () => {}, signal) {
  const cut = path.lastIndexOf('/') + 1;
  const h = await (await folder(dir, path.slice(0, cut))).getFileHandle(path.slice(cut), { create: true });
  const w = await h.createWritable();
  try {
    const r = blob.stream().getReader();
    for (;;) {
      if (signal && signal.aborted) throw new DOMException('cancelled', 'AbortError');
      const { done, value } = await r.read();
      if (done) break;
      await w.write(value);
      onBytes(value.byteLength);
    }
    await w.close();
  } catch (e) {
    await w.abort().catch(() => {});
    throw e;
  }
}
