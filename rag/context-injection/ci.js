// 맥락주입 교재: 테마, 예제 코드 접기·복사, 목차 현재 위치 표시 (쉽게 읽기 페이지도 함께 씀)
import { mountTheme } from '/ref/ref.js?v=1';
mountTheme();

const body = document.getElementById('ciBody');
// 예제 코드는 기본으로 접어 두고, 펼침 상태는 이 브라우저에만 기억한다
const samples = [...body.querySelectorAll('figure.sample')];
let allBtn = null;
function setOne(f, open) {
  f.classList.toggle('folded', !open);
  const b = f.querySelector('.ci-fold');
  b.textContent = open ? '접기' : '코드 보기';
  b.setAttribute('aria-expanded', String(open));
}
function setAll(open) {
  samples.forEach(f => setOne(f, open));
  allBtn.textContent = open ? '모두 접기' : '모두 펼치기';
  allBtn.dataset.open = open ? '1' : '';
  try { localStorage.setItem('ci_code_open', open ? '1' : '0'); } catch (e) {}
}
if (samples.length) {
  samples.forEach(f => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'ci-copy ci-fold';
    const cap = f.querySelector('figcaption');
    cap.insertBefore(b, cap.querySelector('.ci-copy'));
  });
  const bar = document.createElement('div');
  bar.className = 'ci-codebar';
  bar.innerHTML = `<p>예제 코드 ${samples.length}개는 접어 두었습니다. 설명을 먼저 읽고 필요한 예제만 펼쳐 보세요. 코드 없이 정리한 <a href="/rag/context-injection/easy/">쉽게 읽기</a>도 있습니다.</p><button type="button" class="ci-copy"></button>`;
  body.prepend(bar);
  allBtn = bar.querySelector('button');
  let open = false;
  try { open = localStorage.getItem('ci_code_open') === '1'; } catch (e) {}
  setAll(open);
  allBtn.addEventListener('click', () => setAll(!allBtn.dataset.open));
}

body.addEventListener('click', e => {
  const fold = e.target.closest('.ci-fold');
  if (fold) { const f = fold.closest('figure'); setOne(f, f.classList.contains('folded')); return; }
  const b = e.target.closest('.ci-copy');
  if (!b || b === allBtn) return;
  const code = b.closest('figure')?.querySelector('pre');
  if (!code) return;
  navigator.clipboard?.writeText(code.innerText).then(() => {
    b.textContent = '복사됨';
    setTimeout(() => { b.textContent = '복사'; }, 1200);
  });
});

// 좁은 화면에서는 목차를 접어 둔다
const box = document.getElementById('ciTocBox');
if (matchMedia('(max-width: 960px)').matches) box.open = false;
document.querySelectorAll('.ci-toc a').forEach(a => a.addEventListener('click', () => {
  if (matchMedia('(max-width: 960px)').matches) box.open = false;
}));

// 지금 읽는 장을 목차에 표시
const links = new Map([...document.querySelectorAll('.ci-toc a')].map(a => [decodeURIComponent(a.hash.slice(1)), a]));
const heads = [...body.querySelectorAll('h2[id], h3[id]')].filter(h => links.has(h.id));
let current = null;
function update() {
  const line = Math.max((document.querySelector('.app-header')?.getBoundingClientRect().bottom || 100) + 40, innerHeight * 0.3);
  let id = heads[0]?.id;
  for (const h of heads) { if (h.getBoundingClientRect().top <= line) id = h.id; else break; }
  if (id === current) return;
  current = id;
  links.forEach(a => a.removeAttribute('aria-current'));
  links.get(id)?.setAttribute('aria-current', 'true');
}
let queued = false;
addEventListener('scroll', () => {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => { queued = false; update(); });
}, { passive: true });
update();
