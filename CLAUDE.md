# VibeStack

AI 강사용 지침 사이트. 바이브코딩 스택 추천(`/`), AI 바이브코딩 교육과정 설계 보드(`/vibecoding/`), AI 업무활용 교육과정 설계 보드(`/curriculum/`) 세 페이지가 중심이고(그 밖에 `/browser/`·`/motion/`·`/ref/` 사전 페이지, 분류 모델 평가 지표 `/eval/`와 `/agent-atlas/` 구조도, RAG·맥락주입 안내 페이지 `/rag/`와 맥락주입 교재 `/rag/context-injection/`, 초크토크 도식 `/chalk/`), 헤더의 서비스 선택 메뉴(`.site-switch`)로 오간다. 빌드 도구 없는 정적 웹앱(Vanilla HTML/CSS/JS, ES 모듈)이고 Firebase는 Hosting만 쓴다(Firestore 규칙은 전부 차단). AI 과정 구성(`/ai`, OpenRouter 중계)과 MCP 서버(`/mcp`)는 Cloudflare Worker 하나(`worker/`)가 맡는다. 응답과 UI 문구는 한국어로 쓴다.

## 명령

- 로컬 실행: `npx serve .` (ES 모듈이라 `file://`로 열면 동작하지 않는다)
- Worker 검사: `node tests/mcp-worker.test.mjs`(MCP 도구), `node tests/ai-worker.test.mjs`(/ai 중계). 로컬 실행: `cd worker && npx wrangler dev`
- 시나리오 데이터 재생성: `node build-scenarios.js` → `scenarios-data.js` 갱신
- 보안 규칙 테스트(Java 21 필요): `firebase emulators:exec --only firestore --project demo-vibestack "node tests/firestore-rules.test.mjs"`

## 배포

- `main`에 push하면 GitHub Actions가 Firebase Hosting 운영 채널에 자동 배포한다.
- PR을 열면 미리보기 채널에 배포되고 URL이 PR 코멘트로 달린다.
- `firestore.rules`는 자동 배포 대상이 아니다. 바꾸면 `firebase deploy --only firestore:rules`를 수동으로 실행해야 한다.

## 코드 규칙

