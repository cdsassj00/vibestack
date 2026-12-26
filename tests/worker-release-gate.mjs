/**
 * Worker 배포 관문. 심사에 제출한 Curriculum MCP 1.2.1 과 Motion MCP 1.0.0 의 계약이 그대로인지 확인한다.
 *   node tests/worker-release-gate.mjs                 저장소 코드 검사(네트워크 없음)
 *   node tests/worker-release-gate.mjs --url <주소>    떠 있는 Worker 검사(로컬 wrangler dev, 미리보기 버전, 운영)
 *   node tests/worker-release-gate.mjs --not-older-than <주소>   운영보다 낮은 버전을 올리려는지 검사
 * 기준값: worker/release-manifest.json, tests/fixtures/curriculum-121/deployed-golden.json
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';

const root = new URL('../', import.meta.url);
const read = (p) => fs.readFileSync(new URL(p, root));
const manifest = JSON.parse(read('worker/release-manifest.json'));
const golden = JSON.parse(read('tests/fixtures/curriculum-121/deployed-golden.json'));
const sha = (b) => createHash('sha256').update(b).digest('hex');
const canon = (v) => Array.isArray(v) ? v.map(canon) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, canon(v[k])])) : v;

const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1]?.replace(/\/$/, '') : null; };
const live = arg('--url');
const older = arg('--not-older-than');
const local = !live || /\/\/(127\.0\.0\.1|localhost)[:/]?/.test(live);
let request;
if (live) request = (path, init) => fetch(live + path, { ...init, signal: AbortSignal.timeout(20000) });
else {
  const worker = (await import('../worker/src/index.js')).default;
  request = (path, init) => worker.fetch(new Request('https://gate.example' + path, init), { SITE_URL: manifest.site_url, OPENAI_APPS_CHALLENGE: 'gate-dummy' });
}
const rpcTo = async (send, path, method, params = {}) => {
  const r = await send(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) });
  assert.equal(r.status, 200, `${path} ${method} HTTP ${r.status}`);
  return (await r.json()).result;
};
const rpc = (path, method, params) => rpcTo(request, path, method, params);
const call = async (path, name, args) => rpc(path, 'tools/call', { name, arguments: args });

let n = 0; const failed = [];
const test = async (name, fn) => {
  try { await fn(); n++; console.log('ok', name); }
  catch (e) { failed.push(name); console.error('실패', name, '-', String(e.message).slice(0, 600)); }
};

if (older) {
  const num = (v) => v.split('.').map(Number).reduce((a, x) => a * 1000 + x, 0);
  for (const [path, want] of Object.entries(manifest.endpoints)) await test(`${path}: 운영보다 낮은 버전이 아니다`, async () => {
    const now = (await rpcTo((p, i) => fetch(older + p, { ...i, signal: AbortSignal.timeout(20000) }), path, 'initialize')).serverInfo;
    assert.equal(now.name, want.serverInfo.name);
    assert.ok(num(want.serverInfo.version) >= num(now.version), `운영 ${now.version} > 저장소 ${want.serverInfo.version}. 운영에만 있는 코드가 있으니 먼저 저장소에 합칩니다.`);
  });
}

for (const [path, want] of Object.entries(manifest.endpoints)) {
  await test(`${path}: 서버 이름·버전·안내문`, async () => {
    const r = await rpc(path, 'initialize', { protocolVersion: '2025-11-25' });
    assert.deepEqual(r.serverInfo, want.serverInfo);
    assert.equal(sha(r.instructions), want.instructions_sha256, '안내문이 기준과 다릅니다');
  });
  await test(`${path}: 도구 ${want.tools.length}개와 설명·입력 형식·읽기 전용 표시`, async () => {
    const { tools } = await rpc(path, 'tools/list');
    assert.deepEqual(tools.map(t => t.name), want.tools);
    for (const t of tools) assert.deepEqual([t.annotations.readOnlyHint, t.annotations.destructiveHint, t.annotations.openWorldHint], [true, false, false], t.name);
    assert.equal(sha(JSON.stringify(canon(tools))), want.tools_sha256, '도구 설명이나 입력 형식이 기준과 다릅니다');
  });
}

for (const [path, want] of Object.entries(manifest.submitted_urls)) await test(`${path}: 제출본 내용·형식`, async () => {
  if (!live) {
    const b = read('worker/public' + path);
    assert.equal(b.length, want.bytes); assert.equal(sha(b), want.sha256); return;
  }
  const r = await request(path); const b = Buffer.from(await r.arrayBuffer());
  assert.equal(r.status, 200); assert.equal(r.headers.get('content-type'), want.content_type);
  assert.equal(b.length, want.bytes); assert.equal(sha(b), want.sha256);
  for (const [k, v] of Object.entries(want.headers)) k === 'x-robots-tag' ? assert.match(r.headers.get(k) || '', /^noindex/, k) : assert.equal(r.headers.get(k), v, k); // 미리보기 주소는 Cloudflare 가 noindex 로 바꾼다
});
if (!live) await test('원본 20개 입력(13+7)이 바뀌지 않았다', () => {
  const dir = 'tests/fixtures/curriculum-121/original/';
  for (const [f, h] of Object.entries(manifest.original_fixtures.sha256)) assert.equal(sha(read(dir + f)), h, f);
  const count = (f) => JSON.parse(read(dir + f)).cases.length;
  assert.deepEqual([count('remote.json'), count('constraints.json')], [13, 7]);
});
if (!live) await test('정적 파일 헤더 설정', () => assert.equal(sha(read('worker/public/_headers')), manifest.headers_file_sha256));
await test('도메인 소유 확인 경로', async () => {
  const p = manifest.domain_challenge.path;
  const r = await request(p); assert.equal(r.status, 200);
  assert.equal(r.headers.get('content-type'), 'text/plain; charset=utf-8'); assert.equal(r.headers.get('cache-control'), 'no-store');
  const body = await r.text(); assert.ok(body.length);
  if (!local) assert.equal(sha(body), manifest.domain_challenge.sha256, '확인 값이 제출 때와 다릅니다');
  assert.equal((await request(p, { method: 'POST' })).status, 405);
});
for (const path of manifest.other_routes) await test(`${path}: 경로 유지(허용하지 않은 주소는 403)`, async () => {
  const r = await request(path, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://not-allowed.example' }, body: '{}' });
  assert.equal(r.status, 403);
});

await test(`심사 버전 응답 대조 ${golden.cases.length}건`, async () => {
  const bad = [];
  for (let i = 0; i < golden.cases.length; i += 8) await Promise.all(golden.cases.slice(i, i + 8).map(async c => {
    const r = await call('/mcp', c.tool, c.args);
    try { assert.deepEqual(canon({ isError: r.isError, data: r.isError ? r.content[0].text : r.structuredContent }), canon(c.result)); } catch { bad.push(`${c.tool} ${JSON.stringify(c.args)}`); }
  }));
  assert.deepEqual(bad, []);
});

// 제출한 무음 시연 영상(vibestack-121.mp4)의 가상 요청 네 장면. 영상에 보이는 값을 확인한다(도구 인자는 화면에 나오지 않아 요청 문장에서 옮겼다).
const data = async (name, args) => { const r = await call('/mcp', name, args); assert.equal(r.isError, false, r.content[0].text); return r.structuredContent; };
const S = golden.video_scenes;
await test('시연 장면 1: 폐쇄망 엑셀 모듈 4개, 회의록 실습 3개', async () => {
  const m = await data(S[0].tool, S[0].args); assert.deepEqual(m.modules.map(x => x.id).sort(), ['A1', 'A3', 'O2', 'O6']);
  const p = await data(S[1].tool, S[1].args); assert.deepEqual(p.results.map(x => x.module), ['D7', 'D7', 'D12']);
});
await test('시연 장면 2: VK12 는 stdio 와 Streamable HTTP', async () => {
  const t = JSON.stringify(await data(S[2].tool, S[2].args)); assert.match(t, /stdio/i); assert.match(t, /Streamable HTTP/i);
});
await test('시연 장면 3: 2일 12시간 엑셀 전용 과정', async () => {
  const t = JSON.stringify(await data(S[3].tool, S[3].args));
  for (const id of ['O2', 'A1', 'A8', 'O6']) assert.ok(t.includes(`"id":"${id}"`), id);
  assert.equal((t.match(/"practice_minutes":120\b/g) || []).length, 4); assert.match(t, /"allocated_minutes":720\b/); assert.match(t, /"practice_minutes":480\b/);
  assert.ok(!t.includes('"board_url"'), '제약을 옮길 수 없으면 링크를 빼야 합니다');
});
await test('시연 장면 4: O2/A1, A4/P10 폐쇄망 검사와 보드 링크', async () => {
  const r = await data(S[4].tool, S[4].args); assert.equal(r.ok, true); assert.match(r.board_url, /^https:\/\/ag-firebase-board-2026\.web\.app\/curriculum\/#plan=/);
});
await test('모션 무음 장면 재현: 만들기 → 링크 → 다시 읽기', async () => {
  const shots = [{ scene: 'globe', time: 5, look: 'neon', cam: 'in' }, { scene: 'title', time: 4, title: '가상 교육 오프닝', trans: 'iris' }];
  const r = await call('/motion-mcp', 'make_motion', { name: '합성 무음 장면', shots }); assert.equal(r.isError, false);
  const b = await call('/motion-mcp', 'read_motion', { studio_url: r.structuredContent.studio_url }); assert.equal(b.isError, false, b.content[0].text);
  const got = b.structuredContent.shots; assert.equal(got.length, 2);
  shots.forEach((s, i) => Object.entries(s).forEach(([k, v]) => assert.equal(got[i][k], v, `${i}.${k}`)));
});

console.log(`\n${n}개 통과${failed.length ? `, ${failed.length}개 실패: ${failed.join(' / ')}` : ''} (${live || '저장소 코드'})`);
process.exitCode = failed.length ? 1 : 0;
