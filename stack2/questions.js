/**
 * 스택추천2 Part B — 스무고개 질문
 * 답을 diagnosis.js가 받는 축(what/who/store/login/data/ai/net/method)으로 모은다.
 * when으로 불필요한 질문을 건너뛴다.
 */

/** @typedef {{ v:string, label:string, sub?:string, map?:Record<string,string> }} Opt */
/** @typedef {{ key:string, q:string, desc:string, when?:(a:Record<string,string>)=>boolean, options:Opt[] }} Q */

/** @type {Q[]} */
export const WIZ_QUESTIONS = [
  {
    key: 'where',
    q: '이 일은 어디에서 돌아가야 합니까?',
    desc: '실행 위치가 로컬·공유 화면·설치형을 가릅니다.',
    options: [
      { v: 'pc', label: '내 PC에서만', sub: '파일을 열거나 스크립트를 실행합니다.', map: { whatHint: 'file' } },
      { v: 'web_share', label: '주소로 여러 사람이 씀', sub: '브라우저에서 여는 화면·도구', map: { whatHint: 'web' } },
      { v: 'desktop', label: '설치형 프로그램', sub: '브라우저 없이 창으로 뜨는 프로그램', map: { what: 'desktop' } },
      { v: 'schedule', label: '정해진 시각에 자동 실행', sub: '수집·알림·배치 작업', map: { what: 'collect' } }
    ]
  },
  {
    key: 'who',
    q: '누가 씁니까?',
    desc: '사용자 범위에 따라 배포·로그인이 달라집니다.',
    options: [
      { v: 'me', label: '나 혼자', sub: '내 PC·내 브라우저만' },
      { v: 'team', label: '부서·기관 내부', sub: '동료와 주소나 파일로 공유' },
      { v: 'public', label: '외부 공개', sub: '국민·고객 누구나' }
    ]
  },
  {
    key: 'sensitive',
    q: '다루는 자료에 민감정보·비공개 자료가 있습니까?',
    desc: '밖으로 나가면 안 되면 망·모델 선택이 바뀝니다.',
    options: [
      { v: 'high', label: '많음 · 밖으로 나가면 안 됨', sub: '개인정보·수검·내부 기밀', map: { net: 'closed' } },
      { v: 'mid', label: '일부 있음 · 주의하면 됨', sub: '가명·내부 규정, 키는 서버에', map: { net: 'ext' } },
      { v: 'low', label: '공개해도 되는 자료 위주', sub: '공개 통계·안내문', map: { net: 'ext' } }
    ]
  },
  {
    key: 'net',
    q: '어떤 망에서 씁니까?',
    desc: '폐쇄망이면 외부 클라우드·CDN을 쓰기 어렵습니다.',
    when: a => a.sensitive !== 'high',
    options: [
      { v: 'ext', label: '외부망(인터넷 가능)', sub: '클라우드·외부 API 가능' },
      { v: 'closed', label: '폐쇄망·내부망', sub: '외부 서비스 반입 제한' }
    ]
  },
  {
    key: 'input',
    q: '주요 입력은 무엇입니까?',
    desc: '입력 형태가 도구 종류와 AI 기능을 가릅니다.',
    options: [
      { v: 'text', label: '글·메일·채팅', sub: '문의 문장, 규정 조항' },
      { v: 'table', label: '표·엑셀', sub: '정산, 목록, CSV' },
      { v: 'docimg', label: '문서·스캔·사진', sub: 'PDF, HWPX, 증빙 이미지' },
      { v: 'voice', label: '음성·녹음', sub: '회의, 상담 녹음' },
      { v: 'web', label: '웹·공개 페이지·API', sub: '공고, RSS, 포털' }
    ]
  },
  {
    key: 'output',
    q: '결과로 가장 필요한 것은 무엇입니까?',
    desc: '한 가지에 가깝게 고릅니다. 여러 개면 가장 핵심만.',
    options: [
      { v: 'summary', label: '요약·정리', sub: '긴 글을 짧게' },
      { v: 'extract', label: '항목 추출·채우기', sub: '기한·금액·필수칸' },
      { v: 'classify', label: '분류·우선순위', sub: '유형 나누기' },
      { v: 'search', label: '검색·유사 사례', sub: '규정·과거 건 찾기' },
      { v: 'generate', label: '초안·답변 생성', sub: '메일·보고서·안내문' },
      { v: 'alert', label: '알림·감시', sub: '조건이 되면 알려 주기' },
      { v: 'calc', label: '계산·취합·변환', sub: '합계, 병합, 형식 변환' }
    ]
  },
  {
    key: 'accuracy',
    q: '결과가 얼마나 정확해야 합니까?',
    desc: '틀리면 안 되는 구간은 규칙, 대략 맞으면 AI를 씁니다.',
    options: [
      { v: 'strict', label: '틀리면 안 됨', sub: '금액·필수 항목·권한 — 규칙·검증 위주', map: { aiBias: 'rules' } },
      { v: 'assist', label: '초안이면 됨 · 사람이 확인', sub: '요약·분류·생성 후 담당자 검토', map: { aiBias: 'gen' } },
      { v: 'docs', label: '내 문서를 근거로 답해야 함', sub: '규정·매뉴얼 인용', map: { aiBias: 'docs' } }
    ]
  },
  {
    key: 'store',
    q: '입력·결과를 저장합니까?',
    desc: '저장 위치가 백엔드 필요 여부를 정합니다.',
    options: [
      { v: 'none', label: '저장하지 않음', sub: '그때그때 변환·다운로드' },
      { v: 'local', label: '내 PC·브라우저에만', sub: '다른 사람은 못 봄' },
      { v: 'shared', label: '여러 사람이 함께 조회', sub: '목록·게시·공동 작업' }
    ]
  },
  {
    key: 'login',
    q: '로그인이 필요합니까?',
    desc: '사람마다 볼 수 있는 데이터가 다르면 필요합니다.',
    when: a => a.who !== 'me' && a.store === 'shared',
    options: [
      { v: 'yes', label: '필요함', sub: '권한·내 신청 내역·관리자' },
      { v: 'no', label: '필요 없음', sub: '같은 화면을 모두 봄' }
    ]
  },
  {
    key: 'data',
    q: '외부·내부 시스템 데이터를 불러옵니까?',
    desc: '키 보관과 서버 필요 여부가 달라집니다.',
    options: [
      { v: 'none', label: '불러오지 않음', sub: '사용자가 파일·글을 넣음' },
      { v: 'open', label: '키 없는 공개 데이터', sub: '공개 JSON·CSV·RSS·웹페이지' },
      { v: 'key', label: '인증키가 필요한 API', sub: '공공데이터포털·유료 API' },
      { v: 'internal', label: '기관·회사 내부 시스템', sub: '내부 API·DB·파일 서버' }
    ]
  },
  {
    key: 'aiTools',
    q: 'AI가 도구·시스템을 직접 호출해야 합니까?',
    desc: 'MCP로 DB·파일·내부 시스템을 부르는지입니다.',
    when: a => a.accuracy !== 'strict' || a.data === 'internal',
    options: [
      { v: 'no', label: '아니요', sub: '요약·분류·생성·검색 정도' },
      { v: 'yes', label: '예', sub: '조회·파일 작업·시스템 호출까지' }
    ]
  },
  {
    key: 'coding',
    q: '코드를 직접 다루며 만들 준비가 되어 있습니까?',
    desc: '만드는 방식(챗 AI·앱 생성·코딩에이전트)을 고릅니다.',
    options: [
      { v: 'C', label: '대화창에서 바로 결과물', sub: 'ChatGPT·Claude·Gemini 캔버스·아티팩트' },
      { v: 'G', label: '앱 생성 서비스에 맡김', sub: 'Lovable·Replit·Bolt·v0 등' },
      { v: 'K', label: '코딩에이전트로 폴더에서 만듦', sub: 'Claude Code·Codex·Cursor·Antigravity' },
      { v: 'auto', label: '아직 모름 · 추천받음', sub: '조건에 맞는 방식을 고릅니다' }
    ]
  },
  {
    key: 'budget',
    q: '예산·운영 제약은 어느 쪽입니까?',
    desc: '무료·저비용이면 로컬·정적 호스팅을 우선합니다.',
    options: [
      { v: 'free', label: '가능한 한 무료·저비용', sub: 'Firebase·Cloudflare·로컬 스크립트 우선' },
      { v: 'ok', label: '업무에 필요하면 유료도 가능', sub: 'API·호스팅 비용 감수' },
      { v: 'org', label: '기관이 허용한 도구만', sub: '반입·보안 심의 대상' }
    ]
  }
];

