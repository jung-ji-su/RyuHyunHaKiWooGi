// 부리부리랜드 테마(2026-12-19, 이름·별은 ../themes.js) — 방·물건·단서 글·정답(해시)·시간·보상. 그림은 scenes.jsx·zooms*.jsx·art.jsx·views.jsx.
// 이야기: 1999년 5월 5일 어린이날, 문을 닫은 놀이공원. 마지막 날 세 아이(민지·준호·서아)가 사라졌고, 탈만 남은 마스코트 "랜디"가 아직 손님을 받는다.
// 1방 매표소(12분) → 회전문 → 2방 거울의 집(15분) → 진짜 거울 문 → 3방 회전목마(18분) → 맨홀 → 4방 지하 기계실(20분) → 정문 승강기.
// 규칙(사용자 결정): 그 방에서 찾은 단서는 그 방에서만 쓴다(roomOnly — 다음 방으로 가면 쪽지까지 모두 사라짐). 장치는 1번 테마와 겹치지 않게 새로.
// 정답은 해시로만(engine.hashAnswer). 방 좌표는 장면 viewBox 360×480 기준(소실점 180,100).
import { themeName } from '../themes.js';

export const THEME_ID = 'park';

export const KIDS = { 민지: '#d8343a', 준호: '#2f6fd0', 서아: '#f2c230' };   // 풍선·모자·리본 색

// 자유이용권 칸(3줄 × 4) — 키 120 이상만 타는 놀이기구는 tall
export const RIDES = [
  { id: 'carousel', name: '회전목마' }, { id: 'wheel', name: '관람차' }, { id: 'coaster', name: '롤러코스터', tall: true }, { id: 'bumper', name: '범퍼카' },
  { id: 'viking', name: '바이킹', tall: true }, { id: 'teacup', name: '찻잔' }, { id: 'mirror', name: '거울의 집' }, { id: 'ghost', name: '유령의 집' },
  { id: 'train', name: '꼬마기차' }, { id: 'drop', name: '자이로드롭', tall: true }, { id: 'fountain', name: '분수쇼' }, { id: 'swing', name: '회전그네' },
];
// 민지의 지도에 크레파스로 그은 길(정문에서부터 지나간 순서)
export const MAP_ROUTE = ['teacup', 'carousel', 'coaster', 'mirror', 'viking', 'train', 'wheel'];
export const HEIGHTS = [{ n: '서아', cm: 104 }, { n: '민지', cm: 110 }, { n: '준호', cm: 128 }];

// 회전목마 말 6마리: 몸 색(오르간 건반·운전대 점과 같은 색) · 갈기 · 안장 무늬 · 꼬리
export const HORSES = [
  { id: 'white', body: '#f3efe4', mane: 'yellow', saddle: 'star', tail: 'brown' },
  { id: 'red', body: '#d8443c', mane: 'pink', saddle: 'star', tail: 'white' },
  { id: 'green', body: '#3fa063', mane: 'yellow', saddle: 'heart', tail: 'white' },
  { id: 'violet', body: '#8a5cc8', mane: 'yellow', saddle: 'star', tail: 'white' },
  { id: 'orange', body: '#ee8a2c', mane: 'blue', saddle: 'moon', tail: 'white' },
  { id: 'sky', body: '#5fb6e6', mane: 'pink', saddle: 'heart', tail: 'brown' },
];
export const MANE = { yellow: '#f6c632', pink: '#f08ab8', blue: '#3c6fd8' };
export const TAIL = { white: '#f7f4ec', brown: '#7a4a26' };
// 악보의 음표 = 말 머리(갈기·안장만 그려져 있다)
export const SHEET = [['yellow', 'heart'], ['blue', 'moon'], ['pink', 'star'], ['pink', 'heart'], ['blue', 'moon'], ['yellow', 'heart']];
// 오르간 건반(왼→오) — 음 높이
export const ORGAN = [{ id: 'red', f: 523 }, { id: 'orange', f: 587 }, { id: 'green', f: 659 }, { id: 'sky', f: 784 }, { id: 'violet', f: 880 }, { id: 'white', f: 1047 }];

