import { allowedOrigin } from './ai.js';

const endpoints = {
  openrouter: 'https://openrouter.ai/api/v1/chat/completions',
  openai: 'https://api.openai.com/v1/responses',
  anthropic: 'https://api.anthropic.com/v1/messages'
};

// Only the requesting user's key is forwarded. Never fall back to the course planner's secret.
export async function handleMotion(request, env) {
  const origin = request.headers.get('origin');
  const ok = allowedOrigin(origin, env);
  const headers = {
    'Cache-Control': 'no-store', 'Vary': 'Origin',
    ...(ok && {'Access-Control-Allow-Origin':origin,
      'Access-Control-Allow-Methods':'POST, OPTIONS',
      'Access-Control-Allow-Headers':'Content-Type, Authorization'})
  };
  const reply = (status, error, text) => Response.json({error,text},{status,headers});
  if (!ok) return reply(403,'origin');
  if (request.method==='OPTIONS') return new Response(null,{status:204,headers});
  if (request.method!=='POST') return reply(405,'method');
  if (!request.headers.get('content-type')?.startsWith('application/json')) return reply(415,'body');
  const auth = request.headers.get('authorization') || '';
  if (!/^Bearer [\x21-\x7e]{12,512}$/.test(auth)) return reply(401,'key');
  if (env.MOTION_LIMITER) {
    const check = await env.MOTION_LIMITER.limit({key:request.headers.get('CF-Connecting-IP')||'local'});
    if (!check.success) return reply(429,'limit');
  }
  let data;
  try {
    if (+request.headers.get('content-length')>96000) return reply(413,'size');
    const reader=request.body.getReader(), decoder=new TextDecoder();
    let bytes=0, raw='';
    for (;;) {
      const {done,value}=await reader.read();
      if (done) break;
      if ((bytes+=value.length)>96000) {await reader.cancel();return reply(413,'size')}
      raw+=decoder.decode(value,{stream:true});
    }
    data=JSON.parse(raw+decoder.decode());
  } catch {return reply(400,'body')}
  const {provider,model,prompt}=data||{};
  if (typeof provider!=='string'||!Object.hasOwn(endpoints,provider)||
      typeof model!=='string'||! /^[\w.:/-]{1,120}$/.test(model)||
      typeof prompt!=='string'||!prompt.trim()||prompt.length>32000) return reply(400,'body');
  const messages=[{role:'user',content:prompt}];
  const upstream={'Content-Type':'application/json'};
  let body={model,messages,max_tokens:4200};
  if (provider==='anthropic') {
    upstream['x-api-key']=auth.slice(7);
    upstream['anthropic-version']='2023-06-01';
  } else {
    upstream.Authorization=auth;
    if (provider==='openai') body={model,input:prompt,max_output_tokens:5200,store:false};
  }
  try {
    const r=await fetch(endpoints[provider],{method:'POST',headers:upstream,
      body:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(85000)});
    if (!r.ok) return reply([400,401,402,403,404,429].includes(r.status)?r.status:502,'upstream');
    const d=await r.json();
    const text=provider==='openai'?d.output?.flatMap(item=>item.content||[]).filter(p=>p.type==='output_text').map(p=>p.text).join(''):
      provider==='anthropic'?d.content?.filter(p=>p.type==='text').map(p=>p.text).join(''):d.choices?.[0]?.message?.content;
    if (typeof text!=='string'||!text.trim()||text.length>60000||text.includes(auth.slice(7))) return reply(502,'empty');
    return reply(200,undefined,text);
  } catch {return reply(502,'provider')}
}