/**
 * 스무고개 답 → diagnosis.js answers + 화면용 기능 조합
 * @param {Record<string,string>} a
 * @param {string} note
 */
export function toDiagnosisAnswers(a) {
  let what = 'web';
  if (a.where === 'desktop' || a.where === 'pc' && a.input === 'table') what = a.where === 'desktop' ? 'desktop' : 'file';
  if (a.where === 'schedule' || a.output === 'alert') what = 'collect';
  if (a.where === 'pc' && (a.input === 'table' || a.input === 'docimg' || a.output === 'calc')) what = 'file';
  if (a.output === 'search' || a.accuracy === 'docs' || (a.input === 'text' && a.output === 'generate' && a.who !== 'me')) {
    if (a.where === 'web_share' || a.who !== 'me') what = 'chat';
  }
  if (a.where === 'desktop') what = 'desktop';
  if (a.where === 'schedule') what = 'collect';
  // option map overrides from where
  const whereOpt = WIZ_QUESTIONS.find(q => q.key === 'where')?.options.find(o => o.v === a.where);
  if (whereOpt?.map?.what) what = whereOpt.map.what;

  const who = a.who || 'me';
  let store = a.store || 'none';
  if (who === 'me' && store === 'shared') store = 'local';
  const login = a.login || (store === 'shared' && who !== 'me' ? 'yes' : 'no');

  let net = a.net || 'ext';
  if (a.sensitive === 'high') net = 'closed';

  let data = a.data || 'none';
  if (a.input === 'web' && data === 'none') data = 'open';

  let ai = 'none';
  if (a.accuracy === 'strict' && a.output === 'calc') ai = 'none';
  else if (a.accuracy === 'docs' || a.output === 'search') ai = 'docs';
  else if (a.aiTools === 'yes') ai = 'tools';
  else if (a.accuracy === 'assist' || ['summary', 'extract', 'classify', 'generate'].includes(a.output)) ai = 'gen';
  else if (a.output === 'alert' && a.input === 'text') ai = 'gen';
  if (what === 'chat' && ai === 'none') ai = a.accuracy === 'docs' ? 'docs' : 'gen';

  let method = a.coding || 'auto';
  if (net === 'closed' || data === 'internal' || ai === 'tools' || what === 'desktop' || what === 'file' || what === 'collect') {
    if (method === 'C' || method === 'G') method = method; // diagnose()가 이유로 고침
  }

  return {
    what,
    who,
    store,
    login: login === 'yes' ? 'yes' : 'no',
    data,
    ai,
    net,
    method
  };
}

