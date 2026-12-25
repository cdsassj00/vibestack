/**
 * 모션그래픽 MCP 서버 (/motion-mcp).
 * 연출안은 대화 중인 AI가 쓰고, 이 서버는 값을 검사해 모션 스튜디오에서 바로 재생되는 링크로 바꾼다.
 * 모델 호출·저장·키가 없다. 링크 안에 연출안 전체가 들어 있다(motion/studio/share-codec.js).
 */
import { defineServer } from './mcp.js';
import { UserError } from './tools.js';
import { subjects, looks, cameras, moves, joins, effects, blank, categories, demos } from '../../motion/studio/catalog.js';
import { encodeProject, decodeProject } from '../../motion/studio/share-codec.js';

const RATIOS = ['16:9', '9:16', '1:1', '4:5', '2.39:1'];
const SPANS = [0.25, 0.5, 1, 1.5, 2];
const RANGES = { time: [2, 30], amount: [10, 100], fov: [36, 98], height: [-8, 12], light: [35, 170], glow: [0, 100], pen: [0.4, 3], fog: [0, 100] };
const CHOICES = { look: looks, cam: cameras, ease: moves, trans: joins, fx: effects, fx2: effects };
const MAX_SHOTS = 16;
const demoById = Object.fromEntries(demos.map(d => [d.id, d]));
const own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
const pairs = o => Object.entries(o).map(([k, v]) => `${k}=${v}`).join(', ');
const nameOf = scene => subjects[scene] || demoById[scene]?.ko;

