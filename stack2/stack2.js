/**
 * 스택추천2 — 업무 문제를 AX Problem–Solution Loop로 분해하고
 * AI 기능을 매칭한 뒤, 기존 diagnosis.js 규칙으로 기술 조합을 추천한다.
 * 분해는 클라이언트 휴리스틱(키워드·문장 규칙)이며, 토론은 Worker /agent를 우선 쓰고
 * 실패하면 복사형 ORID 프롬프트로 이어진다.
 */
import { diagnose, STAGES } from '../diagnosis.js';
import { MODULES } from '../vibecoding/data.js';
import { mountTheme } from '../ref/ref.js';

const AGENT_ENDPOINT = 'https://vibestack.sjshin.workers.dev/agent';
const MODULES_BY_ID = Object.fromEntries(MODULES.map(m => [m.id, m]));

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));

/** AX Problem–Solution Loop 여섯 활동 (편집 의도·원고의 용어) */
const LOOP = [
  { id: 'decompose', n: '01', t: '업무 해체', d: '시작·끝, 행동, 판단, 대기, 인계' },
  { id: 'tech', n: '02', t: '기술 체험', d: '넣은 자료·결과·틀린 부분' },
  { id: 'cross', n: '03', t: '교차 탐색', d: '업무 단계 × AI 기능' },
  { id: 'redefine', n: '04', t: '문제 재정의', d: '누가 무엇을 하려다 어디서 막혔나' },
  { id: 'mvp', n: '05', t: '최소 구현', d: '확인할 가정을 가장 간단히' },
  { id: 'verify', n: '06', t: '검증', d: '써 본 사람이 일을 마쳤는가' }
];

/** 사용자 요청에 맞춘 기능 태그 (책의 기능 관점 + 규칙만) */
const CAPS = [
  { id: 'summary', label: '요약', hint: '긴 글·기록을 짧게 정리' },
  { id: 'extract', label: '추출', hint: '항목·기한·수치를 뽑아 냄' },
  { id: 'recognize', label: '인식', hint: '음성·이미지·문서를 읽음' },
  { id: 'classify', label: '분류', hint: '종류·우선순위로 나눔' },
  { id: 'search', label: '탐색', hint: '비슷한 사례·근거를 찾음' },
  { id: 'generate', label: '생성', hint: '초안·답변·안내문을 씀' },
  { id: 'rules', label: '규칙만으로 충분', hint: '정해진 규칙·프로그램으로 처리' }
];

const CAP_WHY = {
  summary: '여러 문장·기록을 한눈에 파악해야 하는 단계입니다.',
  extract: '정해진 항목이나 조건을 원문에서 골라내야 합니다.',
  recognize: '말·사진·스캔본처럼 글이 아닌 입력을 먼저 읽어야 합니다.',
  classify: '유형을 나눠야 다음 담당·절차가 달라집니다.',
  search: '과거 사례나 규정·매뉴얼에서 근거를 찾아야 합니다.',
  generate: '사람이 다듬을 초안·답변·안내문이 필요합니다.',
  rules: '같은 입력이면 같은 결과가 나와야 해서 AI보다 규칙·프로그램이 맞습니다.'
};

const SAMPLE = {
  label: '예시 · 한수원 교육담당자 업무',
  text:
`저는 한국수력원자력 인재개발원에서 교육 운영을 담당합니다.
직원과 협력사 담당자가 전화·메일·메신저로 교육 일정, 신청 마감, 공문 발급, 출장 인정 서류를 묻습니다.
같은 질문을 하루에도 여러 번 받고, 답하려면 공지문·과정 안내·과거 메일함을 일일이 찾아봅니다.
취소 사유는 "개인 사정"처럼만 남아 있어, 공문 지연 때문에 포기한 건인지 알기 어렵습니다.
녹음해 둔 상담 내용과 메일 본문을 업무 단계로 나누고, 어디에 AI를 붙이면 문의 응대와 원인 파악이 수월해질지 보고 싶습니다.
동료와 함께 쓰는 간단한 웹 화면으로 시작하고, 답변 초안은 AI가 만들되 담당자가 확인한 뒤 보내게 하고 싶습니다.`
};

const state = {
  phase: 1,
  raw: '',
  steps: [],
  redefine: '',
  answers: null,
  diagnosis: null,
  chat: [],
  listening: false
};