/** 화면에 보여줄 AI 기능 조합(규칙 포함) */
export function capabilityPlan(a) {
  const rows = [];
  const add = (cap, where, note) => rows.push({ cap, where, note });

  if (a.input === 'voice' || a.input === 'docimg') add('recognize', '입력', '음성·이미지·스캔을 글·표로 읽습니다.');
  if (a.output === 'summary' || a.input === 'text' && a.output === 'generate') add('summary', '정리', '긴 기록을 짧게 만듭니다.');
  if (a.output === 'extract' || a.input === 'docimg') add('extract', '구조화', '기한·금액·필수 항목을 뽑습니다.');
  if (a.output === 'classify') add('classify', '분기', '유형·우선순위로 나눕니다.');
  if (a.output === 'search' || a.accuracy === 'docs') add('search', '근거', '규정·과거 사례·문서를 찾습니다.');
  if (a.output === 'generate') add('generate', '산출', '초안·답변·안내문을 씁니다.');
  if (a.accuracy === 'strict' || a.output === 'calc' || a.store === 'shared') {
    add('rules', '검증·계산·권한', '합계·중복·필수 여부·번호 연결은 규칙으로 둡니다.');
  }
  if (!rows.length) add('rules', '기본', '정해진 절차·화면만으로 시작할 수 있습니다.');
  // 중복 cap 제거(앞 우선)
  const seen = new Set();
  return rows.filter(r => (seen.has(r.cap) ? false : (seen.add(r.cap), true)));
}

export const CAP_KO = {
  summary: '요약',
  extract: '추출',
  recognize: '인식',
  classify: '분류',
  search: '탐색',
  generate: '생성',
  rules: '규칙만으로 충분'
};
