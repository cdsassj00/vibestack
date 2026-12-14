import assert from 'node:assert/strict';
import worker from '../worker/src/index.js';
const site='https://ag-firebase-board-2026.web.app';
const url='https://worker.example/motion-plan';
const key='dummy-test-credential';
const request=(provider,extra={},origin=site,auth=true)=>new Request(url,{
  method:'POST',headers:{origin,'Content-Type':'application/json',...(auth?{Authorization:'Bearer '+key}:{})},
  body:JSON.stringify({provider,model:'model-test',prompt:'샘플',...extra})});
const send=(req,env={})=>worker.fetch(req,env);
const original=globalThis.fetch;
try{
 let count=0;
 const sample=JSON.stringify({shots:[{scene:'city'}]});
 globalThis.fetch=async(dst,init)=>{
  count++;
  assert.equal(init.redirect,'error');
  const body=JSON.parse(init.body);
  assert.equal(body.model,'model-test');
  assert.ok(!init.body.includes(key));
  if(dst==='https://api.anthropic.com/v1/messages'){
   assert.equal(init.headers['x-api-key'],key);
   assert.equal(init.headers.Authorization,undefined);
   assert.equal(body.messages[0].content,'샘플');
   return Response.json({content:[{type:'text',text:sample}]});
  }
  assert.equal(init.headers.Authorization,'Bearer '+key);
  if(dst==='https://api.openai.com/v1/responses'){
   assert.equal(body.store,false);assert.equal(body.input,'샘플');
   return Response.json({output:[{type:'message',content:[{type:'output_text',text:sample}]}]});
  }
  assert.equal(dst,'https://openrouter.ai/api/v1/chat/completions');
  return Response.json({choices:[{message:{content:sample}}]});
 };
 for(const name of ['openrouter','openai','anthropic']){
  const res=await send(request(name));
  assert.equal(res.headers.get('cache-control'),'no-store');
  assert.equal((await res.json()).text,sample);
 }
 assert.equal((await send(new Request(url,{method:'OPTIONS',headers:{origin:site}}))).status,204);
 assert.equal((await send(request('unknown'))).status,400);
 assert.equal((await send(request('openai',{},site,false),{OPENROUTER_API_KEY:'not-used'})).status,401);
 assert.equal((await send(request('openai',{},'https://other.invalid'))).status,403);
 assert.equal((await send(request('openai',{prompt:'x'.repeat(98000)}))).status,413);
 assert.equal((await send(request('openai'),{MOTION_LIMITER:{limit:async()=>({success:false})}})).status,429);
 assert.equal(count,3);
 globalThis.fetch=async()=>new Response(key,{status:401});
 assert.deepEqual(await (await send(request('openrouter'))).json(),{error:'upstream'});
 console.log('motion worker OK');
}finally{globalThis.fetch=original}
