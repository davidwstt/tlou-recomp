import { loadPyodide } from './vendor/pyodide/pyodide.mjs';
import { makeImage, SCRIPTS } from './lib/image.js';

onmessage = async ({ data }) => {
  try {
    const scripts = {};
    for (const s of SCRIPTS) {
      const r = await fetch(new URL('./py/' + s, import.meta.url));
      if (!r.ok) throw new Error('py/' + s + ': ' + r.status);
      scripts[s] = new Uint8Array(await r.arrayBuffer());
    }
    const { image, sfo } = await makeImage(loadPyodide, new URL('./vendor/pyodide/', import.meta.url).href, data.files, scripts);
    const h = new Uint8Array(await crypto.subtle.digest('SHA-256', image));
    postMessage({ image, sfo, sha: [...h].map((b) => b.toString(16).padStart(2, '0')).join('') }, [image.buffer]);
  } catch (e) {
    postMessage({ error: String((e && e.message) || e).trim().split('\n').pop() });
  }
};
