/**
 * 브라우저 에이전트 실습 — 하네스가 브라우저 안에서 돈다.
 *  - 하네스(반복 관리·컨텍스트 조립·도구 연결·권한): 이 파일
 *  - 작업 폴더: 메모리 안의 가상 폴더(files)
 *  - 파이썬 샌드박스: py-worker.js (Pyodide, Web Worker)
 *  - 모델: Cloudflare Worker /agent 가 OpenRouter로 중계(키는 Worker 비밀값). 브라우저 밖으로 나가는 것은 이 호출뿐.
 * 화면에 넣는 문자열은 textContent 로만 넣는다.
 */
import { mountTheme } from '/ref/ref.js?v=1';
import { SAMPLE_FILES, EXAMPLE_TASKS } from './workspace.js?v=2';
import { marked } from 'https://cdn.jsdelivr.net/npm/marked@15.0.12/+esm';
import DOMPurify from 'https://cdn.jsdelivr.net/npm/dompurify@3.2.6/+esm';

mountTheme();
const ENDPOINT = 'https://vibestack.sjshin.workers.dev/agent';
const MODELS = [
  ['deepseek/deepseek-v4.1-flash', 'DeepSeek V4.1 Flash (기본)'],
  ['qwen/qwen3.7-flash', 'Qwen 3.7 Flash'],
  ['openai/gpt-5-nano', 'GPT-5 nano'],
  ['mock', '모의 모델 (연결 확인용)']
];
const MAX_STEPS = 12;
const PY_TIMEOUT = 20000;
const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

// ---------------- 상태 ----------------
let files = {};
let messages = [];
let running = false;
let stepNo = 0;
let totalIn = 0, totalOut = 0;

const SYSTEM = () => [
  '당신은 공공기관 업무를 돕는 에이전트입니다. 브라우저 안의 가상 작업 폴더에서만 일합니다.',
  '도구: list_files(파일 목록), read_file(파일 읽기), write_file(파일 저장), run_python(파이썬 실행).',
  'run_python은 작업 폴더가 현재 폴더인 파이썬입니다. pandas·openpyxl(엑셀)·python-hwpx(한글 HWPX)를 쓸 수 있고, 결과는 print로 출력하세요. 인터넷은 쓸 수 없습니다.',
  'CSV를 저장할 때는 엑셀에서 한글이 깨지지 않도록 encoding="utf-8-sig"를 쓰세요.',
  'skills/ 폴더에는 파일 형식별 작업 안내서가 있습니다. 한글(HWPX) 파일을 만들 때는 먼저 read_file로 skills/hwpx.md를 읽고 그대로 따르세요.',
  '파이썬에서 저장한 파일(엑셀 등)은 작업 폴더에 남고 사용자가 내려받을 수 있습니다. 엑셀·이미지 같은 이진 파일은 read_file이 아니라 run_python으로 다루세요.',
  '파일 내용을 모르면 먼저 읽고, 계산은 파이썬으로 하세요. 끝나면 한국어로 짧게 결과를 보고하세요.',
  '현재 파일: ' + Object.keys(files).join(', ')
].join('\n');

const TOOLS = [
  { type: 'function', function: { name: 'list_files', description: '작업 폴더의 파일 목록과 크기를 돌려줍니다.', parameters: { type: 'object', properties: {}, additionalProperties: false } } },
  { type: 'function', function: { name: 'read_file', description: '작업 폴더의 글자 파일 하나를 읽습니다.', parameters: { type: 'object', properties: { path: { type: 'string', description: '파일 이름' } }, required: ['path'], additionalProperties: false } } },
  { type: 'function', function: { name: 'write_file', description: '작업 폴더에 글자 파일을 저장합니다. 같은 이름이 있으면 덮어씁니다.', parameters: { type: 'object', properties: { path: { type: 'string' }, content: { type: 'string' } }, required: ['path', 'content'], additionalProperties: false } } },
  { type: 'function', function: { name: 'run_python', description: '파이썬 코드를 샌드박스에서 실행하고 출력을 돌려줍니다. 작업 폴더 파일을 읽고 쓸 수 있습니다.', parameters: { type: 'object', properties: { code: { type: 'string' } }, required: ['code'], additionalProperties: false } } }
];
const NEEDS_OK = new Set(['write_file', 'run_python']);

