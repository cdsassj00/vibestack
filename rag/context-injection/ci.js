// 맥락주입 교재: 테마, 예제 복사, 목차 현재 위치 표시
import { mountTheme } from '/ref/ref.js?v=1';
mountTheme();

const body = document.getElementById('ciBody');
body.addEventListener('click', e => {
  const b = e.target.closest('.ci-copy');
  if (!b) return;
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
