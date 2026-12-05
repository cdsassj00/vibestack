// 링크 미리보기(썸네일 카드) 생성기
// 모든 HTML 페이지에 Open Graph·트위터 카드 태그를 넣고, 페이지마다 1200×630 썸네일(og/*.jpg)을 만든다.
// 쓰는 법: node scripts/build-og.mjs            (태그 + 이미지)
//          node scripts/build-og.mjs --tags-only (태그만, 이미지는 그대로)
// 페이지를 추가하거나 제목·설명을 바꾸면, 또는 초크토크·맥락주입 교재를 다시 생성하면 다시 돌린다.
// 태그는 <!-- og:start --> … <!-- og:end --> 사이에 넣으므로 여러 번 돌려도 한 벌만 남는다.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { createRequire } from 'node:module';

const ROOT = new URL('..', import.meta.url).pathname;
const SITE = 'https://ag-firebase-board-2026.web.app';
const SKIP_DIR = new Set(['node_modules', 'libs', 'og', 'worker', 'tests', 'scripts', 'docs', '.git', '.github', 'wheels']);
const SKIP_FILE = new Set(['404.html']);
const TAGS_ONLY = process.argv.includes('--tags-only');

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name.startsWith('.') || SKIP_DIR.has(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (name.endsWith('.html') && !SKIP_FILE.has(name)) out.push(relative(ROOT, p).split(sep).join('/'));
  }
  return out;
}

const decode = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const strip = (s) => decode(s.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
const cut = (s, n) => (s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : s);

// 주소별 묶음 이름과 색
const SECTIONS = [
  ['browser/stack/', '브라우저 능력 사전', '#64d2ff'],
  ['browser/', '브라우저 능력 사전 · 체험', '#64d2ff'],
  ['motion/', '모션·영상 능력 사전', '#bf5af2'],
  ['ref/', '개발 자료 사전', '#30d158'],
  ['agent-atlas/', '에이전트는 어떻게 일을 하는가', '#ff9f0a'],
  ['agent-lab/', '에이전트는 어떻게 일을 하는가 · 실습', '#ff9f0a'],
  ['rag/', 'RAG · 맥락주입', '#5ac8fa'],
  ['chalk/', '초크토크 도식', '#ffd60a'],
  ['eval/', '데이터 분석 기초 · 분류 모델', '#0a84ff'],
  ['curriculum/', 'AI 업무활용 교육과정', '#0a84ff'],
  ['vibecoding/', 'AI 바이브코딩 교육과정', '#0a84ff']
];
const section = (f) => SECTIONS.find(([p]) => f.startsWith(p)) || ['', 'AI 강사용 지침 사이트', '#0a84ff'];

function pageUrl(f) {
  if (f === 'index.html') return SITE + '/';
  if (f.endsWith('/index.html')) return SITE + '/' + f.slice(0, -'index.html'.length);
  return SITE + '/' + f.replace(/\.html$/, '');
}
const slug = (f) => (f === 'index.html' ? 'home' : f.replace(/\/index\.html$/, '').replace(/\.html$/, '').replace(/[^a-zA-Z0-9가-힣-]+/g, '-'));

function info(f, html) {
  const head = html.slice(0, html.search(/<\/head>/i) + 1 || 20000);
  let title = strip((head.match(/<title>([\s\S]*?)<\/title>/i) || [, ''])[1]);
  title = title.replace(/^VibeStack\s*[-–]\s*/, '').split(/\s+[-–]\s+/)[0]
  title = title.replace(/\s*[-–·|]\s*VibeStack\s*$/, '').replace(/\s*·\s*브라우저 능력 사전\s*$/, '').replace(/\s*—\s*시스템 조감도$/, ' 시스템 조감도') || 'VibeStack';
  const md = head.match(/<meta\s+name="description"\s+content="([^"]*)"/i);
  let desc = md ? decode(md[1]) : '';
  if (!desc) {
    const sum = html.match(/<p class="sum">([\s\S]*?)<\/p>/i);
    if (sum) desc = strip(sum[1]);
  }
  const [, label, color] = section(f);
  if (!desc) desc = f.startsWith('browser/') ? `${title}. 설치 없이 브라우저에서 바로 실행해 보는 체험 페이지입니다.` : `${label} · VibeStack`;
  return { title, desc, label, color, hasDesc: !!md };
}

