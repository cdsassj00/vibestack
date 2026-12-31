/**
 * 스택추천2
 * Part A: 업무 해체 사례집(정적) · Part B: 스무고개 → diagnosis.js 결과
 * 두 부분은 기능적으로 연결하지 않는다.
 */
import { diagnose, STAGES } from '../diagnosis.js';
import { MODULES } from '../vibecoding/data.js';
import { mountTheme } from '../ref/ref.js';
import { CASES, LOOP_LABELS, CAP_LABEL } from './cases.js';
import { WIZ_QUESTIONS, toDiagnosisAnswers, capabilityPlan, CAP_KO } from './questions.js';

const AGENT_ENDPOINT = 'https://vibestack.sjshin.workers.dev/agent';
const MODULES_BY_ID = Object.fromEntries(MODULES.map(m => [m.id, m]));

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));
const $ = id => document.getElementById(id);

const state = {
  caseId: CASES[0].id,
  answers: {},
  step: 0,
  note: '',
  diagnosis: null,
  caps: [],
  chat: []
};

function activeQuestions() {
  return WIZ_QUESTIONS.filter(q => !q.when || q.when(state.answers));
}

/* ---------- Part A ---------- */
function renderCaseTabs() {
  $('s2CaseTabs').innerHTML = CASES.map(c => `
    <button type="button" class="s2-case-tab${c.id === state.caseId ? ' is-on' : ''}" data-id="${c.id}" aria-pressed="${c.id === state.caseId}">
      <span class="sec">${esc(c.sector)}</span>${esc(c.title)}
    </button>`).join('');
  $('s2CaseTabs').querySelectorAll('.s2-case-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      state.caseId = btn.dataset.id;
      renderCaseTabs();
      renderCase();
    });
  });
}

function renderCase() {
  const c = CASES.find(x => x.id === state.caseId) || CASES[0];
  const secClass = c.sector === '공공' ? 'gov' : 'biz';
  $('s2CasePanel').innerHTML = `
    <div class="s2-case-head">
      <div class="s2-case-meta">
        <span class="s2-pill ${secClass}">${esc(c.sector)}</span>
      </div>
      <h3 class="deck-title" style="margin-top:12px;text-align:left">${esc(c.title)}</h3>
      <p class="pain">${esc(c.pain)}</p>
    </div>
    <div class="s2-redef">
      <div class="k">문제 재정의 · 처음 생각 → 다시 적은 문제</div>
      <div class="from">처음: ${esc(c.firstThought)}</div>
      <div class="to">다시: ${esc(c.redefine)}</div>
    </div>
    <h4 class="diag-h">AX Problem–Solution Loop</h4>
    <div class="s2-loop-grid">
      ${LOOP_LABELS.map(l => `
        <div class="s2-loop-cell">
          <span class="n">${l.n}</span>
          <span class="t">${esc(l.t)}</span>
          <p class="d">${esc(c.loop[l.id] || l.d)}</p>
        </div>`).join('')}
    </div>
    <h4 class="diag-h">업무 단계 × AI 기능</h4>
    <div class="s2-steps">
      ${c.steps.map(s => `
        <article class="s2-step">
          <h4>${esc(s.title)}</h4>
          <p>${esc(s.body)}</p>
          <div class="s2-caps">
            ${s.caps.map(cap => `<span class="s2-cap${cap === 'rules' ? ' rules' : ''}">${esc(CAP_LABEL[cap] || cap)}</span>`).join('')}
          </div>
          <p class="s2-why"><b>이유</b> · ${esc(s.why)}</p>
        </article>`).join('')}
    </div>`;
}

/* ---------- Part B wizard ---------- */
function renderWizard() {
  const qs = activeQuestions();
  const box = $('questionBox');
  const deck = $('comboDeckBox');
  if (state.step >= qs.length) {
    showResult();
    return;
  }
  box.style.display = 'block';
  deck.style.display = 'none';
  $('s2DiscussWrap').style.display = 'none';

  const q = qs[state.step];
  const total = qs.length;
  $('progressFill').style.width = `${Math.round(((state.step + 1) / total) * 100)}%`;
  $('stepIndicator').textContent = `${state.step + 1} / ${total}`;
  $('prevStepBtn').disabled = state.step === 0;
  $('decisionQuestion').textContent = q.q;
  $('decisionDesc').textContent = q.desc;

  const grid = $('decisionOptionsGrid');
  grid.className = 'wizard-options-grid' + (q.options.length <= 3 ? '' : ' wizard-options-2');
  grid.innerHTML = q.options.map(o => `
    <button class="wizard-card-btn${state.answers[q.key] === o.v ? ' is-picked' : ''}" type="button" data-v="${esc(o.v)}">
      <div class="btn-title" style="justify-content:space-between;width:100%">
        <span>${esc(o.label)}</span>
        <span class="option-chevron" aria-hidden="true">›</span>
      </div>
      ${o.sub ? `<div class="btn-subtitle">${esc(o.sub)}</div>` : ''}
    </button>`).join('');

  grid.querySelectorAll('.wizard-card-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.answers[q.key] = btn.dataset.v;
      // 앞 답이 바뀌어 when이 거짓이 된 키는 지운다
      WIZ_QUESTIONS.forEach(x => {
        if (x.when && !x.when(state.answers)) delete state.answers[x.key];
      });
      state.step += 1;
      renderWizard();
      renderHistory();
    });
  });
  renderHistory();
}

