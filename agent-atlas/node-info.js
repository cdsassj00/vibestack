/*
 * 에이전트 1편 구조도: 상자를 누르면 여는 '부품 자세히 보기' 모달의 내용.
 * 상자마다 실제로 어떤 형태(문서·코드·설정·DB·프로그램)이고, 대략 몇 줄 규모이며,
 * 안이 어떻게 나뉘어 있는지와 생김새 예시를 담는다.
 * 규모와 예시는 학습용 대표값이다. 제품·버전마다 파일 이름과 줄 수는 다르다.
 *
 * 필드: form 형태 · file 파일 모양(예) · size 규모 · who 누가 만들고 고치나 ·
 *       parts 안의 구성(배열) · lang 예시 종류 · sample 생김새 예시 · web Open WebUI에서 다른 점(선택)
 */
window.NODE_INFO = {
  ui: {
    form: '코드 (화면 프로그램)', file: 'App.svelte, chat.tsx 같은 화면 파일 여러 개', size: '파일 수십 개 · 합계 수천 줄', who: '제품 개발자',
    parts: ['입력창과 전송 버튼', '답변을 글자 단위로 받아 그리는 부분(스트리밍)', '승인 요청 창', '결과 파일 링크·내려받기'],
    lang: '화면 코드 예시 (JavaScript)',
    sample: "async function send() {\n  const res = await fetch('/api/chat', {\n    method: 'POST',\n    body: JSON.stringify({ session_id, message: input.value })\n  });\n  for await (const chunk of readStream(res)) {\n    showText(chunk);        // 답변을 조금씩 화면에 붙임\n  }\n}",
    web: 'Open WebUI는 Svelte로 만든 웹 화면입니다.'
  },
  api: {
    form: '코드 (서버 프로그램)', file: 'server.ts, routers/chats.py', size: '파일 몇 개 · 수백 줄', who: '제품 개발자',
    parts: ['주소별 처리 함수(라우터)', '로그인·사용자 확인', '요청 내용 검사', '실행 엔진으로 넘기기'],
    lang: '서버 코드 예시 (Python)',
    sample: "@router.post('/api/chat')\nasync def chat(req: ChatRequest, user = Depends(get_user)):\n    session = load_session(req.session_id, user)\n    return StreamingResponse(run_agent(session, req.message))",
    web: 'Open WebUI는 파이썬 FastAPI 서버입니다.'
  },
  session: {
    form: '코드 (상태 관리)', file: 'session.ts, chats.py', size: '수백 줄', who: '제품 개발자',
    parts: ['대화 만들기·불러오기·저장', '메시지 번호 붙이기', '작업 상태(진행 중·완료) 기록', '저장소와 단기 기억 사이 옮기기'],
    lang: '코드 예시 (Python)',
    sample: "def load_session(session_id):\n    rows = db.query('SELECT role, content FROM messages WHERE session_id=?', session_id)\n    return Session(id=session_id, messages=[Message(**r) for r in rows])\n\ndef save(session):\n    db.insert_many('messages', session.new_messages())"
  },
  config: {
    form: '설정 파일 + 읽는 코드', file: 'opencode.json, .env, 관리자 설정 화면', size: '설정 파일 수십 줄', who: '사용자·관리자가 값을 정하고, 읽는 코드는 제품 개발자',
    parts: ['쓸 모델과 접속 주소', '작업 폴더 위치', '도구별 허용·승인 규칙', '환경 변수(키는 따로 보관)'],
    lang: '설정 파일 예시 (JSON)',
    sample: "{\n  \"model\": \"기관-내부-모델\",\n  \"workspace\": \"D:/경기도/정책자료\",\n  \"permission\": {\n    \"edit\": \"ask\",\n    \"bash\": \"ask\",\n    \"read\": \"allow\"\n  }\n}"
  },
  bus: {
    form: '코드 (이벤트 전달)', file: 'bus.ts, socket.py', size: '100~300줄', who: '제품 개발자',
    parts: ['이벤트 이름 목록', '보내기(발행)', '받기(구독)', '화면 연결(SSE·WebSocket)'],
    lang: '코드 예시 (TypeScript)',
    sample: "bus.publish('tool.completed', {\n  tool: 'shell',\n  output: '정책자료_요약.xlsx 저장됨'\n});\n\nbus.subscribe('tool.completed', (e) => sendToBrowser(e));"
  },
  db: {
    form: '데이터베이스 (표)', file: 'webui.db(SQLite) 또는 PostgreSQL 서버', size: '표 수십 개 · 대화가 쌓일수록 커짐', who: '구조는 제품 개발자, 내용은 사용하면서 쌓임',
    parts: ['대화(chat) 표', '메시지(message) 표: 누가·무엇을·언제', '사용자·권한 표', '파일·지식 표'],
    lang: '표 구조 예시 (SQL)',
    sample: "CREATE TABLE message (\n  id         TEXT PRIMARY KEY,\n  session_id TEXT,\n  role       TEXT,   -- user / assistant / tool\n  content    TEXT,\n  created_at INTEGER\n);"
  },
  log: {
    form: '코드 + 기록 파일', file: 'logger.ts, logs/*.log', size: '코드 수십~수백 줄, 기록은 계속 쌓임', who: '제품 개발자 (운영자가 확인)',
    parts: ['기록 수준(정보·경고·오류)', '토큰 사용량', '도구 실행 시간과 결과 코드', '추적 번호'],
    lang: '기록 한 줄 예시',
    sample: "2026-12-06 10:21:07 ERROR tool=shell exit_code=1 session=session_001\n2026-12-06 10:21:09 INFO  model=기관-내부-모델 input_tokens=8412 output_tokens=391"
  },
  rules: {
    form: '문서 (Markdown 글)', file: 'AGENTS.md 또는 관리자 화면의 시스템 지침', size: '수십~200줄', who: '사용자·관리자',
    parts: ['역할과 말투', '꼭 지킬 규칙(원본 수정 금지 등)', '작업 순서', '결과물 형식'],
    lang: '문서 예시 (Markdown)',
    sample: "# 업무 지침\n\n- 원본 문서는 수정하지 않는다. 결과물은 output/ 폴더에 저장한다.\n- 보고서 문체는 ~임, ~됨으로 끝낸다.\n- 개인정보(주민번호, 연락처)는 결과물에 넣지 않는다.\n- 엑셀은 시트 하나에 표 하나만 둔다.",
    web: 'Open WebUI는 관리자 화면의 시스템 프롬프트·필터에 같은 내용을 넣습니다.'
  },
  skill: {
    form: '문서 폴더 (Markdown + 참조 파일)', file: 'skills/hwpx-report/SKILL.md + templates/ + scripts/', size: 'SKILL.md 50~300줄 + 템플릿 파일', who: '사용자·관리자',
    parts: ['맨 위 머리말: 이름과 한 줄 설명(먼저 읽힘)', '본문: 작업 절차와 규칙(필요할 때 읽힘)', '템플릿·예시 파일', '함께 쓰는 스크립트'],
    lang: '문서 예시 (SKILL.md)',
    sample: "---\nname: hwpx-report\ndescription: 기관 양식 한글(HWPX) 보고서를 만든다\n---\n\n# 한글 보고서 만들기\n1. 내용을 report.json으로 정리한다(추진배경·현황·개선방안).\n2. scripts/generate_hwpx.py report.json 을 실행한다.\n3. 번호는 1. → 가. → 1) 순서, 표는 칸을 합치지 않는다."
  },
  custom: {
    form: '코드 파일 (사용자 스크립트)', file: 'generate_hwpx.py, validate.py', size: '100~500줄', who: '사용자(또는 사용자가 에이전트와 함께 만든 것)',
    parts: ['입력 파일 읽기', '템플릿 열기', '내용 채우기', '저장과 검사'],
    lang: '코드 예시 (Python)',
    sample: "import json, sys\nfrom hwpx import HwpxDocument\n\ndata = json.load(open(sys.argv[1], encoding='utf-8'))\ndoc = HwpxDocument.open('templates/보고서양식.hwpx')\ndoc.add_heading(data['title'], level=1)\nfor sec in data['sections']:\n    doc.add_paragraph(sec['heading'])\ndoc.save('output/정책분석보고서.hwpx')"
  },
  context: {
    form: '코드 (입력 조립)', file: 'prompt.ts, payload.py', size: '수백 줄', who: '제품 개발자',
    parts: ['지침 붙이기', '도구 목록 붙이기', '단기 기억(지난 메시지) 붙이기', '장기 기억 검색 결과 붙이기', '토큰 수 계산'],
    lang: '코드 예시 (TypeScript)',
    sample: "function buildContext(session, tools) {\n  return {\n    system: [rules, skillList, longTermMemory].join('\\n'),\n    messages: session.messages,        // 단기 기억\n    tools: tools.map(t => t.schema)    // 등록된 도구\n  };\n}"
  },
  stm: {
    form: '데이터 (메시지 목록)', file: '메모리 안의 목록, 대화가 끝나면 저장소에 저장', size: '메시지 수십~수백 개 · 길어지면 줄임', who: '하네스가 자동으로 쌓음',
    parts: ['사용자 메시지', '모델 답변(글 또는 도구 요청)', '도구 결과', '줄였을 때 남긴 요약'],
    lang: '데이터 예시 (JSON)',
    sample: "[\n  {\"role\": \"user\", \"content\": \"정책자료 폴더를 읽고 보고서를 만들어줘\"},\n  {\"role\": \"assistant\", \"tool_calls\": [{\"name\": \"glob\", \"arguments\": {\"pattern\": \"**/*\"}}]},\n  {\"role\": \"tool\", \"content\": \"정책.pdf, 업무계획.hwpx, 예산.xlsx, 회의록.docx\"}\n]",
    web: 'Open WebUI는 채팅 기록이 단기 기억 역할을 합니다.'
  },
  compact: {
    form: '코드 (줄이기 규칙)', file: 'compaction.ts', size: '100~300줄', who: '제품 개발자',
    parts: ['길이 재기(토큰 수)', '한도 넘었는지 판단', '오래된 부분 요약 요청', '요약으로 바꿔 끼우기'],
    lang: '코드 예시 (TypeScript)',
    sample: "if (countTokens(session.messages) > model.limit * 0.8) {\n  const old = session.messages.slice(0, -10);\n  const summary = await model.summarize(old);\n  session.messages = [{ role: 'system', content: '지난 내용 요약: ' + summary },\n                      ...session.messages.slice(-10)];\n}"
  },
  registry: {
    form: '코드 + 도구 설명 목록', file: 'tool/registry.ts, tools/*.json', size: '도구 하나에 설명 10~40줄', who: '기본 도구는 제품 개발자, 추가 도구는 관리자·사용자',
    parts: ['도구 이름', '하는 일 설명(모델이 읽음)', '입력 형식(JSON Schema)', '실제 실행 함수 연결'],
    lang: '도구 설명 예시 (JSON Schema)',
    sample: "{\n  \"name\": \"read\",\n  \"description\": \"작업 폴더의 파일 하나를 읽는다\",\n  \"parameters\": {\n    \"type\": \"object\",\n    \"properties\": { \"path\": { \"type\": \"string\" } },\n    \"required\": [\"path\"]\n  }\n}",
    web: 'Open WebUI는 내장 도구와 관리자가 등록한 Tools·Functions(파이썬 코드)가 목록에 들어갑니다.'
  },
  provider: {
    form: '코드 (모델 접속)', file: 'provider/openai.ts, provider/anthropic.ts', size: '모델 회사마다 수백 줄', who: '제품 개발자',
    parts: ['접속 주소와 키', '요청 모양 바꾸기(회사마다 다름)', '응답 모양 맞추기', '재시도·시간 제한'],
    lang: '코드 예시 (TypeScript)',
    sample: "const res = await fetch(baseURL + '/chat/completions', {\n  method: 'POST',\n  headers: { Authorization: 'Bearer ' + key },\n  body: JSON.stringify({ model, messages, tools })\n});"
  },
  loop: {
    form: '코드 (반복 관리)', file: 'session/loop.ts, utils/middleware.py', size: '핵심 100~300줄', who: '제품 개발자',
    parts: ['모델 부르기', '도구 요청이 있으면 실행', '결과를 단기 기억에 넣기', '끝낼지 판단(도구 요청 없음·횟수 한도)'],
    lang: '코드 예시 (TypeScript)',
    sample: "for (let step = 0; step < MAX_STEPS; step++) {\n  const reply = await callModel(buildContext(session, tools));\n  session.add(reply);\n  if (!reply.toolCalls.length) break;          // 더 부를 도구 없음 → 끝\n  for (const call of reply.toolCalls) {\n    const result = await dispatch(call);       // 권한 확인 후 실행\n    session.add({ role: 'tool', content: result });\n  }\n}",
    web: 'Open WebUI는 서버의 middleware에서 Native Tool Calling 반복이 돕니다.'
  },
  processor: {
    form: '코드 (응답 나누기)', file: 'processor.ts', size: '100~300줄', who: '제품 개발자',
    parts: ['글 부분 꺼내기', '도구 요청 꺼내기(이름·입력)', '입력이 형식에 맞는지 검사', '화면용 조각 만들기'],
    lang: '코드 예시 (Python)',
    sample: "for part in reply.parts:\n    if part.type == 'text':\n        stream_to_ui(part.text)\n    elif part.type == 'tool_call':\n        args = json.loads(part.arguments)\n        validate(args, schema_of(part.name))\n        calls.append((part.name, args))"
  },
  perm: {
    form: '코드 + 규칙 설정', file: 'permission.ts + 설정 파일의 permission 항목', size: '코드 수백 줄, 규칙 수십 줄', who: '코드는 제품 개발자, 규칙은 관리자·사용자',
    parts: ['허용 폴더 확인', '도구별 허용·거절·승인 필요', '위험한 명령 거르기', '사용자에게 승인 묻기'],
    lang: '코드 예시 (TypeScript)',
    sample: "function check(call) {\n  if (!insideWorkspace(call.args.path)) return 'deny';\n  const rule = config.permission[call.name] ?? 'ask';\n  if (rule === 'ask') return askUser(call);   // 화면에 승인 창\n  return rule;\n}"
  },
  model: {
    form: 'AI 모델 (외부 서비스 또는 기관 서버)', file: '파일이 아니라 API 주소, 또는 수~수백 GB의 모델 가중치 파일', size: '하네스 코드와 별개', who: '모델 회사 또는 기관 운영자',
    parts: ['컨텍스트를 받아 다음 글을 만듦', '도구 요청을 정해진 형식으로 냄', '파일을 직접 열거나 명령을 실행하지 못함'],
    lang: '모델이 내는 답 예시 (JSON)',
    sample: "{\n  \"role\": \"assistant\",\n  \"content\": \"먼저 폴더의 파일 목록을 확인하겠습니다.\",\n  \"tool_calls\": [{ \"name\": \"glob\", \"arguments\": { \"pattern\": \"**/*\" } }]\n}"
  },
  ltm: {
    form: '저장소 + 검색 코드', file: '메모리 표, 지식 문서의 검색 색인, 또는 AGENTS.md', size: '항목이 쌓일수록 커짐 · 한 번에 넣는 것은 몇 개', who: '사용자(직접 저장) 또는 하네스(자동 저장)',
    parts: ['사용자에 대해 기억한 사실', '기관 문서 검색(RAG) 색인', '찾기: 이번 질문과 관련된 것만', '넣기: 컨텍스트에 짧게'],
    lang: '저장된 내용 예시',
    sample: "기억 1: 보고서는 ~임/~됨 문체를 선호함\n기억 2: 엑셀 표 머리글은 굵게, 첫 행 고정\n\n지식 검색 '정책과제 분류' → 업무편람.pdf 12쪽 문단 1개",
    web: 'Open WebUI는 메모리 기능과 지식(Knowledge) 문서 검색이 이 역할을 합니다. OpenCode는 자동 저장 기능 없이 AGENTS.md를 매번 읽습니다.'
  },
  dispatch: {
    form: '코드 (도구 실행 연결)', file: 'tool/dispatch.ts', size: '100~300줄', who: '제품 개발자',
    parts: ['이름으로 도구 찾기', '권한 검사 부르기', '실행하고 시간 재기', '결과를 글로 바꿔 단기 기억에 넣기'],
    lang: '코드 예시 (TypeScript)',
    sample: "async function dispatch(call) {\n  const tool = registry.get(call.name);\n  if (await check(call) !== 'allow') return '권한이 없어 실행하지 않았습니다';\n  const out = await tool.run(call.args);\n  return truncate(String(out), 20000);\n}"
  },
  error: {
    form: '코드 (오류·종료 처리)', file: 'retry.ts', size: '수십~수백 줄', who: '제품 개발자',
    parts: ['일시적 오류 다시 시도', '같은 실패 반복 시 멈춤', '사용자 중단 처리', '오류 내용을 모델에 돌려주기'],
    lang: '코드 예시 (TypeScript)',
    sample: "try {\n  return await withRetry(() => callModel(ctx), { times: 3 });\n} catch (e) {\n  session.add({ role: 'tool', content: '오류: ' + e.message });\n  if (++failures >= 3) stop('같은 오류가 반복되어 멈춤');\n}"
  },
  task: {
    form: '코드 (하위 작업 관리)', file: 'tool/task.ts', size: '수백 줄', who: '제품 개발자',
    parts: ['하위 에이전트 만들기', '따로 된 단기 기억', '결과만 요약해 돌려받기', '여러 개 동시에 돌리기'],
    lang: '도구 요청 예시',
    sample: "task({\n  description: '회의록 4개에서 결정사항만 뽑기',\n  prompt: '회의록 폴더의 문서에서 결정사항과 담당자를 표로 정리해'\n})"
  },
  find: {
    form: '코드 (도구 하나)', file: 'tool/glob.ts, tool/read.ts, tool/grep.ts', size: '도구 하나에 수십~200줄', who: '제품 개발자',
    parts: ['도구 설명(등록용)', '입력 받기(경로·패턴)', '파일 시스템 조회', '결과를 글로 정리'],
    lang: '코드 예시 (TypeScript)',
    sample: "export const glob = {\n  name: 'glob',\n  description: '패턴에 맞는 파일 이름을 찾는다',\n  async run({ pattern }) {\n    const files = await fastGlob(pattern, { cwd: workspace });\n    return files.join('\\n');\n  }\n};",
    web: 'Open WebUI는 Open Terminal 서버의 파일 기능으로 같은 일을 합니다.'
  },
  write: {
    form: '코드 (도구 하나)', file: 'tool/write.ts, tool/edit.ts', size: '도구 하나에 수십~300줄', who: '제품 개발자',
    parts: ['도구 설명', '경로·내용 받기', '권한 확인 후 저장', '바뀐 부분 표시(diff)'],
    lang: '코드 예시 (TypeScript)',
    sample: "export const write = {\n  name: 'write',\n  description: '파일을 저장한다. 같은 이름이 있으면 덮어쓴다',\n  async run({ path, content }) {\n    await fs.writeFile(resolveInWorkspace(path), content);\n    return path + ' 저장';\n  }\n};"
  },
  shell: {
    form: '코드 (도구 하나)', file: 'tool/bash.ts', size: '100~400줄', who: '제품 개발자',
    parts: ['도구 설명', '명령어 받기', '실행 공간에 보내기', '출력·오류·종료 코드 모으기', '시간 제한'],
    lang: '코드 예시 (TypeScript)',
    sample: "export const bash = {\n  name: 'bash',\n  description: '명령을 실행하고 출력을 돌려준다',\n  async run({ command }) {\n    const r = await exec(command, { cwd: workspace, timeout: 120000 });\n    return r.stdout + r.stderr + '\\n(종료 코드 ' + r.code + ')';\n  }\n};",
    web: 'Open WebUI는 Open Terminal 서버에 명령을 보내는 도구입니다.'
  },
  loadskill: {
    form: '코드 (도구 하나)', file: 'tool/skill.ts', size: '수십~100줄', who: '제품 개발자',
    parts: ['스킬 이름 받기', 'SKILL.md 본문 읽기', '함께 있는 파일 위치 알려 주기'],
    lang: '코드 예시 (TypeScript)',
    sample: "export const skill = {\n  name: 'skill',\n  description: '스킬 본문을 읽어 온다',\n  async run({ name }) {\n    return readFile('skills/' + name + '/SKILL.md');\n  }\n};",
    web: 'Open WebUI에서는 스킬 읽기를 따로 등록하거나 파일 읽기로 대신합니다.'
  },
  mcp: {
    form: '코드 (외부 도구 연결) + 별도 서버', file: 'mcp 클라이언트 코드 + 외부 MCP 서버 프로그램', size: '클라이언트 수백 줄, 서버는 따로', who: '클라이언트는 제품 개발자, 서버는 각 서비스 제공자',
    parts: ['서버에 접속', '서버가 가진 도구 목록 받아 등록', '도구 요청 전달', '결과 받기'],
    lang: '설정 예시 (JSON)',
    sample: "{\n  \"mcp\": {\n    \"law\": { \"type\": \"remote\", \"url\": \"https://내부망/law-mcp\" }\n  }\n}"
  },
  jupyter: {
    form: '실행 프로그램 (서버)', file: 'Jupyter Server + 파이썬 커널', size: '설치형 프로그램', who: '오픈소스 프로젝트 (운영자가 설치)',
    parts: ['코드 받기', '커널에서 실행', '변수 상태 유지', '출력·그림 돌려주기'],
    lang: '보내는 코드 예시',
    sample: "import pandas as pd\ndf = pd.read_excel('예산.xlsx')\nprint(df.groupby('사업명')['집행액'].sum())"
  },
  exec: {
    form: '실행 프로그램 (명령 실행 공간)', file: '운영체제의 명령창(bash·PowerShell) 또는 Open Terminal 서버', size: '하네스 코드가 아님', who: '운영체제 · 운영자가 설치',
    parts: ['명령 받기', '프로세스 실행', '읽고 쓸 수 있는 범위(권한·컨테이너)', '결과 돌려주기'],
    lang: '실행되는 명령 예시',
    sample: "$ python extract_docs.py\n정책.pdf: 12쪽 추출\n회의록.docx: 4쪽 추출\n완료",
    web: 'Open WebUI는 Open Terminal 서버(서버나 컨테이너 안의 명령창)에서 실행합니다.'
  },
  python: {
    form: '실행 프로그램 (파이썬)', file: 'python 실행 파일', size: '설치형 프로그램', who: '파이썬 재단 (운영자가 설치)',
    parts: ['코드 파일 읽기', '라이브러리 불러오기', '실행', '출력 내보내기'],
    lang: '실행 예시',
    sample: "$ python make_excel.py\n정책자료_요약.xlsx 저장 (시트 1개, 행 24개)"
  },
  parse: {
    form: '외부 라이브러리 (남이 만든 코드 묶음)', file: 'PyMuPDF, python-docx, zipfile', size: '설치형, 직접 고치지 않음', who: '오픈소스 프로젝트',
    parts: ['PDF 읽기', '워드 읽기', '한글(HWPX) 안의 XML 읽기', '표·셀 꺼내기'],
    lang: '쓰는 코드 예시 (Python)',
    sample: "import fitz                 # PyMuPDF\nfor page in fitz.open('정책.pdf'):\n    print(page.get_text())"
  },
  excel: {
    form: '외부 라이브러리', file: 'openpyxl, pandas', size: '설치형, 직접 고치지 않음', who: '오픈소스 프로젝트',
    parts: ['통합 문서·시트 만들기', '셀 값 쓰기', '서식(굵게·색)', '저장'],
    lang: '쓰는 코드 예시 (Python)',
    sample: "from openpyxl import Workbook\nwb = Workbook(); ws = wb.active\nws.append(['파일명', '핵심과제'])\nws.append(['정책.pdf', '돌봄 확대'])\nwb.save('정책자료_요약.xlsx')"
  },
  hwp: {
    form: '라이브러리 + 사용자 생성기', file: 'python-hwpx 또는 zipfile·XML 직접 편집', size: '생성기 100~500줄', who: '라이브러리는 오픈소스, 생성기는 사용자',
    parts: ['HWPX(압축 파일) 열기', '본문 XML 고치기', '표 채우기', '다시 압축해 저장·구조 검사'],
    lang: 'HWPX 안의 모습 예시 (XML)',
    sample: "<hp:p>\n  <hp:run>\n    <hp:t>1. 추진배경</hp:t>\n  </hp:run>\n</hp:p>"
  },
  fs: {
    form: '폴더와 파일', file: '작업 폴더(원본·중간 파일·결과물)', size: '업무 자료만큼', who: '사용자(원본), 에이전트(결과물)',
    parts: ['원본 문서(읽기만)', '중간 파일(추출 결과·요약 JSON·스크립트)', '결과물(엑셀·한글)'],
    lang: '폴더 모습 예시',
    sample: "정책자료/\n  정책.pdf  업무계획.hwpx  예산.xlsx  회의록.docx\n  extract_docs.py  summaries.json  make_excel.py\n  output/\n    정책자료_요약.xlsx\n    정책분석보고서.hwpx"
  },
  os: {
    form: '실행 기반 (운영체제·컨테이너·컴퓨터)', file: '파일이 아니라 환경', size: '-', who: '운영자',
    parts: ['운영체제(Windows·Linux)', '언어 실행기(Bun·Python)', '컨테이너·권한 칸막이', 'CPU·메모리·저장 공간'],
    lang: '컨테이너 실행 예시',
    sample: "docker run --rm -v /data/정책자료:/workspace:ro \\\n  --network none --memory 2g agent-sandbox"
  }
};
