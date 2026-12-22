// 종점 없는 열차 테마(2026-12-21, 이름·별은 ../themes.js) — 방·물건·단서 글·정답(해시)·시간·보상. 그림은 scenes.jsx·zooms.jsx·art.jsx·views.jsx.
// 이야기: 1987년 12월 24일 밤, 눈 내리는 밤기차 '은하 특급'. 승객은 아무도 없고, 얼굴 없는 차장이 등불을 들고 칸마다 표를 검사한다.
// 1방 3호 객실(10분) → 2방 식당칸(9분) → 3방 기관실(16분) → 브레이크를 당기면 기차가 집 앞 간이역에 선다.
// 쪽지는 다음 칸으로 가져간다(roomOnly 아님) — 1방 승차권 뒷면의 '집 가는 길'을 3방 노선도에서 쓴다.
// 정답은 해시로만(engine.hashAnswer). 방 좌표는 장면 viewBox 360×480 기준(부리부리랜드와 같은 한 점 투시, ../park/geo.js).
import { themeName } from '../themes.js';

export const THEME_ID = 'train';

// 1방 벽 운행표(역 이름 · 도착 시각) — 승차권의 승차역 시각을 회중시계에 맞춘다
export const TIMETABLE = [['은빛', '22:15'], ['솔방울', '23:40'], ['눈썰매', '00:25'], ['달빛 호수', '01:50'], ['은하', '종착']];
// 1방 창문 서리 그림: 기차 네 칸의 창 불빛(1 켜짐, 0 꺼짐) — 문 빗장 레버 위 작은 등과 같다
export const FROST = [1, 0, 1, 1];
// 2방 접시 덮개(왼→오) 색과 그 아래 요리, 메뉴판의 코스 순서
export const CLOCHE = [{ c: 'R', fill: '#c2392f', dish: 'meat' }, { c: 'G', fill: '#3f8a56', dish: 'cake' }, { c: 'Y', fill: '#d9a62e', dish: 'soup' }, { c: 'B', fill: '#3a64b8', dish: 'fish' }];
export const COURSE = ['soup', 'fish', 'meat', 'cake'];
export const DISH = { soup: '수프', fish: '생선 구이', meat: '스테이크', cake: '케이크' };
// 3방 압력 밸브: 밸브마다 함께 움직이는 바늘(0~4칸, 가운데 2가 초록)
export const VALVES = [[0, 1], [1, 2], [0, 2]];
export const GAUGE0 = [0, 1, 3];
// 3방 노선도: 갈림길 넷(왼쪽 L / 오른쪽 R)마다 지나는 곳
export const ROUTE = [
  { L: 'pine', R: 'star' },
  { L: 'snow', R: 'flower' },
  { L: 'sun', R: 'moon' },
  { L: 'home', R: 'galaxy' },
];

