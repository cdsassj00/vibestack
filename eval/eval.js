// 분류 모델 평가 지표(/eval/) 화면 스크립트
// 예시 데이터 20행(복지 위기가구 발굴, 가상 자료)으로 임계값에 따라 혼동행렬·지표·ROC가 함께 바뀐다.
import { mountTheme } from '/ref/ref.js?v=1';

// y: 실제 결과(1 = 위기가구, 0 = 위기 아님), s: 모델 점수(위기일 가능성, 0~1)
export const ROWS = [
  { id: 'A01', f: '단전 3개월, 건강보험료 6개월 체납', s: 0.95, y: 1 },
  { id: 'A02', f: '단수, 월세 4개월 체납', s: 0.91, y: 1 },
  { id: 'A03', f: '건강보험료 5개월 체납, 최근 이사', s: 0.86, y: 0 },
  { id: 'A04', f: '1인 고령, 통신비 체납, 병원 이용 중단', s: 0.82, y: 1 },
  { id: 'A05', f: '실직 신고, 관리비 체납', s: 0.77, y: 1 },
  { id: 'A06', f: '관리비 3개월 체납', s: 0.71, y: 0 },
  { id: 'A07', f: '가스 공급 중단, 통신비 체납', s: 0.66, y: 1 },
  { id: 'A08', f: '1인 중장년, 건강보험료 체납', s: 0.58, y: 1 },
  { id: 'A09', f: '통신비 2개월 체납', s: 0.52, y: 0 },
  { id: 'A10', f: '고용보험 상실, 체납 기록 없음', s: 0.47, y: 1 },
  { id: 'A11', f: '관리비 1개월 체납', s: 0.44, y: 0 },
  { id: 'A12', f: '최근 전입, 통신비 1개월 체납', s: 0.39, y: 0 },
  { id: 'A13', f: '한부모, 체납 기록 없음', s: 0.35, y: 1 },
  { id: 'A14', f: '건강보험료 1개월 체납', s: 0.31, y: 0 },
  { id: 'A15', f: '고령 부부, 체납 없음', s: 0.27, y: 0 },
  { id: 'A16', f: '통신비 1개월 체납', s: 0.22, y: 0 },
  { id: 'A17', f: '체납 없음, 최근 이직', s: 0.18, y: 0 },
  { id: 'A18', f: '체납 없음', s: 0.13, y: 0 },
  { id: 'A19', f: '체납 없음, 자가 거주', s: 0.09, y: 0 },
  { id: 'A20', f: '체납 없음, 소득 안정', s: 0.05, y: 0 }
];

// 점수가 임계값 이상이면 '위기'로 판정한다
export function confusion(rows, t) {
  const c = { tp: 0, fp: 0, fn: 0, tn: 0 };
  for (const r of rows) {
    const p = r.s >= t ? 1 : 0;
    if (p && r.y) c.tp++; else if (p && !r.y) c.fp++; else if (!p && r.y) c.fn++; else c.tn++;
  }
  return c;
}
const div = (a, b) => (b ? a / b : null);
export function metrics(c) {
  const precision = div(c.tp, c.tp + c.fp);
  const recall = div(c.tp, c.tp + c.fn);
  return {
    accuracy: div(c.tp + c.tn, c.tp + c.fp + c.fn + c.tn),
    precision,
    recall,
    f1: precision != null && recall != null && precision + recall > 0 ? 2 * precision * recall / (precision + recall) : null,
    fpr: div(c.fp, c.fp + c.tn),
    specificity: div(c.tn, c.fp + c.tn)
  };
}
// 모든 위기가구·비위기가구 쌍 가운데 위기가구 점수가 더 높은 쌍의 비율(= ROC 곡선 아래 넓이)
export function auc(rows) {
  const pos = rows.filter(r => r.y), neg = rows.filter(r => !r.y);
  let win = 0;
  for (const p of pos) for (const n of neg) win += p.s > n.s ? 1 : p.s === n.s ? 0.5 : 0;
  return { win, pairs: pos.length * neg.length, value: win / (pos.length * neg.length) };
}
// 임계값을 높은 점수부터 낮춰 가며 얻는 ROC 점들
export function rocPoints(rows) {
  const ts = [1.01, ...[...new Set(rows.map(r => r.s))].sort((a, b) => b - a)];
  return ts.map(t => { const m = metrics(confusion(rows, t)); return { t, x: m.fpr, y: m.recall }; });
}

