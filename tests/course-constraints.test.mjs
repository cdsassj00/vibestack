import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker/src/index.js';

async function call(name, args) {
  const res = await worker.fetch(new Request('http://localhost/mcp', {
    method: 'POST', body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } })
  }), {});
  const { result } = await res.json();
  assert.equal(result.isError, false, result.content[0].text);
  return result.structuredContent;
}
const design = args => call('design_course', args);
const lessons = d => d.sessions.flatMap(s => s.items || [...s.morning, ...s.afternoon]);
const ko = '초보자 엑셀 집계 2일 12시간 폐쇄망 교육. 신규 설치 금지, 파일 반입·반출 금지. 기존 엑셀만 허용.';
const en = '2-day, 12-hour Excel aggregation workshop for beginners. Offline only. No installs, no file transfers. Only preinstalled Excel is allowed.';
const strict = { internet: 'no', days: 2, hours: 12, experience: 'none', goal: 'use' };
test('도구 설명은 다른 도구의 사용을 지시하지 않는다', async () => {
  const res = await worker.fetch(new Request('http://localhost/mcp', {
    method: 'POST', body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' })
  }), {});
  const { result: { tools } } = await res.json();
  assert.equal(tools.length, 10);
  for (const tool of tools) for (const other of tools) {
    if (other !== tool) assert.ok(!tool.description.includes(other.name), tool.name);
  }
});
test('엑셀 단독 환경에 별도 AI를 전제하지 않고 오류 표에 미등록 모듈과 상세 제목을 유지한다', async () => {
  const d = await design({ request: en });
  assert.doesNotMatch(d.understood.internet, /기관 AI 중심/);
  assert.deepEqual(d.understood.constraints.allowed_tools, ['excel']);
  const r = await call('check_course', { board: 'work', network: 'closed',
    days: [{ am: ['R2', 'NO_SUCH_MODULE_999'], pm: ['bad|<br>'] }] });
  assert.ok(r.table_markdown.includes('R2 ' + r.days[0].am[0].title));
  assert.match(r.table_markdown, /NO_SUCH_MODULE_999 \(미등록\)/);
  assert.doesNotMatch(r.table_markdown, /BAD\|/);
  assert.equal(r.board_url, undefined);
});
test('한영 문장과 명시 인자의 일수, 망, 도구, 수업 분량이 같다', async () => {
  const ref = await design({ request: ko });
  for (const request of [ko, en]) for (const opts of [{}, strict]) {
    const d = await design({ request, ...opts });
    assert.equal(d.check.ok, true);
    assert.equal(d.sessions.length, 2);
    assert.deepEqual(d.sessions, ref.sessions);
    assert.deepEqual(d.understood.constraints, { allow_install: false, allow_import: false, allow_export: false, allowed_tools: ['excel'] });
    assert.equal(d.understood.experience, 'AI 처음');
    assert.match(d.understood.internet, /사용 불가/);
    assert.equal(d.timing.allocated_minutes, 720);
    assert.equal(d.timing.practice_minutes, 480);
    assert.equal(d.board_url, undefined);
    for (const t of lessons(d)) {
      assert.deepEqual(t.tools, ['Excel']);
      assert.equal(t.minutes, t.instruction_minutes + t.review_minutes + t.practice_minutes);
      assert.doesNotMatch(JSON.stringify(t), /설치|반입|반출|클라우드|Python|VBA|ChatGPT|Claude|Colab/);
    }
    assert.match(JSON.stringify(d.sessions), /SUMIFS/);
  }
});
test('폐쇄망 엑셀 자동화에 이미지·외부 도구·주제 무관 모듈을 섞지 않는다', async () => {
  const d = await design({ ...strict, goal: 'build_tools', experience: 'chat', request: '엑셀 집계 및 업무자동화' });
  assert.equal(d.check.ok, true);
  assert.doesNotMatch(JSON.stringify(d), /C13|이미지|ChatGPT|Claude|Gemini|OpenRouter|Apps Script|Colab/);
  assert.ok(lessons(d).some(m => m.id === 'P10' && m.prerequisites.some(x => x.includes('매크로'))));
  assert.equal(lessons(d).reduce((n, m) => n + m.minutes, 0), 720);
});
test('필수 지정도 망·도구·중복·제외·유효성 검사를 거친다', async () => {
  for (const include of [['R2'], ['D2'], ['O14'], ['A4'], ['D999'], ['A8'], ['A1','a1']]) {
    const d = await design({ request: en, include, exclude: ['A8'] });
    assert.equal(d.check.ok, false);
    assert.ok(d.check.problems.some(p => p.includes(include[0])));
    assert.ok(!d.board_url && !d.board_url_note);
    assert.ok(!lessons(d).some(m => ['R2','D2','O14','A4','D999','A8'].includes(m.id)));
  }
});
test('오류 위치와 ID는 보존하고 링크는 정상 배치에만 제공한다', async () => {
  const args = { board: 'work', network: 'closed', expected_days: 2 };
  const bad = await call('check_course', { ...args, days: [{ am: ['R2','D11','D11','UNKNOWN'], pm: [] }] });
  assert.equal(bad.problems.length, 5);
  assert.equal(bad.days[0].am.at(-1).id, 'UNKNOWN');
  assert.equal(bad.board_url, undefined);
  const days = [{ am: ['O2'], pm: ['A1'] }, { am: ['A4'], pm: ['P10'] }];
  const good = await call('check_course', { ...args, days, name: '숨길 과정명' });
  assert.match(good.board_url, /#plan=O2;A1\/A4;P10$/);
  const denied = await call('check_course', { ...args, days, allowed_tools: ['Excel'] });
  assert.ok(!denied.ok && !denied.board_url);
});
test('도구 조건을 검색, 상세, 실습과 예시에도 적용한다', async () => {
  const filters = { network: 'closed', allowed_tools: ['Excel'] };
  const results = await call('search_modules', { ...filters, query: '엑셀' });
  assert.ok(results.total > 0);
  assert.ok(results.modules.every(m => m.tools.every(t => t === 'Excel')));
  const detail = await call('get_module', { ...filters, ids: ['A1', 'R2', 'A4'] });
  assert.deepEqual(detail.modules.map(m => m.id), ['A1']);
  assert.doesNotMatch(JSON.stringify(detail), /ChatGPT|Claude|Gemini/);
  const examples = await call('find_practices', { ...filters, query: '집계' });
  assert.ok(examples.total > 0);
  assert.equal((await call('list_presets', { board: 'work', ...filters })).items.length, 0);
});
test('명시된 기간과 추정 기간을 구분하고 모순 조건에서 링크를 만들지 않는다', async () => {
  assert.equal((await design({ hours: 12 })).sessions.length, 2);
  assert.equal((await design({ request: '2 days, offline only', hours: 10 })).sessions.length, 2);
  for (const args of [{ days: 2, hours: 3 }, { request: en, allow_import: true }, { request: ko, internet: 'yes' }]) {
    const d = await design(args);
    assert.ok(!d.check.ok && !d.board_url);
  }
  for (const key of ['allow_import', 'allow_export', 'allow_install']) {
    const d = await design({ request: '엑셀 교육', [key]: false });
    assert.equal(d.understood.constraints[key], false);
    assert.doesNotMatch(JSON.stringify(d.sessions), /반입|업로드|설치 파일/);
  }
});
