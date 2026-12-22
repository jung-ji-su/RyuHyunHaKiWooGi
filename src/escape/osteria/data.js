// 오스테리아 샘킴의 저주 테마(2026-12-21, 이름·별은 ../themes.js) — 방·물건·단서 글·정답(해시)·시간·보상. 그림은 scenes.jsx·zo.jsx·art.jsx·views.jsx.
// 이야기: 그 식당만은 안 가겠다던 현하가 눈을 떠 보니 문 닫은 이탈리안 식당 홀, 의자에 묶여 있다. 무표정한 셰프 유령이 코스를 준비한다.
// 1방 홀(10분) → 2방 주방(13분) → 3방 룸(16분). 쪽지는 다음 방으로 가져간다 — 1방 예약 장부를 3방 예약판에 쓴다.
// 정식 결말은 '속은 결말'(사용자 결정 2026-12-21): 마지막 문을 열면 셰프 유령이 기다리고 있다가 코스를 억지로 먹이고, 현하는 "…맛이 없어" 하고 쓰러진다(finale.jsx).
// 실제 식당을 비방하지 않는다 — 피 없이 접시·소스로만, '현하 입에 안 맞는' 정도의 장난.
// 정답은 해시로만(engine.hashAnswer). 방 좌표는 장면 viewBox 360×480(부리부리랜드와 같은 한 점 투시, ../park/geo.js).
import { themeName } from '../themes.js';

export const THEME_ID = 'osteria';

// 1방 입간판 메뉴(가격 = 천 원 단위 한 자리, "6.0"처럼 적는다)와 식탁 자리 1~4의 냅킨에 묻은 소스 모양
export const MENU = [
  { id: 'bread', name: '포카치아', price: 6 },
  { id: 'pasta', name: '트러플 파스타', price: 8 },
  { id: 'melan', name: '멜란자네', price: 3 },
  { id: 'tira', name: '티라미수', price: 5 },
];
export const NAPKINS = ['melan', 'bread', 'tira', 'pasta'];
// 2방 재료(냉장고 다이얼 그림) — 멜란자네 레시피 카드의 층(아래 ①부터)
export const INGR = { C: '치즈', M: '버섯', E: '가지', G: '마늘', B: '바질', T: '토마토' };
export const FRIDGE0 = [3, 0, 1, 2];   // 처음 놓인 다이얼(정답과 멀게)
export const OVEN_T = [150, 160, 170, 180, 190, 200, 220];
export const OVEN_M = [5, 10, 15, 20, 25, 30, 35, 40];
// 3방 와인 수레: 잔마다 다른 식기 장식(F 포크 · K 나이프 · S 숟가락 · L 국자)과 와인 높이(1~4)
export const GLASSES = [{ c: 'S', lv: 3 }, { c: 'F', lv: 1 }, { c: 'L', lv: 4 }, { c: 'K', lv: 2 }];
export const TOOLS = ['W', 'S', 'K', 'T', 'L', 'F'];
export const SAFE0 = [3, 0, 5, 1];
export const TOOL_NAME = { F: '포크', K: '나이프', S: '숟가락', L: '국자', W: '거품기', T: '집게' };

// 3방 예약판(넘기는 숫자판): 시 · 분 · 테이블
export const RES_H = [11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22];
export const RES_M = ['00', '10', '20', '30', '40', '50'];
export const RES_T = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

