/**
 * 교육장 제약(설치·반입·반출·허용 도구)을 읽어 과정 설계와 검사에 적용한다. Curriculum MCP 1.2.1.
 * 심사 제출본 Worker 버전 f4db1ec7 의 배포 코드에서 옮겼다(원본 커밋 991059f 의 주석은 남아 있지 않다).
 */
export const constraintFields = {
  allow_install: { type: "boolean", description: "교육장에 새 프로그램·모델·패키지 설치 허용 여부" },
  allow_import: { type: "boolean", description: "실습 자료와 설치 파일을 교육장 안으로 반입할 수 있는지" },
  allow_export: { type: "boolean", description: "자료와 결과물을 외부로 보낼 수 있는지" },
  allowed_tools: {
    type: "array",
    items: { type: "string", minLength: 1 },
    maxItems: 32,
    description: '교육장에서 이미 사용이 승인된 도구만 나열합니다. 예: ["Excel"]. 목록 밖 도구는 제외합니다.'
  }
};
const restrictions = {
  allow_install: /(?:신규\s*|추가\s*)?설치(?:를|가)?\s*(?:금지|불가|없이|안\s*됨|못)|(?:no|without)\s+(?:new\s+|additional\s+|software\s+)?install(?:s|ation|ations|ing)?\b|installations? (?:are )?(?:prohibited|not allowed)/i,
  allow_import: /반입(?:을|이)?\s*(?:금지|불가|없이|차단)|(?:no|without)\s+(?:file\s+)?(?:imports?|downloads?)\b/i,
  allow_export: /(?:반출|외부\s*전송|업로드)(?:을|이)?\s*(?:금지|불가|없이|차단)|(?:no|without)\s+(?:file\s+)?(?:exports?|uploads?)\b/i
};
const noTransfers = /(?:반입\s*(?:·|[\/,]|과|및)?\s*반출|반출입|반입출|파일\s*(?:이동|전송))\s*(?:금지|불가|없이|차단)|(?:no|without)\s+(?:file |data )?transfers?\b/i;
const excelOnly = /(?:엑셀|excel)\s*만|(?:오직|오로지)\s*(?:엑셀|excel)|\bonly (?:pre[- ]?installed |desktop |microsoft )*excel\b|\bexcel[- ]only\b/i;
export const toolKey = (t) => t.trim().toLowerCase().replace(/^(?:microsoft |ms |desktop )/, "").replace(/^엑셀$/, "excel");
export function coursePolicy(a, text, network) {
  const constraints = {};
  const conflicts = [];
  for (const [key, pattern] of Object.entries(restrictions)) {
    const denied = pattern.test(text) || key !== "allow_install" && noTransfers.test(text);
    if (denied && a[key] === true) conflicts.push(key + " 값이 요청의 금지 조건과 충돌합니다.");
    constraints[key] = denied ? false : a[key] ?? null;
  }
  const tools = a.allowed_tools?.map(toolKey);
  const onlyExcel = excelOnly.test(text);
  if (onlyExcel && tools && !tools.includes("excel")) conflicts.push("Excel 단독 사용과 허용 도구 목록이 충돌합니다.");
  constraints.allowed_tools = onlyExcel ? tools && !tools.includes("excel") ? [] : ["excel"] : tools ?? null;
  const strict = constraints.allowed_tools !== null || Object.values(constraints).includes(false);
  return { constraints, conflicts, strict, local: strict || network === "closed" };
}
const localLessons = {
  O2: [["Excel"], "자료 경계와 가상 대장", "접수번호·부서·월·건수를 직접 입력하고 식별 정보를 가상값으로 바꾼다.", "가상 입력 대장"],
  O3: [[], "반복 업무 분해", "반복되는 입력과 검산 단계를 나누고 자동화할 작업을 정한다.", "업무 분해표"],
  O6: [["Excel"], "합계 검산과 오류 점검", "누락·중복 행을 찾아 고치고 피벗 합계와 원본 합계를 대조한다.", "검산표"],
  O11: [["기관 LLM"], "정보 추출과 변환", "직접 만든 가상 메모에서 날짜와 작업을 추출해 표로 변환한다.", "항목별 추출표"],
  A1: [["Excel"], "Excel 조건별 집계", "표에서 부서와 월을 조건으로 SUMIFS 수식을 작성하고 새 행을 추가해 자동 갱신을 확인한다.", "조건별 자동 집계표"],
  A8: [["Excel"], "피벗 집계와 증감 해석", "피벗 테이블을 새로 고쳐 월별 합계와 부서별 증감률을 비교한다.", "월별 실적표"],
  A3: [["Excel", "Power Query"], "Excel 집계 자동화", "같은 통합 문서의 두 표를 파워 쿼리로 결합하고 새 행을 추가해 갱신한다.", "새로 고칠 수 있는 통합 대장"],
  A4: [["Python", "pandas"], "Python 데이터 정제·분석", "가상 행을 코드로 만들고 부서별 집계 결과와 원본 건수를 비교한다.", "부서별 집계와 오류표"],
  P10: [["Excel", "VBA"], "VBA 반복 집계 도구", "승인된 매크로로 집계 대상 행을 새 시트에 추출하고 검산한다.", "반복 실행 가능한 집계 도구"],
  D1: [["기관 LLM"], "문서 초안과 회의록", "가상 회의 메모를 직접 입력하고 결정 사항과 기한을 회의록으로 정리한다.", "회의록 초안"],
  D2: [["기관 LLM"], "문서 도우미 설정", "기관 내 지식 베이스에서 가상 지침의 근거 문단과 답변을 대조한다.", "근거 확인표"],
  D9: [["기관 LLM"], "문장 교정", "가상 민원 안내문의 맞춤법과 어려운 표현을 고친다.", "교정 전후 비교표"],
  D11: [["Python"], "문서 비교·검수", "가상 계약서 두 버전을 코드에 직접 입력하고 바뀐 조항을 비교한다.", "개정 비교표"],
  D15: [["Whisper", "Python"], "회의 녹음 일괄 전사", "교육장에서 만든 가상 회의 녹음을 로컬 모델로 전사하고 원문과 대조한다.", "회의록용 전사본"],
  R5: [["Python"], "오프라인 문서 검색", "가상의 회의록에서 문서번호와 발언 내용을 검색하는 도구를 만든다.", "회의록 검색 도구"],
  P13: [["기관 LLM"], "업무 절차 정리", "가상 업무의 단계와 점검 항목을 인수인계서로 작성한다.", "인수인계서"],
  VO1: [["Python"], "로컬 실행 환경 확인", "기존 실행 환경과 작업 폴더를 확인한다.", "실행 점검표"],
  VO8: [["Excel"], "테스트 데이터와 검산표", "가상 행을 만들고 예상 결과와 실제 결과를 비교한다.", "검산표"],
  VK1: [["HTML·JS"], "단일 HTML 도구", "브라우저에서 동작하는 계산 도구를 만들고 가상값으로 확인한다.", "로컬 계산 도구"],
  VK2: [["Python"], "로컬 스크립트", "가상 데이터 목록에서 항목을 검색하고 개수를 계산한다.", "로컬 검색 스크립트"],
  VK12: [["Python", "MCP"], "로컬 MCP 서버", "로컬 표준 입출력 방식으로 가상 데이터를 조회하는 도구를 시험한다.", "로컬 MCP 서버"]
};
export function localLesson(m, policy) {
  if (!m || m.n === "E") return null;
  const { allowed_tools, allow_install, allow_import } = policy.constraints;
  if (m.n === "I" && (allow_import !== true || allow_install !== true)) return null;
  const spec = localLessons[m.id];
  if (!spec) return null;
  const [tools, title, exercise, output] = spec;
  if (allowed_tools && !tools.every((t) => allowed_tools.includes(toolKey(t)))) return null;
  if (m.id === "D2" && !allowed_tools?.includes(toolKey("기관 LLM"))) return null;
  const conditions = [];
  if (tools.length && !allowed_tools) conditions.push("기존 설치 및 사용 승인 확인");
  if (tools.includes("VBA")) conditions.push("매크로 실행 권한 확인");
  if (m.id === "D2") conditions.push("내부 지식 베이스 사용 권한 확인");
  if (m.id === "D15") conditions.push("기존 로컬 모델과 녹음 권한 확인");
  return {
    ...m,
    t: title,
    st: title,
    s: tools,
    ex: [exercise],
    out: output,
    desc: exercise,
    conditions,
    pub: [],
    pri: [],
    kw: [],
    alt: null
  };
}
export function allocateMinutes(sessions, total) {
  const slots = sessions.flatMap((s) => s.items ? [s.items] : [s.morning, s.afternoon]);
  let allocated = 0, practice = 0;
  for (const [i, items] of slots.entries()) {
    const slot = Math.floor(total * (i + 1) / slots.length) - Math.floor(total * i / slots.length);
    for (const [j, item] of items.entries()) {
      const minutes = Math.floor(slot * (j + 1) / items.length) - Math.floor(slot * j / items.length);
      const handsOn = Math.floor(minutes * 2 / 3);
      const review = Math.floor(minutes / 6);
      Object.assign(item, { minutes, practice_minutes: handsOn, review_minutes: review, instruction_minutes: minutes - handsOn - review });
      allocated += minutes;
      practice += handsOn;
    }
  }
  return {
    requested_minutes: total,
    allocated_minutes: allocated,
    practice_minutes: practice,
    basis: "휴게시간 제외 계획값입니다. 실제 수업 시간은 별도로 확인합니다."
  };
}