// 2방 빛 반사: 5×4 칸, 왼쪽 2번째 줄에서 빛이 들어온다. 거울은 누를 때마다 ╱ ↔ ╲
export const BEAM = { cols: 5, rows: 4, src: 2, mirrors: [[1, 1], [1, 3], [2, 1], [2, 2], [3, 3]], start: ['\\', '/', '/', '\\', '\\'], eyes: { red: 'N1', blue: 'N3', yellow: 'E1' } };
// 4방 톱니: 크기(반지름) · 기둥 사이 거리는 scenes가 아니라 zooms(그림)에서
export const GEARS = { S: 13, M: 21, L: 31 };
export const SWITCHES = [
  { id: 'carousel', name: '회전목마' }, { id: 'wheel', name: '관람차' }, { id: 'coaster', name: '롤러코스터' },
  { id: 'mirror', name: '거울의 집' }, { id: 'gate', name: '정문' }, { id: 'emerg', name: '비상등' },
];
// 보일러 명판(거꾸로 달려 있다)
export const PLATE = [['증기 압력', 6], ['냉각수', 1], ['연료 압력', 8]];

// 쪽지(doc)는 그 방에서만 — 다음 방으로 가면 사라진다(roomOnly). pages는 문자열. {{ }} = 붉은 글씨, [[ ]] = 그어 버린 글씨
export const ITEMS = {
  // ── 1방 매표소 ──
  p1_receipt: { doc: true, room: 'p1', name: '구겨진 영수증', view: 'receipt' },
  p1_map: { doc: true, room: 'p1', name: '민지의 안내 지도', view: 'map' },
  p1_notice: { doc: true, room: 'p1', name: '미아 방송 원고', paper: 'note', pages: [
    '[미아 방송] 딩동댕~\n\n빨간 풍선을 든 민지 어린이(7살),\n파란 모자를 쓴 준호 어린이(9살),\n노란 리본을 맨 서아 어린이(6살)를\n찾습니다.\n\n보호자께서는 매표소로 와 주세요.',
    '(원고 뒷면, 떨리는 글씨)\n\n방송을 세 번이나 했는데\n아무도 오지 않았다.\n\n대신 랜디가 매표소 유리창에\n얼굴을 붙이고 {{웃고 있었다.}}\n\n마지막 표 석 장을 사 간\n그 아이들 셋이었는데.\n오늘로 폐장이다.\n— 매표소 직원',
  ] },
  p1_ticket: { room: 'p1', name: '빈 자유이용권' },
  // ── 2방 거울의 집 ──
  p2_sticker: { doc: true, room: 'p2', name: '준호의 스티커 사진', view: 'sticker' },
  p2_handmirror: { room: 'p2', name: '손거울' },
  p2_battery: { room: 'p2', name: '건전지' },
  p2_light: { room: 'p2', name: '손전등' },
  // ── 3방 회전목마 ──
  p3_drawing: { doc: true, room: 'p3', name: '서아의 그림', view: 'drawing' },
  p3_sheet: { doc: true, room: 'p3', name: '랜디의 노래 악보', view: 'sheet' },
  p3_key: { room: 'p3', name: '운전실 열쇠' },
  p3_wheel: { room: 'p3', name: '밸브 손잡이' },
  // ── 4방 지하 기계실 ──
  p4_log: { doc: true, room: 'p4', name: '정비 일지', paper: 'chart', title: '정비 일지 1999.5.5', pages: [
    '· 퓨즈가 약하다.\n   스위치는 딱 3개만 올릴 것.\n\n· 정문이랑 롤러코스터는 한 줄이다.\n   같이 올리면 펑 터진다.\n\n· 비상등은 관람차 모터로 돈다.\n   관람차가 꺼져 있으면 비상등도 안 켜진다.',
    '· 정전이 나면 여긴 아무것도 안 보인다.\n   비상등은 꼭 켤 것.\n\n· {{회전목마는 절대 다시 켜지 마.}}\n   {{아이들이 아직 타고 있어.}}\n\n· 보일러 명판이 떨어져서\n   급한 대로 거꾸로 달아 놨다.',
  ] },
  p4_note: { doc: true, room: 'p4', name: '탈 반납 대장', paper: 'note', pages: [
    '랜디 탈 반납 대장\n\n20:50  반납 안 됨\n20:55  반납 안 됨\n21:30  [[반납]]\n\n랜디 아르바이트생은\n오늘 출근하지 않았다.',
    '(대장 맨 아래, 볼펜으로 꾹꾹)\n\n탈 안에 아무도 없는데\n누가 입고 다니는 거지?\n\n{{"하나 둘 셋, 한 바퀴만 더."}}',
  ] },
  p4_gearS: { room: 'p4', name: '작은 톱니' },
  p4_gearM: { room: 'p4', name: '중간 톱니' },
  p4_gearL: { room: 'p4', name: '큰 톱니' },
};