// ---------------- 구조도 ----------------
// 단계별로 켜지는 부품 (구조도의 data-n 값)
const LIGHT = {
  input: ['user', 'loop'],
  context: ['loop', 'ctx'],
  call: ['ctx', 'relay', 'model'],
  reply: ['model', 'relay', 'loop'],
  decide: ['loop', 'perm'],
  approve: ['perm', 'user'],
  tool_files: ['perm', 'ftool', 'fs'],
  tool_py: ['perm', 'py', 'fs'],
  result: ['ftool', 'py', 'loop'],
  done: ['loop', 'user'],
  error: ['loop']
};
function light(kind) {
  const on = new Set(LIGHT[kind] || []);
  document.querySelectorAll('#map [data-n]').forEach(g => g.classList.toggle('on', on.has(g.dataset.n)));
}

// ---------------- 기록(트레이스) ----------------
const WHERE = { browser: ['브라우저', 'w-b'], relay: ['Worker 중계', 'w-r'], model: ['모델', 'w-m'] };
const PACE = { slow: 1600, normal: 700, fast: 0 };
let nextResolve = null;
function waitNext() {
  $('next').disabled = false;
  return new Promise((r) => { nextResolve = () => { $('next').disabled = true; nextResolve = null; r(); }; });
}
async function step(kind, title, summary, detail, where = 'browser') {
  stepNo++;
  light(kind);
  $('nowNo').textContent = String(stepNo).padStart(2, '0');
  $('nowTitle').textContent = title;
  $('nowSum').textContent = summary || '';
  $('nowWhere').textContent = WHERE[where][0];
  $('nowWhere').className = 'now-where ' + WHERE[where][1];
  const li = el('li', 'tr-item');
  const head = el('div', 'tr-head');
  head.append(el('span', 'tr-no', String(stepNo).padStart(2, '0')), el('span', 'tr-title', title), el('span', 'tr-where ' + WHERE[where][1], WHERE[where][0]));
  li.append(head);
  if (summary) li.append(el('p', 'tr-sum', summary));
  if (detail != null) {
    const d = el('details', 'tr-det');
    d.append(el('summary', null, '실제로 오간 내용'));
    d.append(el('pre', null, typeof detail === 'string' ? detail : JSON.stringify(detail, null, 2)));
    li.append(d);
  }
  li.addEventListener('click', (e) => { if (!e.target.closest('details')) light(kind); });
  $('trace').append(li);
  const tr = $('trace'); tr.scrollTop = tr.scrollHeight;
  const mode = $('pace').value;
  if (running && kind !== 'done' && kind !== 'error') {
    if (mode === 'step') await waitNext();
    else if (PACE[mode]) await new Promise(r => setTimeout(r, PACE[mode]));
  }
  return li;
}
const estTokens = (s) => Math.ceil(s.length / 2);

// ---------------- 채팅 ----------------
function say(role, text) {
  const b = el('div', 'msg msg-' + role);
  b.append(el('div', 'msg-who', role === 'user' ? '나' : role === 'agent' ? '에이전트' : '알림'));
  if (role === 'agent') {
    // 모델 답변의 마크다운(표·목록)을 그리되, DOMPurify로 위험한 태그·속성은 걸러 낸다
    const t = el('div', 'msg-text md');
    t.innerHTML = DOMPurify.sanitize(marked.parse(String(text)));
    b.append(t);
  } else b.append(el('div', 'msg-text', text));
  $('chat').append(b);
  $('chat').scrollTop = $('chat').scrollHeight;
}

// ---------------- 작업 폴더 화면 ----------------
let openFile = null;
function renderFiles() {
  const ul = $('files');
  ul.replaceChildren();
  for (const name of Object.keys(files).sort()) {
    const b = el('button', 'file' + (name === openFile ? ' on' : ''));
    b.type = 'button';
    b.append(el('span', 'file-name', name), el('span', 'file-size', sizeOf(files[name])));
    b.onclick = () => { openFile = name; renderFiles(); };
    ul.append(b);
  }
  const v = openFile != null ? files[openFile] : null;
  $('fileView').textContent = v == null ? '파일을 고르면 내용이 보입니다.' : typeof v === 'string' ? v : `이진 파일(${sizeOf(v)})이라 여기서는 내용을 보여 주지 않습니다. 내려받아 여세요.`;
  $('download').disabled = v == null;
}

