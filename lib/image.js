// Makes boot-linked.bin (the program linked with the two modules the game ships) from the player's own files, with the port's
// own Python scripts (py/), unchanged, in Pyodide. Used by the page's worker and by test/image_node.mjs.
export const INPUTS = ['eboot.bin', 'sce_module/libc.prx', 'sce_module/libSceFios2.prx'];
export const SCRIPTS = ['prepare.py', 'link_libc.py', 'link_modules.py'];

export async function makeImage(loadPyodide, indexURL, files, scripts, say = () => {}) {
  const py = await loadPyodide({ indexURL, stdout: say, stderr: say });
  for (const d of ['/game', '/game/sce_module', '/game/sce_sys', '/out', '/py']) py.FS.mkdir(d);
  for (const [name, bytes] of Object.entries(files)) py.FS.writeFile('/game/' + name, bytes);
  for (const [name, bytes] of Object.entries(scripts)) py.FS.writeFile('/py/' + name, bytes);
  const sfo = JSON.parse(py.runPython(`
import sys, json
from pathlib import Path
sys.path.insert(0, '/py')
import prepare, link_modules
prepare.prepare(Path('/game'), Path('/out'))
link_modules.link(Path('/game'), Path('/out'))
json.dumps(prepare.read_sfo('/game/sce_sys/param.sfo') or {})`));
  return { image: py.FS.readFile('/out/boot-linked.bin'), sfo };
}