// 정답(해시) — 키: 방.장치
export const ANSWERS = {
  'p1.register': 'd541beb4',
  'p1.gate': 'a71c6c07',
  'p2.eye': 'a36138b6',
  'p3.organ': 'ddcfcbc7',
  'p3.stop': 'f955ec53',
  'p4.toolbox': '3de630ed',
  'p4.gears': 'e8a2eea3',
  'p4.breaker': 'bc4c9d21',
};

// 물건: rect = 누르는 영역(장면 좌표), at = 햄찌가 가서 설 자리(발밑)
const f = (k) => (run) => !!run.flags[k];
const got = (id) => (run) => run.inv.includes(id) || run.docs.includes(id);
export const ROOMS = [
  {
    id: 'p1', no: 1, name: '매표소', time: 12 * 60, hints: 4, home: { x: 180, y: 452 },
    goal: '출구 회전문은 표가 있어야 돈다. 오늘의 마지막 손님은…',
    objects: {
      board: { rect: [246, 78, 48, 93], at: { x: 236, y: 294 } },
      register: { rect: [148, 138, 52, 54], at: { x: 176, y: 292 } },
      mic: { rect: [199, 124, 42, 66], at: { x: 216, y: 292 } },
      hours: { rect: [300, 67, 54, 86], at: { x: 318, y: 332 } },
      height: { rect: [16, 4, 50, 182], at: { x: 92, y: 362 } },
      popcorn: { rect: [14, 191, 62, 155], at: { x: 98, y: 352 } },
      randy: { rect: [68, 127, 69, 136], at: { x: 96, y: 300 } },
      trash: { rect: [106, 276, 52, 74], at: { x: 124, y: 364 } },
      lost: { rect: [148, 300, 120, 117], at: { x: 208, y: 432 } },
      door: { rect: [216, 171, 100, 128], at: { x: 300, y: 350 } },
    },
    steps: [
      { target: 'board', done: f('p1.seenBoard') },
      { target: 'register', done: (r) => f('p1.seenReg')(r) || f('p1.register')(r) },
      { target: 'trash', done: got('p1_receipt') },
      { target: 'hours', done: (r) => f('p1.seenHours')(r) || f('p1.register')(r) },
      { target: 'register', done: f('p1.register'), show: 'p1_receipt' },
      { target: 'lost', done: got('p1_map') },
      { target: 'height', done: (r) => f('p1.seenHeight')(r) || f('p1.exit')(r) },
      { target: 'door', done: f('p1.exit'), show: 'p1_ticket' },
    ],
  },
  {
    id: 'p2', no: 2, name: '거울의 집', time: 15 * 60, hints: 5, home: { x: 180, y: 452 },
    goal: '거울마다 다른 내가 웃는다. 진짜 문은 단 하나.',
    objects: {
      door: { rect: [97, 52, 161, 196], at: { x: 180, y: 300 } },
      funhouse: { rect: [3, 25, 54, 150], at: { x: 82, y: 320 } },
      fog: { rect: [306, 26, 50, 148], at: { x: 278, y: 320 } },
      flash: { rect: [100, 205, 50, 110], at: { x: 150, y: 346 } },
      booth: { rect: [12, 171, 100, 164], at: { x: 124, y: 362 } },
      claw: { rect: [248, 166, 100, 169], at: { x: 238, y: 362 } },
    },
    steps: [
      { target: 'booth', done: got('p2_sticker') },
      { target: 'funhouse', done: (r) => got('p2_handmirror')(r) || f('p2.read')(r) },
      { target: 'fog', done: f('p2.read'), show: 'p2_handmirror' },
      { target: 'claw', done: (r) => got('p2_battery')(r) || f('p2.loaded')(r) },
      { target: 'flash', done: (r) => got('p2_light')(r) || f('p2.placed')(r), show: 'p2_battery' },
      { target: 'door', done: f('p2.exit'), show: 'p2_light' },
    ],
  },
  {
    id: 'p3', no: 3, name: '회전목마', time: 18 * 60, hints: 5, home: { x: 180, y: 456 },
    goal: '회전목마가 멈춰 있다. 서아는 아직 내리지 않았다.',
    objects: {
      carousel: { rect: [64, 46, 233, 226], at: { x: 180, y: 300 } },
      organ: { rect: [28, 150, 62, 140], at: { x: 92, y: 320 } },
      sheet: { rect: [76, 236, 44, 66], at: { x: 128, y: 372 } },
      booth: { rect: [253, 146, 81, 150], at: { x: 270, y: 330 } },
      bench: { rect: [0, 264, 84, 138], at: { x: 112, y: 420 } },
      cart: { rect: [268, 262, 90, 158], at: { x: 252, y: 432 } },
      hatch: { rect: [128, 412, 112, 48], at: { x: 182, y: 432 } },
    },
    steps: [
      { target: 'bench', done: got('p3_drawing') },
      { target: 'carousel', done: (r) => f('p3.seenHorses')(r) || f('p3.stopped')(r) },
      { target: 'sheet', done: got('p3_sheet') },
      { target: 'organ', done: f('p3.organ'), show: 'p3_sheet' },
      { target: 'booth', done: f('p3.stopped'), show: 'p3_key' },
      { target: 'carousel', done: (r) => got('p3_wheel')(r) || f('p3.valve')(r) },
      { target: 'hatch', done: f('p3.exit'), show: 'p3_wheel' },
    ],
  },
  {
    id: 'p4', no: 4, name: '지하 기계실', time: 20 * 60, hints: 6, home: { x: 180, y: 452 },
    goal: '정문 전기를 다시 켜야 나갈 수 있다. 회전목마는… 다시 돌리면 안 된다.',
    objects: {
      breaker: { rect: [78, 76, 96, 104], at: { x: 140, y: 290 } },
      door: { rect: [200, 64, 58, 186], at: { x: 236, y: 292 } },
      boiler: { rect: [260, 100, 64, 200], at: { x: 290, y: 318 } },
      costume: { rect: [16, 26, 58, 120], at: { x: 86, y: 300 } },
      generator: { rect: [7, 224, 103, 118], at: { x: 110, y: 340 } },
      log: { rect: [97, 272, 83, 64], at: { x: 154, y: 372 } },
      toolbox: { rect: [235, 297, 97, 81], at: { x: 222, y: 404 } },
      rats: { rect: [10, 332, 72, 46], at: { x: 108, y: 420 } },
    },
    steps: [
      { target: 'log', done: got('p4_log') },
      { target: 'boiler', done: (r) => f('p4.seenPlate')(r) || f('p4.toolbox')(r) },
      { target: 'toolbox', done: f('p4.toolbox'), show: 'p4_log' },
      { target: 'rats', done: (r) => got('p4_gearS')(r) || f('p4.peg.S')(r) || f('p4.power')(r) },
      { target: 'costume', done: (r) => got('p4_gearM')(r) || f('p4.peg.M')(r) || f('p4.power')(r) },
      { target: 'generator', done: f('p4.power'), show: 'p4_gearL' },
      { target: 'breaker', done: f('p4.gate'), show: 'p4_log' },
      { target: 'door', done: f('p4.exit') },
    ],
  },
];