let recog = null;

function $(id) { return document.getElementById(id); }

function setPhase(n) {
  state.phase = n;
  document.querySelectorAll('[data-s2-phase]').forEach(el => {
    const p = Number(el.getAttribute('data-s2-phase'));
    el.classList.toggle('is-on', p === n);
    el.classList.toggle('is-done', p < n);
  });
  document.querySelectorAll('.s2-panel').forEach(el => {
    el.classList.toggle('is-show', Number(el.dataset.panel) === n);
  });
  const panel = document.querySelector(`.s2-panel[data-panel="${n}"]`);
  if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/** 문장·불릿·번호 목록을 업무 단계 후보로 쪼갠다 */
function splitUnits(text) {
  const cleaned = text.replace(/\r/g, '').trim();
  if (!cleaned) return [];
  const byLine = cleaned.split(/\n+/).map(s => s.replace(/^[\s\-•*·]+/, '').replace(/^\d+[.)]\s*/, '').trim()).filter(Boolean);
  const units = [];
  byLine.forEach(line => {
    if (line.length > 120) {
      line.split(/(?<=다[.|。])\s+|(?<=요[.|。])\s+|(?<=니다)\s+(?=[가-힣])|[;；]/).map(s => s.trim()).filter(s => s.length > 8).forEach(s => units.push(s));
    } else if (line.length > 8) units.push(line);
  });
  // 한 덩어리만 있으면 접속·쉼표 기준으로 한 번 더 나눈다
  if (units.length <= 1 && cleaned.length > 80) {
    return cleaned
      .split(/(?<=다[.|。])\s+|(?<=요[.|。])\s+|,\s*(?=[가-힣]{2,})/)
      .map(s => s.trim())
      .filter(s => s.length > 12)
      .slice(0, 8);
  }
  return units.slice(0, 10);
}

function scoreCap(text, id) {
  const t = text.toLowerCase();
  const rules = {
    summary: /요약|정리|짧게|한눈에|요지|핵심|녹음.*정리|회의록/,
    extract: /추출|뽑아|항목|기한|마감|수치|필드|필요한 내용|찾아내/,
    recognize: /녹음|음성|받아쓰|이미지|사진|스캔|ocr|인식|말하|털어놓/,
    classify: /분류|유형|종류|나누|우선순위|카테고리|문의 종류/,
    search: /찾|검색|유사|사례|규정|매뉴얼|메일함|근거|과거/,
    generate: /초안|답변|작성|만들|안내문|공문|메일|생성|써\s?주/,
    rules: /규칙|자동 연결|같은 번호|스케줄|계산|체크리스트|단순 조회|양식 채우/
  };
  return (rules[id] && rules[id].test(t)) ? 2 : 0;
}

function pickCaps(text) {
  const scored = CAPS.map(c => ({ id: c.id, s: scoreCap(text, c.id) })).sort((a, b) => b.s - a.s);
  const hits = scored.filter(x => x.s > 0).map(x => x.id);
  if (!hits.length) {
    // 기본: 서술형 업무면 탐색+생성, 짧은 절차면 규칙
    if (/문의|상담|응대|메일|전화/.test(text)) return ['search', 'generate'];
    if (/신청|접수|목록|저장|공유/.test(text)) return ['rules'];
    return ['summary', 'generate'];
  }
  // 규칙만 점수가 높고 다른 AI 신호가 약하면 규칙만
  if (hits[0] === 'rules' && hits.length === 1) return ['rules'];
  return hits.filter(id => id !== 'rules' || hits.length === 1).slice(0, 2);
}

function assignLoop(text, caps, index, total) {
  if (/막히|포기|원인|왜 |재정의|진짜 문제/.test(text)) return 'redefine';
  if (/시험|검증|써\s?보|PoC|프로토|확인한 뒤/.test(text)) return 'verify';
  if (/만들|화면|도구|구현|시작/.test(text) && caps.includes('generate')) return 'mvp';
  if (caps.some(c => c !== 'rules') && /기능|AI|붙여|맡기/.test(text)) return 'cross';
  if (/녹음|체험|넣어\s?보|시험해/.test(text)) return 'tech';
  if (index === 0) return 'decompose';
  if (index >= total - 1) return 'mvp';
  return caps.includes('rules') && caps.length === 1 ? 'decompose' : 'cross';
}

