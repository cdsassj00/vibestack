// 연출안(프로젝트 JSON) ↔ 공유 링크(#p=…) 변환. 스튜디오 화면과 Worker(/motion-mcp)가 함께 쓰는 순수 모듈.
// 링크에는 기본값과 다른 설정만 담는다. 형식: 1.<확인값>.<base64url(JSON)>
const FIELDS = ['look', 'cam', 'ease', 'trans', 'span', 'fov', 'height', 'amount', 'glow', 'fog', 'pen', 'light', 'accent', 'fx', 'fx2', 'title', 'reverse'];
// blank와 같은 값이어야 한다(tests/motion-mcp.test.mjs가 확인). 이미 나간 링크가 바뀌지 않도록 스튜디오 기본값을 고치면 판 번호를 올린다.
export const DEFAULTS = { look: 'base', cam: 'fly', ease: 'linear', trans: 'fade', span: 1, fov: 66, height: 0, amount: 100, glow: 22, fog: 65, pen: 1, light: 100, accent: '#ff6935', fx: 'none', fx2: 'none', title: 'MOTION', reverse: false };

function check(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
  return h.toString(36).padStart(7, '0');
}

export function encodeProject(p) {
  const shots = p.shots.map(a => [a.scene, a.time, Object.fromEntries(FIELDS.filter(k => a[k] !== DEFAULTS[k]).map(k => [k, a[k]]))]);
  const bytes = new TextEncoder().encode(JSON.stringify([p.name, p.ratio, shots]));
  const data = btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
  return `1.${check(data)}.${data}`;
}

// 링크가 잘리거나 바뀌었으면 오류를 던진다. 값의 범위는 받는 쪽에서 다시 검사한다.
export function decodeProject(code) {
  const [version, sum, data, ...rest] = String(code).split('.');
  if (version !== '1' || !data || rest.length || data.length > 24000 || check(data) !== sum) throw new Error('damaged');
  const bytes = Uint8Array.from(atob(data.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0));
  const [name, ratio, shots] = JSON.parse(new TextDecoder().decode(bytes));
  return { name, ratio, shots: shots.map(([scene, time, set]) => ({ scene, time, ...DEFAULTS, ...set })) };
}