// ---------------- 파이썬 샌드박스 ----------------
let pyWorker = null, pySeq = 0, pyReady = false;
function runPython(code) {
  if (!pyWorker) pyWorker = new Worker('./py-worker.js?v=5');
  const id = ++pySeq;
  return new Promise((resolve) => {
    // 처음에는 Pyodide와 패키지를 받아 준비하므로 넉넉히 기다린다
    const limit = pyReady ? PY_TIMEOUT : 120000;
    const timer = setTimeout(() => { pyWorker.terminate(); pyWorker = null; pyReady = false; resolve({ ok: false, error: `시간 초과(${limit / 1000}초). 샌드박스를 다시 시작합니다.`, stdout: '', stderr: '', files: null }); }, limit);
    const onMsg = (e) => {
      if (e.data.id !== id) return;
      clearTimeout(timer);
      pyReady = true;
      pyWorker.removeEventListener('message', onMsg);
      resolve(e.data);
    };
    pyWorker.addEventListener('message', onMsg);
    pyWorker.postMessage({ id, code, files });
  });
}

// ---------------- 도구 실행 ----------------
const sizeOf = (v) => typeof v === 'string' ? `${v.length}자` : `${v.byteLength.toLocaleString()}바이트`;
const clip = (s, n = 6000) => (s.length > n ? s.slice(0, n) + '\n... (이후 생략)' : s);
async function runTool(name, args) {
  if (name === 'list_files') return Object.keys(files).sort().map(k => `${k} (${sizeOf(files[k])})`).join('\n') || '(비어 있음)';
  if (name === 'read_file') {
    if (files[args.path] == null) return `오류: ${args.path} 파일이 없습니다. list_files로 이름을 확인하세요.`;
    if (typeof files[args.path] !== 'string') return `${args.path}은 이진 파일(${sizeOf(files[args.path])})입니다. 내용은 run_python으로 여세요.`;
    return clip(files[args.path]);
  }
  if (name === 'write_file') {
    if (typeof args.path !== 'string' || !args.path || args.path.includes('..')) return '오류: 파일 이름이 올바르지 않습니다.';
    files[args.path] = String(args.content ?? '');
    openFile = args.path; renderFiles();
    return `${args.path} 저장 (${sizeOf(files[args.path])})`;
  }
  if (name === 'run_python') {
    $('pyState').textContent = '파이썬 샌드박스 실행 중 (처음에는 준비에 몇 초 걸립니다)';
    const r = await runPython(String(args.code || ''));
    $('pyState').textContent = '';
    if (r.files) {
      const same = (a, b) => typeof a === 'string' || typeof b === 'string' ? a === b : a && b && a.byteLength === b.byteLength && a.every((x, i) => x === b[i]);
      const changed = Object.keys(r.files).filter(k => !same(files[k], r.files[k]));
      Object.assign(files, r.files);
      if (changed.length) { openFile = changed[0]; renderFiles(); }
    }
    let out = '';
    if (r.stdout) out += r.stdout;
    if (r.stderr) out += '\n[stderr]\n' + r.stderr;
    if (!r.ok) out += '\n[오류]\n' + r.error;
    return clip(out.trim() || '(출력 없음)');
  }
  return `오류: ${name} 도구는 없습니다.`;
}

// ---------------- 승인 ----------------
function askApproval(name, args) {
  if ($('autoOk').checked) return Promise.resolve(true);
  return new Promise((resolve) => {
    const box = el('div', 'approve');
    box.append(el('p', 'approve-q', name === 'run_python' ? '에이전트가 파이썬 코드를 실행하려고 합니다.' : `에이전트가 ${args.path} 파일을 저장하려고 합니다.`));
    box.append(el('pre', null, name === 'run_python' ? args.code : clip(String(args.content || ''), 1500)));
    const row = el('div', 'approve-row');
    const yes = el('button', 'btn-ok', '허용'); yes.type = 'button';
    const no = el('button', 'btn-no', '거부'); no.type = 'button';
    row.append(yes, no); box.append(row);
    $('chat').append(box); $('chat').scrollTop = $('chat').scrollHeight;
    const done = (v) => { box.classList.add('done'); row.replaceChildren(el('span', 'approve-res', v ? '허용함' : '거부함')); resolve(v); };
    yes.onclick = () => done(true); no.onclick = () => done(false);
  });
}

