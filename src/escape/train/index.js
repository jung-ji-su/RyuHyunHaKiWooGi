// 종점 없는 열차 테마 한 벌(2026-12-21) — 엔진(src/escape/engine.js)과 화면(src/escape/EscapeDialog.jsx)은 이 객체만 본다.
// 눈 오는 1987년 밤기차. 시간이 다 되면 저승사자 대신 얼굴 없는 차장이 등불을 들고 온다. 찾은 쪽지는 다음 칸으로 가져간다.
import { THEME_ID, ITEMS, ANSWERS, ROOMS, REWARD, CREDITS } from './data';
import { Room1, Room2, Room3 } from './scenes';
import { ZOOMS, INSTANT } from './zooms';
import { ItemView } from './views';
import { ItemIcon, ScareFace, TrainBadge, ConductorBig, ConductorHint, ConductorApproach, ConductorGhost } from './art';
import { themeName } from '../themes.js';

export const TRAIN = {
  id: THEME_ID, name: themeName(THEME_ID), items: ITEMS, answers: ANSWERS, rooms: ROOMS, reward: REWARD, credits: CREDITS,
  scenes: { t1: Room1, t2: Room2, t3: Room3 }, zooms: ZOOMS, instant: INSTANT, ItemView, ItemIcon, ScareFace, Badge: TrainBadge,
  Reaper: ConductorBig, HintFig: ConductorHint, ApproachFig: ConductorApproach, Ghost: ConductorGhost, hintIcon: '🏮',
  ghostAt: { t1: [[20, 70, 50, 110], [300, 70, 50, 110]], t2: [[16, 80, 50, 110], [296, 80, 50, 110]], t3: [[24, 90, 50, 110], [290, 90, 50, 110]] },
  fall: ['표를 보여 주세요', '다음 역은', '덜컹 덜컹', '눈이 그치면', '내리실 곳은', '종점은 없습니다', '집에 가자'],
  look: { bg: '#05070d', accent: '#ffb84a', text: '#e8e2d4', muted: '#7a8090' },
};
export default TRAIN;
