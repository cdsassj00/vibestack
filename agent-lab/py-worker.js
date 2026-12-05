// 파이썬 샌드박스: Pyodide(브라우저 안 파이썬, WebAssembly)를 이 Web Worker 안에서만 실행한다.
// 페이지와는 메시지로만 주고받고, 수강생 PC 파일·네트워크 API에는 손대지 않는다.
const PYODIDE = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/';
let py = null;
async function boot() {
  if (py) return py;
  importScripts(PYODIDE + 'pyodide.js');
  py = await loadPyodide({ indexURL: PYODIDE });
  return py;
}
function walk(FS, dir, out) {
  for (const name of FS.readdir(dir)) {
    if (name === '.' || name === '..') continue;
    const p = dir + '/' + name;
    const st = FS.stat(p);
    if (FS.isDir(st.mode)) walk(FS, p, out);
    else if (st.size <= 512 * 1024) {
      try { out[p.slice('/workspace/'.length)] = FS.readFile(p, { encoding: 'utf8' }); } catch (e) { /* 글자가 아닌 파일은 건너뜀 */ }
    }
  }
}
self.onmessage = async (e) => {
  const { id, code, files } = e.data;
  let stdout = '', stderr = '';
  try {
    const p = await boot();
    const FS = p.FS;
    try { FS.mkdir('/workspace'); } catch (_) {}
    for (const [path, text] of Object.entries(files || {})) {
      const full = '/workspace/' + path;
      const parts = full.split('/').slice(1, -1);
      let cur = '';
      for (const d of parts) { cur += '/' + d; try { FS.mkdir(cur); } catch (_) {} }
      FS.writeFile(full, text, { encoding: 'utf8' });
    }
    p.setStdout({ batched: (s) => { stdout += s + '\n'; } });
    p.setStderr({ batched: (s) => { stderr += s + '\n'; } });
    await p.loadPackagesFromImports(code);
    await p.runPythonAsync("import os, warnings\nwarnings.filterwarnings('ignore', category=DeprecationWarning)\nos.chdir('/workspace')");
    await p.runPythonAsync(code);
    const out = {};
    walk(FS, '/workspace', out);
    self.postMessage({ id, ok: true, stdout, stderr, files: out });
  } catch (err) {
    const out = {};
    try { walk(py.FS, '/workspace', out); } catch (_) {}
    self.postMessage({ id, ok: false, stdout, stderr, error: String(err && err.message || err), files: out });
  }
};