// 쪽지(doc)는 다음 방으로 가져간다. {{ }} = 붉은 글씨, [[ ]] = 그어 버린 글씨
export const ITEMS = {
  // ── 1방 홀 ──
  o1_memo: { doc: true, room: 'o1', name: '현하의 낙서', paper: 'note', pages: [
    '샘킴 식당?\n트러플 파스타랑 멜란자네?\n\n[[한 번 가 볼까]]\n{{아니. 절대 안 가.}}\n\n가지는 물컹물컹해서 싫어.',
    '(쪽지 뒷면)\n\n트러플은 비싼 버섯이라는데\n내 코엔 양말 냄새.\n\n— 현하',
  ] },
  o1_menu: { doc: true, room: 'o1', name: '오늘의 메뉴', view: 'menu' },
  o1_book: { doc: true, room: 'o1', name: '예약 장부', paper: 'chart', title: '예약 장부', pages: [
    '12월 21일\n\n19:30 · 7번 테이블\n현하 님 (1명)\n\n코스: 트러플 파스타\n        멜란자네\n\n특이사항: {{본인 동의 없음}}',
    '· 손님이 싫다고 해도\n   한 입은 꼭 드시게 할 것\n\n· 남기면 문을 열어 드리지 않음\n\n· {{셰프님은 웃지 않으십니다}}',
  ] },
  o1_card: { room: 'o1', name: '직원 카드' },
  // ── 2방 주방 ──
  o2_order: { doc: true, room: 'o2', name: '주문서', paper: 'note', pages: [
    '7번 · 현하 님\n\n① 트러플 파스타\n    트러플 듬뿍\n\n② 멜란자네\n    오븐 180° · 25분\n\n{{남기면 안 됨}}',
    '(주문서 뒷면, 셰프 글씨)\n\n오늘 가지는 두껍다.\n\n{{온도는 20° 낮게,\n시간은 10분 더.}}',
  ] },
  o2_recipe: { doc: true, room: 'o2', name: '멜란자네 레시피', view: 'recipe' },
  o2_truffle: { room: 'o2', name: '트러플' },
  // ── 3방 룸 ──
  o3_bill: { doc: true, room: 'o3', name: '계산서', paper: 'chart', title: 'OSTERIA · 계산서', pages: [
    '7번 테이블 · 현하 님\n\n트러플 파스타 ······ 1\n멜란자네 ··········· 1\n\n합계: {{다 드시면 0원}}',
    '(계산서 뒷면, 펜 글씨)\n\n벽의 예약판은\n늘 장부와 같게\n걸어 두십시오.\n\n천천히, 꼭꼭 씹어서.',
  ] },
  o3_key: { room: 'o3', name: '작은 열쇠' },
  o3_handle: { room: 'o3', name: '문손잡이' },
};

// 정답(해시) — 키: 방.장치
export const ANSWERS = {
  'o1.podium': '2c1eb33a',
  'o2.fridge': 'a5600a04',
  'o2.oven': '57c1ca7e',
  'o3.clock': '75bb2dac',
  'o3.safe': 'f6588a6b',
};

