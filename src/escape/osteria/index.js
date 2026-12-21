// 오스테리아 샘킴의 저주 테마 한 벌(2026-12-21) — 엔진(src/escape/engine.js)과 화면(src/escape/EscapeDialog.jsx)은 이 객체만 본다.
// 시간이 다 되면 저승사자 대신 무표정한 셰프 유령이 포크를 들고 온다. 찾은 쪽지는 다음 방으로 가져간다.
// 정식 결말은 '속은 결말'(Finale → 접시 두 개 위로 크레딧 → '완식' 카드 → 미니룸에서 햄찌가 엎어져 있음, badEnd).
import { THEME_ID, ITEMS, ANSWERS, ROOMS, REWARD, CREDITS } from './data';
import { Room1, Room2, Room3 } from './scenes';
import { ZOOMS, INSTANT } from './zooms';
import { ItemView } from './views';
import { ItemIcon, ScareFace, OsteriaBadge, ChefBig, ChefHint, ChefApproach, ChefGhost } from './art';
import Finale, { PlatesBg } from './finale';
import { themeName } from '../themes.js';

export const OSTERIA = {
  id: THEME_ID, name: themeName(THEME_ID), items: ITEMS, answers: ANSWERS, rooms: ROOMS, reward: REWARD, credits: CREDITS,
  scenes: { o1: Room1, o2: Room2, o3: Room3 }, zooms: ZOOMS, instant: INSTANT, ItemView, ItemIcon, ScareFace, Badge: OsteriaBadge,
  Reaper: ChefBig, HintFig: ChefHint, ApproachFig: ChefApproach, Ghost: ChefGhost, hintIcon: '🍝',
  Finale, CreditsBg: PlatesBg, endTitle: '완식', badEnd: true,
  ghostAt: { o1: [[16, 90, 50, 110], [292, 100, 50, 110]], o2: [[150, 60, 50, 110], [300, 90, 50, 110]], o3: [[20, 80, 50, 110], [296, 80, 50, 110]] },
  fall: ['어서 오세요', '예약하셨죠?', '트러플', '멜란자네', '남기지 마세요', '한 입만', '오늘의 코스'],
  look: { bg: '#0c0605', accent: '#ff7a4a', text: '#f2e8d8', muted: '#8a7a6a' },
};
export default OSTERIA;