function defaultStepsFromSampleShape(units) {
  // 단위가 너무 적으면 업무 흐름 뼈대를 보강한다
  if (units.length >= 4) return units;
  return [
    '상담·메일·메신저로 들어오는 교육 관련 문의와 맥락을 수집한다',
    '공지·과정 안내·과거 답변에서 관련 근거를 찾는다',
    '문의 유형(일정·공문·서류·취소)을 나눈다',
    '담당자가 확인할 답변 초안을 만든다',
    '취소·지연 기록을 연결해 막힌 지점을 다시 정의한다'
  ];
}

function decompose(text) {
  let units = splitUnits(text);
  if (units.length < 3) units = defaultStepsFromSampleShape(units.length ? units : [text.slice(0, 80)]);
  return units.map((u, i) => {
    const caps = pickCaps(u + ' ' + text);
    const loop = assignLoop(u, caps, i, units.length);
    return {
      id: 's' + (i + 1),
      title: titleFrom(u, i),
      body: u,
      loop,
      caps,
      why: CAP_WHY[caps[0]] || CAP_WHY.generate
    };
  });
}

function titleFrom(u, i) {
  const short = u.replace(/\s+/g, ' ').slice(0, 36);
  return `단계 ${i + 1}. ${short}${u.length > 36 ? '…' : ''}`;
}

function redefineProblem(text, steps) {
  const who = /교육\s?담당|인재개발|한수원|수강|직원|협력사/.test(text)
    ? '교육 담당자와 문의하는 직원·협력사 담당자'
    : '업무를 맡은 담당자와 결과를 기다리는 사람';
  const stuck = steps.find(s => /찾|문의|분류|초안|막히|취소/.test(s.body)) || steps[Math.min(1, steps.length - 1)];
  const goal = /공문|서류|일정|신청/.test(text)
    ? '기한 안에 필요한 안내·서류를 확보하거나 문의에 근거 있는 답을 받는 것'
    : '하려던 일을 막힘 없이 다음 단계로 넘기는 것';
  return {
    sentence: `${who}가 ${goal}을 하려다, 「${(stuck?.body || '').slice(0, 42)}…」 구간에서 시간과 정보가 끊깁니다.`,
    hint: '처음 불편(응대 시간)과 기술·기록을 연결해 보면, 문의 속도만이 아니라 취소·포기 원인을 밝히는 문제로 범위가 넓어질 수 있습니다.'
  };
}

/** 문제·기능 태그로 Stack Finder와 같은 답변 축을 추정 */
function inferAnswers(text, steps) {
  const allCaps = new Set(steps.flatMap(s => s.caps));
  const t = text;
  let what = 'web';
  if (/챗봇|질의응답|규정 질/.test(t)) what = 'chat';
  else if (/엑셀|pdf|hwpx|파일 일괄|문서 병합/.test(t)) what = 'file';
  else if (/수집|크롤|알림|감시|rss/.test(t)) what = 'collect';
  else if (/설치형|\.exe|데스크톱/.test(t)) what = 'desktop';
  else if (allCaps.has('search') && allCaps.has('generate') && /문의|상담|답변/.test(t)) what = 'chat';

  const who = /국민|외부 공개|누구나/.test(t) ? 'public' : (/혼자|내 PC만/.test(t) ? 'me' : 'team');
  const store = /함께 쓰|공동|목록|저장|공유 화면|여러 사람/.test(t) ? 'shared' : (/브라우저|로컬/.test(t) ? 'local' : (who === 'team' ? 'shared' : 'none'));
  const login = store === 'shared' && who !== 'me' ? 'yes' : 'no';
  let data = 'none';
  if (/내부 시스템|사내 DB|기관 DB/.test(t)) data = 'internal';
  else if (/api 키|인증키|공공데이터포털/.test(t)) data = 'key';
  else if (/공개|rss|웹페이지|메일함|문서/.test(t) || allCaps.has('search')) data = 'open';

  let ai = 'none';
  if (allCaps.has('search') && (allCaps.has('generate') || allCaps.has('summary'))) ai = 'docs';
  else if ([...allCaps].some(c => c !== 'rules')) ai = 'gen';
  if (/mcp|도구 호출|시스템을 호출/.test(t)) ai = 'tools';
  if (what === 'chat' && ai === 'none') ai = 'gen';

  const net = /폐쇄망|내부망|인터넷이 막/.test(t) ? 'closed' : 'ext';
  const method = /코딩에이전트|claude code|cursor|codex/.test(t) ? 'K'
    : (/lovable|replit|bolt|v0/.test(t) ? 'G' : 'auto');

  return { what, who, store, login, data, ai, net, method };
}