// 물건: rect = 누르는 영역(장면 좌표), at = 햄찌가 가서 설 자리(발밑). 겹치면 목록 뒤쪽이 위
const f = (k) => (run) => !!run.flags[k];
const got = (id) => (run) => run.inv.includes(id) || run.docs.includes(id);
export const ROOMS = [
  {
    id: 'o1', no: 1, name: '홀', time: 10 * 60, hints: 4, home: { x: 180, y: 452 },
    goal: '그 식당만은 안 가겠다고 했는데. 눈을 떠 보니 불 꺼진 홀, 의자에 묶여 있다.',
    objects: {
      frame: { rect: [74, 74, 64, 112], at: { x: 110, y: 410 } },
      wine: { rect: [232, 110, 53, 85], at: { x: 255, y: 400 } },
      door: { rect: [143, 77, 84, 150], at: { x: 190, y: 405 } },
      menu: { rect: [53, 146, 54, 56], at: { x: 100, y: 420 } },
      podium: { rect: [0, 193, 108, 207], at: { x: 115, y: 432 } },
      table: { rect: [220, 186, 134, 164], at: { x: 250, y: 415 } },
      plant: { rect: [291, 274, 60, 141], at: { x: 285, y: 440 } },
      chair: { rect: [130, 236, 100, 204], at: { x: 180, y: 452 } },
    },
    steps: [
      { target: 'menu', done: got('o1_menu') },
      { target: 'table', done: (r) => f('o1.seenNapkin')(r) || f('o1.podium')(r) },
      { target: 'podium', done: (r) => f('o1.podium')(r), show: 'o1_menu' },
      { target: 'door', done: f('o1.exit'), show: 'o1_card' },
    ],
  },
  {
    id: 'o2', no: 2, name: '주방', time: 13 * 60, hints: 5, home: { x: 180, y: 452 },
    goal: '보글보글 소스 끓는 소리. 셰프 유령이 현하만을 위한 코스를 준비하고 있다.',
    objects: {
      sink: { rect: [94, 152, 47, 100], at: { x: 125, y: 390 } },
      rack: { rect: [94, 80, 48, 46], at: { x: 125, y: 385 } },
      door: { rect: [149, 97, 84, 140], at: { x: 175, y: 390 } },
      rail: { rect: [224, 76, 62, 50], at: { x: 250, y: 400 } },
      fridge: { rect: [26, 49, 68, 250], at: { x: 95, y: 405 } },
      oven: { rect: [262, 158, 68, 150], at: { x: 320, y: 405 } },
      stove: { rect: [164, 204, 116, 196], at: { x: 205, y: 432 } },
      crate: { rect: [0, 299, 129, 127], at: { x: 130, y: 445 } },
    },
    steps: [
      { target: 'rail', done: got('o2_order') },
      { target: 'crate', done: got('o2_recipe') },
      { target: 'fridge', done: (r) => f('o2.fridge')(r), show: 'o2_recipe' },
      { target: 'stove', done: f('o2.pasta'), show: 'o2_truffle' },
      { target: 'oven', done: f('o2.oven'), show: 'o2_order' },
      { target: 'door', done: f('o2.exit') },
    ],
  },
  {
    id: 'o3', no: 3, name: '룸', time: 16 * 60, hints: 5, home: { x: 180, y: 456 },
    goal: '촛불 켜진 마지막 식탁. 접시 두 개가 현하를 기다린다. 저 문만 열면 밖이다.',
    objects: {
      piano: { rect: [26, 150, 79, 166], at: { x: 55, y: 432 } },
      clock: { rect: [80, 68, 54, 62], at: { x: 95, y: 445 } },
      portrait: { rect: [220, 64, 64, 112], at: { x: 285, y: 445 } },
      door: { rect: [146, 60, 68, 172], at: { x: 180, y: 448 } },
      cart: { rect: [262, 205, 88, 140], at: { x: 325, y: 440 } },
      table: { rect: [59, 232, 242, 182], hint: [100, 200, 70, 70], at: { x: 180, y: 452 } },   // hint = 힌트 셰프가 설 자리(식탁이 넓어 카트 옆에 서지 않게)
    },
    steps: [
      { target: 'table', done: got('o3_bill') },
      { target: 'clock', done: (r) => f('o3.clock')(r), show: 'o1_book' },
      { target: 'cart', done: (r) => f('o3.seenGlass')(r) || f('o3.safe')(r) },
      { target: 'portrait', done: f('o3.safe') },
      { target: 'door', done: f('o3.exit'), show: 'o3_handle' },
    ],
  },
];

export const REWARD = { coin: 666, item: 'badge_osteria' };

// 엔딩 크레딧(정답·숫자는 넣지 않는다). '' = 빈 줄, { t, red } = 붉게, { t, big } = 크게
export const CREDITS = (owner) => [
  { t: themeName(THEME_ID), big: true }, '',
  '현하는 그 식당이 별로였다.', '트러플은 양말 냄새, 가지는 물컹물컹.', '',
  '그래서 절대 안 간다고 했다.', '', '',
  '그런데 어느 밤, 눈을 떠 보니', '7번 테이블에 묶여 있었다.', '',
  '메뉴판을 읽고, 냅킨을 펼치고,', '트러플을 갈고, 오븐을 돌리고,', '마지막 문의 손잡이를 끼웠다.', '',
  '문 너머에 밖이 있을 줄 알았다.', '', '',
  { t: '"아직 식사가 안 끝났습니다."', red: true }, '', '',
  '트러플 파스타 한 접시.', '멜란자네 한 접시.', '남김없이, 꼭꼭 씹어서.', '',
  { t: '…맛이 없어.', red: true }, '', '',
  `오늘 ${owner}네 햄찌가 본 건`, '깨끗하게 비운 접시 두 개뿐이었다.', '', '', '',
  { t: '완식', big: true },
];
