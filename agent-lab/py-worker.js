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
    else if (st.size <= 5 * 1024 * 1024) {
      // 글자 파일은 문자열로, 엑셀·이미지 같은 이진 파일은 바이트 그대로 돌려준다
      const bytes = FS.readFile(p);
      let v;
      try { v = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes); } catch (_) { v = bytes; }
      out[p.slice('/workspace/'.length)] = v;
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
      if (typeof text === 'string') FS.writeFile(full, text, { encoding: 'utf8' });
      else FS.writeFile(full, text);
    }
    p.setStdout({ batched: (s) => { stdout += s + '\n'; } });
    p.setStderr({ batched: (s) => { stderr += s + '\n'; } });
    await p.loadPackagesFromImports(code);
    // pandas.to_excel/read_excel 은 속으로 openpyxl 을 쓰므로 코드에 이름이 없어도 미리 불러온다
    // openpyxl 은 Pyodide 기본 묶음에 없어, 이 사이트에 함께 올려 둔 wheel 파일(./wheels/)로 처음 한 번 설치한다
    if (/xlsx|excel|openpyxl/i.test(code) && !self._xl) {
      await p.loadPackage('micropip');
      const base = new URL('./wheels/', self.location.href).href;
      await p.runPythonAsync(`import micropip\nawait micropip.install(['${base}et_xmlfile-2.0.0-py3-none-any.whl', '${base}openpyxl-3.1.5-py2.py3-none-any.whl'], deps=False)`);
      self._xl = true;
    }
    // 한글(HWPX) 파일은 python-hwpx(순수 파이썬, lxml 사용)로 만든다. 이것도 사이트에 함께 올려 둔 wheel 로 처음 한 번 설치한다
    if (/hwpx/i.test(code) && !self._hw) {
      await p.loadPackage(['micropip', 'lxml']);
      const base = new URL('./wheels/', self.location.href).href;
      await p.runPythonAsync(`import micropip\nawait micropip.install('${base}python_hwpx-7.1.0-py3-none-any.whl', deps=False)`);
      self._hw = true;
    }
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