if (typeof document !== 'undefined') init();

function init() {
  mountTheme();
  const $ = (id) => document.getElementById(id);
  const fmt = (v) => (v == null ? '계산 불가' : v.toFixed(2));
  const pct = (v) => (v == null ? '-' : Math.round(v * 100) + '%');
  const P = ROWS.filter(r => r.y).length;
  const N = ROWS.length - P;
  const A = auc(ROWS);
  const pts = rocPoints(ROWS);

  // 표
  const body = $('rows');
  const rowEls = ROWS.map(r => {
    const tr = document.createElement('tr');
    const cells = [r.id, r.f, r.s.toFixed(2), r.y ? '위기' : '위기 아님', '', ''];
    cells.forEach((v, i) => { const td = document.createElement('td'); td.textContent = v; if (i === 2) td.className = 'num'; tr.append(td); });
    return tr;
  });
  const cut = document.createElement('tr');
  cut.className = 'cut';
  const cutTd = document.createElement('td');
  cutTd.colSpan = 6;
  cut.append(cutTd);

  // ROC 그림 (정적 SVG, 좌표 0~1을 40~280 상자에 그림)
  const X = (v) => 40 + v * 240, Y = (v) => 280 - v * 240;
  const svg = $('rocSvg');
  const ns = 'http://www.w3.org/2000/svg';
  const mk = (tag, attrs) => { const e = document.createElementNS(ns, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
  const area = 'M' + X(0) + ',' + Y(0) + ' ' + pts.map(p => 'L' + X(p.x) + ',' + Y(p.y)).join(' ') + ' L' + X(1) + ',' + Y(0) + ' Z';
  svg.append(mk('path', { d: area, class: 'roc-area' }));
  for (let i = 0; i <= 4; i++) {
    const v = i / 4;
    svg.append(mk('line', { x1: X(v), y1: Y(0), x2: X(v), y2: Y(1), class: 'roc-grid' }));
    svg.append(mk('line', { x1: X(0), y1: Y(v), x2: X(1), y2: Y(v), class: 'roc-grid' }));
    const tx = mk('text', { x: X(v), y: 298, class: 'roc-tick', 'text-anchor': 'middle' }); tx.textContent = v.toFixed(2).replace(/0$/, ''); svg.append(tx);
    const ty = mk('text', { x: 32, y: Y(v) + 4, class: 'roc-tick', 'text-anchor': 'end' }); ty.textContent = v.toFixed(2).replace(/0$/, ''); svg.append(ty);
  }
  svg.append(mk('line', { x1: X(0), y1: Y(0), x2: X(1), y2: Y(1), class: 'roc-diag' }));
  svg.append(mk('polyline', { points: pts.map(p => X(p.x) + ',' + Y(p.y)).join(' '), class: 'roc-line' }));
  const lx = mk('text', { x: 160, y: 318, class: 'roc-label', 'text-anchor': 'middle' }); lx.textContent = '잘못 경보 비율 (FPR)'; svg.append(lx);
  const ly = mk('text', { x: 12, y: 160, class: 'roc-label', 'text-anchor': 'middle', transform: 'rotate(-90 12 160)' }); ly.textContent = '재현율 (TPR)'; svg.append(ly);
  const at = mk('text', { x: X(0.62), y: Y(0.3), class: 'roc-auc', 'text-anchor': 'middle' }); at.textContent = 'AUC ' + A.value.toFixed(3); svg.append(at);
  const dot = mk('circle', { r: 7, class: 'roc-dot' });
  svg.append(dot);

  $('aucWin').textContent = A.win;
  $('aucPairs').textContent = A.pairs;
  $('aucPos').textContent = P;
  $('aucNeg').textContent = N;
  $('aucVal').textContent = A.value.toFixed(3);

  const sliders = [...document.querySelectorAll('input.thr')];
  function set(t) {
    t = Math.round(t * 100) / 100;
    sliders.forEach(s => { s.value = t; });
    document.querySelectorAll('.thr-val').forEach(e => { e.textContent = t.toFixed(2); });
    const c = confusion(ROWS, t), m = metrics(c);

    // 표: 점수 순으로 놓고 임계값 위치에 구분선
    body.textContent = '';
    let placed = false;
    ROWS.forEach((r, i) => {
      if (!placed && r.s < t) { cutTd.textContent = '임계값 ' + t.toFixed(2) + ' : 이 줄 위는 위기로 판정, 아래는 위기 아님으로 판정'; body.append(cut); placed = true; }
      const p = r.s >= t;
      const k = p && r.y ? 'tp' : p ? 'fp' : r.y ? 'fn' : 'tn';
      const tr = rowEls[i];
      tr.className = 'r-' + k;
      tr.children[4].textContent = p ? '위기' : '위기 아님';
      tr.children[5].innerHTML = '<span class="tag t-' + k + '">' + { tp: 'TP 맞게 찾음', fp: 'FP 잘못 경보', fn: 'FN 놓침', tn: 'TN 맞게 넘김' }[k] + '</span>';
      body.append(tr);
    });
    if (!placed) { cutTd.textContent = '임계값 ' + t.toFixed(2) + ' : 모든 가구를 위기로 판정'; body.append(cut); }

    // 혼동행렬
    for (const k of ['tp', 'fp', 'fn', 'tn']) document.querySelectorAll('.n-' + k).forEach(e => { e.textContent = c[k]; });

    // 지표
    const put = (key, v, formula) => {
      document.querySelectorAll('.v-' + key).forEach(e => { e.textContent = fmt(v); });
      document.querySelectorAll('.p-' + key).forEach(e => { e.textContent = pct(v); });
      document.querySelectorAll('.f-' + key).forEach(e => { e.textContent = formula; });
      document.querySelectorAll('.b-' + key).forEach(e => { e.style.width = (v == null ? 0 : v * 100) + '%'; });
    };
    put('accuracy', m.accuracy, `(${c.tp} + ${c.tn}) ÷ ${ROWS.length}`);
    put('precision', m.precision, `${c.tp} ÷ (${c.tp} + ${c.fp})`);
    put('recall', m.recall, `${c.tp} ÷ (${c.tp} + ${c.fn})`);
    put('f1', m.f1, m.precision == null ? '정밀도를 계산할 수 없음' : `2 × ${fmt(m.precision)} × ${fmt(m.recall)} ÷ (${fmt(m.precision)} + ${fmt(m.recall)})`);
    put('fpr', m.fpr, `${c.fp} ÷ (${c.fp} + ${c.tn})`);

    $('sumLine').textContent = `위기로 판정한 ${c.tp + c.fp}가구 가운데 실제 위기 ${c.tp}가구, 실제 위기 ${P}가구 가운데 ${c.fn}가구를 놓쳤습니다.`;

    // ROC 위 현재 점
    dot.setAttribute('cx', X(m.fpr));
    dot.setAttribute('cy', Y(m.recall));
    $('rocNow').textContent = `임계값 ${t.toFixed(2)} → 잘못 경보 비율 ${fmt(m.fpr)}, 재현율 ${fmt(m.recall)}`;
  }
  sliders.forEach(s => s.addEventListener('input', () => set(parseFloat(s.value))));
  document.querySelectorAll('[data-t]').forEach(b => b.addEventListener('click', () => {
    set(parseFloat(b.dataset.t));
    const go = b.dataset.go && document.getElementById(b.dataset.go);
    if (go) go.scrollIntoView({ block: 'start' });
  }));
  set(0.5);
}
