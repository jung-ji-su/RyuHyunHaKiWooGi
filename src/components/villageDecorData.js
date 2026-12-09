// 마을 꾸미기 상수(그림 컴포넌트와 분리 — 빠른 새로고침 규칙)
import { POT_ITEM_IDS } from '../lib/potIds.js';
// 도트 그림(lib/pixelSprites OBJ) 크기 × 2 = 기본 배율에서의 px 크기. 그림 크기를 바꾸면 여기도 같이.
export const DIM = { house: [93, 87], wheel: [90, 116], bowl: [46, 26], bottle: [28, 56], plant: [36, 46], ball: [30, 30], lamp: [28, 84], tunnel: [112, 54], seesaw: [104, 46], fence: [88, 30],
  cushion: [36, 28], campfire: [36, 34], bookshelf: [44, 64], dumbbell: [52, 36], punch: [30, 72], vanity: [44, 64], sofa: [84, 56], bed: [84, 68], bench: [96, 84], tent: [80, 62], arcade: [36, 66],
  table: [60, 40], turntable: [52, 56], bath: [80, 60], xmas_tree: [56, 84], snowman: [48, 64], yut: [60, 40], choco_box: [48, 36], candy_jar: [36, 48], sakura_pot: [60, 80], jack_lantern: [44, 40], songpyeon: [52, 28], dex_trophy: [44, 60],
  cradle: [68, 72], lamp_stand: [36, 80], moodlight: [36, 44], candles: [44, 44], stroller: [72, 68], playmat: [80, 28], changer: [52, 64],
  fishbowl: [48, 56], bubbles: [44, 36], trampoline: [64, 80], discoball: [44, 80], family_frame: [60, 60],
  ...Object.fromEntries(POT_ITEM_IDS.map((id) => [id, [36, 60]])) };   // 정원 화분(2026-12-09)

// 배치 칸(slot) — 이동 범위를 먹지 않도록 가장자리/뒤쪽에 둔다. row: 땅 높이에 대한 비율(back은 집·바퀴 줄), cx: 폭에 대한 비율.
// 칸이 서로 겹치지 않게 정해져 있어서 어떤 조합으로 놓아도 겹치지 않는다(폭 402 기준 확인).
export const SLOTS = {
  bowl: { cx: 0.41, row: 'back' }, bottle: { cx: 0.59, row: 'back' },
  plant: { cx: 0.075, row: 0.33 }, lamp: { cx: 0.925, row: 0.33 },
  ball: { cx: 0.17, row: 0.64 }, seesaw: { cx: 0.79, row: 0.62 },
  tunnel: { cx: 0.3, row: 0.93 },
};




// 사진 오브젝트(누끼 WebP, scripts/convert_village.js) 가로/세로 비율 — 마을 레이아웃·상점 미리보기 크기 계산에 쓴다
export const PHOTO_AR = { house: 400 / 375, wheel: 310 / 400 };
