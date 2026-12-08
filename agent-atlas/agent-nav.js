/*
 * "에이전트는 어떻게 일을 하는가" 페이지 묶음 사이를 오가는 탭 줄.
 * 쓰는 법: <nav class="agent-nav" data-agent-nav="현재 id"></nav> + 이 스크립트(defer) + agent-nav.css
 * 페이지를 늘리면 아래 PAGES만 고친다.
 */
(function () {
  var PAGES = [
    { id: 'overview', path: '/agent-atlas/overview/', no: '0편', name: '개괄', title: 'LLM에서 AI에이전트로의 확장: 전체 구조 개괄' },
    { id: 'atlas', path: '/agent-atlas/', no: '1편', name: '구조도', title: '에이전트는 어떻게 일을 하는가: 하네스 구조도' },
    { id: 'sandbox', path: '/agent-atlas/sandbox/', no: '2편', name: '샌드박스', title: '샌드박스·도커·컨테이너·이미지·볼륨' },
    { id: 'public', path: '/agent-atlas/public/', no: '3편', name: '공공 적용', title: '공공기관 에이전트 운용 방안: 1인 1에이전트를 현실적으로 꾸리는 방법' },
    { id: 'lab', path: '/agent-lab/', no: '실습', name: '브라우저 에이전트', title: '하네스가 브라우저 안에서 도는 에이전트를 직접 시켜 보기' }
  ];
  function render(nav) {
    var cur = nav.getAttribute('data-agent-nav');
    var frag = document.createDocumentFragment();
    var label = document.createElement('span');
    label.className = 'an-label';
    label.textContent = '에이전트는 어떻게 일을 하는가';
    frag.appendChild(label);
    PAGES.forEach(function (p) {
      var a = document.createElement('a');
      a.href = p.path;
      a.title = p.title;
      if (p.id === cur) a.setAttribute('aria-current', 'page');
      var no = document.createElement('b');
      no.textContent = p.no;
      a.appendChild(no);
      a.appendChild(document.createTextNode(' ' + p.name));
      frag.appendChild(a);
    });
    nav.setAttribute('aria-label', '에이전트는 어떻게 일을 하는가 페이지 이동');
    nav.replaceChildren(frag);
  }
  function run() { document.querySelectorAll('nav[data-agent-nav]').forEach(render); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();
