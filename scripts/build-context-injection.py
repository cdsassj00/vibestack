"""맥락주입 교재 원본 HTML(쪽 나눔 책 형식)을 VibeStack 디자인 페이지로 바꾼다.
사용: python3 scripts/build-context-injection.py <원본 교재.html>
결과: rag/context-injection/index.html (스타일 ci.css, 동작 ci.js 는 따로 관리)
원본의 <template id="book-source"> 안 본문을 그대로 옮기고, 표지는 hero로, h2·h3로 목차를 만든다.
"""
import sys, re, html, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
src = pathlib.Path(sys.argv[1]).read_text(encoding='utf-8')
tpl = src.split('<template id="book-source">', 1)[1].split('</template>', 1)[0]
cover, body = tpl.split('</header>', 1)
body = body.strip().replace('<button type="button" class="copy">복사</button>', '<button type="button" class="ci-copy">복사</button>')

items = []
for m in re.finditer(r'<h([23])([^>]*)id="([^"]+)"[^>]*>(.*?)</h\1>', body, re.S):
    lvl, _, i, t = m.groups()
    t = re.sub('<[^>]+>', '', t).strip()
    items.append(f'<li class="toc-{lvl}"><a href="#{html.escape(i, quote=True)}">{html.escape(t)}</a></li>')

sub = re.search(r'<p class="subtitle">(.*?)</p>', cover).group(1)
scope = re.search(r'<p class="scope">(.*?)</p>', cover).group(1)
lede = re.search(r'<p class="lede">(.*?)</p>', cover, re.S).group(1)

head = (ROOT / 'rag/index.html').read_text(encoding='utf-8').split('<main id="top">')[0]
head = re.sub(r'<title>[^<]*</title>', '<title>Context Injection 맥락주입 교재 - VibeStack</title>', head)
head = re.sub(r'<meta name="description" content="[^"]*">', '<meta name="description" content="리더와 기관을 위한 맥락주입 AI 방법론. 공공문서로 배우는 맥락주입·RAG 검색·포맷·파싱 실습 교재">', head)
head = head.replace('<link rel="stylesheet" href="/ref/ref.css?v=1">', '<link rel="stylesheet" href="/rag/context-injection/ci.css?v=2">')
head = head.replace('<body class="page-ref">', '<body class="page-ref page-ci">')
assert 'ci.css' in head and 'page-ci' in head and 'data-site-nav="rag"' in head

toc = '\n            '.join(items)
page = head + f'''  <main id="top">
    <section class="hero ci-hero">
      <div class="hero-glow" aria-hidden="true"></div>
      <div class="hero-content">
        <p class="overline-label"><a href="/rag/">RAG 실험실</a> · 교재</p>
        <h1 class="hero-title">Context Injection<br><span class="hero-title-accent">맥락주입 교재</span></h1>
        <p class="hero-sub">{sub}. {lede}</p>
        <p class="ci-scope">{scope}</p>
        <p class="ci-scope"><a class="ci-switch" href="/rag/context-injection/easy/">코드 없이 쉽게 읽기</a></p>
      </div>
    </section>

    <div class="container ci-layout">
      <nav class="ci-toc" aria-label="교재 목차">
        <details open id="ciTocBox"><summary>목차</summary>
          <ol>
            {toc}
          </ol>
        </details>
      </nav>
      <article class="ci-body" id="ciBody">
{body}
      </article>
    </div>
  </main>

  <script type="module" src="/rag/context-injection/ci.js?v=2"></script>
</body>
</html>
'''
(ROOT / 'rag/context-injection/index.html').write_text(page, encoding='utf-8')
print(f'목차 {len(items)}개, {len(page):,}자')
