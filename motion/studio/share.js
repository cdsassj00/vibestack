// MCP가 만든 링크(/motion/studio/#p=…)로 들어오면 연출안을 타임라인에 열고 처음부터 재생한다.
import { decodeProject } from './share-codec.js';
function openLink() {
  if (!location.hash.startsWith('#p=')) return;
  try {
    ui.load(ui.validate(decodeProject(location.hash.slice(3))));
    ui.jump(0);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) ui.run();
    ui.message('링크의 연출안을 열었습니다.');
  } catch {
    ui.message('링크가 잘렸거나 올바르지 않습니다. 링크 전체를 다시 복사해 주세요.');
  }
}
addEventListener('hashchange', openLink);
openLink();
