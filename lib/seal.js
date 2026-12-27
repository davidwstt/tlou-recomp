// The files of a release are locked with the game's own program image: without a copy of the game they do not open.
export const sha256 = async (b) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map((x) => x.toString(16).padStart(2, '0')).join('');
export async function sealKey(image) {
  const name = new TextEncoder().encode('tlou-recomp 1'), b = new Uint8Array(name.length + image.length);
  b.set(name); b.set(image, name.length);
  return crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', b), 'AES-GCM', false, ['encrypt', 'decrypt']);
}
export async function openFile(key, f, box) {
  const iv = new Uint8Array(f.iv.match(/../g).map((x) => parseInt(x, 16)));
  const data = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, box);
  if (data.byteLength !== f.size || (await sha256(data)) !== f.sha256) throw new Error(f.path + ': sha256');
  return new Blob([data]);
}