// ---------------- 모델 호출 ----------------
async function callModel(model) {
  if (model === 'mock') return mockModel();
  let res;
  try {
    res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, messages, tools: TOOLS })
    });
  } catch (e) {
    throw new Error('모델 중계 서버에 연결하지 못했습니다. 아직 배포 전이거나 네트워크가 막혀 있습니다.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const why = { rate_limited: '호출이 너무 잦습니다. 잠시 뒤 다시 시도하세요.', no_credit: '모델 사용 크레딧이 없습니다. 운영자에게 알려 주세요.', not_configured: '중계 서버에 키가 설정되지 않았습니다.', forbidden_origin: '허용되지 않은 주소에서 부른 요청입니다.' }[data.error];
    throw new Error(why || `모델 호출 실패 (${res.status} ${data.error || ''})`);
  }
  return data;
}
// 연결 확인용 모의 모델: 실제 판단 없이 정해진 순서로 도구를 부른다
function mockModel() {
  const toolTurns = messages.filter(m => m.role === 'tool').length;
  const csv = Object.keys(files).find(k => k.endsWith('.csv')) || Object.keys(files)[0];
  const call = (name, args) => ({ message: { role: 'assistant', content: '', tool_calls: [{ id: 'mock' + Date.now(), type: 'function', function: { name, arguments: JSON.stringify(args) } }] }, model: 'mock', usage: null });
  if (toolTurns === 0) return call('list_files', {});
  if (toolTurns === 1) return call('read_file', { path: csv });
  if (toolTurns === 2) return call('run_python', { code: `import pandas as pd\ndf = pd.read_csv('${csv}')\nprint(df.head())\nprint('행 수:', len(df))` });
  return { message: { role: 'assistant', content: `(모의 모델) ${csv} 파일을 읽고 파이썬으로 앞부분을 확인했습니다. 실제 판단은 하지 않았습니다.` }, model: 'mock', usage: null };
}

// ---------------- 에이전트 반복(하네스의 핵심) ----------------
async function run(userText) {
  if (running || !userText.trim()) return;
  running = true; $('send').disabled = true; $('stop').disabled = false;
  const model = $('model').value;
  if (!messages.length) messages.push({ role: 'system', content: SYSTEM() });
  messages.push({ role: 'user', content: userText });
  say('user', userText);
  await step('input', '사용자 입력', '채팅창의 문장을 하네스가 받아 대화 기록에 넣습니다.', userText);
  stopFlag = false;
  try {
    for (let turn = 1; turn <= MAX_STEPS; turn++) {
      if (stopFlag) { await step('error', '중단', '사용자가 반복을 멈췄습니다.'); break; }
      const ctxChars = JSON.stringify(messages).length + JSON.stringify(TOOLS).length;
      await step('context', `컨텍스트 조립 (${turn}번째 호출)`, `대화 ${messages.length}개 + 도구 ${TOOLS.length}개 정의를 묶습니다. 추정 약 ${estTokens(JSON.stringify(messages)) + estTokens(JSON.stringify(TOOLS))} 토큰 (${ctxChars.toLocaleString()}자).`, { model, messages, tools: TOOLS.map(t => t.function.name) });
      await step('call', '모델 호출', model === 'mock' ? '모의 모델이라 바깥으로 나가지 않습니다.' : 'Worker 중계로 보내고, Worker가 키를 붙여 OpenRouter의 모델에 전달합니다.', null, model === 'mock' ? 'browser' : 'relay');
      const t0 = performance.now();
      const data = await callModel(model);
      const ms = Math.round(performance.now() - t0);
      const msg = data.message;
      const u = data.usage;
      if (u) { totalIn += u.prompt_tokens || 0; totalOut += u.completion_tokens || 0; $('usage').textContent = `누적 토큰 입력 ${totalIn.toLocaleString()} · 출력 ${totalOut.toLocaleString()}`; }
      const calls = msg.tool_calls || [];
      await step('reply', '모델 응답', `${ms.toLocaleString()}ms${u ? ` · 입력 ${u.prompt_tokens} / 출력 ${u.completion_tokens} 토큰` : ''} · ${calls.length ? '도구 호출 ' + calls.map(c => c.function.name).join(', ') : '도구 없이 답변'}`, msg, 'model');
      messages.push({ role: 'assistant', content: msg.content || '', ...(calls.length ? { tool_calls: calls } : {}) });
      if (!calls.length) {
        await step('done', '완료', '모델이 더 부를 도구가 없다고 판단해 반복을 끝냅니다.');
        say('agent', msg.content || '(빈 답변)');
        break;
      }
      for (const c of calls) {
        let args = {};
        try { args = JSON.parse(c.function.arguments || '{}'); } catch { args = {}; }
        const name = c.function.name;
        await step('decide', `도구 판단: ${name}`, NEEDS_OK.has(name) ? '파일을 바꾸거나 코드를 실행하는 도구라 승인이 필요합니다.' : '읽기만 하는 도구라 바로 실행합니다.', args);
        let ok = true;
        if (NEEDS_OK.has(name)) { light('approve'); ok = await askApproval(name, args); }
        let result;
        if (!ok) result = '사용자가 이 도구 실행을 거부했습니다.';
        else {
          await step(name === 'run_python' ? 'tool_py' : 'tool_files', `도구 실행: ${name}`, name === 'run_python' ? '파이썬 샌드박스(브라우저 안 Pyodide)에서 실행합니다.' : '가상 작업 폴더에서 처리합니다.', name === 'run_python' ? args.code : null);
          result = await runTool(name, args);
        }
        await step('result', `결과 되먹임: ${name}`, '실행 결과를 대화 기록에 넣어 다음 모델 호출에 함께 보냅니다.', result);
        messages.push({ role: 'tool', tool_call_id: c.id, content: result });
      }
      if (turn === MAX_STEPS) { await step('error', '반복 한도', `${MAX_STEPS}번 호출해 멈춥니다.`); say('note', `모델을 ${MAX_STEPS}번 불렀는데도 끝나지 않아 멈췄습니다. 단계별 기록에서 어디서 막혔는지 확인할 수 있습니다.`); }
    }
  } catch (e) {
    await step('error', '오류', e.message);
    say('note', e.message + (model !== 'mock' ? ' 흐름만 확인하려면 모델에서 "모의 모델"을 고르세요.' : ''));
  } finally {
    running = false; $('send').disabled = false; $('stop').disabled = true; $('next').disabled = true;
  }
}
let stopFlag = false;