- 세 페이지의 헤더 구조(브랜드 · `.site-switch` · 섹션 링크 · 테마 버튼)를 같게 유지한다. 서비스 선택 메뉴 항목·주소·이름은 `shared/site-nav.js` 한 파일에만 둔다. 세 페이지는 빈 `<nav class="site-switch" data-site-nav="현재 id">`와 이 스크립트만 두고, 강의안 지도(별도 저장소 `cdsassj00/ai-lecure`, Vercel https://ai-lecture-iota.vercel.app/, `kg/map_template.html`)는 같은 파일을 운영 주소로 불러온다(기본 링크를 nav 안에 남겨 둠). 메뉴를 바꾸면 이 파일만 고쳐 배포한다. 항목마다 긴 이름·짧은 이름과 영어 이름을 둔다(`?lang=en`이면 영어). 항목이 많아 모든 폭에서 짧은 이름만 보이고(긴 이름은 링크 `title`), 메뉴는 남는 폭만 차지하고 모든 폭에서 한 줄을 유지한 채 옆으로 밀린다(현재 항목을 보이게 옮기고, 가려진 쪽 끝을 흐리게 하며, 넘칠 때만 양옆 화살표 버튼(`.ss-wrap`·`.ss-arrow`, 스크립트가 만듦)이 나타나고, 마우스 휠로도 민다). 섹션 링크(`.header-nav`)와 오른쪽 버튼은 줄어들지 않는다. 메뉴 항목을 늘려도 헤더가 넘치지 않는지 960·1100·1280px에서 확인한다.
- `browser/`(브라우저 능력 사전)와 `motion/`(모션·영상 능력 사전)은 Netlify(browser-senses-lab·browser-motion-lab)에서 옮겨 온 정적 사이트다. 빌드 없이 HTML을 직접 고친다. 페이지 사이 링크는 `/browser/...` 절대 주소이고, 확장자 없는 주소(`/browser/stack/br-001`)는 `firebase.json`의 `cleanUrls`로 열린다. `browser/libs/`는 오프라인 실습용 라이브러리·모델 파일이다(대부분 CDN 대체 경로가 있지만 `libs/ffmpeg`는 영상 자르기 실습에 꼭 필요). 이 두 사이트는 이 저장소가 원본이므로 Claude 채팅이나 Netlify에 따로 올리지 않는다. 체험 페이지는 `libs/`에 파일이 있는지 먼저 확인하고 없으면 CDN에서 받으므로, `firebase.json`에 "없는 주소를 index.html로 보내는" rewrite를 넣지 않는다(없는 파일이 404가 아니라 HTML로 와서 모델 열기가 실패한다). 없는 주소는 `404.html`을 보여 준다.
- `browser/stack/`과 `motion/`의 헤더(`.hdr .in`) 맨 앞에는 VibeStack 처음으로 가는 `.vs-home` 링크가 있다(모바일은 아이콘만). 페이지를 새로 옮겨 오면 이 링크도 넣는다.
- `ref/`(개발 자료 사전)는 공공업무 자동화 파이썬 라이브러리(`/ref/python/`)·자바스크립트 라이브러리(`/ref/javascript/`)·API 키 없음/키 필요(`/ref/api/`) 세 목록과 허브(`/ref/`)다. 화면은 `ref/ref.js`(필터·검색·카드)와 `ref/ref.css` 공용이고, 항목은 `ref/data-python.js`·`data-js.js`·`data-api.js`를 직접 고친다(필드 설명은 `ref/ref.js` 머리 주석). 항목을 넣을 때 패키지 이름은 PyPI·npm에서, 문서·요청 주소는 실제로 열리는지 확인한다. API 항목에 인증키 값을 넣지 않고, 키는 서버·서버리스 함수에 둔다는 안내를 유지한다. 영어판은 아직 없다.
- `agent-atlas/index.html`(에이전트 동작 구조도)은 사용자가 준 단일 HTML(Agent Runtime Atlas, 16:9 슬라이드 모드·SVG 도식)을 그대로 옮긴 페이지다. 원본 마크업·스크립트는 그대로 두고, 원본 스타일 뒤에 `agent-atlas/vs-theme.css`(사이트 토큰과 같은 값, 다크 기본·라이트 지원, 흐름선 애니메이션 끔)를 불러와 색만 덮어쓴다. 원본에 넣은 것: head의 테마 스크립트와 `vs-theme.css` 링크, 헤더 버튼 줄의 `.vs-home` 링크와 `#vsTheme` 테마 버튼, 맨 끝 테마 버튼 스크립트, 900px 미만에서는 16:9 슬라이드 모드로 시작하지 않게 한 `if(innerWidth>=900)toggle(true)`, 관점 버튼(`#scopes`)과 전문가 버튼을 감싼 `.vs-scope` 묶음('하네스 범위·정의' 이름표, `#vsIntroOpen` 정의 보기 버튼), 페이지를 열면 세 관점의 하네스 정의를 보여 주는 `#vs-intro` 대화상자와 그 스크립트('오늘 다시 보지 않기'는 `localStorage` `atlas_intro_hide`에 날짜 저장, '이 관점으로 보기'는 `#scopes` 버튼을 누름). 헤더 버튼 줄의 페이지 묶음 탭 줄(`<nav class="agent-nav" data-agent-nav="atlas">`)도 넣은 것이다. 그림과 단계는 사용자 요청으로 직접 고쳤다: 부품 `stm`(단기 기억)·`ltm`(장기 기억, 04-1 구역) 추가, 실행 엔진 칸을 컨텍스트 조립·단기 기억·도구 등록·모델 연결 / 반복·도구 호출 실행·응답 해석 / 단기 기억 줄이기·오류·권한·작업 위임 순으로 재배치, 단계 `S` 28개(도구 등록과 도구 호출을 나누고 도구 결과가 단기 기억에 쌓이는 흐름), 오른쪽 '이 단계에서 일어나는 일'은 단계별 쉬운 설명문 `EXPLAIN`(의사코드 아님, 합니다체)이다. 상자를 누르면 `#vs-node` 모달('부품 자세히 보기')이 열리고, 상자마다 형태(문서·코드·설정·DB·프로그램)·파일 모양·규모(대략 줄 수)·만들고 고치는 사람·안의 구성·생김새 예시는 `agent-atlas/node-info.js`의 `NODE_INFO`(부품 id별)에서 고친다(예시는 학습용 대표값이며 실제 제품 파일명·줄 수라고 쓰지 않는다). 단계를 바꾸면 `EXPLAIN`과 `update()`의 단계 묶음 경계(`index<8?…`)를 함께 고친다. 새 판을 받으면 파일을 바꾸고 이것들을 다시 넣는다. 3편 `agent-atlas/public/`(공공기관 에이전트 운용 방안: 서버에 모으기·각자 실행하기·브라우저에서 돌리기를 업무별로 섞어 쓰는 구조, 사용자의 CDSA 기술정책 연구노트를 쉽게 다시 정리)도 사이트 디자인 페이지로 직접 고친다(`public.css`, 업무 고르기 목록은 `public.js`의 `TASKS`). 전북AI 등 사례는 공개 자료로 확인되는 것만 적고 제안과 사실을 구분한다. 2편 `agent-atlas/sandbox/`(샌드박스·도커·컨테이너·이미지·볼륨, 샌드박스 서비스 정리)는 사이트 디자인 페이지로 직접 고친다(`sandbox.css`, 토큰만 사용). 서비스 목록은 요금·속도 수치를 적지 않고 공식 문서로 연결하며, 격리 방식은 출처가 있는 것만 적는다.
- 0편 `agent-atlas/overview/`(LLM에서 AI에이전트로의 확장, 개괄 슬라이드 15장)은 사용자가 준 강의안 HTML을 그대로 옮긴 페이지다. 원본 디자인·색·애니메이션·스크립트는 유지하고(글꼴만 사이트와 같은 Pretendard Variable로 바꾸고 굵기 800→700, 제목 자간을 사이트 기준으로 맞춤), 맨 위 `#vsbar`(VibeStack 처음으로·에이전트 묶음 탭 줄)와 그 높이만큼 무대를 내리는 `fit()` 수정만 넣었다. 새 판을 받으면 파일을 바꾸고 이 둘을 다시 넣는다.
- "에이전트는 어떻게 일을 하는가" 묶음(0편 `/agent-atlas/overview/`, 1편 `/agent-atlas/`, 2편 `/agent-atlas/sandbox/`, 3편 `/agent-atlas/public/`, 실습 `/agent-lab/`)은 같은 탭 줄로 오간다. 목록은 `agent-atlas/agent-nav.js`의 `PAGES` 한 곳에만 두고, 페이지에는 `<nav class="agent-nav" data-agent-nav="현재 id">`와 이 스크립트·`agent-nav.css`만 둔다.
- `agent-lab/`(브라우저 에이전트 실습)은 하네스(`lab.js`: 반복 관리·컨텍스트 조립·도구 연결·승인)와 파이썬 샌드박스(`py-worker.js`: Pyodide를 Web Worker에서 실행)가 브라우저 안에서 돌고, 모델 호출만 Worker `/agent`(`worker/src/agent.js`, 허용 모델 `AGENT_MODELS`, IP당 60초 15회)가 OpenRouter로 중계한다. 가상 작업 폴더는 글자 파일은 문자열, 이진 파일(엑셀 등)은 바이트로 둔다. openpyxl과 한글 파일용 python-hwpx(7.x, `doc.save()`)는 Pyodide 기본 묶음에 없어 `agent-lab/wheels/`의 wheel 파일을 micropip으로 설치한다(폐쇄망에서도 동작하도록 사이트에 함께 둠, 코드에 xlsx·hwpx가 보일 때만 설치). 예시 파일·과제(정리·찾기·요약·CSV·엑셀·한글)와 형식별 안내서 `skills/hwpx.md`는 `workspace.js`. 글자 파일은 BOM을 지우지 않는다(CSV `utf-8-sig`). Worker를 바꾸면 `node tests/agent-worker.test.mjs`를 통과시킨다.
- `rag/index.html`은 외부 RAG 실험실 두 곳(rag-principles-lab-kr.netlify.app, rag-lab.pages.dev)과 맥락주입 교재로 가는 카드 페이지다. `rag/context-injection/index.html`은 생성 파일이다. 사용자가 준 교재 원본(쪽 나눔 책 HTML)을 `python3 scripts/build-context-injection.py <원본.html>`로 변환하며, 본문은 원본 그대로 두고 스타일(`ci.css`, 토큰만 사용)과 목차·복사(`ci.js`)만 사이트에 맞춘다. 새 판을 받으면 직접 고치지 말고 이 스크립트를 다시 돌린다.
- `eval/`(분류 모델 평가 지표)는 TP·FP·FN·TN, 정확도·정밀도·재현율·F1, 임계값, ROC·AUC를 복지 위기가구 20행 가상 데이터로 설명하는 페이지다(`eval.js`의 `ROWS`, 계산 함수 `confusion`·`metrics`·`auc`는 DOM 없이 import 가능). 같은 화면의 슬라이더(`input.thr`)는 하나의 임계값을 함께 쓴다. 공공 사례 문구는 `index.html`을 직접 고친다.
- `chalk/`(초크토크 도식)는 신성진 강의 도식 아홉 편(AI·RAG·파이썬·HTML/CSS/JS·MCP·에이전트 하네스·파인튜닝·스킬·플러그인)과 허브(`chalk/index.html`, 사이트 디자인)다. `chalk/<편>/index.html`(주소는 스크립트의 `EDITIONS`)은 생성 파일이다. 원본 HTML을 `python3 scripts/build-chalk.py <원본 폴더>`로 옮기며, 손그림 도식은 색이 뜻을 가지므로 원본 디자인을 유지하고 좌표 반올림(용량 절반), 실습 랩 주소를 rag-lab.pages.dev로 통일, 맨 위 VibeStack·목록·이전/다음 줄 추가만 한다. 편을 추가하면 스크립트의 `EDITIONS`와 허브 카드(장 수는 각 편 표지의 '도식 N장')를 함께 고친다.
- 링크 미리보기(썸네일 카드): 모든 HTML의 `<!-- og:start -->`~`<!-- og:end -->` 블록(Open Graph·트위터 카드 태그)과 `og/*.jpg`(1200×630)는 `node scripts/build-og.mjs`가 만든다(제목은 `<title>`, 설명은 `meta description` → `p.sum` 순서로 가져오고 없으면 기본 문구). 블록은 직접 고치지 않는다. 페이지를 추가하거나 제목·설명을 바꾸거나 초크토크·맥락주입 교재를 다시 생성하면 이 스크립트를 다시 돌린다(태그만은 `--tags-only`).
- 세 페이지 헤더 맨 위(`.app-header` 첫 자식)에 https://cdsa.kr 로 가는 골드 배너 `.cdsa-banner`(높이 `--banner-h` 34px)를 둔다. 헤더가 고정이라 스크롤해도 보인다. 본문 위 여백·`scroll-margin`·고정 위치(`top`)는 `--header-h`만 쓰지 말고 `calc(var(--header-h) + var(--banner-h) + …)`로 계산한다. 배너 색은 `--banner-*` 토큰에 둔다.
- 두 교육과정 보드는 `curriculum/board.js` 공용 엔진을 쓴다. 보드별 축·대상은 `curriculum/axes.js`, `vibecoding/axes.js`에서만 바꾼다(보드 화면과 MCP 서버가 함께 읽는다). 데이터 연결·저장 키는 `curriculum/curriculum.js`, `vibecoding/vibecoding.js`에 둔다.
- `worker/`는 Cloudflare Worker다(`/mcp` 교육과정 데이터 MCP 서버, 읽기 전용). 데이터 파일을 직접 import해 배포할 때 묶으므로 데이터·축 파일은 DOM 없이 import되는 순수 모듈로 유지한다. 도구를 바꾸면 `node tests/mcp-worker.test.mjs`를 통과시킨다. MCP 사용자는 사이트 용어를 모른다. 과정 설계는 `design_course`가 요청 문장을 그대로 받아 한 번에 끝내게 하고(해석 규칙은 `parseRequest`), 도구 설명·결과는 L1·S1 같은 표기를 풀어 쓴다. 출력은 들여쓰기 없는 JSON으로 짧게 유지한다. `main`에서 Worker·데이터 파일이 바뀌면 GitHub Actions가 Worker를 배포한다(Secret `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`).
- AI 과정 구성은 `curriculum/ai-planner.js`(프롬프트 조립·응답 검사·대화상자)와 `curriculum/ai-config.js`(Worker 주소)에 두고, 모델 호출은 Worker `/ai`(`worker/src/ai.js`)가 OpenRouter로 중계한다. OpenRouter 키는 Worker 비밀값 `OPENROUTER_API_KEY`에만 두고 코드·브라우저에 넣지 않는다. 모델 이름은 `worker/wrangler.toml`의 `OPENROUTER_MODEL`에서 바꾼다. `/ai`는 허용한 사이트 주소에서 온 요청만 받는다. 모델이 고른 모듈 id·망 환경·일수는 `checkPlan()`으로 검사한 뒤에만 과정표에 넣는다. 프롬프트 복사·응답 붙여넣기 대체 경로를 유지한다.
- 교육과정 데이터는 `curriculum/data.js`, `vibecoding/data.js`를 직접 고친다(생성 파일 아님). 보드 스타일은 `curriculum/curriculum.css`에 두되 색은 `style.css` 토큰에서만 가져온다.
- AI 업무활용 보드의 세로축은 난이도가 아니라 방법이다(난이도는 `g`). L1·L2는 기능이 아니라 쓰는 화면으로 나눈다. ChatGPT·Gemini·Claude·기관 LLM 챗과 로컬 LLM 대화창(Ollama·LM Studio·Msty) 안의 기능(딥리서치·에이전트 모드·프로젝트·커넥터·지식 베이스)은 L1, 다른 주소나 앱을 여는 전용 서비스(NotebookLM·Gamma·Genspark·전사 앱·브라우저 에이전트·오피스 내장 AI)는 L2, AI가 준 코드를 붙여 넣어 실행하고 실행 방법을 익히는 것(코드를 직접 짜지 않음. 코랩·API·Ollama 호출 포함)은 L3, 코딩에이전트로 구축은 L4. 행 이름(대화형·위임형·제작형·구축형)은 유지한다.
- 역량 모듈은 칸당 2~3개, 모듈당 실습 예시 5~8개, 공공·민간 적용 사례 2건씩을 기준으로 한다. 도구가 바뀌어도 이름이 유지되도록 모듈을 짓고, 기능·라이브러리 단위로 쪼개지 않는다. L2 모듈에는 폐쇄망 대안 `alt`(외부망 필요가 아닌 모듈)를 단다.
- 모듈 이름이 12자를 넘으면 매트릭스 칸에 보일 짧은 이름 `st`(12자 안팎)를 단다. 매트릭스는 기본 [간단히] 보기에서 `st`만, [자세히] 보기에서 전체 이름·예시 수·도구를 보여 준다.
- AI 바이브코딩 모듈에는 구성도 `fl`(외부 X · 박스 안 C · 사용자·화면 U 3열, 화살표 3~6개)을 단다. 형식은 `vibecoding/data.js` 머리 주석을 따른다.
- 메인 페이지 진단 규칙은 `diagnosis.js`에 둔다. 모듈 id는 `vibecoding/data.js`, 시나리오 id는 `build-scenarios.js`와 맞춘다. 보드 페이지는 `#m=모듈ID`로 들어오면 해당 모듈을 열고, `#plan=일차/일차&name=`(오전·오후 `;`, 모듈 `,`)으로 들어오면 과정표에 담는다(MCP `board_url`).
- `scenarios-data.js`는 생성 파일이다. 직접 고치지 말고 `build-scenarios.js`를 수정한 뒤 재생성한다.
- 메인 페이지의 용어·오류 메시지 사전 데이터는 `glossary-data.js`를 직접 고친다. `rel`은 다른 용어의 `t` 값, `m`은 `vibecoding/data.js` 모듈 id와 맞춘다. 용어 설명도 합니다체로 짧게 쓰고 비유를 쓰지 않는다.
- `index.html`의 id·class는 `app.js`가 참조한다. 마크업을 바꾸면 `app.js`의 `getElementById`와 템플릿 클래스를 함께 맞춘다.
- 데이터 파일에서 온 문자열도 속성값까지 포함해 `escapeHtml()`을 거쳐 `innerHTML`에 넣는다.
- 영어 화면: `?lang=en`(선택은 `localStorage` `app_lang`에 저장)이면 영어로 보여 준다. 언어 판단·전환 버튼은 `i18n.js`, 번역 원칙·용어표는 `docs/translation-guide.md`(해외 교육 담당자 대상, 한국 맥락은 짧게 풀어 씀)를 따른다. 한국어 데이터가 원본이고 영어는 id·용어별 덮어쓰기 파일에 둔다: 보드 `curriculum/data.en.js`·`vibecoding/data.en.js`(실제 번역은 `*/en/modules-a.js`·`modules-b.js`), 축 `*/axes.en.js`, 도구 태그 `curriculum/tools.en.js`, 보드 고정 문구 `curriculum/board-ui.en.js`, 메인 `main-ui.en.js`·`glossary-data.en.js`·`scenarios-data.en.js`·`diagnosis.en.js`(진단 함수는 마지막 인자 `lang`). 고정 문구는 HTML에 `data-i18n` 키를 달고, JS 문구는 `L('한국어', 'English')`로 쓴다. 모듈·용어·시나리오를 추가하거나 고치면 영어 파일도 함께 고치고 `node scripts/check-en.mjs <data.js> <영어 파일>`로 검사한다. Worker(MCP)는 한국어 데이터만 쓴다.
- `firestore.rules`를 바꾸면 에뮬레이터 테스트를 먼저 통과시킨다. 다시 Firestore를 쓰게 되면 규칙과 테스트를 새로 설계한다.

## 디자인 규칙 (ssjsite 애플 다크 톤)

- 색·타이포는 `style.css` 상단 `:root` 토큰만 쓴다. 배경은 순수 블랙, 표면은 surf → tint → tint2 무채색 계단, 텍스트는 ink/body/mut/faint 4단계, 액센트는 iOS 블루와 골드 포인트.
- 애니메이션을 넣지 않는다. keyframes, 스크롤 리빌, 카운트업, 호버 시 이동·확대 효과를 쓰지 않고, 호버는 색·테두리 변화만 준다.
- UI에 이모지를 쓰지 않는다. 필요하면 `app.js`의 `ICONS`(SVG 라인 아이콘)나 색 칩, 색 점으로 표현한다.
- 문구는 합니다체로 짧고 담백하게 쓴다. 느낌표와 과장 표현(완벽, 100%, 초고속, 압도적, 차세대 등)을 피한다.
- 제목과 설명에 비유·은유·문학적 표현을 쓰지 않는다(예: "칸으로 설계합니다", "질문 다섯 개로 설계합니다"). 제목은 기능이나 대상을 그대로 적는다(예: "생성형 AI 교육과정 설계 보드", "업무 영역 × AI 활용 방법 매트릭스").
- 라이트 모드(`[data-theme="light"]`)와 모바일(640px 이하)도 함께 확인한다.
