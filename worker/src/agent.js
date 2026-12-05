/**
 * /agent — 브라우저 에이전트 실습(/agent-lab/)이 부르는 OpenRouter 중계(도구 호출 지원).
 * 하네스(반복·도구 실행·권한)는 브라우저 안에서 돌고, 여기서는 모델 한 번 호출만 대신한다.
 * 키는 Worker 비밀값 OPENROUTER_API_KEY 에만 둔다. 허용한 사이트 주소·허용한 모델만 받고,
 * 메시지 수·글자 수·출력 토큰에 상한을 둔다.
 */
import { allowedOrigin } from './ai.js';

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
// 실습에서 고를 수 있는 모델(싼 모델, 도구 호출 지원). 첫 번째가 기본값.
export const AGENT_MODELS = ['deepseek/deepseek-v4.1-flash', 'qwen/qwen3.7-flash', 'openai/gpt-5-nano'];
const MAX_MESSAGES = 60;
const MAX_CHARS = 120000;
const MAX_TOOLS = 12;
const MAX_TOKENS = 2000;
const ROLES = new Set(['system', 'user', 'assistant', 'tool']);

function cors(origin) {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '600',
    Vary: 'Origin'
  };
}
function reply(body, status, origin) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...(origin ? cors(origin) : {}) } });
}

export function validAgentBody(b) {
  if (!b || !Array.isArray(b.messages) || !b.messages.length || b.messages.length > MAX_MESSAGES) return false;
  let total = 0;
  for (const m of b.messages) {
    if (!m || !ROLES.has(m.role)) return false;
    if (m.content != null && typeof m.content !== 'string') return false;
    total += (m.content || '').length;
    if (m.role === 'tool' && typeof m.tool_call_id !== 'string') return false;
    if (m.tool_calls) {
      if (m.role !== 'assistant' || !Array.isArray(m.tool_calls) || m.tool_calls.length > 8) return false;
      for (const c of m.tool_calls) {
        if (!c || c.type !== 'function' || typeof c.id !== 'string' || typeof c.function?.name !== 'string' || typeof c.function?.arguments !== 'string') return false;
        total += c.function.arguments.length;
      }
    }
  }
  if (total > MAX_CHARS) return false;
  if (b.tools != null) {
    if (!Array.isArray(b.tools) || b.tools.length > MAX_TOOLS) return false;
    for (const t of b.tools) if (t?.type !== 'function' || typeof t.function?.name !== 'string') return false;
    if (JSON.stringify(b.tools).length > 20000) return false;
  }
  return true;
}

export async function handleAgent(request, env) {
  const origin = request.headers.get('Origin') || '';
  const okOrigin = allowedOrigin(origin, env);
  if (request.method === 'OPTIONS') return new Response(null, { status: okOrigin ? 204 : 403, headers: okOrigin ? cors(origin) : {} });
  if (request.method === 'GET' && okOrigin) return reply({ models: AGENT_MODELS }, 200, origin);
  if (request.method !== 'POST') return new Response('Method Not Allowed', { status: 405, headers: { Allow: 'POST, OPTIONS' } });
  if (!okOrigin) return reply({ error: 'forbidden_origin' }, 403);

  if (env.AGENT_LIMITER) {
    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    const { success } = await env.AGENT_LIMITER.limit({ key: ip });
    if (!success) return reply({ error: 'rate_limited' }, 429, origin);
  }
  if (!env.OPENROUTER_API_KEY) return reply({ error: 'not_configured' }, 503, origin);

  const raw = await request.text();
  if (raw.length > MAX_CHARS * 2) return reply({ error: 'too_large' }, 413, origin);
  let body;
  try { body = JSON.parse(raw); } catch { return reply({ error: 'bad_json' }, 400, origin); }
  if (!validAgentBody(body)) return reply({ error: 'bad_request' }, 400, origin);
  const model = AGENT_MODELS.includes(body.model) ? body.model : AGENT_MODELS[0];

  const payload = { model, messages: body.messages, temperature: 0.2, max_tokens: MAX_TOKENS };
  if (body.tools?.length) { payload.tools = body.tools; payload.tool_choice = 'auto'; }
  let res;
  try {
    res = await fetch(OPENROUTER_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://ag-firebase-board-2026.web.app',
        'X-Title': 'VibeStack browser agent lab'
      },
      body: JSON.stringify(payload)
    });
  } catch {
    return reply({ error: 'upstream_unreachable' }, 502, origin);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const code = res.status === 402 ? 'no_credit' : res.status === 429 ? 'rate_limited' : 'upstream_error';
    return reply({ error: code, status: res.status, message: data?.error?.message || '' }, res.status === 429 ? 429 : 502, origin);
  }
  const message = data?.choices?.[0]?.message;
  if (!message) return reply({ error: 'empty_response' }, 502, origin);
  return reply({
    message: { role: 'assistant', content: message.content || '', tool_calls: message.tool_calls || undefined },
    finish_reason: data.choices[0].finish_reason || '',
    model: data.model || model,
    usage: data.usage || null
  }, 200, origin);
}
