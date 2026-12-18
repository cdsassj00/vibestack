/*
 * 에이전트 1편 구조도: Open WebUI 사례 전용 그림 데이터.
 * OpenCode 그림(index.html의 N·S·EXPLAIN)과 상자·흐름·설명이 따로 있다.
 * 근거: Open WebUI 공식 문서(Open Terminal, Skills, Memory, Built-in Tools, Agent Tools, Code Execution).
 * 표준 Open WebUI + Open Terminal 구성 기준이며, 전북AI 자체 수정본을 재현한 것이 아니다.
 *
 * nodes: [id, x, y, w, h, 이름, 부제, 역할]
 * diff: OpenCode와 비교한 표시. add = OpenCode 구성에는 없는 부품, chg = 같은 역할이지만 방식이 다른 부품, 없으면 거의 같음
 * codeDiff: OpenCode 그림에서 Open WebUI와 다른 부품. chg = 방식이 다름, only = Open WebUI 그림에는 따로 없음
 * steps: [제목, 한 줄 설명, 지나가는 상자(공백 구분), 흐름 종류, 오가는 내용, 지나가는 순서]
 * info: 상자를 누르면 여는 모달 내용. k 상자에 쓰는 형태 이름, cmp OpenCode와 다른 점
 */
window.WEB_CASE = {
  zones: [
    [14, 27, 1252, 89, '01  사용자 브라우저 / 여러 사용자가 로그인해 씀'],
    [14, 129, 230, 225, '02  관리자 구성 / Workspace'],
    [260, 129, 654, 225, '03  Open WebUI 백엔드 / 제어 계층: 컨텍스트 → 반복 → 도구 호출'],
    [940, 129, 326, 123, '04  MODEL / 모델 서버'],
    [940, 262, 326, 92, '04-1  장기 기억 / 메모리·지식 색인'],
    [14, 375, 1252, 91, '05  도구 / 내장 도구 · 도구 서버 · Open Terminal 연결'],
    [14, 483, 1252, 91, '06  Open Terminal 머신 / 행동 계층 (별도 컨테이너)'],
    [14, 582, 1252, 59, '07  인프라 / 서버 · 컨테이너 · 기관 내부망']
  ],
  nodes: [
    ['w_ui', 24, 52, 196, 54, '채팅 화면', 'Svelte 웹 UI', '여러 사용자가 브라우저로 접속해 요청을 쓰고, 진행 상황과 결과를 봅니다.'],
    ['w_up', 232, 52, 150, 54, '파일 첨부', 'Chat Uploads', '채팅 입력창에 붙인 파일을 서버로 보냅니다. 머신 설정에 따라 글자를 뽑아 검색하거나 터미널 작업 폴더에 그대로 저장합니다.'],
    ['w_pane', 394, 52, 160, 54, '파일 탐색기·터미널 창', 'File browser / Terminal pane', '채팅 옆에서 Open Terminal 작업 폴더를 보고, 명령 실행 화면을 지켜보고, 결과 파일을 내려받습니다.'],
    ['w_pyo', 566, 52, 160, 54, '코드 인터프리터', 'Pyodide · 브라우저 안', 'Open Terminal 머신을 고르지 않았을 때 쓰는 기본 실행 경로입니다. 파이썬을 사용자 브라우저 안에서 돌립니다.'],
    ['w_auth', 738, 52, 150, 54, '로그인·권한', '사용자·그룹 권한', '누가 어떤 모델·도구·기능을 쓸 수 있는지 그룹 단위로 정합니다.'],
    ['w_api', 900, 52, 170, 54, '요청 접수', 'FastAPI 백엔드', '브라우저 요청을 받아 사용자를 확인하고 채팅 처리로 넘깁니다.'],
    ['w_db', 1082, 52, 174, 54, '채팅·사용자 DB', 'SQLite / PostgreSQL', '모든 사용자의 채팅, 설정, 스킬, 메모리 목록을 서버 데이터베이스에 저장합니다.'],

    ['w_cfg', 30, 154, 198, 54, '모델 설정', 'Workspace › Models', '관리자나 사용자가 기반 모델, 시스템 프롬프트, 켤 기능과 내장 도구 범주, 연결할 스킬·지식을 화면에서 묶어 둡니다.'],
    ['w_skill', 30, 222, 198, 54, '스킬', 'Workspace Skills', '작업 방법을 적은 마크다운 지침입니다. 화면에서 만들고 여러 모델이 함께 씁니다.'],
    ['w_kb', 30, 290, 198, 54, '지식 베이스', 'Knowledge', '기관 문서 묶음입니다. 올릴 때 글자를 뽑아 잘게 나누고 검색용 색인을 만듭니다.'],

    ['w_ctx', 276, 154, 146, 54, '컨텍스트 조립', '프롬프트·메모리·스킬 목록', '모델 설정의 시스템 프롬프트, 메모리, 스킬 목록, 첨부 정보, 대화 기록을 한 번의 요청으로 묶습니다.'],
    ['w_tools', 434, 154, 146, 54, '도구 목록', '내장·서버·터미널 도구', '이번 요청에서 모델이 부를 수 있는 도구의 이름·설명·입력 형식을 모읍니다.'],
    ['w_loop', 592, 154, 146, 54, '도구 호출 반복', 'Native 함수 호출', '모델이 도구를 요청하면 실행하고 결과를 붙여 다시 부르는 일을 반복합니다.'],
    ['w_conn', 750, 154, 146, 54, '모델 연결', 'OpenAI 호환 · Ollama', '등록한 모델 서버 주소로 요청을 보내고 답을 받습니다.'],
    ['w_stm', 276, 222, 146, 54, '대화 기록(단기 기억)', 'chat messages', '이 채팅의 질문, 답변, 도구 결과입니다. 서버 DB에 저장되어 다른 기기에서 열어도 이어집니다.'],
    ['w_gate', 434, 222, 146, 54, '도구 허용 검사', '모델 범주·사용자 권한', '인스턴스 설정, 모델의 도구 범주, 사용자 권한을 모두 통과한 도구만 모델에 보입니다.'],
    ['w_parse', 592, 222, 146, 54, '응답 해석', 'tool_calls 처리', '모델 답에서 일반 답변과 도구 호출 요청을 나눕니다.'],
    ['w_sub', 750, 222, 146, 54, '하위 에이전트', 'delegate_task · 선택', '긴 일을 두 번째 에이전트에게 나눠 맡깁니다. 관리자가 켜야 씁니다.'],
    ['w_files', 276, 290, 146, 54, '첨부 파일 처리', '추출·검색 또는 경로', "첨부 방식이 '기본'이면 글자를 뽑아 넣고, '파일 시스템'이면 터미널 작업 폴더의 경로만 모델에 알려 줍니다."],
    ['w_skillrd', 434, 290, 146, 54, '스킬 불러오기', 'view_skill', '모델이 필요하다고 판단한 스킬의 본문을 읽어 옵니다.'],
    ['w_stream', 592, 290, 146, 54, '응답 스트리밍', '진행·결과 전달', '답변 글자, 도구 실행 카드, 할 일 진행을 브라우저로 실시간 보냅니다.'],
    ['w_todo', 750, 290, 146, 54, '할 일 목록', 'write_todos', '모델이 계획을 체크리스트로 적고 진행에 따라 고칩니다. 채팅 화면에 보입니다.'],

    ['w_llm', 956, 154, 294, 90, 'LLM · 사내 모델 또는 외부 API', '추론 · 요약 · 코드 생성 · 도구 선택', '받은 내용으로 다음에 할 일을 정하고, 도구 호출이나 답변을 돌려줍니다.'],
    ['w_mem', 956, 290, 140, 54, '메모리', 'User · Context 메모', '사용자에 대한 짧은 메모입니다. 답할 때마다 정해진 분량 안에서 요청에 붙습니다.'],
    ['w_vec', 1110, 290, 140, 54, '벡터 색인', '지식·파일 검색', '지식 베이스와 첨부 파일 조각을 뜻이 가까운 순서로 찾습니다.'],

    ['w_btools', 30, 402, 200, 54, '내장 도구', '메모리·파일·지식·웹 검색', 'Open WebUI가 제공하는 도구입니다. 메모리 저장, 첨부 파일 검색, 지식 검색, 웹 검색 등이 있습니다.'],
    ['w_mcp', 246, 402, 180, 54, '외부 도구 서버', 'MCP · OpenAPI', '관리자가 연결한 외부 서버의 도구입니다. 이번 작업에는 필수가 아닙니다.'],
    ['w_extract', 442, 402, 180, 54, '문서 글자 추출', 'Docling 등 추출 엔진', '지식 베이스나 기본 첨부 파일에서 글자와 표를 뽑습니다.'],
    ['w_tcmd', 638, 402, 200, 54, '터미널 도구', '명령 실행·파일 읽기/쓰기', 'Open Terminal 머신을 고른 채팅에서 모델이 쓰는 명령 실행과 파일 도구입니다.'],
    ['w_tapi', 854, 402, 200, 54, 'Open Terminal 연결', 'Machines 설정 · API 키', 'Open WebUI 서버가 API 키로 Open Terminal 머신에 명령과 파일을 주고받습니다.'],

    ['w_tws', 30, 510, 200, 54, '작업 폴더', '첨부 파일 · 결과물', 'Open Terminal 머신 안의 폴더입니다. 첨부한 원본, 중간 파일, 엑셀·한글 결과가 여기에 생깁니다.'],
    ['w_tsh', 246, 510, 180, 54, '셸·Python 실행', '터미널 프로세스', '머신 안에서 명령과 파이썬을 실제로 실행합니다. 오래 걸리는 명령은 계속 돌고 끝나면 결과가 채팅에 들어옵니다.'],
    ['w_tlib', 442, 510, 190, 54, '문서·엑셀 라이브러리', 'PyMuPDF · openpyxl 등', '머신에 설치한 파이썬 라이브러리입니다. 필요하면 모델이 직접 설치합니다.'],
    ['w_thwp', 648, 510, 190, 54, '한글 생성기', 'generate_hwpx.py + 템플릿', '기관이 쓰던 한글(HWPX) 생성 스크립트와 템플릿입니다.'],
    ['w_tskills', 854, 510, 200, 54, '머신 스킬', '작업 폴더 옆 SKILL.md', 'Open Terminal 머신에 둔 스킬입니다. 설명하는 파일 바로 옆에 둡니다.'],
    ['w_tagent', 1070, 510, 186, 54, '코딩 에이전트(선택)', 'OpenCode·Codex 등 CLI', 'Open Terminal은 머신에 설치한 코딩 에이전트를 모델 목록에 띄워 쓸 수도 있습니다.'],

    ['w_infra', 24, 598, 1232, 34, 'Open WebUI 서버 컨테이너 · Open Terminal 컨테이너(사용자별 분리 가능) · 모델 서버(GPU) · 기관 내부망', 'Infrastructure / Sandbox', '세 프로그램이 서로 다른 컨테이너나 서버에서 돌고, 기관 내부망으로 연결됩니다.']
  ],
  links: [
    ['w_ui', 'w_up'], ['w_up', 'w_api'], ['w_ui', 'w_pyo'], ['w_pane', 'w_tapi'], ['w_api', 'w_auth'], ['w_api', 'w_db'], ['w_db', 'w_stm'],
    ['w_cfg', 'w_ctx'], ['w_skill', 'w_skillrd'], ['w_kb', 'w_extract'], ['w_extract', 'w_vec'], ['w_files', 'w_extract'],
    ['w_stm', 'w_ctx'], ['w_mem', 'w_ctx'], ['w_tools', 'w_ctx'], ['w_gate', 'w_tools'], ['w_ctx', 'w_loop'], ['w_loop', 'w_conn'], ['w_conn', 'w_llm'],
    ['w_llm', 'w_parse'], ['w_parse', 'w_gate'], ['w_parse', 'w_sub'], ['w_parse', 'w_todo'], ['w_parse', 'w_skillrd'], ['w_skillrd', 'w_tskills'],
    ['w_gate', 'w_btools'], ['w_gate', 'w_mcp'], ['w_gate', 'w_tcmd'], ['w_btools', 'w_mem'], ['w_btools', 'w_vec'],
    ['w_tcmd', 'w_tapi'], ['w_tapi', 'w_tsh'], ['w_tsh', 'w_tws'], ['w_tsh', 'w_tlib'], ['w_tsh', 'w_thwp'], ['w_tapi', 'w_tagent'],
    ['w_loop', 'w_stream'], ['w_stream', 'w_ui']
  ],
  base: [['w_ui', 'w_api'], ['w_stm', 'w_ctx'], ['w_mem', 'w_ctx'], ['w_ctx', 'w_loop'], ['w_conn', 'w_llm'], ['w_gate', 'w_tcmd'], ['w_tcmd', 'w_tapi'], ['w_tapi', 'w_tsh']],
  scopes: {
    builder: [[255, 122, 664, 238, '#087e72', 'Builder Harness · Open WebUI 제어 계층'], [9, 122, 240, 238, '#9862ad', 'User Harness · 모델 설정·스킬·지식'], [9, 368, 1259, 212, '#087e72', 'Builder 확장 · 도구와 Open Terminal 행동 계층']],
    red: [[255, 122, 664, 238, '#087e72', 'Agent Runtime (Open WebUI 백엔드)'], [9, 122, 240, 238, '#9862ad', 'Agent Harness'], [9, 368, 1259, 104, '#9862ad', '도구·확장 구성 영역'], [9, 476, 1259, 170, '#9c803e', 'Sandbox / Infrastructure (Open Terminal · 컨테이너)']],
    broad: [[9, 122, 915, 238, '#087e72', 'Harness · 제어 계층'], [9, 368, 1259, 212, '#087e72', 'Harness · 도구와 행동 계층'], [9, 21, 1257, 99, '#087e72', 'Harness · 사용자·상태 관리']]
  },
  diff: {
    w_ui: 'chg', w_up: 'add', w_pane: 'add', w_pyo: 'add', w_auth: 'add', w_db: 'chg',
    w_cfg: 'chg', w_skill: 'chg', w_kb: 'add',
    w_ctx: 'chg', w_gate: 'chg', w_files: 'add',
    w_mem: 'chg', w_vec: 'add',
    w_btools: 'add', w_extract: 'add', w_tcmd: 'chg', w_tapi: 'add',
    w_tws: 'chg', w_tsh: 'chg', w_tskills: 'chg', w_tagent: 'add', w_infra: 'chg'
  },
  codeDiff: {
    ui: 'chg', session: 'chg', db: 'chg', config: 'chg', rules: 'chg', skill: 'chg', perm: 'chg', ltm: 'chg',
    find: 'chg', write: 'chg', shell: 'chg', exec: 'chg', fs: 'chg', os: 'chg', compact: 'only'
  },
  phases: ['01 요청 및 준비', '02 자료 탐색·추출', '03 요약 및 엑셀', '04 한글 보고서', '05 검증 및 종료'],
  phaseOf: i => i < 8 ? 0 : i < 13 ? 1 : i < 16 ? 2 : i < 19 ? 3 : 4,
  noteAt: 0,
  note: "Open Terminal 머신을 고른 채팅에서 첨부 방식이 '파일 시스템'이면 파일은 머신 작업 폴더에 저장되고, 모델은 경로만 받습니다. '기본'이면 Open WebUI가 글자를 뽑아 검색용으로 넣습니다. 표준 구성 기준이며 전북AI 자체 수정본을 재현한 그림은 아닙니다.",
  steps: [
    ['파일 첨부', '정책자료 파일을 채팅에 첨부합니다. 파일은 Open Terminal 작업 폴더에 저장됩니다.', 'w_ui w_up w_api w_tapi w_tws', 'exec', '정책.pdf, 업무계획.hwpx, 예산.xlsx, 회의록.docx\n→ 머신 작업 폴더 /home/user/정책자료/', '채팅 화면 → 파일 첨부 → 요청 접수 → Open Terminal 연결 → 작업 폴더'],
    ['요청 접수와 권한 확인', '로그인한 사용자를 확인하고, 이 사용자가 쓸 수 있는 모델·기능을 정합니다.', 'w_ui w_api w_auth', 'event', '요청: 정책자료를 읽고 엑셀과 한글 보고서를 만들어줘\n사용자: 정책기획 그룹 소속', '채팅 화면 → 요청 접수 → 로그인·권한'],
    ['대화 기록 불러오기', '이 채팅의 지난 기록을 서버 DB에서 꺼내 단기 기억을 채웁니다.', 'w_api w_db w_stm', 'event', 'chat_id: 이전 질문·답변·도구 결과', '요청 접수 → 채팅·사용자 DB → 대화 기록'],
    ['모델 설정 읽기', '관리자가 화면에서 정해 둔 모델 설정을 읽습니다. 업무 지침은 여기의 시스템 프롬프트에 있습니다.', 'w_cfg w_ctx', 'ctx', '모델: 정책분석 도우미 (기반: 사내 LLM)\n시스템 프롬프트: 원본 수정 금지, ~임/~됨 문체\n기능: 내장 도구 켬, 함수 호출 Native\n연결: 스킬 hwpx-report, 지식 \'보고서 서식\'', '모델 설정 → 컨텍스트 조립'],
    ['메모리 붙이기', '이 사용자의 메모리를 정해진 분량 안에서 요청에 붙입니다.', 'w_mem w_ctx', 'ctx', 'User 메모(항상): 보고서는 개조식 선호\nContext 메모(관련 있을 때): 정책기획팀 보고서 양식', '메모리 → 컨텍스트 조립'],
    ['스킬 목록 붙이기', '쓸 수 있는 스킬의 이름과 설명만 붙입니다. 본문은 아직 읽지 않습니다.', 'w_skill w_skillrd w_ctx', 'ctx', 'list_available_skills 결과(숨김)\n- hwpx-report: 기관 한글 보고서 작성\n- data-summary: 표 요약 규칙', '스킬 → 스킬 불러오기 → 컨텍스트 조립'],
    ['도구 목록 붙이기', '설정과 권한을 통과한 도구만 모아 모델에 보여 줍니다.', 'w_btools w_gate w_tools w_ctx', 'ctx', '내장 도구: 메모리·첨부 파일·지식·스킬·할 일\n터미널 도구: 명령 실행, 파일 읽기·쓰기\n권한이 없는 기능의 도구는 빠짐', '내장 도구 → 도구 허용 검사 → 도구 목록 → 컨텍스트 조립'],
    ['첫 모델 호출', '대화 기록과 조립한 컨텍스트를 모델 서버로 보냅니다.', 'w_stm w_ctx w_loop w_conn w_llm', 'ctx', '[시스템 프롬프트] + [메모리] + [스킬 목록] + [도구 목록] + [대화 기록] → 모델', '대화 기록 → 컨텍스트 조립 → 도구 호출 반복 → 모델 연결 → 모델'],
    ['스킬 본문 읽기', '모델이 한글 보고서 스킬이 필요하다고 보고 본문을 읽어 옵니다.', 'w_llm w_parse w_skillrd w_tskills', 'exec', "view_skill('hwpx-report')\n→ SKILL.md 본문, 템플릿·생성기 경로", '모델 → 응답 해석 → 스킬 불러오기 → 머신 스킬'],
    ['도구 호출: 파일 목록', '모델이 터미널 명령으로 작업 폴더의 파일을 확인합니다.', 'w_llm w_parse w_gate w_tcmd w_tapi w_tsh w_tws', 'exec', '명령 실행: ls /home/user/정책자료', '응답 해석 → 도구 허용 검사 → 터미널 도구 → Open Terminal 연결 → 셸 → 작업 폴더'],
    ['결과를 대화에 넣고 다시 호출', '파일 목록과 스킬 본문을 대화 기록에 붙이고 모델을 다시 부릅니다.', 'w_tws w_tsh w_tapi w_tcmd w_stm w_ctx w_loop w_conn w_llm', 'data', '도구 결과: 파일 4개\n스킬 본문: 작성 순서, 템플릿 위치', '셸 → 터미널 도구 → 대화 기록 → 컨텍스트 조립 → 모델'],
    ['추출 코드 저장·실행', '모델이 추출 코드를 머신에 저장하고 실행합니다. 라이브러리가 없으면 설치합니다.', 'w_llm w_parse w_tcmd w_tapi w_tsh w_tlib w_tws', 'exec', '파일 쓰기: extract_docs.py\n명령 실행: python extract_docs.py', '응답 해석 → 터미널 도구 → 셸·Python → 라이브러리 → 작업 폴더'],
    ['추출 결과 돌려받기', '실행 결과가 대화 기록에 들어옵니다. 출력이 길면 끝부분만 오고, 나머지는 파일로 읽습니다.', 'w_tlib w_tsh w_tapi w_tcmd w_stm', 'data', '정책.pdf 3쪽: 핵심과제 ...\n전체 결과: extracted.json (작업 폴더)', '라이브러리 → 셸 → Open Terminal 연결 → 터미널 도구 → 대화 기록'],
    ['요약 및 분류', '모델이 추출 결과로 문서별 요약과 정책과제를 정리합니다.', 'w_stm w_ctx w_loop w_conn w_llm', 'ctx', '정책.pdf: 핵심과제 3개 ...', '대화 기록 → 컨텍스트 조립 → 모델'],
    ['할 일 목록 갱신', '모델이 계획을 체크리스트로 적어 두고, 채팅 화면에 진행 상황이 보입니다.', 'w_llm w_parse w_todo w_stream w_ui', 'event', 'write_todos\n✓ 파일 확인  ✓ 추출  ✓ 요약\n… 엑셀  · 보고서  · 검증', '응답 해석 → 할 일 목록 → 응답 스트리밍 → 채팅 화면'],
    ['엑셀 생성', '모델이 엑셀 코드를 써서 머신에서 실행합니다.', 'w_llm w_parse w_tcmd w_tapi w_tsh w_tlib w_tws', 'exec', 'python make_excel.py → 정책자료_요약.xlsx', '터미널 도구 → 셸·Python → openpyxl → 작업 폴더'],
    ['보고서 서식 찾기', '모델이 지식 베이스에서 기관 보고서 서식 규칙을 검색합니다.', 'w_llm w_parse w_btools w_vec w_stm', 'data', "지식 '보고서 서식' 검색\n→ 표 번호 규칙, 결론 문단 분량 (조각 2개)", '응답 해석 → 내장 도구(지식 검색) → 벡터 색인 → 대화 기록'],
    ['보고서 본문 작성', '모델이 요약·스킬·서식 규칙에 맞춰 보고서 본문을 써서 저장합니다.', 'w_llm w_parse w_tcmd w_tapi w_tws', 'exec', '파일 쓰기: report.json\n추진배경 / 현황 / 개선방안', '응답 해석 → 터미널 도구 → 작업 폴더'],
    ['한글 파일 생성', '머신에 둔 기존 생성기가 템플릿으로 한글(HWPX) 파일을 만듭니다.', 'w_tcmd w_tapi w_tsh w_thwp w_tws', 'exec', 'python generate_hwpx.py report.json\n→ 정책분석보고서.hwpx', '터미널 도구 → 셸 → 한글 생성기 → 작업 폴더'],
    ['결과물 검증', '엑셀을 다시 열고 한글 파일 구조를 검사해 결과를 대화 기록에 넣습니다.', 'w_tsh w_tlib w_thwp w_tapi w_tcmd w_stm', 'data', '검사 결과: 엑셀 열 하나 빠짐', '셸 → 라이브러리·생성기 → 터미널 도구 → 대화 기록'],
    ['오류 수정·재실행', '검사 오류를 본 모델이 코드를 고쳐 다시 실행합니다. 문제가 없으면 건너뜁니다.', 'w_stm w_ctx w_loop w_conn w_llm w_parse w_tcmd w_tsh', 'data', '오류 → 수정 코드 → 다시 검증', '대화 기록 → 모델 → 터미널 도구 → 셸'],
    ['메모리 저장', '다음 채팅에도 쓸 정보를 모델이 메모리에 저장합니다. 사용자가 메모리를 켠 경우에만 합니다.', 'w_llm w_parse w_btools w_mem', 'event', "update_memory\nContext 메모: '정책기획팀 보고서는 개조식, 표 번호는 <표 1>'", '응답 해석 → 내장 도구(메모리) → 메모리'],
    ['답변 전달·대화 저장', '더 부를 도구가 없으면 답변을 화면에 보내고, 채팅을 서버 DB에 저장합니다.', 'w_loop w_stream w_ui w_api w_db', 'event', '답변: 엑셀 1개, 한글 보고서 1개를 만들었습니다', '도구 호출 반복 → 응답 스트리밍 → 채팅 화면 → 채팅·사용자 DB'],
    ['결과 내려받기', '사용자가 채팅 옆 파일 탐색기에서 결과 파일을 내려받습니다.', 'w_ui w_pane w_tapi w_tws', 'event', '정책자료_요약.xlsx / 정책분석보고서.hwpx', '채팅 화면 → 파일 탐색기 → Open Terminal 연결 → 작업 폴더']
  ],
  explain: [
    "사용자가 Open WebUI 채팅에서 Open Terminal 머신을 고르고 정책자료 파일 4개를 첨부합니다. 파일은 Open WebUI 서버를 거쳐 머신의 작업 폴더에 저장됩니다.\nOpenCode는 내 컴퓨터 폴더를 바로 읽지만, Open WebUI는 브라우저로 쓰는 서버 프로그램이라 파일을 먼저 올려야 합니다. 작업은 내 PC가 아니라 별도 컨테이너(Open Terminal)에서 일어납니다.",
    "요청 문장이 Open WebUI 서버에 도착하면, 먼저 누가 보냈는지 로그인 정보로 확인합니다.\n여러 사람이 한 서버를 같이 쓰므로, 이 사용자가 속한 그룹에 어떤 모델·도구·기능이 허용되는지도 여기서 정해집니다. OpenCode에는 이런 사용자 구분이 없습니다.",
    "같은 채팅에서 앞서 주고받은 내용을 서버 데이터베이스에서 꺼내 '대화 기록(단기 기억)'을 채웁니다.\n기록이 서버에 있으므로 사무실 PC에서 시작한 채팅을 다른 기기에서 열어도 이어집니다.",
    "관리자가 화면에서 미리 만들어 둔 '모델 설정'을 읽습니다. 기반 모델, 시스템 프롬프트, 켤 기능, 연결할 스킬과 지식이 한 묶음으로 저장되어 있습니다.\nOpenCode는 폴더의 AGENTS.md 파일에서 지침을 읽지만, Open WebUI는 이 모델 설정의 시스템 프롬프트가 업무 지침 역할을 합니다. 사용자는 이 모델을 골라 쓰기만 합니다.",
    "사용자가 메모리를 켜 두었다면 메모를 붙입니다. 사용자에 대한 'User' 메모는 매번, 주제별 'Context' 메모는 대화와 관련 있을 때만 정해진 분량 안에서 들어갑니다.\nOpenCode는 이런 자동 메모리 대신 지침 파일을 사람이 고쳐 기억을 남깁니다.",
    "쓸 수 있는 스킬의 이름과 한 줄 설명만 숨겨진 목록으로 붙입니다. 본문은 모델이 필요하다고 판단할 때 읽으므로 처음 요청이 짧게 유지됩니다.\n스킬은 Workspace 화면에서 만든 것과 Open Terminal 머신에 둔 것이 함께 보입니다.",
    "모델에게 보여 줄 도구를 모읍니다. Open WebUI 내장 도구(메모리·첨부 파일·지식·할 일 등)와 Open Terminal의 명령·파일 도구가 들어갑니다.\n도구는 인스턴스 설정, 모델의 도구 범주, 사용자 권한을 모두 통과해야 목록에 들어갑니다. OpenCode가 명령을 실행할 때마다 승인을 묻는 것과 달리, 쓸 수 있는 도구를 미리 정해 두는 방식입니다.",
    "대화 기록과 조립한 컨텍스트를 모델 서버로 보냅니다. 모델 서버는 기관 안의 GPU 서버일 수도, 외부 API일 수도 있습니다.\n모델은 이제 할 일, 쓸 수 있는 도구, 스킬 이름을 압니다. 아직 문서 내용은 모릅니다.",
    "모델이 '한글 보고서를 만들려면 hwpx-report 스킬이 필요하다'고 판단해 스킬 읽기 도구를 부릅니다.\n이 스킬은 Open Terminal 머신에 생성기·템플릿과 함께 둔 것이라, Open WebUI가 머신에서 SKILL.md를 읽어 옵니다.",
    "모델이 터미널 명령 도구로 작업 폴더의 파일 목록을 요청합니다. 요청은 Open WebUI 서버를 거쳐 API 키로 Open Terminal 머신에 전달되고, 머신의 셸이 실제로 명령을 실행합니다.\nOpenCode에서는 같은 명령이 내 컴퓨터에서 바로 실행되지만, 여기서는 서버 두 개를 거칩니다.",
    "파일 목록과 스킬 본문을 대화 기록에 붙이고 모델을 다시 부릅니다.\n'도구 요청 → 실행 → 결과를 붙여 다시 호출'하는 반복은 Open WebUI 백엔드가 맡습니다. 이 반복은 함수 호출 방식이 Native일 때 동작합니다.",
    "모델이 PDF·워드·한글·엑셀에서 글자와 표를 꺼내는 파이썬 코드를 작업 폴더에 저장하고 실행합니다.\n필요한 라이브러리가 머신에 없으면 모델이 설치 명령도 실행할 수 있습니다. 모두 별도 컨테이너 안에서 일어나므로 사용자 PC에는 영향이 없습니다.",
    "실행 결과가 대화 기록에 들어옵니다. 출력이 아주 길면 끝부분만 들어오고, 모델은 필요하면 결과 파일을 다시 읽습니다.\n오래 걸리는 명령은 모델의 호출이 끝나도 계속 돌고, 끝나면 결과가 채팅에 들어와 다음 답을 시작합니다.",
    "모델이 추출한 내용을 읽고 문서마다 요약과 정책과제를 정리합니다.\n이 정리는 아직 모델의 답 안에만 있고, 파일로 남기려면 다음 단계에서 저장해야 합니다.",
    "긴 일이라 모델이 할 일 목록 도구로 계획을 체크리스트로 적어 둡니다. 사용자는 채팅 화면에서 몇 개가 끝났는지 실시간으로 봅니다.\n할 일 목록은 이 채팅에 저장됩니다.",
    "모델이 요약을 엑셀로 바꾸는 코드를 써서 머신에서 실행합니다. openpyxl이 정책자료_요약.xlsx를 작업 폴더에 만듭니다.",
    "모델이 기관 보고서 서식이 궁금해 지식 검색 도구를 부릅니다. 관리자가 올려 둔 '보고서 서식' 지식 베이스에서 관련 조각 두 개를 찾아 대화 기록에 넣습니다.\n지식 베이스는 올릴 때 글자 추출과 색인을 미리 해 두므로, 검색은 문서 전체가 아니라 관련 조각만 돌려줍니다. OpenCode 기본 구성에는 이런 문서 색인이 없습니다.",
    "모델이 요약, 스킬의 작성 순서, 서식 규칙을 합쳐 보고서 본문을 쓰고 report.json으로 저장합니다.",
    "스킬에 적힌 대로 머신에 있던 기존 생성기를 실행합니다. 템플릿에 본문과 표를 넣어 정책분석보고서.hwpx를 만듭니다.\n생성기와 템플릿이 Open Terminal 머신에 있어야 이 단계가 됩니다. OpenCode는 내 PC에 있으면 됩니다.",
    "검사 스크립트로 엑셀을 다시 열고 한글 파일 구조를 확인합니다. 검사 결과를 대화 기록에 넣습니다.",
    "검사에서 문제가 나오면 모델이 오류 내용을 보고 코드를 고쳐 다시 실행합니다. 문제가 없으면 이 단계는 건너뜁니다.",
    "사용자가 메모리를 켜 두었다면, 모델이 다음 채팅에도 쓸 정보를 메모리 도구로 저장합니다. 예를 들어 '정책기획팀 보고서는 개조식' 같은 메모입니다.\n사용자는 설정 화면에서 메모를 보고 고치거나 지울 수 있습니다.",
    "더 부를 도구가 없으면 반복을 끝내고, 답변을 화면에 보냅니다. 채팅 전체는 서버 데이터베이스에 저장됩니다.",
    "사용자가 채팅 옆 파일 탐색기에서 Open Terminal 작업 폴더를 열고 엑셀과 한글 파일을 내려받습니다.\n결과 파일은 내 PC가 아니라 머신에 있으므로 내려받기가 마지막 단계입니다."
  ],
  info: {
    w_ui: { k: '코드 (웹 화면)', file: 'src/routes, src/lib/components 아래 Svelte 파일', size: '파일 수백 개 · 합계 수만 줄', who: 'Open WebUI 개발자', parts: ['채팅 입력창·첨부 버튼', '답변·도구 실행 카드 스트리밍 표시', '모델 선택, + 메뉴(스킬·기능 켜기)', '설정·관리자 화면'], task: '요청을 쓰고 진행 카드와 할 일 진행을 지켜봅니다.', lang: '화면 구성 (개념)', sample: '[모델 선택: 정책분석 도우미 ▾]  [머신: 정책-터미널 ▾]\n─────────────────────────────\n사용자: 정책자료를 읽고 엑셀과 한글 보고서를 만들어줘\n▸ 명령 실행  ls /home/user/정책자료   (완료)\n▸ 할 일 3/6\n─────────────────────────────\n[+]  [메시지 입력…]                [전송]', cmp: 'OpenCode는 내 PC 명령창(TUI)이나 개인용 화면이고, Open WebUI는 여러 사용자가 브라우저로 접속하는 웹 서비스입니다.' },
    w_up: { k: '코드 + 설정', file: '첨부 업로드 처리와 머신별 Chat Uploads 설정', size: '코드 수백 줄 + 설정 항목', who: '관리자(첨부 방식 설정)', parts: ["'기본': 서버가 글자 추출 후 검색 또는 전체 전달", "'파일 시스템': 머신 작업 폴더에 저장하고 경로만 전달", '파일 크기·형식 제한'], task: "'파일 시스템' 방식으로 원본 4개를 머신 작업 폴더에 둡니다.", lang: '설정 예시 (Machines › 고급)', sample: 'Chat Uploads: Filesystem\nWorking Directory Context: 켬\n→ 첨부 파일이 /home/user/정책자료/ 에 생기고\n  모델은 파일 경로를 받습니다.', cmp: 'OpenCode는 이미 내 PC에 있는 폴더를 바로 읽으므로 업로드 단계가 없습니다.' },
    w_pane: { k: '코드 (웹 화면)', file: '파일 탐색기·터미널 창 컴포넌트', size: '파일 수십 개', who: 'Open WebUI 개발자', parts: ['머신 작업 폴더 목록·미리보기', '파일 올리기·내려받기', '명령 실행 화면 보기(읽기 전용)'], task: '결과 엑셀·한글 파일을 내려받습니다.', lang: '화면 구성 (개념)', sample: '/home/user/정책자료\n├─ 정책.pdf\n├─ extract_docs.py\n├─ 정책자료_요약.xlsx   [내려받기]\n└─ 정책분석보고서.hwpx  [내려받기]', cmp: 'OpenCode는 결과가 내 PC 폴더에 바로 생기므로 따로 내려받지 않습니다.' },
    w_pyo: { k: '프로그램 (브라우저 안)', file: 'Pyodide(WebAssembly 파이썬)', size: '내려받는 실행 파일 수십 MB', who: 'Pyodide 프로젝트 · 관리자가 켬', parts: ['브라우저 안 파이썬 실행기', '정해진 패키지 묶음', '사용자별 브라우저 격리'], task: '이번 시나리오는 Open Terminal을 쓰므로 이 경로는 쓰지 않습니다. 머신을 고르지 않으면 이쪽이 기본입니다.', lang: '실행 위치 비교', sample: 'Pyodide(기본)  : 사용자 브라우저, 정해진 패키지\nJupyter(구형) : 관리자가 운영하는 공유 서버\nOpen Terminal : 별도 머신, 아무 패키지나 설치', cmp: 'OpenCode는 내 PC의 파이썬을 그대로 씁니다.' },
    w_auth: { k: '코드 + DB 설정', file: '사용자·그룹·권한 테이블과 관리자 화면', size: '권한 항목 수십 개', who: '관리자', parts: ['로그인(계정·SSO)', '그룹별 기능 권한(features.*)', '모델·도구·지식 접근 범위'], task: '이 사용자가 메모리, 첨부, 터미널 도구를 쓸 수 있는지 정합니다.', lang: '권한 설정 예시 (개념)', sample: '그룹: 정책기획\n  모델: 정책분석 도우미 ✓\n  features.memories ✓\n  chat.file_upload ✓\n  하위 에이전트 ✗', cmp: 'OpenCode는 한 사람이 자기 PC에서 쓰므로 사용자·그룹 권한이 없습니다.' },
    w_api: { k: '코드 (서버 프로그램)', file: 'backend/open_webui/main.py, routers/', size: '파일 수십 개 · 합계 수만 줄', who: 'Open WebUI 개발자', parts: ['채팅 요청 경로', '파일·지식·모델 관리 경로', '로그인 토큰 확인'], task: '요청을 받아 채팅 처리로 넘깁니다.', lang: '서버 코드 모양 (개념)', sample: '@router.post("/api/chat/completions")\nasync def chat(form, user=Depends(get_verified_user)):\n    return await process_chat(form, user)', cmp: '역할은 OpenCode의 요청 접수와 같습니다. 다만 여러 사용자의 요청을 동시에 받습니다.' },
    w_db: { k: 'DB', file: 'webui.db(SQLite) 또는 PostgreSQL', size: '테이블 수십 개', who: '프로그램이 기록 · 관리자가 백업', parts: ['채팅(메시지·도구 결과)', '사용자·그룹', '모델 설정·스킬·메모리 목록'], task: '이번 채팅과 할 일 목록을 저장합니다.', lang: '저장 모양 (개념)', sample: 'chat  : id, user_id, title, messages(JSON)\nuser  : id, name, role, groups\nskill : id, name, content(SKILL.md)', cmp: 'OpenCode는 한 사람의 대화를 내 PC에 저장하고, Open WebUI는 모든 사용자의 데이터를 서버 DB 하나에 모읍니다.' },
    w_cfg: { k: '설정 (화면에서 저장)', file: 'Workspace › Models에서 만든 모델 항목(DB 저장)', size: '설정 항목 수십 개', who: '관리자 또는 사용자', parts: ['기반 모델과 시스템 프롬프트', '기능: 내장 도구, 함수 호출 방식', '내장 도구 범주 켜고 끄기', '연결한 스킬·지식·기본 기능'], task: '정책분석 도우미 모델에 지침·스킬·지식을 묶어 둡니다.', lang: '설정 예시 (개념)', sample: '이름: 정책분석 도우미\n기반 모델: 사내 LLM\n시스템 프롬프트:\n  - 원본 파일 수정 금지\n  - 보고서는 ~임/~됨 문체\n함수 호출: Native\n내장 도구: 메모리 ✓ 파일 ✓ 지식 ✓ 스킬 ✓\n스킬: hwpx-report   지식: 보고서 서식', cmp: 'OpenCode의 AGENTS.md(업무 지침)와 설정 파일 역할을 화면 설정 하나가 맡습니다. 파일을 고치는 대신 관리자가 화면에서 바꿉니다.' },
    w_skill: { k: '문서 (DB에 저장)', file: 'Workspace › Skills 항목 (SKILL.md 내용)', size: '스킬 하나당 수십~수백 줄', who: '업무 담당자·관리자', parts: ['이름과 한 줄 설명', '작업 순서·규칙 본문', '모델에 연결 또는 채팅에서 $로 선택'], task: '데이터 요약 규칙 같은 공용 스킬을 둡니다.', lang: '스킬 예시 (Markdown)', sample: '---\nname: data-summary\ndescription: 표 요약 규칙\n---\n- 문서마다 핵심 3줄\n- 출처 파일명을 함께 적음', cmp: 'OpenCode는 폴더의 SKILL.md 파일을 읽고, Open WebUI는 화면에서 만든 스킬을 서버에 저장해 여러 모델이 같이 씁니다.' },
    w_kb: { k: '데이터 (문서 묶음 + 색인)', file: 'Workspace › Knowledge 컬렉션', size: '문서 수십~수천 개', who: '관리자·업무 담당자', parts: ['원본 문서', '추출한 글자 조각', '검색용 색인(벡터)'], task: "'보고서 서식' 지식에서 서식 규칙을 찾습니다.", lang: '구성 예시', sample: "지식: 보고서 서식\n├─ 보고서_작성요령.pdf\n├─ 표기규칙.hwpx\n└─ 결재양식_안내.docx\n→ 조각 412개, 색인 완료", cmp: 'OpenCode 기본 구성에는 문서를 미리 색인해 두는 지식 베이스가 없습니다.' },
    w_ctx: { k: '코드 (서버 미들웨어)', file: '채팅 처리 미들웨어', size: '파일 몇 개 · 수천 줄', who: 'Open WebUI 개발자', parts: ['시스템 프롬프트 넣기', '메모리·스킬 목록·첨부 정보 붙이기', '도구 목록과 함께 요청 만들기'], task: '모델 설정, 메모리, 스킬 목록, 대화 기록을 한 요청으로 묶습니다.', lang: '조립 결과 모양 (개념)', sample: 'messages = [\n  {role: system, content: 시스템 프롬프트 + 메모리},\n  ...대화 기록,\n  {role: user, content: 요청 + 첨부 경로},\n  {role: tool, content: 스킬 목록(숨김)}\n]\ntools = [허용된 도구 정의]', cmp: '하는 일은 OpenCode와 같지만, 지침이 파일이 아니라 모델 설정에서 오고 메모리·지식 검색이 자동으로 붙습니다.' },
    w_tools: { k: '코드 + 도구 정의', file: '내장 도구 목록, 도구 서버·머신 연결', size: '도구 수십 개', who: 'Open WebUI 개발자 · 관리자가 연결', parts: ['내장 도구', '외부 도구 서버(MCP·OpenAPI)', 'Open Terminal 도구'], task: '이번 요청에 쓸 도구 정의를 모읍니다.', lang: '도구 정의 예시 (JSON)', sample: '{"name": "view_skill",\n "description": "스킬 본문 읽기",\n "parameters": {"name": "string"}}', cmp: 'OpenCode의 도구 등록과 같은 역할입니다.' },
    w_loop: { k: '코드 (서버 미들웨어)', file: '채팅 응답 처리 코드', size: '수천 줄', who: 'Open WebUI 개발자', parts: ['모델 호출', '도구 호출 실행과 결과 붙이기', '반복 종료 판단'], task: '도구 요청이 없을 때까지 반복합니다.', lang: '동작 모양 (의사코드)', sample: 'while True:\n    reply = call_model(messages, tools)\n    if not reply.tool_calls:\n        break\n    messages += run_tools(reply.tool_calls)', cmp: 'OpenCode의 반복 실행 관리자와 같은 역할입니다. Open WebUI에서는 함수 호출 방식이 Native일 때 이 반복이 돕니다.' },
    w_conn: { k: '코드 + 연결 설정', file: '관리자 설정 › 연결 (OpenAI 호환, Ollama)', size: '연결 항목 몇 개', who: '관리자', parts: ['모델 서버 주소·키', '모델 목록 불러오기', '요청 형식 맞추기'], task: '사내 LLM 서버로 요청을 보냅니다.', lang: '연결 설정 예시', sample: 'OpenAI 호환 API\n  URL: http://llm.internal:8000/v1\n  키: (서버에만 저장)\nOllama\n  URL: http://gpu-01:11434', cmp: 'OpenCode의 모델 연결과 같은 역할입니다.' },
    w_stm: { k: '데이터 (서버 DB)', file: '채팅 항목의 messages', size: '대화마다 수십~수백 개 메시지', who: '프로그램이 기록', parts: ['사용자 요청', '모델 답변·도구 호출', '도구 결과'], task: '파일 목록, 추출 결과, 검사 결과가 차례로 쌓입니다.', lang: '저장 모양 (개념)', sample: 'user: 정책자료를 읽고 …\nassistant: (명령 실행 요청) ls …\ntool: 정책.pdf, 업무계획.hwpx …\nassistant: (명령 실행 요청) python extract_docs.py', cmp: '역할은 OpenCode의 단기 기억과 같습니다. 서버 DB에 있어 다른 기기에서도 이어 볼 수 있습니다.' },
    w_gate: { k: '코드 + 설정', file: '도구 허용 판단 코드와 권한 설정', size: '수백 줄 + 설정 항목', who: '관리자', parts: ['인스턴스 기능 켜짐 여부', '모델의 내장 도구 범주', '사용자의 기능 권한'], task: '이 사용자에게 허용된 도구만 모델에 보이게 합니다.', lang: '판단 순서 (개념)', sample: '도구가 보이려면\n  1. 인스턴스에서 기능이 켜져 있고\n  2. 모델의 해당 도구 범주가 켜져 있고\n  3. 사용자가 그 기능 권한을 가져야 함', cmp: 'OpenCode는 명령을 실행할 때마다 사용자에게 승인을 묻습니다. Open WebUI는 쓸 수 있는 도구를 관리자 설정과 권한으로 미리 정합니다.' },
    w_parse: { k: '코드 (서버 미들웨어)', file: '응답 처리 코드', size: '수백 줄', who: 'Open WebUI 개발자', parts: ['답변 글자와 도구 호출 나누기', '도구 이름·인자 꺼내기', '도구 실행 카드 만들기'], task: '모델의 명령 실행 요청을 꺼냅니다.', lang: '응답 모양 (JSON)', sample: '{"tool_calls": [{"name": "run_command",\n  "arguments": {"command": "python make_excel.py"}}]}', cmp: 'OpenCode의 응답 해석과 같은 역할입니다.' },
    w_sub: { k: '내장 도구', file: 'delegate_task', size: '-', who: '관리자가 켬(기본 꺼짐)', parts: ['두 번째 에이전트에게 일 맡기기', '결과를 받아 이어 쓰기'], task: '문서가 많으면 나눠 맡길 수 있습니다. 이번 시나리오에서는 쓰지 않습니다.', lang: '호출 예시', sample: 'delegate_task(\n  task="회의록 10개를 각각 3줄로 요약")', cmp: 'OpenCode의 작업 위임과 같은 역할입니다.' },
    w_files: { k: '코드 (서버)', file: '첨부 파일 처리 코드', size: '수천 줄', who: 'Open WebUI 개발자', parts: ["'기본': 글자 추출 → 검색 또는 전체 전달", "'파일 시스템': 머신 경로만 전달", '첨부 파일 검색 도구'], task: "'파일 시스템' 방식이라 경로만 모델에 알려 줍니다.", lang: '두 방식 비교', sample: "기본        : 파일 → 글자 추출 → 조각 검색 → 모델\n파일 시스템 : 파일 → 머신 작업 폴더 → 경로만 모델\n             → 모델이 터미널 도구로 직접 읽음", cmp: 'OpenCode에는 첨부 파일을 서버가 대신 읽어 주는 단계가 없습니다.' },
    w_skillrd: { k: '내장 도구', file: 'list_available_skills, view_skill, read_skill_file', size: '-', who: 'Open WebUI 개발자', parts: ['스킬 이름·설명 목록', '필요할 때 본문 읽기(기본 2만 자까지)', '긴 스킬은 나눠 읽기'], task: 'hwpx-report 스킬 본문을 읽습니다.', lang: '호출 예시', sample: "view_skill('hwpx-report')\n→ {name, description, content, resources}", cmp: 'OpenCode의 스킬 불러오기와 같은 방식(목록 먼저, 본문은 필요할 때)입니다.' },
    w_stream: { k: '코드 (서버 → 브라우저)', file: '스트리밍 응답 처리', size: '수백 줄', who: 'Open WebUI 개발자', parts: ['답변 글자 조각', '도구 실행 카드 상태', '할 일 진행'], task: '진행 상황과 최종 답변을 화면에 보냅니다.', lang: '전달 모양 (개념)', sample: 'event: 도구 실행 시작 run_command\nevent: 도구 실행 완료\ndata: "엑셀 파일을 만들었습니다…"', cmp: 'OpenCode의 진행 상황 전달과 같은 역할입니다.' },
    w_todo: { k: '내장 도구', file: 'write_todos', size: '-', who: 'Open WebUI 개발자', parts: ['계획을 체크리스트로 저장', '상태: 대기·진행 중·완료·취소', '채팅 화면에 진행 수 표시'], task: '추출·요약·엑셀·보고서·검증 계획을 적습니다.', lang: '호출 예시', sample: 'write_todos([\n  {"text": "엑셀 만들기", "status": "in_progress"},\n  {"text": "한글 보고서", "status": "pending"}])', cmp: 'OpenCode의 할 일 도구와 비슷합니다. 이 그림의 OpenCode 쪽에는 따로 그리지 않았습니다.' },
    w_llm: { k: '모델', file: '사내 GPU 서버의 모델 또는 외부 API', size: '-', who: '모델 개발사 · 기관이 운영', parts: ['요청 이해', '도구 선택', '요약·코드·보고서 작성'], task: '계획, 코드, 요약, 보고서 본문을 만듭니다.', lang: '입출력 예시', sample: '입력: 지침 + 대화 기록 + 도구 목록\n출력: 도구 호출 요청 또는 답변', cmp: 'OpenCode와 같은 역할입니다.' },
    w_mem: { k: '데이터 (메모 목록)', file: '설정 › 개인화 › 메모리', size: '메모 수십 개 · 종류별 2,000자까지 요청에 들어감', who: '사용자 · 모델(Native 방식에서)', parts: ['User 메모: 매번 들어감', 'Context 메모: 관련 있을 때만', '경로로 묶기(예: work/report)'], task: '보고서 문체 선호를 읽고, 끝에 새 메모를 저장합니다.', lang: '메모 예시', sample: '[User]    보고서는 개조식을 선호함\n[Context] work/report: 표 번호는 <표 1> 형식', cmp: 'OpenCode는 자동 메모리 대신 AGENTS.md 같은 지침 파일을 사람이 고칩니다.' },
    w_vec: { k: 'DB (검색 색인)', file: '벡터 DB(기본 내장, 외부 DB 연결 가능)', size: '조각 수천~수십만 개', who: '프로그램이 만듦 · 관리자가 설정', parts: ['글자 조각', '조각의 의미 벡터', '출처 문서 정보'], task: '보고서 서식 조각 2개를 찾습니다.', lang: '검색 모양 (개념)', sample: "질문: 보고서 표 번호 규칙\n→ 표기규칙.hwpx 3번째 조각 (가까움 0.82)\n→ 보고서_작성요령.pdf 12번째 조각 (0.79)", cmp: 'OpenCode 기본 구성에는 문서 색인이 없습니다.' },
    w_btools: { k: '코드 (서버 안 도구)', file: 'Open WebUI 내장 도구 묶음', size: '도구 수십 개', who: 'Open WebUI 개발자 · 관리자가 범주를 켬', parts: ['메모리: search_memories, update_memory', '첨부 파일: query_chat_files 등', '지식 검색, 웹 검색, 할 일, 스킬'], task: '지식 검색과 메모리 저장에 씁니다.', lang: '범주 예시', sample: '메모리       search_memories, update_memory\n첨부 파일    list_chat_files, query_chat_files\n지식 베이스  지식 검색 도구\n할 일        write_todos', cmp: 'OpenCode에는 메모리·지식 검색 같은 내장 도구가 없고, 파일·명령 도구가 중심입니다.' },
    w_mcp: { k: '외부 프로그램', file: 'MCP 서버, OpenAPI 도구 서버', size: '서버마다 다름', who: '도구 제공자 · 관리자가 연결', parts: ['도구 목록 제공', '도구 실행', '결과 반환'], task: '이번 작업에는 쓰지 않습니다.', lang: '연결 예시', sample: '도구 서버: http://law-mcp.internal/mcp\n도구: search_law, get_article', cmp: 'OpenCode도 MCP 서버를 연결해 씁니다. 같은 역할입니다.' },
    w_extract: { k: '프로그램 (추출 엔진)', file: '기본 추출기 또는 Docling·외부 추출 서버', size: '-', who: '관리자가 고름', parts: ['PDF·워드·한글 등에서 글자 추출', '표 구조 읽기', '조각 나누기'], task: '지식 베이스를 만들 때 서식 문서의 글자를 뽑아 두었습니다.', lang: '설정 예시', sample: '문서 추출 엔진: Docling\n조각 크기: 1000자, 겹침 100자', cmp: 'OpenCode는 추출 엔진이 따로 없고, 모델이 파이썬 코드로 직접 읽습니다.' },
    w_tcmd: { k: '도구 (머신 연결)', file: 'Open Terminal이 제공하는 명령·파일 도구', size: '도구 여러 개', who: 'Open Terminal 개발자', parts: ['명령 실행', '파일 읽기·쓰기', '오래 걸리는 명령 이어 받기'], task: '파일 목록, 추출, 엑셀, 한글 생성 명령을 보냅니다.', lang: '호출 예시 (개념)', sample: 'run_command("python make_excel.py")\nwrite_file("report.json", …)', cmp: 'OpenCode의 명령 실행·파일 쓰기 도구와 하는 일은 같지만, 내 PC가 아니라 별도 머신에서 실행됩니다.' },
    w_tapi: { k: '연결 설정 + API', file: '관리자 설정 › 연동 › Machines', size: '연결 항목 몇 개', who: '관리자', parts: ['머신 주소', 'API 키(서버에만 저장)', '첨부 방식·작업 폴더 설정'], task: 'Open WebUI 서버와 머신 사이에 명령과 파일을 주고받습니다.', lang: '연결 설정 예시', sample: 'URL: http://open-terminal:8000\n이름: 정책-터미널\nAPI 키: (서버에만 저장)\nChat Uploads: Filesystem', cmp: 'OpenCode는 한 프로그램 안에서 바로 명령을 실행하므로 이런 연결이 없습니다.' },
    w_tws: { k: '폴더 (머신 안)', file: '/home/user/정책자료', size: '-', who: '사용자(첨부)·모델(결과)', parts: ['첨부 원본', '중간 파일(추출 결과, report.json)', '결과 파일(xlsx, hwpx)'], task: '원본과 결과물이 모두 여기에 있습니다.', lang: '폴더 모양', sample: '/home/user/정책자료\n├─ 정책.pdf  업무계획.hwpx  예산.xlsx  회의록.docx\n├─ extract_docs.py  extracted.json\n├─ 정책자료_요약.xlsx\n└─ 정책분석보고서.hwpx', cmp: 'OpenCode는 내 PC 폴더, Open WebUI는 머신(컨테이너) 안 폴더입니다. 여러 사용자가 한 머신을 쓰면 사용자별로 폴더를 나눠야 합니다.' },
    w_tsh: { k: '프로그램 (머신 안)', file: '셸, Python', size: '-', who: '운영체제 · 관리자가 이미지 구성', parts: ['명령 실행', '파이썬 실행', '오래 걸리는 명령 유지'], task: '추출·엑셀·한글 생성 스크립트를 실행합니다.', lang: '실행 예시', sample: '$ python extract_docs.py\n정책.pdf … 완료\n업무계획.hwpx … 완료', cmp: 'OpenCode는 내 PC 셸에서, Open WebUI는 머신의 셸에서 실행합니다. 사용자 PC 파일에는 닿지 않습니다.' },
    w_tlib: { k: '라이브러리', file: 'PyMuPDF, python-docx, openpyxl 등', size: '-', who: '라이브러리 개발자 · 필요하면 모델이 설치', parts: ['문서 읽기', '엑셀 쓰기', '표 처리'], task: '원본 글자 추출과 엑셀 생성에 씁니다.', lang: '사용 예시 (Python)', sample: 'import fitz, openpyxl\ntext = fitz.open("정책.pdf")[2].get_text()\nwb = openpyxl.Workbook(); wb.save("정책자료_요약.xlsx")', cmp: 'OpenCode와 같은 라이브러리입니다. 설치 위치만 머신입니다.' },
    w_thwp: { k: '코드 + 템플릿', file: 'generate_hwpx.py, 보고서_템플릿.hwpx', size: '수백 줄 + 템플릿 1개', who: '기관 업무 담당자', parts: ['report.json 읽기', '템플릿에 본문·표 넣기', 'HWPX 저장'], task: '정책분석보고서.hwpx를 만듭니다.', lang: '실행 예시', sample: 'python generate_hwpx.py report.json\n→ 정책분석보고서.hwpx', cmp: 'OpenCode와 같은 생성기입니다. 머신에 미리 두어야 합니다.' },
    w_tskills: { k: '문서 (머신 안 파일)', file: '머신 안 skills/hwpx-report/SKILL.md', size: '수십~수백 줄', who: '업무 담당자', parts: ['작성 순서', '템플릿·생성기 위치', '문체 규칙'], task: '한글 보고서 작성 순서와 생성기 위치를 알려 줍니다.', lang: '스킬 예시 (Markdown)', sample: '---\nname: hwpx-report\ndescription: 기관 한글 보고서 작성\n---\n1. report.json 작성 (추진배경/현황/개선방안)\n2. python generate_hwpx.py report.json\n3. 표 번호는 <표 1> 형식', cmp: 'OpenCode의 스킬 파일과 내용은 같습니다. 위치가 내 PC가 아니라 머신이고, Open WebUI가 대신 읽어 줍니다.' },
    w_tagent: { k: '외부 프로그램 (선택)', file: '머신에 설치한 코딩 에이전트 CLI', size: '-', who: '관리자가 설치', parts: ['모델 목록에 에이전트로 표시', '머신 작업 폴더에서 일함', '도구 요청을 채팅에서 확인'], task: '이번 시나리오에서는 쓰지 않습니다.', lang: '지원 예시', sample: 'Codex, Claude Code, OpenCode, Gemini CLI 등\n→ 모델 선택 목록에 에이전트로 나타남', cmp: 'Open WebUI 안에서 OpenCode 같은 에이전트를 통째로 불러 쓸 수도 있습니다.' },
    w_infra: { k: '인프라', file: 'Docker 컨테이너 여러 개', size: '-', who: '기관 운영 담당', parts: ['Open WebUI 서버 컨테이너', 'Open Terminal 컨테이너(사용자별 분리 가능)', '모델 서버(GPU)', '기관 내부망'], task: '세 프로그램이 내부망에서 서로 연결됩니다.', lang: '구성 예시 (docker compose 개념)', sample: 'services:\n  open-webui:     # 제어 계층\n  open-terminal:  # 행동 계층, 사용자별 분리 권장\n  llm-server:     # GPU', cmp: 'OpenCode는 내 PC 하나에서 돕니다. Open WebUI는 여러 컨테이너로 나뉘고, 여러 사용자가 한 머신을 쓰면 사용자별 분리를 설정해야 합니다.' }
  }
};
