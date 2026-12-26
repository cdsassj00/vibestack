/**
 * MCP 서버 (Streamable HTTP, 상태 없음) — POST /mcp 로 JSON-RPC 메시지를 받고 JSON으로 답한다.
 * 서버 알림(SSE)은 쓰지 않으므로 GET 은 405 를 돌려준다.
 */
import { TOOLS, UserError } from './tools.js';

const SERVER = { name: 'vibestack', title: 'VibeStack 교육과정 데이터', version: '1.2.1' };
const VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
const MAX_BODY = 64 * 1024;
const INSTRUCTIONS = [
  "VibeStack은 AI 강사가 만든 생성형 AI 교육과정 설계 데이터입니다. 공공기관·기업 직원 대상 AI 업무활용 교육과 바이브코딩(AI로 업무 도구·웹앱 만들기) 교육의 교육 내용, 실습 과제, 적용 사례, 예시 과정이 들어 있습니다.",
  "교육 조건은 업무 주제, 일수, 시간, 경험, 교육장 망 조건 등 필요한 정보만 요약합니다. 개인 정보, 기관 내부 자료, 전체 대화는 입력하지 않습니다.",
  "외부 전송이 금지된 기획 요청에는 이 원격 서비스를 사용하지 않습니다. 폐쇄망 교육은 인터넷이 허용된 기획 환경에서 가상의 조건으로만 설계합니다.",
  "design_course는 교육과정 초안, find_practices는 과제, search_modules와 get_module은 주제별 모듈과 상세, check_course는 배치 검사에 사용합니다.",
  "get_design_guide는 교육 체계, lookup_term은 코딩 용어, recommend_stack은 기술 조합을 설명합니다.",
  "기간과 망 조건은 understood에서 확인할 수 있습니다. 보드 링크는 배치만 담으며 교육장의 설치와 사용 허가를 보장하지 않습니다."
].join("\n");

// 입력값을 도구의 inputSchema 로 검사한다(모르는 항목·범위 밖 값은 거절).
function validateInput(value, spec, field = "arguments") {
  const invalid = () => {
    throw new UserError(field + " 값이 입력 형식이나 허용 범위에 맞지 않습니다. 도구의 입력 조건을 확인하세요.");
  };
  if (spec.type === "object") {
    if (!value || typeof value !== "object" || Array.isArray(value)) invalid();
    for (const key of spec.required || []) if (!Object.hasOwn(value, key)) invalid();
    for (const key of Object.keys(value)) {
      if (!Object.hasOwn(spec.properties, key)) invalid();
      validateInput(value[key], spec.properties[key], field + "." + key);
    }
  } else if (spec.type === "array") {
    if (!Array.isArray(value) || value.length > spec.maxItems) invalid();
    value.forEach((x, i) => validateInput(x, spec.items, field + "[" + i + "]"));
  } else if (spec.type === "integer" || spec.type === "number") {
    if (!Number.isFinite(value) || spec.type === "integer" && !Number.isInteger(value) || value < spec.minimum || value > spec.maximum) invalid();
  } else if (typeof value !== spec.type || spec.enum && !spec.enum.includes(value) || spec.minLength && value.trim().length < spec.minLength) invalid();
}

// 서버 정의 하나로 묶는다. 같은 처리 코드를 /mcp 와 /motion-mcp 가 함께 쓴다.
// strict 면 도구를 부르기 전에 validateInput 으로 검사한다. 모션 도구는 자기 안에서 검사하고 고칠 점을 알려 준다.
export const defineServer = (info, instructions, tools, { strict = false } = {}) => ({
  info, instructions, strict,
  list: tools.map(t => ({
    name: t.name, title: t.title, description: t.description, inputSchema: t.inputSchema,
    annotations: { title: t.title, readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false }
  })),
  byName: Object.fromEntries(tools.map(t => [t.name, t]))
});
const COURSE = defineServer(SERVER, INSTRUCTIONS, TOOLS, { strict: true });

const ok = (id, result) => ({ jsonrpc: '2.0', id, result });
const fail = (id, code, message) => ({ jsonrpc: '2.0', id: id ?? null, error: { code, message } });

function handle(msg, ctx, server) {
  if (!msg || msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') return fail(msg?.id, -32600, 'Invalid Request');
  const isNotification = msg.id === undefined || msg.id === null;
  if (isNotification) return null;
  const p = msg.params || {};
  switch (msg.method) {
    case 'initialize': {
      const v = VERSIONS.includes(p.protocolVersion) ? p.protocolVersion : VERSIONS[0];
      return ok(msg.id, { protocolVersion: v, capabilities: { tools: { listChanged: false } }, serverInfo: server.info, instructions: server.instructions });
    }
    case 'ping':
      return ok(msg.id, {});
    case 'tools/list':
      return ok(msg.id, { tools: server.list });
    case 'tools/call': {
      const tool = Object.hasOwn(server.byName, p.name) && server.byName[p.name];
      if (!tool) return fail(msg.id, -32602, `Unknown tool: ${p.name}`);
      try {
        const args = p.arguments ?? {};
        if (server.strict) validateInput(args, tool.inputSchema);
        const data = tool.run(args, ctx);
        return ok(msg.id, { content: [{ type: 'text', text: JSON.stringify(data) }], structuredContent: Array.isArray(data) ? { items: data } : data, isError: false });
      } catch (e) {
        const text = e instanceof UserError ? e.message : '도구 실행 중 오류가 났습니다.';
        if (!(e instanceof UserError)) console.error('MCP tool failed', tool.name); // 입력값은 기록하지 않는다(개인정보처리방침)
        return ok(msg.id, { content: [{ type: 'text', text }], isError: true });
      }
    }
    default:
      return fail(msg.id, -32601, `Method not found: ${msg.method}`);
  }
}

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, Mcp-Session-Id, Mcp-Protocol-Version, Last-Event-ID',
  'Access-Control-Expose-Headers': 'Mcp-Session-Id'
};
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...CORS } });

// MCP_TOKEN 비밀값이 있으면 그 키를 가진 요청만 받는다 (Authorization: Bearer 또는 ?key=)
function authorized(request, env) {
  if (!env.MCP_TOKEN) return true;
  const url = new URL(request.url);
  const bearer = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  return bearer === env.MCP_TOKEN || url.searchParams.get('key') === env.MCP_TOKEN;
}

export async function handleMcp(request, env, server = COURSE) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (request.method !== 'POST') return new Response('Method Not Allowed', { status: 405, headers: { Allow: 'POST, OPTIONS', ...CORS } });
  if (!authorized(request, env)) return json(fail(null, -32001, 'Unauthorized'), 401);
  const text = await request.text();
  if (text.length > MAX_BODY) return json(fail(null, -32600, 'Request too large'), 413);
  let body;
  try { body = JSON.parse(text); } catch { return json(fail(null, -32700, 'Parse error'), 400); }
  const ctx = { site: (env.SITE_URL || 'https://ag-firebase-board-2026.web.app').replace(/\/$/, '') };
  if (Array.isArray(body)) {
    const out = body.map(m => handle(m, ctx, server)).filter(Boolean);
    return out.length ? json(out) : new Response(null, { status: 202, headers: CORS });
  }
  const out = handle(body, ctx, server);
  return out ? json(out) : new Response(null, { status: 202, headers: CORS });
}