function renderHistory() {
  const qs = activeQuestions();
  const done = qs.slice(0, state.step).filter(q => state.answers[q.key]);
  const el = $('treeHistory');
  if (!done.length) {
    el.innerHTML = '<span class="history-item">아직 없음</span>';
    return;
  }
  el.innerHTML = done.map(q => {
    const i = qs.indexOf(q);
    const opt = q.options.find(o => o.v === state.answers[q.key]);
    return `<button type="button" class="history-item history-btn" data-step="${i}">${esc(opt?.label || state.answers[q.key])}</button>`;
  }).join('<span class="history-sep" aria-hidden="true">›</span>');
  el.querySelectorAll('.history-btn').forEach(b => {
    b.addEventListener('click', () => {
      state.step = Number(b.dataset.step);
      renderWizard();
    });
  });
}

function resetWizard() {
  state.answers = {};
  state.step = 0;
  state.diagnosis = null;
  state.chat = [];
  $('s2ProblemNote').value = state.note;
  renderWizard();
  $('comboDeckBox').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function showResult() {
  state.note = ($('s2ProblemNote')?.value || '').trim();
  const mapped = toDiagnosisAnswers(state.answers);
  state.caps = capabilityPlan(state.answers);
  const r = diagnose(mapped, state.note, 'ko');
  // 기능 조합을 프롬프트에 덧붙임
  const capLines = state.caps.map(c => `- ${CAP_KO[c.cap] || c.cap} (${c.where}): ${c.note}`).join('\n');
  const extra = [
    '',
    '[문제에 맞는 AI 기능 조합]',
    capLines,
    '',
    '[안내]',
    '업무 분해 사례집의 특정 사례를 그대로 구현할 필요는 없습니다. 머릿속 문제에 위 조건을 적용해 주세요.',
    '규칙으로 충분한 구간과 AI가 필요한 구간을 나누고, 사람이 확인하는 단계를 두세요.'
  ].join('\n');
  state.diagnosis = { ...r, prompt: r.prompt + '\n' + extra, mapped };

  $('questionBox').style.display = 'none';
  const deck = $('comboDeckBox');
  deck.style.display = 'block';

  $('s2CapPlan').innerHTML = state.caps.map(c => `
    <div class="s2-cap-plan-row">
      <div><div class="c">${esc(CAP_KO[c.cap] || c.cap)}</div><div class="w">${esc(c.where)}</div></div>
      <div class="n">${esc(c.note)}</div>
    </div>`).join('');

  $('comboDeckTitle').textContent = `S${r.stage} ${r.stageName} × ${r.methodName}`;
  const labels = activeQuestions()
    .filter(q => state.answers[q.key])
    .map(q => q.options.find(o => o.v === state.answers[q.key])?.label)
    .filter(Boolean);
  $('diagConditions').textContent = labels.join(' · ');

  $('diagStage').textContent = `S${r.stage} ${r.stageName}`;
  $('diagStageDesc').textContent = r.stageDesc;
  $('diagSteps').innerHTML = Object.entries(STAGES).map(([k, v]) => {
    const on = r.need[k];
    return `<li class="diag-step${on ? ' on' : ''}${Number(k) === r.stage ? ' top' : ''}"><span>S${k}</span>${esc(v[0])}</li>`;
  }).join('');

  $('diagMethod').textContent = r.methodName;
  $('diagMethodDesc').textContent = r.methodDesc;
  const note = $('diagMethodNote');
  if (r.chosen && !r.fit) {
    note.innerHTML = `<b>고른 방식만으로는 어렵습니다.</b><ul>${r.reasons.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
  } else if (!r.chosen || r.chosen === null) {
    note.textContent = '조건에 맞춰 추천한 방식입니다.';
  } else {
    note.textContent = '고른 방식으로 만들 수 있습니다.';
  }

  $('diagStack').innerHTML = r.stack.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');
  $('diagWarn').innerHTML = r.warnings.map(w => `<li>${esc(w)}</li>`).join('');
  $('diagPrompt').textContent = state.diagnosis.prompt;
  $('diagModules').innerHTML = r.modules.map(id => MODULES_BY_ID[id]).filter(Boolean).map(m => `
    <a class="diag-mod" href="/vibecoding/#m=${encodeURIComponent(m.id)}">
      <span class="diag-mod-id">${m.d === 'O' ? '공통' : 'S' + m.l} · ${esc(m.id)}</span>
      <span class="diag-mod-t">${esc(m.t)}</span>
    </a>`).join('');

  deck.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* ---------- Discuss ---------- */
function buildDiscussPrompt() {
  const r = state.diagnosis;
  return `당신은 AX Problem–Solution Loop를 아는 바이브코딩 가이드입니다.
담당자가 머릿속에 둔 문제를 스무고개로 정리한 뒤 기술 조합을 받았습니다.
사실과 추측을 나누고, 바로 긴 코드 대신 다음 실험 한 가지를 정하게 도와 주세요.

[한 줄 문제]
${state.note || '(비어 있음)'}

[AI 기능 조합]
${state.caps.map(c => `- ${CAP_KO[c.cap]} (${c.where}): ${c.note}`).join('\n')}

[추천]
S${r.stage} ${r.stageName} × ${r.methodName}
${r.stack.map(([k, v]) => `- ${k}: ${v}`).join('\n')}

[ORID]
O 사실 · R 반응 · I 해석 · D 결정
먼저 O 질문 두 가지만 던져 주세요.`;
}

function openDiscuss() {
  if (!state.diagnosis) return;
  const wrap = $('s2DiscussWrap');
  wrap.style.display = 'block';
  const prompt = buildDiscussPrompt();
  $('s2DiscussPrompt').textContent = prompt;
  const q = encodeURIComponent(prompt.slice(0, 12000));
  $('s2BtnChatGPT').href = `https://chatgpt.com/?q=${q}`;
  $('s2BtnGemini').href = `https://gemini.google.com/app?q=${q}`;
  $('s2BtnClaude').href = `https://claude.ai/new?q=${q}`;
  $('s2Orid').innerHTML = [
    ['O · 사실', '실제로 한 행동과 기록에 남은 말부터 확인합니다.'],
    ['R · 반응', '예상과 달랐던 지점, 마음에 걸린 불편을 짚습니다.'],
    ['I · 해석', '규칙만으로 될 일과 AI가 필요한 일을 가릅니다.'],
    ['D · 결정', '이번 주에 시험할 최소 구현과 확인할 사람을 정합니다.']
  ].map(([k, t]) => `<li><span class="k">${esc(k)}</span><span class="t">${esc(t)}</span></li>`).join('');
  state.chat = [{ role: 'sys', text: 'Worker /agent로 토론을 시도합니다. 막히면 위 프롬프트를 복사해 외부 AI에서 이어 가세요.' }];
  paintChat();
  wrap.scrollIntoView({ behavior: 'smooth', block: 'start' });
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
  if (!content || !state.diagnosis) return;
  state.chat.push({ role: 'user', text: content });
  paintChat();
  $('s2ChatInput').value = '';
  $('s2ChatSend').disabled = true;
  const prior = state.chat.filter(m => m.role === 'user' || m.role === 'assistant');
  const history = prior.length <= 1
    ? [{ role: 'user', content: buildDiscussPrompt() + '\n\n[담당자]\n' + content }]
    : [
      { role: 'user', content: buildDiscussPrompt() },
      ...prior.slice(0, -1).map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.text })),
      { role: 'user', content: content }
    ];
  try {
    const res = await fetch(AGENT_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: [
          { role: 'system', content: '당신은 한국어 퍼실리테이터입니다. 짧고 담백한 합니다체로, 한 번에 질문 2개 이하.' },
          ...history
        ],
        model: 'deepseek/deepseek-v4.1-flash'
      })
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      state.chat.push({ role: 'sys', text: `실시간 토론 불가 (${data?.error || res.status}). 프롬프트를 복사해 이어 가세요.` });
    } else {
      state.chat.push({ role: 'assistant', text: data?.message?.content || '(빈 응답)' });
    }
  } catch {
    state.chat.push({ role: 'sys', text: '네트워크 오류입니다. 복사형 프롬프트를 사용해 주세요.' });
  }
  $('s2ChatSend').disabled = false;
  paintChat();
}

