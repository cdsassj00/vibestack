// 에이전트는 어떻게 일을 하는가 3편(공공기관 운용 방안): 업무를 고르면 한눈에 보기 그림의 해당 칸을 표시한다
import { mountTheme } from '/ref/ref.js?v=1';
mountTheme();

const COLS = {
  browser: '브라우저 에이전트',
  server: '기관 서버 에이전트',
  personal: '개인 작업 공간 에이전트'
};
// k: 맞는 칸, why: 이유
const TASKS = [
  { t: '엑셀 집계·표 만들기', k: 'browser', why: '내 PC의 파일만 다루고 명령창이 필요 없어 브라우저 안에서 처리할 수 있습니다.' },
  { t: '보고서·한글 초안', k: 'browser', why: '양식 파일을 채우는 일은 브라우저용 라이브러리(python-hwpx 등) 범위 안입니다. 한글 프로그램에서 열리는지는 기관에서 검증합니다.' },
  { t: '회의록 요약·정리', k: 'browser', why: '글자 파일을 읽고 정리하는 일이라 설치 없이 처리할 수 있습니다.' },
  { t: '차트·시각화', k: 'browser', why: '브라우저는 원래 그림을 그리는 프로그램이라 차트 만들기에 잘 맞습니다.' },
  { t: '법령·지침 검색', k: 'server', why: '모든 직원이 같은 자료를 찾으므로 기관 서버 한 곳에 검색 도구를 두는 편이 관리하기 쉽습니다.' },
  { t: '내부 업무 DB 조회', k: 'server', why: '행정시스템 연결과 접근 권한은 서버에서 한 번에 관리해야 합니다.' },
  { t: '기관 공통 문서 검색', k: 'server', why: '문서 색인(RAG)을 한 번 만들어 모두가 함께 쓰는 일입니다.' },
  { t: '여러 파일 일괄 변환', k: 'personal', why: '많은 파일을 명령으로 처리해야 해 분리된 개인 작업 공간이 필요합니다.' },
  { t: '업무 프로그램 개발', k: 'personal', why: '명령창·패키지 설치·테스트 실행이 필요한 일입니다.' },
  { t: '정기 실행 스크립트', k: 'personal', why: '브라우저를 닫아도 돌아가야 하므로 서버의 개인 공간에서 실행합니다.' }
];

const box = document.getElementById('tasks');
const ans = document.getElementById('taskAns');
const cols = document.querySelectorAll('.pm-col');
TASKS.forEach((task) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'pp-chip k-' + task.k;
  b.textContent = task.t;
  b.setAttribute('aria-pressed', 'false');
  b.addEventListener('click', () => {
    box.querySelectorAll('.pp-chip').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    cols.forEach((c) => c.classList.toggle('on', c.id === 'col-' + task.k));
    ans.textContent = '';
    const s = document.createElement('b');
    s.textContent = task.t + ' → ' + COLS[task.k];
    ans.append(s, document.createTextNode(' ' + task.why));
  });
  box.append(b);
});
