// 부리부리랜드 테마 한 벌(2026-12-19) — 엔진(src/escape/engine.js)과 화면(src/escape/EscapeDialog.jsx)은 이 객체만 본다.
// 그 방에서 찾은 단서는 그 방에서만(roomOnly). 시간이 다 되면 저승사자 대신 분홍 토끼 랜디가 온다.
import { THEME_ID, ITEMS, ANSWERS, ROOMS, REWARD, CREDITS } from './data';
import { Room1, Room2, Room3, Room4 } from './scenes';
import { ZOOMS, INSTANT } from './zooms';
import { ItemView } from './views';
import { ItemIcon, ScareFace, ParkBadge, RandyBig, RandyHint, RandyApproach, RandyGhost } from './art';
import { themeName } from '../themes.js';

export const PARK = {
  id: THEME_ID, name: themeName(THEME_ID), items: ITEMS, answers: ANSWERS, rooms: ROOMS, reward: REWARD, credits: CREDITS, roomOnly: true,
  scenes: { p1: Room1, p2: Room2, p3: Room3, p4: Room4 }, zooms: ZOOMS, instant: INSTANT, ItemView, ItemIcon, ScareFace, Badge: ParkBadge,
  Reaper: RandyBig, HintFig: RandyHint, ApproachFig: RandyApproach, Ghost: RandyGhost, hintIcon: '💡',
  ghostAt: { p1: [[120, 60, 50, 110], [300, 180, 50, 110]], p2: [[40, 80, 50, 120], [270, 90, 50, 120]], p3: [[40, 120, 50, 110], [290, 170, 50, 110]], p4: [[20, 60, 50, 110], [250, 200, 50, 110]] },
  fall: ['부리부리랜드', '한 바퀴만 더', '딩동댕~', '폐장했습니다', '같이 놀자', '하나 둘 셋', '집에 가자'],
  look: { bg: '#07050a', accent: '#e0457a', text: '#ecdfe6', muted: '#8a7a88' },
};
export default PARK;