/* ---------- bind ---------- */
function bind() {
  mountTheme();
  renderCaseTabs();
  renderCase();
  renderWizard();

  $('prevStepBtn').addEventListener('click', () => {
    if (state.step > 0) { state.step -= 1; renderWizard(); }
  });
  $('resetTreeBtn').addEventListener('click', resetWizard);
  $('restartWizardBtn')?.addEventListener('click', () => {
    resetWizard();
    $('partB').scrollIntoView({ behavior: 'smooth' });
  });
  $('s2ToDiscuss')?.addEventListener('click', openDiscuss);
  $('s2CopyPrompt')?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText($('diagPrompt').textContent);
      $('s2CopyPrompt').textContent = '복사됨';
      setTimeout(() => { $('s2CopyPrompt').textContent = '프롬프트 복사'; }, 1500);
    } catch { /* ignore */ }
  });
  $('s2CopyDiscuss')?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText($('s2DiscussPrompt').textContent);
      $('s2CopyDiscuss').textContent = '복사됨';
      setTimeout(() => { $('s2CopyDiscuss').textContent = '토론 프롬프트 복사'; }, 1500);
    } catch { /* ignore */ }
  });
  $('s2ChatForm')?.addEventListener('submit', e => {
    e.preventDefault();
    sendChat($('s2ChatInput').value);
  });
  $('s2ProblemNote')?.addEventListener('change', () => {
    state.note = $('s2ProblemNote').value.trim();
  });
}

bind();
