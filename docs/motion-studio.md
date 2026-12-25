# VibeStack 모션 스튜디오

기존 모션·영상 사전 `/motion/`에서 **AI 모션 스튜디오 열기**로 들어간다. 스튜디오 경로는 `/motion/studio/`이다. Firebase Hosting과 기존 Worker를 함께 쓰므로 별도 사이트와 DB는 필요 없다. 사이트 회원 가입 기능은 추가하지 않았다.

## 로컬에서 실행하기

Node.js 24로 검증했다. 저장소 루트에서 `node worker/dev-motion.mjs`를 실행하고 [로컬 스튜디오](http://localhost:49327/motion/studio/)를 연다. 종료하려면 콘솔에서 Ctrl+C를 누른다. 개발용 서버는 현재 PC의 루프백에만 바인딩하며 사전과 스튜디오 관련 경로만 제공한다. 파일을 직접 열면 인증과 중계는 작동하지 않는다.

## 주제에서 연출안까지

1. **AI 연출**을 누르고 주제나 대본을 입력한다. 예를 들어 “12초로 도시의 야경을 보여주고 마지막에 ‘연결’을 넣어 줘.”라고 쓴다.
2. 새 영상, 현재 장면, 전체 흐름 중 하나를 고른다. 현재 장면을 고르면 길이와 진입 전환을 유지한다. 연결된 원테이크는 전체 구간에 같은 설정을 쓴다.
3. OpenRouter 로그인 또는 OpenRouter, OpenAI, Anthropic의 개인 API 키로 요청한다. 모델 ID는 계정에 맞게 변경할 수 있다. 응답의 장면 목록을 확인하고 **타임라인에 적용**을 누른다. 실행 취소로 이전 설정을 복원할 수 있다.
4. 구독 채팅 이용자는 **구독 채팅 → 지시문 복사**를 선택하고 ChatGPT 또는 Claude 공식 사이트에 직접 로그인한다. 응답 JSON을 붙여 넣고 **연출안 확인**을 누른다. 이 경로에서는 Worker로 모델 요청을 보내지 않는다.

AI는 내장 소재와 시연 336개, 카메라, 효과, 타이밍을 조합한다. 모델이 만든 코드는 실행하지 않는다. 원본 영상·3D 모델 합성이나 새 자산 생성은 지원하지 않는다.

## 인증과 과금

- [OpenRouter OAuth PKCE](https://openrouter.ai/docs/guides/overview/auth/oauth)는 일회용 state와 S256을 사용한다. 이 탭의 sessionStorage에 복귀용 프로젝트, 요청문과 PKCE 임시값을 두며 정상 복귀 시 지운다. 유효시간은 10분이다. 발급 키는 페이지 메모리에만 둔다. 탭에서 연결을 끊어도 OpenRouter의 키는 남으므로 필요시 해당 계정에서 폐기한다.
- 직접 입력한 키는 창을 닫거나 공급자를 바꾸면 지운다. API 요청은 로컬에서 같은 서버의 /motion-plan, 배포 시 VibeStack Worker의 /motion-plan을 통한다. 중계기는 선택한 업체의 고정 주소로만 해당 키와 지시문을 전송한다. 본인 계정에 사용료가 발생할 수 있다. 요청 헤더와 본문을 로깅하지 않는다. 프로젝트와 내보내기에 키를 넣지 않는다. 민감 정보는 요청문이나 장면에 넣지 않는다.
- [OpenAI 인증 구분](https://developers.openai.com/codex/auth)과 [Anthropic의 제삼자 로그인 조건](https://platform.claude.com/docs/en/agent-sdk/overview)을 따른다. 구독 로그인 쿠키나 CLI 토큰을 수집하지 않는다.
- 기존 과정 설계와 브라우저 실습의 서버 키는 사용하지 않는다. 운영 Worker에서 IP당 1분 10회 제한을 설정했다. 허용 출처 검사는 기존 ai.js를 재사용한다. 로컬 서버는 정확한 동일 출처를 추가로 확인한다.

## AI 앱에서 링크로 열기 (MCP)

Worker의 `/motion-mcp`를 AI 앱의 커넥터로 추가하면 대화로 만든 연출안이 `/motion/studio/#p=…` 링크로 나온다. 링크를 열면 타임라인에 담기고 처음부터 재생한다. `#` 뒤의 내용은 서버로 전송되지 않는다. 스튜디오에서 고친 내용은 링크에 반영되지 않으므로 편집용 JSON으로 저장한다.

## 검증과 배포

- `node tests/motion-worker.test.mjs`와 기존 ai-worker, agent-worker, mcp-worker 테스트를 실행한다.
- 로컬 서버를 켜고 Python Playwright가 있는 환경에서 `python tests/motion-ui.py`를 실행한다. 모델 응답·인증 리디렉션·키 교환을 가짜 데이터로 검증하며 실제 API 요금을 쓰지 않는다. 스크린샷 디렉터리는 SHOTS 환경변수로 변경할 수 있다.
- 배포 전 개인 테스트 계정으로 실제 로그인, 모델 권한, 할당량과 오류 메시지를 확인한다. 운영 반영에는 worker/src, worker/wrangler.toml 및 Firebase Hosting 변경이 모두 필요하다. 프로젝트의 기존 배포 워크플로를 사용한다. PR의 Hosting 미리보기만으로 새 Worker 경로가 생기지 않는다.
