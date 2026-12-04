"""초크토크 도식 원본 HTML(현재 9편)을 /chalk/ 아래로 옮긴다.
사용: python3 scripts/build-chalk.py <원본 폴더>
원본 폴더에 01_AI.html … 09_Plugin_Marketplace.html(EDITIONS 목록)이 있어야 한다(앞에 붙은 업로드 접두어는 무시).
- 본문·도식·스크립트는 그대로 둔다(손그림 도식은 색이 뜻을 가지므로 원본 디자인 유지).
- 손그림 경로 좌표를 소수 첫째 자리로 줄여 파일 크기를 줄인다(보이는 차이 없음).
- 실습 랩 주소 cdsassj00.github.io/rag-lab 을 사이트에 걸린 rag-lab.pages.dev 로 바꾼다.
- 맨 위에 VibeStack · 초크토크 목록 · 이전/다음 편으로 가는 얇은 줄을 넣는다.
"""
import sys, re, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = pathlib.Path(sys.argv[1])
EDITIONS = [  # (원본 이름 끝, 주소, 짧은 이름)
    ('01_AI.html', 'ai', 'AI'),
    ('02_RAG.html', 'rag', 'RAG'),
    ('03_Python.html', 'python', '파이썬'),
    ('04_HTML_CSS_JS.html', 'web', 'HTML·CSS·JS'),
    ('05_MCP.html', 'mcp', 'MCP'),
    ('06_Agent_Harness.html', 'harness', '에이전트 하네스'),
    ('07_Fine_Tuning.html', 'fine-tuning', '파인튜닝'),
    ('08_Skill.html', 'skill', '스킬'),
    ('09_Plugin_Marketplace.html', 'plugin', '플러그인·마켓플레이스'),
]
NUM = re.compile(r'-?\d+\.\d{2,}')
def short(m):
    v = round(float(m.group()), 1)
    return ('%.1f' % v).rstrip('0').rstrip('.') if v != int(v) else str(int(v))
def shrink_attr(m):
    return m.group(1) + NUM.sub(short, m.group(2)) + m.group(3)

BAR_CSS = '''<style id="vs-bar-style">
.vs-bar{position:sticky;top:0;z-index:50;display:flex;align-items:center;gap:6px 16px;flex-wrap:wrap;padding:9px 20px;background:rgba(246,247,249,.92);border-bottom:1px solid #e3e5e8;font:600 13px/1.4 Pretendard,-apple-system,"Malgun Gothic",sans-serif;backdrop-filter:saturate(150%) blur(12px)}
.vs-bar a{color:#3a3f45;text-decoration:none;padding:3px 0!important;border:0!important;border-radius:0!important;background:none!important;box-shadow:none!important;font:inherit!important}.vs-bar a:hover{color:#111;text-decoration:underline}
.vs-bar .vs-home{font-weight:700;color:#111}.vs-bar .vs-sep{color:#b8bcc2}.vs-bar .vs-cur{color:#d93a2b}
.vs-bar .vs-nav{margin-left:auto;display:flex;gap:14px}
@media print{.vs-bar{display:none}}
</style>'''

def bar(i):
    slug, name = EDITIONS[i][1], EDITIONS[i][2]
    prev = f'<a href="/chalk/{EDITIONS[i-1][1]}/">← {EDITIONS[i-1][2]}</a>' if i > 0 else ''
    nxt = f'<a href="/chalk/{EDITIONS[i+1][1]}/">{EDITIONS[i+1][2]} →</a>' if i < len(EDITIONS) - 1 else ''
    return (f'<nav class="vs-bar" aria-label="VibeStack"><a class="vs-home" href="/">VibeStack</a><span class="vs-sep">/</span>'
            f'<a href="/chalk/">초크토크</a><span class="vs-sep">/</span><span class="vs-cur">{i+1:02d} {name}</span>'
            f'<span class="vs-nav">{prev}{nxt}</span></nav>')

for i, (tail, slug, name) in enumerate(EDITIONS):
    files = [p for p in SRC.iterdir() if p.name.endswith(tail)]
    assert len(files) == 1, (tail, files)
    s = files[0].read_text(encoding='utf-8')
    before = len(s.encode())
    s = re.sub(r'(\sd=")([^"]*)(")', shrink_attr, s)
    s = re.sub(r'(\spoints=")([^"]*)(")', shrink_attr, s)
    s = s.replace('https://cdsassj00.github.io/rag-lab/', 'https://rag-lab.pages.dev/')
    s = re.sub(r'<title>([^<]*)</title>', r'<title>\1 - VibeStack</title>', s, count=1)
    assert s.count('</head>') == 1 and s.count('<body>') == 1
    s = s.replace('</head>', BAR_CSS + '\n</head>', 1).replace('<body>', '<body>\n' + bar(i), 1)
    out = ROOT / 'chalk' / slug / 'index.html'
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(s, encoding='utf-8')
    print(f'{slug}: {before/1024:.0f}KB -> {len(s.encode())/1024:.0f}KB')
