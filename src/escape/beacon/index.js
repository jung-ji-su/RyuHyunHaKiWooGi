// 끝나지 않는 등대 테마 한 벌(2026-12-22) — 엔진(src/escape/engine.js)과 화면(src/escape/EscapeDialog.jsx)은 이 객체만 본다.
// loop: 시간이 다 돼도 미니룸으로 쫓겨나지 않고 같은 밤이 다시 시작된다(햄찌도 안 엎어짐). 되돌아올 때마다 벽에 지난 밤의 낙서가 하나씩 는다.
import { THEME_ID, ITEMS, ANSWERS, ROOMS, REWARD, CREDITS } from './data';
import { Room1, Room5 } from './scene1';
import { Room2 } from './scene2';
import { Room3 } from './scene3';
import { Room4 } from './scene4';
import { Room6 } from './scene6';
import { Room7 } from './scene7';
import { ZOOMS, INSTANT } from './zooms';
import { ItemView } from './views';
import { ItemIcon, ScareFace, BeaconBadge, DiverBig, DiverHint, DiverApproach, DiverGhost } from './art';
import Finale, { SeaBg } from './finale';
import { themeName } from '../themes.js';

const L = [[16, 110, 50, 110], [296, 100, 50, 110]];
export const BEACON = {
  id: THEME_ID, name: themeName(THEME_ID), items: ITEMS, answers: ANSWERS, rooms: ROOMS, reward: REWARD, credits: CREDITS,
  scenes: { b1: Room1, b2: Room2, b3: Room3, b4: Room4, b5: Room5, b6: Room6, b7: Room7 }, zooms: ZOOMS, instant: INSTANT, ItemView, ItemIcon, ScareFace, Badge: BeaconBadge,
  Reaper: DiverBig, HintFig: DiverHint, ApproachFig: DiverApproach, Ghost: DiverGhost, hintIcon: '⚓',
  Finale, CreditsBg: SeaBg, endTitle: '날이 밝았다',
  loop: true, idleMs: 90000, titleNote: (run) => { const n = (run.flags.night ?? 0) + (run.room >= 4 ? 2 : 1); return `${['첫', '둘', '셋', '넷', '다섯', '여섯', '일곱'][n - 1] ?? `${n}번`}째 밤`; },   // 5방부터는 되돌아온 밤
  ghostAt: { b1: L, b2: L, b3: L, b4: L, b5: L, b6: L, b7: L },
  fall: ['데리러 갈게', '불 켜 줘', '나가지 마', '또 저녁이야', '거울 속만 믿어', '여기 있어', '짧게, 길게'],
  look: { bg: '#060a12', accent: '#ff9a4a', text: '#eef0e8', muted: '#7a8a96' },
};
export default BEACON;
