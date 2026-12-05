// Worker /agent(브라우저 에이전트 실습의 OpenRouter 중계) 검사: node tests/agent-worker.test.mjs
import assert from 'node:assert/strict';
import worker from '../worker/src/index.js';
import { AGENT_MODELS } from '../worker/src/agent.js';

const SITE = 'https://ag-firebase-board-2026.web.app';
const URL_AGENT = 'https://example.workers.dev/agent';
let sent = null;
let upstream = { status: 200, body: { model: AGENT_MODELS[0], choices: [{ finish_reason: 'tool_calls', message: { content: '', tool_calls: [{ id: 'c1', type: 'function', function: { name: 'list_files', arguments: '{}' } }] } }], usage: { prompt_tokens: 100, completion_tokens: 10 } } };
globalThis.fetch = async (url, init) => {
  sent = { url, init, body: JSON.parse(init.body) };
  return new Response(JSON.stringify(upstream.body), { status: upstream.status, headers: { 'Content-Type': 'application/json' } });
};
const env = { OPENROUTER_API_KEY: 'sk-test' };
const post = (body, origin = SITE, e = env) => worker.fetch(new Request(URL_AGENT, {
  method: 'POST', headers: { 'Content-Type': 'application/json', ...(origin ? { Origin: origin } : {}) }, body: typeof body === 'string' ? body : JSON.stringify(body)
}), e);
const tools = [{ type: 'function', function: { name: 'list_files', description: '파일 목록', parameters: { type: 'object', properties: {} } } }];
const msgs = [{ role: 'system', content: '도구를 쓰는 에이전트' }, { role: 'user', content: '파일 목록을 보여 줘' }];
let n = 0;
const test = async (name, fn) => { await fn(); n++; console.log('ok', name); };

await test('정상 호출: 도구 호출을 그대로 돌려준다', async () => {
  const res = await post({ messages: msgs, tools });
  assert.equal(res.status, 200);
  const d = await res.json();
  assert.equal(d.message.tool_calls[0].function.name, 'list_files');
  assert.equal(d.usage.prompt_tokens, 100);
  assert.equal(sent.body.model, AGENT_MODELS[0]);
  assert.equal(sent.body.tool_choice, 'auto');
  assert.ok(sent.body.max_tokens <= 2000);
});
await test('허용 목록 밖 모델은 기본 모델로 바뀐다', async () => {
  await post({ messages: msgs, tools, model: 'openai/gpt-5.5-pro' });
  assert.equal(sent.body.model, AGENT_MODELS[0]);
  await post({ messages: msgs, tools, model: AGENT_MODELS[1] });
  assert.equal(sent.body.model, AGENT_MODELS[1]);
});
await test('도구 결과가 이어진 대화도 받는다', async () => {
  const more = [...msgs, { role: 'assistant', content: '', tool_calls: [{ id: 'c1', type: 'function', function: { name: 'list_files', arguments: '{}' } }] }, { role: 'tool', tool_call_id: 'c1', content: 'notes.txt' }];
  assert.equal((await post({ messages: more, tools })).status, 200);
});
await test('주소 검사', async () => {
  assert.equal((await post({ messages: msgs }, 'https://ag-firebase-board-2026--pr9-x.web.app')).status, 200);
  assert.equal((await post({ messages: msgs }, 'https://evil.example.com')).status, 403);
  assert.equal((await post({ messages: msgs }, '')).status, 403);
});
await test('요청 검사', async () => {
  assert.equal((await post({ messages: [] })).status, 400);
  assert.equal((await post({ messages: [{ role: 'hacker', content: 'x' }] })).status, 400);
  assert.equal((await post({ messages: [{ role: 'tool', content: 'x' }] })).status, 400);
  assert.equal((await post({ messages: [{ role: 'user', content: 'x'.repeat(120001) }] })).status, 400);
  assert.equal((await post({ messages: msgs, tools: Array(13).fill(tools[0]) })).status, 400);
  assert.equal((await post('{')).status, 400);
});
await test('키 없음 503, 호출 수 제한 429, 상위 오류 전달', async () => {
  assert.equal((await post({ messages: msgs }, SITE, {})).status, 503);
  assert.equal((await post({ messages: msgs }, SITE, { ...env, AGENT_LIMITER: { limit: async () => ({ success: false }) } })).status, 429);
  upstream = { status: 402, body: { error: { message: 'no credit' } } };
  const r = await post({ messages: msgs });
  assert.equal(r.status, 502);
  assert.equal((await r.json()).error, 'no_credit');
});
await test('모델 목록 GET', async () => {
  const r = await worker.fetch(new Request(URL_AGENT, { method: 'GET', headers: { Origin: SITE } }), env);
  assert.deepEqual((await r.json()).models, AGENT_MODELS);
});
console.log(`agent worker: ${n}개 통과`);
