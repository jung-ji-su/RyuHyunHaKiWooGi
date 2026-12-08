// 마을 꾸미기 상수(그림 컴포넌트와 분리 — 빠른 새로고침 규칙)
// 도트 그림(lib/pixelSprites OBJ) 크기 × 2 = 기본 배율에서의 px 크기. 그림 크기를 바꾸면 여기도 같이.
export const DIM = { house: [93, 87], wheel: [90, 116], bowl: [46, 26], bottle: [28, 56], plant: [36, 46], ball: [30, 30], lamp: [28, 84], tunnel: [112, 54], seesaw: [104, 46], fence: [88, 30],
  cushion: [36, 28], campfire: [36, 34], bookshelf: [44, 64], dumbbell: [52, 36], punch: [30, 72], vanity: [44, 64], sofa: [84, 56], bed: [84, 68], bench: [96, 84], tent: [80, 62], arcade: [36, 66],
  table: [60, 40], turntable: [52, 56], bath: [80, 60], xmas_tree: [56, 84],
  cradle: [68, 72], stroller: [72, 68], playmat: [80, 28], changer: [52, 64] };

// 배치 칸(slot) — 이동 범위를 먹지 않도록 가장자리/뒤쪽에 둔다. row: 땅 높이에 대한 비율(back은 집·바퀴 줄), cx: 폭에 대한 비율.
// 칸이 서로 겹치지 않게 정해져 있어서 어떤 조합으로 놓아도 겹치지 않는다(폭 402 기준 확인).
export const SLOTS = {
  bowl: { cx: 0.41, row: 'back' }, bottle: { cx: 0.59, row: 'back' },
  plant: { cx: 0.075, row: 0.33 }, lamp: { cx: 0.925, row: 0.33 },
  ball: { cx: 0.17, row: 0.64 }, seesaw: { cx: 0.79, row: 0.62 },
  tunnel: { cx: 0.3, row: 0.93 },
};

export const TINT = { bg_sunset: 'rgba(255,150,80,0.12)', bg_night: 'rgba(14,22,70,0.32)', bg_stars: 'rgba(8,12,52,0.4)' };
export const LIT = { bg_sunset: 0.7, bg_night: 1, bg_stars: 1 };   // 가로등이 얼마나 밝게 켜지나(낮 0.4)

export const TREES = [[2, 34, 0.9, '#5E9B57'], [11, 26, 0.68, '#6FAE63'], [20, 38, 1, '#4F8C4B'], [33, 24, 0.62, '#6FAE63'], [46, 30, 0.8, '#5E9B57'], [58, 36, 0.95, '#4F8C4B'], [70, 26, 0.7, '#6FAE63'], [80, 34, 0.92, '#5E9B57'], [91, 28, 0.74, '#4F8C4B']];


// 사진 오브젝트(누끼 WebP, scripts/convert_village.js) 가로/세로 비율 — 마을 레이아웃·상점 미리보기 크기 계산에 쓴다
export const PHOTO_AR = { house: 400 / 375, wheel: 310 / 400 };