function renderLoopRail(activeIds) {
  const set = new Set(activeIds);
  $('s2LoopRail').innerHTML = LOOP.map(l => `
    <div class="s2-loop-item${set.has(l.id) ? ' is-hit' : ''}" title="${esc(l.d)}">
      <span class="n">${l.n}</span>
      <span class="t">${esc(l.t)}</span>
      <span class="d">${esc(l.d)}</span>
    </div>`).join('');
}

function renderSteps() {
  const loopName = id => LOOP.find(l => l.id === id)?.t || id;
  $('s2Steps').innerHTML = state.steps.map(step => `
    <article class="s2-step" data-id="${esc(step.id)}">
      <div class="s2-step-top">
        <h3 class="s2-step-title">${esc(step.title)}</h3>
        <span class="s2-step-loop">${esc(loopName(step.loop))}</span>
      </div>
      <p class="s2-step-body">${esc(step.body)}</p>
      <div class="s2-caps" role="group" aria-label="AI 기능 태그">
        ${CAPS.map(c => `
          <button type="button" class="s2-cap${c.id === 'rules' ? ' is-rules' : ''}${step.caps.includes(c.id) ? ' is-on' : ''}"
            data-step="${esc(step.id)}" data-cap="${c.id}" title="${esc(c.hint)}" aria-pressed="${step.caps.includes(c.id)}">${esc(c.label)}</button>`).join('')}
      </div>
      <p class="s2-why"><b>이유</b> · ${esc(step.why)}</p>
    </article>`).join('');

  $('s2Steps').querySelectorAll('.s2-cap').forEach(btn => {
    btn.addEventListener('click', () => {
      const step = state.steps.find(s => s.id === btn.dataset.step);
      if (!step) return;
      const cap = btn.dataset.cap;
      if (cap === 'rules') {
        step.caps = step.caps.includes('rules') && step.caps.length === 1 ? ['generate'] : ['rules'];
      } else {
        const set = new Set(step.caps.filter(c => c !== 'rules'));
        if (set.has(cap)) set.delete(cap); else set.add(cap);
        step.caps = set.size ? [...set].slice(0, 3) : ['rules'];
      }
      step.why = CAP_WHY[step.caps[0]] || step.why;
      step.loop = assignLoop(step.body, step.caps, state.steps.indexOf(step), state.steps.length);
      renderLoopRail(state.steps.map(s => s.loop));
      renderSteps();
    });
  });
}

function renderDiagnosis() {
  const r = state.diagnosis;
  const a = state.answers;
  $('s2ComboTitle').textContent = `S${r.stage} ${r.stageName} × ${r.methodName}`;
  $('s2ComboDesc').textContent = [
    labelWhat(a.what), labelWho(a.who),
    a.ai === 'none' ? 'AI 없음' : 'AI 포함',
    a.net === 'closed' ? '폐쇄망' : '외부망'
  ].join(' · ');

  $('s2DiagStage').textContent = `S${r.stage} ${r.stageName}`;
  $('s2DiagStageDesc').textContent = r.stageDesc;
  $('s2DiagSteps').innerHTML = Object.entries(STAGES).map(([k, v]) => {
    const on = r.need[k];
    return `<li class="diag-step${on ? ' on' : ''}${Number(k) === r.stage ? ' top' : ''}"><span>S${k}</span>${esc(v[0])}</li>`;
  }).join('');

  $('s2DiagMethod').textContent = r.methodName;
  $('s2DiagMethodDesc').textContent = r.methodDesc;
  $('s2DiagMethodNote').textContent = r.chosen
    ? (r.fit ? '추정한 방식으로 만들 수 있습니다.' : '조건상 다른 방식을 권합니다.')
    : '조건에 맞춰 추천한 방식입니다.';

  $('s2DiagStack').innerHTML = r.stack.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');
  $('s2DiagWarn').innerHTML = r.warnings.map(w => `<li>${esc(w)}</li>`).join('');
  $('s2DiagPrompt').textContent = r.prompt;
  $('s2DiagModules').innerHTML = r.modules.map(id => MODULES_BY_ID[id]).filter(Boolean).map(m => `
    <a class="diag-mod" href="/vibecoding/#m=${encodeURIComponent(m.id)}">
      <span class="diag-mod-id">${m.d === 'O' ? '공통' : 'S' + m.l} · ${esc(m.id)}</span>
      <span class="diag-mod-t">${esc(m.t)}</span>
    </a>`).join('');
}

