/**
 * VibeStack Worker — 경로별로 기능을 나눈다.
 *   /mcp  교육과정 데이터 MCP 서버 (읽기 전용, 누구나 또는 MCP_TOKEN 키)
 *   /motion-mcp  모션그래픽 연출안을 검사해 스튜디오 링크로 돌려주는 MCP 서버 (모델 호출 없음)
 *   /ai   보드의 AI 과정 구성이 부르는 OpenRouter 중계 (허용한 사이트 주소만, 키는 Worker 비밀값)
 *   /agent 브라우저 에이전트 실습이 부르는 OpenRouter 중계 (도구 호출, 허용 주소·허용 모델만)
 */
import { handleMcp } from './mcp.js';
import { handleAi } from './ai.js';
import { handleAgent } from './agent.js';
import { handleMotion } from './motion.js';
import { MOTION_SERVER } from './motion-mcp.js';

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    // OpenAI 앱 심사용 도메인 소유 확인. 값은 Worker 비밀값 OPENAI_APPS_CHALLENGE 에만 둔다.
    if (pathname === '/.well-known/openai-apps-challenge' && env.OPENAI_APPS_CHALLENGE) {
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
      }
      return new Response(request.method === 'HEAD' ? null : env.OPENAI_APPS_CHALLENGE, {
        headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }
      });
    }
    if (pathname === '/motion-plan') return handleMotion(request, env);
    if (pathname === '/mcp' || pathname === '/mcp/') return handleMcp(request, env);
    if (pathname === '/motion-mcp' || pathname === '/motion-mcp/') return handleMcp(request, env, MOTION_SERVER);
    if (pathname === '/ai' || pathname === '/ai/') return handleAi(request, env);
    if (pathname === '/agent' || pathname === '/agent/') return handleAgent(request, env);
    if (pathname === '/' || pathname === '') {
      return new Response('VibeStack Worker. MCP 서버 주소는 /mcp (교육과정), /motion-mcp (모션그래픽) 입니다.\n', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    }
    return new Response('Not Found', { status: 404 });
  }
};