function tagBlock(f, i) {
  const img = `${SITE}/og/${encodeURI(slug(f))}.jpg`;
  const t = esc(i.title + ' - VibeStack'), d = esc(cut(i.desc, 160));
  return [
    '<!-- og:start -->',
    ...(i.hasDesc ? [] : [`<meta name="description" content="${d}">`]),
    '<meta property="og:type" content="website">',
    '<meta property="og:site_name" content="VibeStack">',
    '<meta property="og:locale" content="ko_KR">',
    `<meta property="og:title" content="${t}">`,
    `<meta property="og:description" content="${d}">`,
    `<meta property="og:url" content="${pageUrl(f)}">`,
    `<meta property="og:image" content="${img}">`,
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    `<meta property="og:image:alt" content="${esc(i.title)}">`,
    '<meta name="twitter:card" content="summary_large_image">',
    `<meta name="twitter:title" content="${t}">`,
    `<meta name="twitter:description" content="${d}">`,
    `<meta name="twitter:image" content="${img}">`,
    '<!-- og:end -->'
  ].join('\n  ');
}

function card(i) {
  const tl = i.title.length;
  const size = tl <= 14 ? 76 : tl <= 22 ? 64 : tl <= 34 ? 54 : 46;
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
<style>
*{box-sizing:border-box;margin:0}
html,body{width:1200px;height:630px;background:#000;font-family:'Pretendard Variable',Pretendard,sans-serif;color:#f5f5f7;overflow:hidden}
.bar{position:absolute;left:0;right:0;top:0;height:12px;background:linear-gradient(90deg,#b8862b,#f2c94c,#b8862b)}
.glow{position:absolute;top:-260px;right:-160px;width:760px;height:620px;border-radius:50%;background:radial-gradient(closest-side,${i.color}33,transparent)}
.wrap{position:absolute;inset:12px 0 0 0;padding:64px 80px 56px;display:flex;flex-direction:column}
.brand{display:flex;align-items:center;gap:14px;font-size:28px;font-weight:700;letter-spacing:-.01em}
.ic{width:44px;height:44px;border-radius:12px;background:#0a84ff;display:flex;align-items:center;justify-content:center}
.label{margin-top:52px;font-size:26px;font-weight:600;color:${i.color}}
h1{margin-top:14px;font-size:${size}px;line-height:1.18;font-weight:800;letter-spacing:-.03em;word-break:keep-all;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
p{margin-top:22px;font-size:26px;line-height:1.5;color:#a1a1a6;word-break:keep-all;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.foot{margin-top:auto;display:flex;justify-content:space-between;align-items:center;font-size:21px;color:#6e6e73}
.foot b{color:#f2c94c;font-weight:700}
</style></head><body><div class="bar"></div><div class="glow"></div><div class="wrap">
<div class="brand"><span class="ic"><svg width="24" height="24" viewBox="0 0 24 24" fill="#fff"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/></svg></span>VibeStack</div>
<div class="label">${esc(i.label)}</div>
<h1>${esc(i.title)}</h1>
<p>${esc(cut(i.desc, 120))}</p>
<div class="foot"><span><b>CDSA</b> 한국데이터사이언티스트협회</span><span>ag-firebase-board-2026.web.app</span></div>
</div></body></html>`;
}

const files = walk(ROOT).sort();
const items = [];
for (const f of files) {
  const path = join(ROOT, f);
  let html = readFileSync(path, 'utf8');
  if (!/<\/head>/i.test(html)) continue;
  html = html.replace(/\n?\s*<!-- og:start -->[\s\S]*?<!-- og:end -->/, '');
  const i = info(f, html);
  html = html.replace(/(\s*)<\/head>/i, (m, ws) => `\n  ${tagBlock(f, i)}${ws}</head>`);
  writeFileSync(path, html);
  items.push({ f, i });
}
console.log(`태그: ${items.length}개 페이지`);

if (!TAGS_ONLY) {
  const require = createRequire(import.meta.url);
  const { chromium } = require('playwright');
  mkdirSync(join(ROOT, 'og'), { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  for (const { f, i } of items) {
    await page.setContent(card(i), { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: join(ROOT, 'og', slug(f) + '.jpg'), type: 'jpeg', quality: 82 });
  }
  await browser.close();
  console.log(`이미지: ${items.length}개 (og/)`);
}