function labelWhat(v) {
  return ({ web: '웹 화면 도구', file: '문서·파일 처리', collect: '수집·알림', chat: 'AI 질의응답', desktop: '설치형 PC' })[v] || v;
}
function labelWho(v) {
  return ({ me: '나 혼자', team: '부서·기관 내부', public: '외부 공개' })[v] || v;
}

function buildDiscussPrompt() {
  const r = state.diagnosis;
  const steps = state.steps.map((s, i) => {
    const caps = s.caps.map(id => CAPS.find(c => c.id === id)?.label || id).join(', ');
    return `${i + 1}. [${LOOP.find(l => l.id === s.loop)?.t || ''}] ${s.body}\n   - 기능: ${caps}\n   - 이유: ${s.why}`;
  }).join('\n');
  return `당신은 AX Problem–Solution Loop 퍼실리테이터입니다.
업무 담당자와 함께 "무엇이 문제인지"와 "어떻게 만들지"를 토론합니다.
사실과 추측을 나누고, AI 제안은 가설로만 표시하세요. 바로 코딩하지 말고 질문을 먼저 하세요.

[문제 재정의]
${state.redefine}

[업무 단계 × AI 기능]
${steps}

[추천 구조 단계·만드는 방식]
S${r.stage} ${r.stageName} × ${r.methodName}
기술 조합:
${r.stack.map(([k, v]) => `- ${k}: ${v}`).join('\n')}

[ORID로 토론]
O 사실: 담당자·이용자가 실제로 한 행동과 기록에 남은 말은 무엇인가?
R 반응: 예상과 달랐던 지점, 마음에 걸린 말은 무엇인가?
I 해석: 규칙만으로 충분한 단계와 AI가 필요한 단계를 어떻게 나누겠는가? 효과와 실행 가능성은?
D 결정: 이번 주에 누구를 대상으로 어떤 최소 구현을 시험할 것인가?

위 내용을 바탕으로 먼저 O 질문 두 가지만 던져 주세요.`;
}

function renderDiscuss() {
  const prompt = buildDiscussPrompt();
  $('s2DiscussPrompt').textContent = prompt;
  const q = encodeURIComponent(prompt.slice(0, 12000));
  $('s2BtnChatGPT').href = `https://chatgpt.com/?q=${q}`;
  $('s2BtnGemini').href = `https://gemini.google.com/app?q=${q}`;
  $('s2BtnClaude').href = `https://claude.ai/new?q=${q}`;

  $('s2Orid').innerHTML = [
    ['O · 사실', '담당자와 이용자가 실제로 한 행동, 기록에 남은 말부터 확인합니다.'],
    ['R · 반응', '예상과 달랐던 지점, 마음에 걸린 문의·취소 사유를 짚습니다.'],
    ['I · 해석', '규칙만으로 될 일과 AI가 필요한 일을 가르고, 효과·실행 가능성을 견줍니다.'],
    ['D · 결정', '이번 주에 시험할 최소 구현과 확인할 사람·기한을 정합니다.']
  ].map(([k, t]) => `<li><span class="k">${esc(k)}</span><span class="t">${esc(t)}</span></li>`).join('');

  if (!state.chat.length) {
    state.chat = [{ role: 'sys', text: 'Worker /agent(OpenRouter 중계)로 토론을 시도합니다. 키가 없거나 막히면 위 프롬프트를 복사해 외부 AI에서 이어 가세요.' }];
  }
  paintChat();
}

function paintChat() {
  $('s2ChatLog').innerHTML = state.chat.map(m => {
    const cls = m.role === 'user' ? 'user' : m.role === 'assistant' ? 'ai' : 'sys';
    return `<div class="s2-bubble ${cls}">${esc(m.text)}</div>`;
  }).join('');
  const log = $('s2ChatLog');
  log.scrollTop = log.scrollHeight;
}

