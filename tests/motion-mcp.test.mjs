// 모션그래픽 MCP 검사: node tests/motion-mcp.test.mjs
import assert from 'node:assert/strict';
import worker from '../worker/src/index.js';
import { blank, demos } from '../motion/studio/catalog.js';
import { DEFAULTS, decodeProject } from '../motion/studio/share-codec.js';
const send = async (method, params, path = '/motion-mcp') => (await (await worker.fetch(new Request('https://w.example' + path, {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) }), {})).json()).result;
const call = (name, args) => send('tools/call', { name, arguments: args });
const bad = async (args, re) => { const r = await call('make_motion', args); assert.equal(r.isError, true); assert.match(r.content[0].text, re); };

// 두 MCP 서버가 섞이지 않는다
assert.equal((await send('initialize', {})).serverInfo.name, 'vibestack-motion');
assert.equal((await send('initialize', {}, '/mcp')).serverInfo.name, 'vibestack');
assert.deepEqual((await send('tools/list')).tools.map(t => t.name), ['make_motion', 'search_effects', 'read_motion']);
assert.ok(!(await send('tools/list', {}, '/mcp')).tools.some(t => t.name === 'make_motion'));

// 링크 기본값은 스튜디오 기본값과 같다 (scene·time은 링크에 항상 담김)
const { scene, time, ...rest } = blank;
assert.deepEqual(DEFAULTS, rest);

const plan = { name: '연결 <b>', ratio: '9:16', shots: [
  { scene: 'city', time: 6, look: 'neon', trans: 'wipe', fx: 'hud' }, { scene: 'city', time: 4, trans: 'one' },
  { scene: demos[0].id, time: 5 }, { scene: 'title', time: 4, title: '모두를 잇다', accent: '#91a8ff', trans: 'iris' }] };
const made = (await call('make_motion', plan)).structuredContent;
assert.equal(made.seconds, 19);
const p = decodeProject(made.studio_url.split('#p=')[1]);
assert.equal(p.name, '연결 <b>'); assert.equal(p.shots[0].trans, 'cut'); assert.equal(p.shots[1].look, 'neon');
assert.equal(p.shots[2].cam, 'lock'); assert.equal(p.shots[3].title, '모두를 잇다');
for (const s of p.shots) assert.deepEqual(Object.keys(s).sort(), Object.keys(blank).sort());

// 읽은 연출안을 다시 넣으면 같은 링크가 나온다
const read = (await call('read_motion', { studio_url: made.studio_url })).structuredContent;
assert.equal((await call('make_motion', read)).structuredContent.studio_url, made.studio_url);
assert.equal((await call('read_motion', { studio_url: made.studio_url.slice(0, -3) })).isError, true);
assert.equal((await call('read_motion', { studio_url: 'https://example.com' })).isError, true);

await bad({ name: 'x', shots: [{ scene: '고양이', time: 5 }] }, /없는 소재/);
await bad({ name: 'x', shots: [{ scene: 'toString', time: 5 }] }, /없는 소재/);
await bad({ name: 'x', shots: [{ scene: 'city', time: 5.5 }] }, /정수/);
await bad({ name: 'x', shots: [{ scene: 'city', time: 5, look: 'none' }] }, /look/);
await bad({ name: 'x', shots: [{ scene: 'city', time: 5 }, { scene: 'globe', time: 5, trans: 'one' }] }, /원테이크/);
await bad({ name: 'x', shots: Array(17).fill({ scene: 'city', time: 2 }) }, /1~16/);
await bad({ name: '', shots: [] }, /name/);
await bad({}, /name/);

const find = async q => (await call('search_effects', q)).structuredContent.items;
assert.ok((await find({ query: '글자가 흩어지는 효과' })).length);
assert.ok((await find({ category: 'CAM', limit: 40 })).every(x => x.scene.startsWith('CAM')));
assert.equal((await call('search_effects', {})).isError, true);
console.log('motion mcp OK', made.studio_url.length + '자');
for (const q of ['막대그래프', '글자가 흩어짐', '카운트업 숫자', 'particle', '지도']) console.log(q, (await find({ query: q, limit: 4 })).map(x => x.scene + ' ' + x.name).join(' | '));