// 쪽지(doc)는 다음 칸으로 가져간다. pages는 문자열. {{ }} = 붉은 글씨, [[ ]] = 그어 버린 글씨
export const ITEMS = {
  // ── 1방 3호 객실 ──
  t1_ticket: { doc: true, room: 't1', name: '승차권', view: 'ticket' },
  t1_photo: { doc: true, room: 't1', name: '가족사진', view: 'photo' },
  t1_notice: { doc: true, room: 't1', name: '승객 안내문', paper: 'note', pages: [
    '승객 여러분께\n\n은하 특급을 타 주셔서 감사합니다.\n이 열차는 눈이 그칠 때까지\n멈추지 않습니다.\n\n표를 꼭 들고 계세요.\n차장이 칸마다 검사합니다.',
    '(안내문 뒷면, 연필 글씨)\n\n차장 아저씨 얼굴을\n본 사람이 아무도 없대.\n\n등불만 보이면\n{{눈을 감고 자는 척해.}}',
  ] },
  t1_key: { room: 't1', name: '작은 열쇠' },
  t1_bulb: { room: 't1', name: '전구' },
  // ── 2방 식당칸 ──
  t2_menu: { doc: true, room: 't2', name: '오늘의 코스', view: 'menu' },
  t2_news: { doc: true, room: 't2', name: '구겨진 신문', paper: 'note', pages: [
    '1987년 12월 25일 · 눈 소식\n\n밤새 내린 폭설로\n은하 특급 막차가 선로 위에서\n멈춰 섰다.\n\n승객 한 명을 찾고 있다.\n— 3호차 7번 자리',
    '(신문 귀퉁이)\n\n"기차는 아직 달리고 있어요."\n\n— 아이 이름 칸은\n{{눈에 젖어 번졌다.}}',
  ] },
  t2_key: { room: 't2', name: '은 열쇠' },
  t2_match: { room: 't2', name: '성냥' },
  // ── 3방 기관실 ──
  t3_log: { doc: true, room: 't3', name: '기관사 수첩', paper: 'chart', title: '기관사 수첩 1987.12.24', pages: [
    '· 압력계 바늘 셋이 모두\n   가운데 초록 칸이어야\n   브레이크가 먹는다.\n\n· 밸브 하나를 돌리면\n   바늘 두 개가 같이 움직인다.\n   (어느 둘인지는 늘 헷갈림)',
    '· 갈림길 손잡이는\n   노선도 그림 그대로.\n\n· 브레이크 손잡이를\n   석탄 더미에 떨어뜨렸다.\n\n· {{차장이 기관실 문을 두드린다.}}\n   {{열어 주지 마.}}',
  ] },
  t3_handle: { room: 't3', name: '브레이크 손잡이' },
};

// 정답(해시) — 키: 방.장치
export const ANSWERS = {
  't1.watch': 'e2efa185',
  't1.door': '7dd3298d',
  't2.lift': '368fbaca',
  't3.valve': 'b8f3e6f8',
  't3.route': '99e69219',
};