async function sendChat(text) {
  const content = text.trim();
  if (!content) return;
  state.chat.push({ role: 'user', text: content });
  paintChat();
  $('s2ChatInput').value = '';
  const btn = $('s2ChatSend');
  btn.disabled = true;

  const prior = state.chat.filter(m => m.role === 'user' || m.role === 'assistant');
  // 첫 user는 루프·단계 맥락 전체, 이후는 대화만 (마지막 user가 방금 입력)
  const history = prior.length <= 1
    ? [{ role: 'user', content: buildDiscussPrompt() + '\n\n[담당자 첫 말]\n' + content }]
    : [
      { role: 'user', content: buildDiscussPrompt() },
      ...prior.slice(0, -1).map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.text })),
      { role: 'user', content: content }
    ];
  const messages = [
    { role: 'system', content: '당신은 AX Problem–Solution Loop를 아는 한국어 퍼실리테이터입니다. 짧고 담백한 합니다체로 답하고, 사실과 추측을 구별하며, 한 번에 질문 2개 이하로 대화를 이끕니다.' },
    ...history
  ];

  try {
    const res = await fetch(AGENT_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages, model: 'deepseek/deepseek-v4.1-flash' })
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const err = data?.error || ('http_' + res.status);
      state.chat.push({
        role: 'sys',
        text: `실시간 토론을 쓰지 못했습니다 (${err}). 아래 프롬프트를 복사해 ChatGPT·Gemini·Claude에서 이어 가세요. 운영에 쓰려면 Worker 비밀값 OPENROUTER_API_KEY와 미리보기 Origin 허용이 필요합니다.`
      });
    } else {
      const reply = data?.message?.content || data?.choices?.[0]?.message?.content || '';
      state.chat.push({ role: 'assistant', text: reply || '(빈 응답)' });
    }
  } catch {
    state.chat.push({
      role: 'sys',
      text: '네트워크 오류로 실시간 토론에 연결하지 못했습니다. 복사형 프롬프트를 사용해 주세요.'
    });
  }
  btn.disabled = false;
  paintChat();
}

function runDecompose() {
  const text = $('s2Input').value.trim();
  if (text.length < 20) {
    $('s2InputHint').textContent = '업무 상황이나 불편을 몇 문장 이상 적어 주세요. 예시 버튼을 눌러도 됩니다.';
    return;
  }
  $('s2InputHint').textContent = '';
  state.raw = text;
  state.steps = decompose(text);
  const red = redefineProblem(text, state.steps);
  state.redefine = red.sentence;
  $('s2Redefine').innerHTML = `
    <div class="s2-redef">
      <div class="k">문제 재정의 · 누가 무엇을 하려다 어디서 막혔는가</div>
      <div class="v">${esc(red.sentence)}</div>
      <div class="h">${esc(red.hint)}</div>
    </div>`;
  renderLoopRail(state.steps.map(s => s.loop));
  renderSteps();
  const isSample = text === SAMPLE.text;
  $('s2HeuristicNote').innerHTML = isSample
    ? '<p class="s2-note s2-sample"><b>예시 시나리오</b> — 한수원 인재개발원 교육담당자 업무를 가정한 데모입니다. 태그·단계를 고친 뒤 다음으로 진행하세요.</p>'
    : '<p class="s2-note"><b>클라이언트 휴리스틱</b> — 지금 분해는 규칙·키워드 기반입니다. 태그를 직접 고친 뒤 기술 조합을 받는 흐름이 맞습니다. 더 깊은 분해는 토론 단계의 프롬프트나 Worker LLM이 필요합니다.</p>';
  setPhase(2);
}

function runRecommend() {
  state.answers = inferAnswers(state.raw, state.steps);
  const note = state.redefine.slice(0, 180);
  state.diagnosis = diagnose(state.answers, note, 'ko');
  // 시작 프롬프트에 루프·기능 맥락을 덧붙인다 (diagnosis 결과는 유지, 화면 프롬프트만 보강)
  const extra = [
    '',
    '[AX Problem–Solution Loop]',
    `- 문제 재정의: ${state.redefine}`,
    '- 업무 단계와 AI 기능:',
    ...state.steps.map((s, i) => `  ${i + 1}. ${s.body} → ${s.caps.map(id => CAPS.find(c => c.id === id)?.label).join(', ')}`)
  ].join('\n');
  state.diagnosis = { ...state.diagnosis, prompt: state.diagnosis.prompt + '\n' + extra };
  renderDiagnosis();
  setPhase(3);
}