export const REWARD = { coin: 555, item: 'badge_park' };

// 탈출 엔딩 크레딧(정답·숫자는 넣지 않는다). '' = 빈 줄, { t, red } = 붉게, { t, big } = 크게
export const CREDITS = (owner) => [
  { t: themeName(THEME_ID), big: true }, '',
  '1999년 5월 5일, 어린이날.', '부리부리랜드의 마지막 날.', '',
  '빨간 풍선을 든 민지,', '파란 모자를 쓴 준호,', '노란 리본을 맨 서아는', '폐장 방송이 끝나도 나오지 않았다.', '',
  '아이들 손을 잡고 다닌 건', '분홍 토끼 랜디였다.', '그날 랜디 탈을 쓴 사람은 없었는데.', '',
  { t: '"하나 둘 셋, 한 바퀴만 더."', red: true }, '',
  `그리고 오늘, ${owner}네 햄찌가`, '매표소에서 눈을 떴다.', '',
  '민지가 탄 놀이기구를 따라 걷고,', '준호가 믿은 색을 따라 빛을 비추고,', '서아의 말을 멈춰 세웠다.', '',
  '지하에서 정문 불이 켜지는 순간', '회전목마의 음악이 멈췄다.', '',
  '풍선 하나, 모자 하나, 리본 하나가', '천천히 밤하늘로 올라갔다.', '',
  { t: '이제 다 놀았어. 집에 가자.', red: true }, '', '', '',
  { t: '탈출 성공', big: true },
];
