/*
 * 서비스 선택 메뉴 공용 목록
 * VibeStack 세 페이지와 강의안 지도(별도 사이트)가 이 파일 하나를 불러 메뉴를 그린다.
 * 메뉴 항목·주소·이름을 바꿀 때는 이 파일만 고친다.
 *
 * 쓰는 법: <nav class="site-switch" aria-label="서비스 선택" data-site-nav="현재 항목 id">
 *          <script src="https://ag-firebase-board-2026.web.app/shared/site-nav.js" defer></script>
 *   - data-variant="plain" 이면 짧은 이름만 글자로 넣는다(강의안 지도처럼 .ss-full/.ss-short 스타일이 없는 곳).
 *   - 주소에 ?lang=en 이 있거나 <html lang="en"> 이면 영어 이름을 쓰고, 링크에도 lang=en 을 붙여 넘긴다.
 *     (VibeStack 페이지는 head의 짧은 스크립트가 저장한 언어 선택을 읽어 <html lang>을 먼저 맞춘다)
 *   - 다른 사이트는 이 파일을 못 불러올 때를 대비해 nav 안에 기본 링크를 둔다. 불러오면 이 목록으로 바뀐다.
 */
(function () {
  var HOME = 'https://ag-firebase-board-2026.web.app';
  // path가 있는 항목은 VibeStack 안의 주소, url은 다른 사이트 주소
  var ITEMS = [
    { id: 'stack', path: '/', ko: ['바이브코딩 스택', '스택 추천'], en: ['Vibe Coding Stack', 'Stack'] },
    { id: 'stack2', path: '/stack2/', ko: ['스택추천2', '스택추천2'], en: ['Stack Recommend 2', 'Stack 2'] },
    { id: 'vibe', path: '/vibecoding/', ko: ['AI 바이브코딩 과정', '바이브 과정'], en: ['AI Vibe Coding Course', 'Vibe Course'] },
    { id: 'work', path: '/curriculum/', ko: ['AI 업무활용 과정', '업무 AI 과정'], en: ['AI at Work Course', 'Work AI'] },
    { id: 'lecture', url: 'https://ai-lecture-iota.vercel.app/', ko: ['강의안 지도', '강의안'], en: ['Lecture Map', 'Lectures'] },
    { id: 'browser', path: '/browser/stack/', ko: ['브라우저 능력 사전', '브라우저'], en: ['Browser Capabilities', 'Browser'] },
    { id: 'motion', path: '/motion/', ko: ['모션·영상 능력 사전', '모션'], en: ['Motion & Video Capabilities', 'Motion'] },
    { id: 'ref', path: '/ref/', ko: ['개발 자료 사전', '개발 자료'], en: ['Dev References', 'Dev Refs'] },
    { id: 'atlas', path: '/agent-atlas/', ko: ['에이전트 동작 구조도', '에이전트 구조'], en: ['Agent Runtime Atlas', 'Agent Atlas'] },
    { id: 'rag', path: '/rag/', ko: ['RAG·맥락주입', 'RAG'], en: ['RAG & Context Injection', 'RAG'] },
    { id: 'eval', path: '/eval/', ko: ['분류 모델 평가 지표', '모델 평가'], en: ['Classification Metrics', 'Metrics'] },
    { id: 'chalk', path: '/chalk/', ko: ['초크토크 도식', '초크토크'], en: ['Chalk Talk Diagrams', 'Chalk Talk'] }
  ];

  var langParam = new URLSearchParams(location.search).get('lang') === 'en';
  var en = langParam || /^en/i.test(document.documentElement.lang || '');
  // 이 파일을 같은 주소에서 불러왔으면 VibeStack 안(운영·미리보기·로컬)이므로 상대 주소로 이동한다
  var me = document.currentScript;
  var inHome = !!me && new URL(me.src, location.href).origin === location.origin;

  function href(it) {
    var u = it.url || (inHome ? it.path : HOME + it.path);
    if (!en) return u;
    return u + (u.indexOf('?') < 0 ? '?' : '&') + 'lang=en';
  }

  function render(nav) {
    var cur = nav.getAttribute('data-site-nav');
    var plain = nav.getAttribute('data-variant') === 'plain';
    var frag = document.createDocumentFragment();
    ITEMS.forEach(function (it) {
      var name = en ? it.en : it.ko;
      var a = document.createElement('a');
      a.href = href(it);
      a.title = name[0];
      if (it.url) a.className = 'ss-ext';
      if (it.id === cur) a.setAttribute('aria-current', 'page');
      if (plain) {
        a.textContent = name[1];
      } else {
        var full = document.createElement('span');
        full.className = 'ss-full';
        full.textContent = name[0];
        var short = document.createElement('span');
        short.className = 'ss-short';
        short.textContent = name[1];
        a.appendChild(full);
        a.appendChild(short);
      }
      frag.appendChild(a);
    });
    nav.replaceChildren(frag);
    // 가려진 항목이 있는 쪽 끝을 흐리게 표시하고, 마우스 휠(세로)로도 옆으로 밀 수 있게 한다
    // 화살표 버튼: 메뉴를 감싸는 .ss-wrap 안 양옆에 둔다(plain 변형인 다른 사이트는 제외)
    var wrap = null, prevB = null, nextB = null;
    if (!plain) {
      wrap = nav.parentNode && nav.parentNode.classList && nav.parentNode.classList.contains('ss-wrap') ? nav.parentNode : null;
      if (!wrap) {
        wrap = document.createElement('div');
        wrap.className = 'ss-wrap';
        nav.parentNode.insertBefore(wrap, nav);
        var mk = function (dir) {
          var b = document.createElement('button');
          b.type = 'button';
          b.className = 'ss-arrow ss-arrow-' + dir;
          b.setAttribute('aria-label', dir === 'l' ? (en ? 'Previous menu items' : '앞 메뉴 보기') : (en ? 'More menu items' : '뒤 메뉴 보기'));
          b.innerHTML = dir === 'l'
            ? '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>'
            : '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';
          b.addEventListener('click', function () {
            nav.scrollLeft += (dir === 'l' ? -1 : 1) * Math.max(120, nav.clientWidth * 0.7);
          });
          return b;
        };
        wrap.appendChild(mk('l'));
        wrap.appendChild(nav);
        wrap.appendChild(mk('r'));
      }
      prevB = wrap.querySelector('.ss-arrow-l');
      nextB = wrap.querySelector('.ss-arrow-r');
    }
    function edges() {
      var more = nav.scrollWidth > nav.clientWidth + 1;
      var l = more && nav.scrollLeft > 2, r = more && nav.scrollLeft + nav.clientWidth < nav.scrollWidth - 2;
      nav.classList.toggle('ss-more-l', l);
      nav.classList.toggle('ss-more-r', r);
      if (wrap) {
        wrap.classList.toggle('ss-over', more);
        prevB.disabled = !l;
        nextB.disabled = !r;
      }
    }
    if (!nav._ssBound) {
      nav._ssBound = true;
      nav.addEventListener('scroll', edges, { passive: true });
      window.addEventListener('resize', edges);
      nav.addEventListener('wheel', function (e) {
        if (nav.scrollWidth <= nav.clientWidth || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
        nav.scrollLeft += e.deltaY;
        e.preventDefault();
      }, { passive: false });
    }
    // 메뉴가 옆으로 밀리는 폭이면 현재 항목이 보이도록 메뉴 안에서만 가로로 옮긴다
    var curA = nav.querySelector('[aria-current="page"]');
    if (curA && nav.scrollWidth > nav.clientWidth) {
      nav.scrollLeft = curA.offsetLeft - (nav.clientWidth - curA.offsetWidth) / 2;
    }
    edges();
  }

  function run() {
    document.querySelectorAll('nav[data-site-nav]').forEach(render);
  }

  window.SITE_NAV = ITEMS;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();
})();