function reset() {
  if (running) return;
  files = { ...SAMPLE_FILES }; messages = []; stepNo = 0; totalIn = totalOut = 0; openFile = null;
  $('chat').replaceChildren(); $('trace').replaceChildren(); $('usage').textContent = '';
  light('none'); renderFiles();
  $('nowNo').textContent = '--'; $('nowTitle').textContent = '대기 중'; $('nowSum').textContent = '일을 시키면 하네스가 거치는 단계가 여기와 구조도에 하나씩 표시됩니다.'; $('nowWhere').textContent = ''; $('nowWhere').className = 'now-where';
  say('note', '가상 작업 폴더에 예시 파일 4개와 한글 파일 작업 안내서(skills/hwpx.md)가 있습니다. 아래 예시를 누르거나 직접 일을 시켜 보세요.');
}

// ---------------- 시작 ----------------
for (const [v, t] of MODELS) { const o = el('option', null, t); o.value = v; $('model').append(o); }
for (const { k, t } of EXAMPLE_TASKS) { const b = el('button', 'ex'); b.type = 'button'; b.append(el('span', 'ex-k', k), document.createTextNode(t)); b.onclick = () => { $('input').value = t; $('input').focus(); }; $('examples').append(b); }
$('form').addEventListener('submit', (e) => { e.preventDefault(); const v = $('input').value; $('input').value = ''; run(v); });
$('input').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('form').requestSubmit(); } });
$('stop').onclick = () => { stopFlag = true; if (nextResolve) nextResolve(); };
$('next').onclick = () => { if (nextResolve) nextResolve(); };
$('reset').onclick = reset;
$('download').onclick = () => {
  const v = files[openFile];
  if (v == null) return;
  const blob = new Blob([v], { type: typeof v === 'string' ? 'text/plain;charset=utf-8' : 'application/octet-stream' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = openFile.split('/').pop();
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
document.querySelectorAll('.lab-tab').forEach(b => b.onclick = () => {
  document.querySelectorAll('.lab-tab').forEach(x => x.setAttribute('aria-selected', String(x === b)));
  document.querySelectorAll('.lab-pane').forEach(p => p.hidden = p.id !== b.dataset.pane);
});
reset();