function runDiscuss() {
  state.chat = [];
  renderDiscuss();
  setPhase(4);
}

function setupVoice() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const btn = $('s2VoiceBtn');
  if (!SR) {
    btn.disabled = true;
    btn.title = '이 브라우저는 음성 입력을 지원하지 않습니다. 녹음 원고를 붙여 넣으세요.';
    $('s2VoiceStatus').textContent = '음성 미지원 — 전사문을 붙여 넣어도 됩니다.';
    return;
  }
  recog = new SR();
  recog.lang = 'ko-KR';
  recog.continuous = true;
  recog.interimResults = true;
  let base = '';
  recog.onresult = ev => {
    let interim = '';
    let final = '';
    for (let i = ev.resultIndex; i < ev.results.length; i++) {
      const t = ev.results[i][0].transcript;
      if (ev.results[i].isFinal) final += t;
      else interim += t;
    }
    if (final) base = (base ? base + ' ' : '') + final.trim();
    $('s2Input').value = (base + (interim ? ' ' + interim : '')).trim();
  };
  recog.onerror = () => stopVoice();
  recog.onend = () => {
    if (state.listening) {
      try { recog.start(); } catch { stopVoice(); }
    }
  };
  btn.addEventListener('click', () => {
    if (state.listening) stopVoice();
    else {
      base = $('s2Input').value.trim();
      state.listening = true;
      btn.setAttribute('aria-pressed', 'true');
      btn.textContent = '음성 중지';
      $('s2VoiceStatus').textContent = '듣는 중 — 업무 맥락을 말해 주세요.';
      $('s2VoiceStatus').classList.add('is-live');
      try { recog.start(); } catch { stopVoice(); }
    }
  });
}

function stopVoice() {
  state.listening = false;
  try { recog && recog.stop(); } catch { /* ignore */ }
  const btn = $('s2VoiceBtn');
  btn.setAttribute('aria-pressed', 'false');
  btn.textContent = '음성으로 말하기';
  $('s2VoiceStatus').textContent = '음성 입력을 멈췄습니다. 글을 고친 뒤 분해하세요.';
  $('s2VoiceStatus').classList.remove('is-live');
}

function bind() {
  mountTheme();
  setupVoice();

  $('s2SampleBtn').addEventListener('click', () => {
    $('s2Input').value = SAMPLE.text;
    $('s2InputHint').textContent = '';
    $('s2SampleBadge').hidden = false;
  });
  $('s2StartBtn').addEventListener('click', runDecompose);
  $('s2Back1').addEventListener('click', () => setPhase(1));
  $('s2ToRecommend').addEventListener('click', runRecommend);
  $('s2Back2').addEventListener('click', () => setPhase(2));
  $('s2ToDiscuss').addEventListener('click', runDiscuss);
  $('s2Back3').addEventListener('click', () => setPhase(3));
  $('s2Restart').addEventListener('click', () => {
    state.steps = [];
    state.diagnosis = null;
    state.chat = [];
    setPhase(1);
  });

  $('s2CopyPrompt').addEventListener('click', async () => {
    const t = $('s2DiagPrompt').textContent;
    try {
      await navigator.clipboard.writeText(t);
      $('s2CopyPrompt').textContent = '복사됨';
      setTimeout(() => { $('s2CopyPrompt').textContent = '프롬프트 복사'; }, 1500);
    } catch { /* ignore */ }
  });
  $('s2CopyDiscuss').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText($('s2DiscussPrompt').textContent);
      $('s2CopyDiscuss').textContent = '복사됨';
      setTimeout(() => { $('s2CopyDiscuss').textContent = '토론 프롬프트 복사'; }, 1500);
    } catch { /* ignore */ }
  });

  $('s2ChatForm').addEventListener('submit', e => {
    e.preventDefault();
    sendChat($('s2ChatInput').value);
  });
}

bind();
setPhase(1);