function buildShot(raw, i, prev) {
  const at = `${i + 1}번째 장면`;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new UserError(`${at}이 객체가 아닙니다.`);
  const extend = i > 0 && raw.trans === 'one';
  const scene = raw.scene ?? (extend ? prev.scene : undefined);
  if (!own(subjects, scene) && !own(demoById, scene)) {
    throw new UserError(`${at}의 scene "${String(scene).slice(0, 40)}"은 없는 소재입니다. 기본 소재(${pairs(subjects)}) 또는 search_effects가 돌려준 시연 id(예: CAM01)를 쓰세요.`);
  }
  if (extend && scene !== prev.scene) throw new UserError(`${at}: 원테이크(trans "one")는 앞 장면을 그대로 이어 갈 때만 씁니다. 소재를 바꾸려면 다른 전환을 고르세요.`);
  const base = extend ? prev : { ...blank, cam: own(demoById, scene) || scene === 'title' ? 'lock' : 'fly' };
  const shot = Object.fromEntries(Object.keys(blank).map(k => [k, extend && !['time', 'span', 'trans'].includes(k) ? prev[k] : raw[k] ?? base[k]]));
  shot.scene = scene;
  if (i === 0) shot.trans = 'cut';
  for (const [k, list] of Object.entries(CHOICES)) if (!own(list, shot[k])) throw new UserError(`${at}의 ${k} "${String(shot[k]).slice(0, 40)}"은 쓸 수 없습니다. 가능한 값: ${pairs(list)}`);
  for (const [k, [lo, hi]] of Object.entries(RANGES)) if (!Number.isFinite(shot[k]) || shot[k] < lo || shot[k] > hi) throw new UserError(`${at}의 ${k}는 ${lo}~${hi} 사이 숫자여야 합니다.`);
  if (!Number.isInteger(shot.time)) throw new UserError(`${at}의 time은 정수(초)여야 합니다.`);
  if (!SPANS.includes(shot.span)) throw new UserError(`${at}의 span은 ${SPANS.join(', ')} 중 하나여야 합니다.`);
  if (typeof shot.reverse !== 'boolean') throw new UserError(`${at}의 reverse는 true 또는 false여야 합니다.`);
  if (typeof shot.accent !== 'string' || !/^#[0-9a-f]{6}$/i.test(shot.accent)) throw new UserError(`${at}의 accent는 #RRGGBB 형식이어야 합니다.`);
  if (typeof shot.title !== 'string' || shot.title.length > 18) throw new UserError(`${at}의 title은 18자 이내여야 합니다.`);
  if (scene === 'title' && !shot.title.trim()) throw new UserError(`${at}은 글자 장면이라 title이 필요합니다.`);
  return shot;
}

export function buildProject({ name, ratio, shots } = {}) {
  if (typeof name !== 'string' || !name.trim() || name.trim().length > 36) throw new UserError('name은 1~36자여야 합니다.');
  if (ratio !== undefined && !RATIOS.includes(ratio)) throw new UserError(`ratio는 ${RATIOS.join(', ')} 중 하나여야 합니다.`);
  if (!Array.isArray(shots) || !shots.length || shots.length > MAX_SHOTS) throw new UserError(`shots는 1~${MAX_SHOTS}개여야 합니다.`);
  const out = [];
  shots.forEach((raw, i) => out.push(buildShot(raw, i, out[i - 1])));
  return { name: name.trim(), ratio: ratio ?? '16:9', shots: out };
}

function storyboard(p) {
  let at = 0;
  return p.shots.map((a, i) => {
    const from = at; at += a.time;
    return {
      no: i + 1, from, to: at, scene: a.scene === 'title' ? `글자 “${a.title}”` : nameOf(a.scene),
      look: looks[a.look], camera: cameras[a.cam], enter: i ? joins[a.trans] : '시작',
      ...(a.fx !== 'none' || a.fx2 !== 'none' ? { effects: [a.fx, a.fx2].filter(k => k !== 'none').map(k => effects[k]) } : {})
    };
  });
}
const result = (p, ctx) => ({
  studio_url: `${ctx.site}/motion/studio/#p=${encodeProject(p)}`,
  name: p.name, ratio: p.ratio, seconds: p.shots.reduce((n, a) => n + a.time, 0), storyboard: storyboard(p)
});

// 검색: 단어가 그대로 들어 있으면 높은 점수, 없으면 두 글자씩 겹치는 정도로 찾는다.
const index = demos.map(d => ({ d, name: `${d.ko} ${d.en}`.toLowerCase(), body: `${categories[d.category]} ${d.definition} ${d.direction} ${d.keywords}`.toLowerCase() }));
const bigrams = w => Array.from({ length: Math.max(0, w.length - 1) }, (_, i) => w.slice(i, i + 2));
function search(query, category, limit) {
  const words = query.toLowerCase().split(/[\s,./·"'()]+/).filter(Boolean).slice(0, 12);
  return index.filter(x => !category || x.d.category === category).map(x => {
    let score = words.length ? 0 : 1;
    for (const w of words) {
      if (x.name.includes(w)) score += 6;
      else if (x.body.includes(w)) score += 3;
      else { const g = bigrams(w); if (g.length > 1) score += 2 * g.filter(b => x.name.includes(b) || x.body.includes(b)).length / g.length; }
    }
    return { score, d: x.d };
  }).filter(x => x.score >= 1).sort((a, b) => b.score - a.score).slice(0, limit).map(x => x.d);
}

const choice = (list, text) => ({ type: 'string', enum: Object.keys(list), description: `${text} ${pairs(list)}` });
const SHOT = {
  type: 'object', required: ['scene', 'time'], additionalProperties: false,
  properties: {
    scene: { type: 'string', description: `소재. 기본 소재: ${pairs(subjects)}. 또는 search_effects가 돌려준 시연 id(예: CAM01).` },
    time: { type: 'integer', minimum: 2, maximum: 30, description: '장면 길이(초)' },
    title: { type: 'string', maxLength: 18, description: 'scene이 title일 때 화면에 크게 나오는 문구. 18자 이내.' },
    look: choice(looks, '그래픽 스타일.'),
    cam: choice(cameras, '카메라 움직임. 시연 id와 title은 생략하면 lock.'),
    ease: choice(moves, '속도 변화.'),
    trans: choice(joins, '앞 장면에서 이 장면으로 넘어오는 전환. 첫 장면은 무시. one은 같은 장면을 길게 이을 때만.'),
    span: { type: 'number', enum: SPANS, description: '전환 시간(초)' },
    fx: choice(effects, '덧씌우는 효과.'),
    fx2: { type: 'string', enum: Object.keys(effects), description: '두 번째 효과. fx와 같은 목록.' },
    accent: { type: 'string', pattern: '^#[0-9a-fA-F]{6}$', description: '강조색 #RRGGBB' },
    glow: { type: 'number', minimum: 0, maximum: 100, description: '빛 번짐' },
    light: { type: 'number', minimum: 35, maximum: 170, description: '밝기. 100이 기본.' },
    fog: { type: 'number', minimum: 0, maximum: 100, description: '안개' },
    fov: { type: 'number', minimum: 36, maximum: 98, description: '시야각. 작을수록 망원.' },
    height: { type: 'number', minimum: -8, maximum: 12, description: '카메라 높이' },
    amount: { type: 'number', minimum: 10, maximum: 100, description: '카메라가 움직이는 정도' },
    pen: { type: 'number', minimum: 0.4, maximum: 3, description: '선 굵기' },
    reverse: { type: 'boolean', description: '거꾸로 재생' }
  }
};

const TOOLS = [
  {
    name: 'make_motion', title: '모션그래픽 만들기',
    description: '장면 목록(연출안)을 받아 브라우저에서 바로 재생되고 편집할 수 있는 모션그래픽 링크(studio_url)를 만듭니다. "모션그래픽·인트로·오프닝·타이틀 영상 만들어 줘" 같은 요청에 씁니다. 사용자의 주제와 길이에 맞춰 장면을 직접 구성해 넣으세요. 고쳐 달라고 하면 바꾼 연출안 전체로 다시 부릅니다.',
    inputSchema: {
      type: 'object', required: ['name', 'shots'], additionalProperties: false,
      properties: {
        name: { type: 'string', minLength: 1, maxLength: 36, description: '작품 이름' },
        ratio: { type: 'string', enum: RATIOS, description: '화면 비율. 쇼츠·릴스는 9:16. 생략하면 16:9.' },
        shots: { type: 'array', minItems: 1, maxItems: MAX_SHOTS, items: SHOT, description: '장면 순서대로. time의 합이 전체 길이입니다.' }
      }
    },
    run: (a, ctx) => ({ ...result(buildProject(a), ctx), next: 'studio_url을 한 글자도 바꾸지 말고 그대로 알려 주세요. 열면 자동으로 재생되고, 스튜디오의 [내보내기]에서 재생용 HTML이나 소리 없는 WebM 영상으로 저장합니다.' })
  },
  {
    name: 'search_effects', title: '시연 효과 찾기',
    description: `make_motion의 scene에 넣을 시연 ${demos.length}개(카메라·전환·글자·도형·데이터 표현 등)를 말로 찾습니다. 기본 소재 6종(${Object.values(subjects).join('·')})으로 표현하기 어려운 내용일 때 씁니다.`,
    inputSchema: {
      type: 'object', additionalProperties: false,
      properties: {
        query: { type: 'string', maxLength: 200, description: '찾는 장면이나 효과. 예: 막대그래프, 글자가 흩어짐, particle' },
        category: choice(categories, '분류로 좁히기.'),
        limit: { type: 'integer', minimum: 1, maximum: 40, description: '개수. 기본 12.' }
      }
    },
    run: ({ query = '', category, limit = 12 }) => {
      if (typeof query !== 'string' || query.length > 200) throw new UserError('query는 200자 이내 문장이어야 합니다.');
      if (category !== undefined && !own(categories, category)) throw new UserError(`없는 분류입니다. 가능한 값: ${pairs(categories)}`);
      if (!query.trim() && !category) throw new UserError(`query나 category 중 하나는 필요합니다. 분류: ${pairs(categories)}`);
      const n = Math.min(40, Math.max(1, Math.trunc(Number(limit)) || 12));
      const items = search(query, category, n).map(d => ({ scene: d.id, name: d.ko, category: categories[d.category], shows: d.definition }));
      return items.length ? { items } : { items, hint: '맞는 시연이 없습니다. 더 짧은 낱말로 찾거나 기본 소재와 글자 장면(title)을 쓰세요.' };
    }
  },
  {
    name: 'read_motion', title: '링크에서 연출안 읽기',
    description: 'make_motion이 만든 studio_url을 받아 연출안(name, ratio, shots)으로 되돌립니다. 사용자가 예전 링크를 주고 고쳐 달라고 할 때 먼저 부르고, 바꾼 내용을 make_motion에 넣으세요.',
    inputSchema: { type: 'object', required: ['studio_url'], additionalProperties: false, properties: { studio_url: { type: 'string', maxLength: 26000, description: '#p= 뒤까지 포함한 링크 전체' } } },
    run: ({ studio_url }) => {
      const code = String(studio_url ?? '').split('#p=')[1]?.trim();
      let p;
      try { p = buildProject(decodeProject(code)); } catch { throw new UserError('링크가 잘렸거나 모션 스튜디오 링크가 아닙니다. #p= 뒤까지 전체를 넣어 주세요. 스튜디오에서 직접 고친 내용은 링크에 담기지 않습니다.'); }
      return { name: p.name, ratio: p.ratio, shots: p.shots.map(a => Object.fromEntries(Object.entries(a).filter(([k, v]) => ['scene', 'time', 'cam', 'trans'].includes(k) || v !== blank[k]))) };
    }
  }
];

const INSTRUCTIONS = [
  '한국어 모션그래픽을 만드는 서버입니다. 장면을 구성하는 일은 당신이 하고, 서버는 검사해서 재생·편집 링크를 돌려줍니다.',
  '- 만들기: 주제·길이·비율에 맞춰 장면을 짜서 make_motion을 한 번 부릅니다. 길이를 말하지 않으면 15~20초, 장면은 4~8초씩 3~5개가 알맞습니다.',
  '- 기본 소재로 부족하면 search_effects로 시연 id를 먼저 찾습니다.',
  '- 핵심 문구는 title 장면으로 넣습니다(18자 이내). 스타일과 강조색은 한두 가지로 통일합니다.',
  '- 수정: 바꾼 연출안 전체로 make_motion을 다시 부릅니다. 링크만 받았다면 read_motion으로 먼저 읽습니다.',
  '할 수 없는 것: 사용자의 사진·영상·로고 넣기, 음악·내레이션, 새 3D 모델 제작, MP4 파일 직접 생성. 요청받으면 안 된다고 알리고 가능한 표현을 제안합니다. 시연 속 숫자는 예시이므로 실제 통계처럼 설명하지 않습니다.',
  '연출안은 링크 안에 그대로 들어 있어 링크를 가진 사람은 문구를 볼 수 있습니다. 비공개 내용은 넣지 않습니다.'
].join('\n');

export const MOTION_SERVER = defineServer({ name: 'vibestack-motion', title: 'VibeStack 모션그래픽', version: '1.0.0' }, INSTRUCTIONS, TOOLS);