// 물건: rect = 누르는 영역(장면 좌표), at = 햄찌가 가서 설 자리(발밑)
const f = (k) => (run) => !!run.flags[k];
const got = (id) => (run) => run.inv.includes(id) || run.docs.includes(id);
export const ROOMS = [
  {
    id: 't1', no: 1, name: '3호 객실', time: 10 * 60, hints: 4, home: { x: 196, y: 452 },
    goal: '눈 오는 밤기차. 문은 안에서 잠겨 있고, 복도 끝에서 등불이 흔들린다.',
    objects: {
      seat: { rect: [0, 161, 104, 239], at: { x: 120, y: 410 } },
      timetable: { rect: [228, 100, 56, 82], at: { x: 252, y: 330 } },
      watch: { rect: [77, 92, 40, 52], at: { x: 116, y: 320 } },
      window: { rect: [0, 45, 68, 114], at: { x: 96, y: 340 } },
      trunk: { rect: [254, 13, 106, 62], at: { x: 266, y: 320 } },
      lamp: { rect: [288, 90, 40, 44], at: { x: 280, y: 330 } },
      cup: { rect: [100, 198, 43, 84], at: { x: 140, y: 330 } },
      door: { rect: [143, 81, 76, 169], at: { x: 182, y: 290 } },
    },
    steps: [
      { target: 'seat', done: got('t1_ticket') },
      { target: 'timetable', done: (r) => f('t1.seenTable')(r) || f('t1.watch')(r) },
      { target: 'watch', done: (r) => got('t1_key')(r) || f('t1.trunk')(r), show: 't1_ticket' },
      { target: 'trunk', done: f('t1.trunk'), show: 't1_key' },
      { target: 'lamp', done: f('t1.lamp'), show: 't1_bulb' },
      { target: 'window', done: (r) => f('t1.seenFrost')(r) || f('t1.exit')(r) },
      { target: 'door', done: f('t1.exit') },
    ],
  },
  {
    id: 't2', no: 2, name: '식당칸', time: 9 * 60, hints: 4, home: { x: 180, y: 452 },
    goal: '아무도 오지 않는 저녁 식탁. 다음 칸으로 가는 문이 꽁꽁 얼어붙었다.',
    objects: {
      door: { rect: [147, 87, 71, 163], at: { x: 184, y: 290 } },
      lift: { rect: [80, 92, 62, 66], at: { x: 120, y: 360 } },
      cabinet: { rect: [261, 121, 93, 221], at: { x: 262, y: 370 } },
      stove: { rect: [4, 196, 86, 150], at: { x: 100, y: 370 } },
      table: { rect: [83, 200, 194, 135], at: { x: 182, y: 370 } },
      news: { rect: [276, 288, 84, 124], at: { x: 256, y: 420 } },
      menu: { rect: [16, 326, 56, 106], at: { x: 96, y: 436 } },
    },
    steps: [
      { target: 'menu', done: got('t2_menu') },
      { target: 'table', done: (r) => f('t2.seenCloche')(r) || f('t2.lift')(r) },
      { target: 'lift', done: (r) => got('t2_key')(r) || f('t2.cabinet')(r), show: 't2_menu' },
      { target: 'cabinet', done: f('t2.cabinet'), show: 't2_key' },
      { target: 'stove', done: f('t2.warm'), show: 't2_match' },
      { target: 'door', done: f('t2.exit') },
    ],
  },
  {
    id: 't3', no: 3, name: '기관실', time: 16 * 60, hints: 5, home: { x: 180, y: 456 },
    goal: '기관사는 없고, 기차는 은하역을 향해 달린다. 집으로 가는 선로는 따로 있다.',
    objects: {
      door: { rect: [8, 58, 56, 290], at: { x: 84, y: 350 } },
      gauges: { rect: [118, 56, 124, 66], at: { x: 180, y: 300 } },
      whistle: { rect: [262, 24, 40, 74], at: { x: 250, y: 310 } },
      firebox: { rect: [138, 150, 102, 94], at: { x: 188, y: 300 } },
      log: { rect: [68, 104, 40, 52], at: { x: 100, y: 320 } },
      map: { rect: [296, 58, 56, 120], at: { x: 270, y: 330 } },
      brake: { rect: [248, 205, 100, 190], at: { x: 236, y: 404 } },
      coal: { rect: [0, 330, 128, 90], at: { x: 136, y: 430 } },
    },
    steps: [
      { target: 'log', done: got('t3_log') },
      { target: 'gauges', done: f('t3.valve'), show: 't3_log' },
      { target: 'coal', done: (r) => got('t3_handle')(r) || f('t3.handle')(r) },
      { target: 'map', done: f('t3.route'), show: 't1_ticket' },
      { target: 'brake', done: f('t3.exit'), show: 't3_handle' },
    ],
  },
];

export const REWARD = { coin: 600, item: 'badge_train' };

// 탈출 엔딩 크레딧(정답·숫자는 넣지 않는다). '' = 빈 줄, { t, red } = 붉게, { t, big } = 크게
export const CREDITS = (owner) => [
  { t: themeName(THEME_ID), big: true }, '',
  '1987년 12월 24일, 크리스마스 이브.', '눈이 너무 많이 온 밤.', '',
  '은하 특급 막차 3호차 7번 자리에', '아이 하나가 잠들어 있었다.', '',
  '엄마가 그려 준 집 가는 길을', '승차권 뒤에 꼭 쥔 채로.', '',
  '기관사는 눈보라 속으로 사라졌고,', '기차는 종점 없이 달렸다.', '',
  { t: '등불을 든 차장이 칸마다 물었다.', red: true }, { t: '"표를 보여 주세요."', red: true }, '',
  `그리고 오늘, ${owner}네 햄찌가`, '3호 객실에서 눈을 떴다.', '',
  '시계를 맞추고, 불을 켜고,', '얼어붙은 문을 녹이고,', '집으로 가는 선로를 골랐다.', '',
  '브레이크가 끼익 울리고', '기차는 작은 간이역에 섰다.', '',
  '플랫폼 끝에 노란 불 켜진 집 하나.', '', '',
  { t: '어서 와. 많이 늦었지.', red: true }, '', '', '',
  { t: '탈출 성공', big: true },
];
