// 모션 스튜디오(motion/studio/index.html)의 소재·설정 목록을 뽑아 MCP가 쓰는 motion/studio/catalog.js를 만든다.
// 실행: node scripts/build-motion-catalog.mjs   (바뀐 것이 있는지만 확인: --check)
import { readFileSync, writeFileSync } from 'node:fs';
const root = new URL('../', import.meta.url);
const html = readFileSync(new URL('motion/studio/index.html', root), 'utf8');
const script = id => html.split(`<script id="${id}">`)[1].split('</script>')[0];
const DB = new Function(script('db') + '\nreturn DB')();
const lines = script('engine').split('\n');
const from = lines.findIndex(l => l.startsWith('const subjects='));
const to = lines.findIndex(l => l.startsWith('const blank='));
const E = new Function(lines.slice(from, to + 1).join('\n') + '\nreturn {subjects,looks,cameras,moves,joins,effects,blank}')();
const categories = Object.fromEntries(DB.categories.map(c => [c.id, c.name]));
const demos = DB.terms.map(({ id, category, ko, en, definition, direction, keywords }) => ({ id, category, ko, en, definition, direction, keywords }));
const out = '// 생성 파일. 직접 고치지 말고 node scripts/build-motion-catalog.mjs 를 다시 실행한다.\n' +
  Object.entries({ ...E, categories }).map(([k, v]) => `export const ${k} = ${JSON.stringify(v)};\n`).join('') +
  'export const demos = [\n' + demos.map(d => '  ' + JSON.stringify(d)).join(',\n') + '\n];\n';
const file = new URL('motion/studio/catalog.js', root);
if (process.argv.includes('--check')) {
  if (readFileSync(file, 'utf8') !== out) { console.error('catalog.js가 스튜디오와 다릅니다. node scripts/build-motion-catalog.mjs 를 실행하세요.'); process.exit(1); }
  console.log('catalog OK');
} else { writeFileSync(file, out); console.log('demos', demos.length); }
