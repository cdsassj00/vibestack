// 저장된 20개 입력을 수정한 Worker에만 전달한다. 운영 서버 호출 금지.
import {readFileSync, writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import worker from '../../../../worker/src/index.js';
globalThis.fetch = () => { throw Error('외부 연결 금지'); };
const read = file => JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8').replace(/^\uFEFF/, ''));
let id = 0;
async function invoke(method, params, notify=false) {
  const request = new Request('http://localhost/mcp', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({jsonrpc:'2.0', id:notify ? undefined : ++id, method, params})});
  const res = await worker.fetch(request, {});
  if (notify) return res.status;
  assert.equal(res.status, 200);
  const msg=await res.json();
  assert.ok(msg.result, JSON.stringify(msg.error));
  return msg.result;
}
const init=await invoke('initialize',{protocolVersion:'2025-03-26', capabilities:{},clientInfo:{name:'offline-test',version:'1'}});
assert.equal(await invoke('notifications/initialized',{},true),202);
const {tools}=await invoke('tools/list',{});
const base=read('remote.json');
assert.deepEqual(tools.map(t=>[t.name,t.annotations]),base.tools.map(t=>[t.name,t.annotations]));
const results={};
for(const c of [...base.cases,...read('constraints.json').cases]){
  const r=await invoke('tools/call',{name:c.tool,arguments:c.args});
  assert.equal(r.isError,c.case==='N1',c.case+' '+r.content[0].text.slice(0,100));
  results[c.case]=r.isError ? r.content[0].text : r.structuredContent;
}
const cases=results;
const m=k=>cases[k].sessions.flatMap(s=>[...s.morning,...s.afternoon]);
const basics=k=>cases[k].sessions.length===2 && cases[k].understood.duration.includes('12시간') && cases[k].understood.internet.includes('사용 불가') && cases[k].understood.experience==='AI 처음';
const checks=[
  basics('EN'),basics('KO'),basics('EN2')&&basics('KO2'),
  !m('P1').some(t=>t.id==='C13'),
  !/ChatGPT|Claude|Google Colab|OpenRouter|Gemini API/.test(JSON.stringify(cases.P1.sessions)),
  m('P1').reduce((total,t)=>total+t.minutes,0)===720,
  !m('FORCE').some(t=>t.id==='R2'),!cases.BAD.ok&&cases.BAD.problems.length===5,
  cases.S1.ok&&cases.S1.board_url.endsWith('#plan=O2;A1/A4;P10'),
  ...['EN2','KO2'].map(k=>m(k).length>0&&m(k).every(t=>t.tools.every(v=>v==='Excel')&&!/반입|설치/.test(t.practice.join(' ')))),
  ...['FORCE','BAD','N2'].map(k=>!cases[k].board_url)
];
const before=read('validation.json').acceptance;
assert.equal(checks.length,Object.keys(before).length);
const comparison=Object.entries(before).map(([name,old],i)=>({name,before:old,after:checks[i]?'Passed':'Failed'}));
assert.deepEqual(comparison.filter(c=>c.after==='Failed'),[]);
for(const k of ['P2','P4','P5','N1','N3','DETAIL']) assert.deepEqual(cases[k],[...base.cases,...read('constraints.json').cases].find(c=>c.case===k).data);
assert.equal(cases.P3.shown,4);
assert.equal(cases.N2.ok,false);
assert.equal(cases.FORCE.check.ok,false);
assert.equal(cases.P1.check.ok,true);
assert.deepEqual(cases.KO.sessions,cases.EN.sessions);
assert.ok(cases.S2.items.length && cases.S3.cells.length && cases.S4.items.length===4 && cases.S5.stage);
const report={tested_at:new Date().toISOString(),mode:'local worker.fetch only',server:init.serverInfo,tool_count:tools.length,input_count:Object.keys(cases).length,comparison,results};
// 결과 파일은 경로를 인자로 줄 때만 쓴다(CI 에서는 쓰지 않음)
if(process.argv[2]) writeFileSync(process.argv[2],JSON.stringify(report,null,2)+'\n');
console.log(report.server,report.tool_count,report.input_count,checks.length,'passed');

