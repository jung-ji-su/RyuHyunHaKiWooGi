// 끝나지 않는 등대 테마(2026-12-22, 이름·별은 ../themes.js) — 방·물건·단서 글·정답(해시)·시간·보상. 그림은 kit.jsx(둥근 등대 방)·s*.jsx(장면)·z*.jsx(확대)·art.jsx·views.jsx.
// 이야기: 하룻밤만 등대를 봐 주기로 한 현하. 지수가 배를 타고 데리러 오는 길이다. 태풍이 오자 무서워진 현하는 등불을 떼어 들고 문밖으로 도망쳤고,
//   불 꺼진 등대를 못 본 배는 길을 잃었다. 그 뒤로 같은 밤이 되풀이된다 — '탈출'할 때마다. 끝내는 방법은 나가는 게 아니라 남아서 불을 켜는 것.
//   쫓아오는 잠수부(놋쇠 헬멧) = 지난 밤들의 현하. 시간이 다 되면 데리러 와서 같은 밤이 다시 시작된다(theme.loop).
// 방 7개, 방마다 법칙이 다르다: 1 현관(첫째 밤) → 2 거울(거울 속만 진짜) → 3 어둠(불을 꺼야 보임) → 4 뒤집힘(위아래·무게가 거꾸로)
//   → 5 다시 현관(둘째 밤, 1방에서 직접 남긴 흔적이 열쇠) → 6 전시실(앞 방 쪽지들의 시각을 맞춰 순서 짓기) → 7 등롱실(1·3·4방 단서를 합쳐 불을 켠다)
// 쪽지는 끝까지 가져간다. 뒷방에 꼭 필요한 쪽지는 rooms[].carry가 보장(못 줍고 나가도 막히지 않게).
// 정답은 해시로만(engine.hashAnswer). 5방 표시만은 1방에서 직접 그린 그림(flags 'b1.mark')이 답이라 해시가 없다. 방 좌표는 장면 viewBox 360×480.
import { themeName } from '../themes.js';

export const THEME_ID = 'beacon';

// 신호기 여덟 장(그림은 art.jsx Flag)
export const FLAGS = { wind: '바람', fog: '안개', ship: '배', light: '불', wave: '파도', star: '별', isle: '섬', man: '사람' };
export const FLAG_IDS = ['wave', 'man', 'fog', 'star', 'light', 'isle', 'wind', 'ship'];   // 게양대 다이얼이 도는 순서
export const HOIST0 = [0, 3, 5, 1];
export const TORN = ['fog', 'light'];   // 신호기 표에서 찢겨 나간 칸
// 벽에 남기는 표시(분필 그림)
export const MARKS = ['heart', 'moon', 'cat', 'star', 'boat', 'flower'];
export const MARK0 = 'moon';   // 아무것도 안 그리고 올라갔을 때 — 그래도 둘째 밤 벽엔 표시가 있다

export const wallMarks = (run) => (run.flags['b1.mark'] ? MARKS : [MARK0]);   // 둘째 밤 벽: 직접 그렸으면 여섯 밤의 표시가 다 있다(내 것을 기억해야 한다)

// 현관에서 두 밤 사이에 달라지는 물건: n = 모습 수, a = 첫째 밤, b = 둘째 밤
export const DIFF = {
  baro: { n: 4, a: 3, b: 1 }, bottle: { n: 2, a: 0, b: 1 }, boots: { n: 3, a: 1, b: 0 }, frame: { n: 3, a: 2, b: 2 }, lantern: { n: 3, a: 2, b: 0 },
};
export const diffOf = (run, k, night) => (night === 1 ? DIFF[k].a : run.flags[`b5.${k}`] ?? DIFF[k].b);

// 2방: 침대 머리판의 반쪽 글자(왼쪽 반만 새겨져 있다)와 궤짝 그림 단추
export const HALVES = ['붓', '종', '못', '초'];
export const STUDS = { bell: '종', candle: '초', shirt: '옷', pot: '솥', nail: '못', brush: '붓', cow: '소', ticket: '표' };
export const STUD_IDS = ['shirt', 'bell', 'cow', 'nail', 'candle', 'ticket', 'brush', 'pot'];
export const DRAWER = [1, 1];   // 거울에서 열려 있는 서랍 [칸, 줄] — 칸 0 닻 · 1 별(진짜 방 기준)
export const PANELS = ['gull', 'shell', 'whale', 'anchor', 'boat'];   // 벽지 그림(진짜 방, 왼쪽부터)
export const DOOR_AT = 'shell';

// 3방: 통 여섯 개의 그림과 야광 방울 수(불 끄면 보임), 밸브판 배열
export const BARRELS = [{ s: 'fish', n: 2 }, { s: 'crab', n: 0 }, { s: 'octo', n: 4 }, { s: 'star', n: 1 }, { s: 'snail', n: 0 }, { s: 'clam', n: 3 }];
export const VALVES = ['snail', 'fish', 'star', 'clam', 'octo', 'crab'];
export const DROPS = BARRELS.filter((b) => b.n).sort((a, b) => a.n - b.n).map((b) => b.s);   // 방울 수대로
export const PLANK = 4;   // 젖은 발자국이 멈춘 널(왼쪽부터 0)
// 별자리(5×5 못 자리 [칸, 줄]) — 별지도에 셋, 벽의 야광 별에 들어맞는 건 하나
export const STARS = {
  boat: { name: '돛단배자리', p: [[0, 3], [2, 0], [2, 3], [4, 3], [3, 4], [1, 4], [0, 3]] },
  hook: { name: '낚싯바늘자리', p: [[3, 0], [3, 2], [2, 4], [1, 4], [0, 3], [0, 2], [1, 2]] },
  whale: { name: '고래자리', p: [[4, 0], [3, 1], [4, 2], [3, 3], [1, 3], [0, 2], [1, 1], [3, 1]] },
};
export const SKY = [[3, 0], [0, 0], [3, 2], [1, 2], [4, 1], [2, 4], [0, 2], [4, 4], [1, 4], [0, 3], [2, 1]];

// 4방: 통조림(w = 무게, 저울 눈금용), 무전기 주파수 메모
export const CANS = { tuna: { name: '참치', w: 3 }, peach: { name: '복숭아', w: 1 }, octo: { name: '문어', w: 4 }, bean: { name: '콩', w: 2 } };
export const CAN_IDS = ['tuna', 'peach', 'octo', 'bean'];
export const HEAVY = [...CAN_IDS].sort((a, b) => CANS[b].w - CANS[a].w);
export const MEMO = '981';   // 냉장고 메모를 지금 선 자리에서 본 모습(밑줄이 숫자 위쪽에 있다)
export const turned = (t) => [...t].reverse().map((d) => ({ 6: '9', 9: '6' }[d] ?? d)).join('');   // 종이를 반 바퀴 돌린 숫자

// 6방: 전시품 여섯(처음 놓인 순서)과 설명, 순서가 맞으면 받침마다 드러나는 글자
export const RELICS = {
  lamp: { name: '등불', cap: '등명기에서 떼어 낸 자국이 있다.' },
  flag: { name: '신호기', cap: '바람이 세지자마자 올린 깃발.' },
  lead: { name: '납추', cap: '벽장 속에서 발견.' },
  card: { name: '그림엽서', cap: '우체배가 놓고 간 것.' },
  thread: { name: '야광 실', cap: '기름통 속에 숨겨져 있었다.' },
  glass: { name: '손거울', cap: '거울에 천을 덮던 때, 서랍에 남긴 것.' },
};
export const RELIC0 = ['lead', 'lamp', 'glass', 'thread', 'flag', 'card'];
export const REVEAL = ['내', '가', '불', '을', '껐', '다'];

// 7방: 유리창 여덟 칸의 문양(오른쪽으로 도는 순서), 해도(8×8 칸 [칸, 줄]), 불빛 신호 길이
export const PANES = ['clam', 'crab', 'gull', 'fish', 'anchor', 'snail', 'octo', 'star'];
export const NORTH = 5;   // 낚싯바늘자리가 떠 있는 창
export const CHART = { light: [2, 6], whale: [1, 3], twin: [5, 0], wreck: [6, 5], gull: [2, 1], fork: [7, 3] };
export const SHIP = [5, 3];
export const CHART_NAME = { light: '등대', whale: '고래바위', twin: '쌍둥이섬', wreck: '난파선', gull: '갈매기섬', fork: '갈퀴암초' };
export const BEAM = 'SLSSL';   // 엽서의 등대 불빛(짧은 줄·긴 줄)

// 쪽지(doc)는 끝까지 가져간다. {{ }} = 붉은 글씨, [[ ]] = 그어 버린 글씨
export const ITEMS = {
  // ── 1방 현관(첫째 밤) ──
  b1_card: { doc: true, room: 'b1', name: '그림엽서', view: 'card' },
  b1_log: { doc: true, room: 'b1', name: '등대 일지', paper: 'diary', title: '등대 일지', pages: [
    '{{배}}\n\n밤 11시 20분.\n먼바다에 작은 불빛 하나.\n이쪽으로 오고 있다.',
    '{{바람}}\n\n저녁 8시 50분.\n창문이 운다.\n신호기부터 올렸다.',
    '{{불}}\n\n자정 10분 전.\n등대 불이 꺼졌다.\n\n[[내가]]\n모르는 일이다.',
    '{{안개}}\n\n밤 10시 15분.\n파도 소리만 들리고\n아무것도 안 보인다.',
    '자정이 지나면\n시계가 저녁으로 돌아간다.\n\n오늘도.',
  ] },
  b1_photo: { doc: true, room: 'b1', name: '현관 사진', view: 'photo' },
  b1_chalk: { room: 'b1', name: '분필' },
  // ── 2방 거울의 방 ──
  b2_glass: { room: 'b2', name: '손거울' },
  b2_knob: { room: 'b2', name: '은 손잡이' },
  b2_diary: { doc: true, room: 'b2', name: '침실 일기', paper: 'note', pages: [
    '밤 10시 반.\n\n거울에 천을 덮었다.\n거울 속의 방이\n더 진짜 같아서.\n\n손거울만 서랍에 남겼다.',
    '이 방 시계는\n{{한 시간 반 빠르다.}}\n\n할아버지가 그랬다.\n고치면 섭섭해한다고.',
    '무서우면 내려와도 된댔는데\n\n계단이 없어졌다.',
  ] },
  // ── 3방 어둠의 방 ──
  b3_star: { doc: true, room: 'b3', name: '별지도', view: 'stars' },
  b3_ledger: { doc: true, room: 'b3', name: '기름 장부', paper: 'chart', title: '기름 장부', pages: [
    '저녁 6시      한 통\n저녁 7시 반   한 통\n밤 9시         한 통\n\n밤 9시 반\n마지막 통에 {{야광 실}}을 숨김.\n누가 자꾸 풀어 놓아서.',
    '기름은 넉넉하다.\n\n불이 꺼진다면\n기름 탓은 아니다.',
  ] },
  b3_thread: { room: 'b3', name: '야광 실' },
  // ── 4방 뒤집힌 방 ──
  b4_note: { doc: true, room: 'b4', name: '벽장 메모', paper: 'note', pages: [
    '자정까지 두 시간.\n\n{{납추}}를 벽장에 넣었다.\n\n여기서는\n무거운 게 떠오르니까.',
    '커피가 천장에 고였다.\n\n할아버지는 태연하게\n거꾸로 앉아 마셨다.',
  ] },
  b4_lead: { room: 'b4', name: '납추' },
  b4_key: { room: 'b4', name: '코르크 열쇠' },
  b4_radio: { doc: true, room: 'b4', name: '무전 기록', paper: 'chart', title: '무전 · 밤 11시 52분', pages: [
    '여기는 {{지수호}}.\n등대, 들려?\n\n케이크는 안 젖었어.\n걱정 마.\n\n그런데 불빛이 안 보여.',
    '{{고래바위}}가 정확히 서쪽,\n{{쌍둥이섬}}이 정확히 북쪽.\n\n나 지금 어디쯤이야?',
    '현하야.\n거기 있지?\n\n(잡음)',
  ] },
  // ── 5방 현관(둘째 밤) ──
  b5_log: { doc: true, room: 'b5', name: '둘째 밤 일지', paper: 'diary', title: '등대 일지', pages: [
    '이 글씨를 안다.\n\n{{내 글씨다.}}',
    '문은 첫째 밤만 기억한다.\n\n그날 밤과 똑같아 보이면\n문도 속는다.',
    '이름을 물으면\n이름 대신\n{{내 표시}}를 댈 것.',
  ] },
  // ── 6방 전시실 ──
  b6_key: { room: 'b6', name: '놋쇠 열쇠' },
  // ── 7방 등롱실 ──
  b7_lamp: { room: 'b7', name: '등불' },
  b7_page: { doc: true, room: 'b7', name: '마지막 장', paper: 'diary', title: '등대 일지', pages: [
    '무서워서 등불을 들고 나갔다.\n\n그래서 위가 캄캄해졌다.\n\n그 애는\n그 불만 보고 오고 있었는데.',
    '나가면 또 저녁이다.\n\n{{이번엔 안 나간다.}}',
    '불빛은 우리 신호로.\n\n엽서에 그려 준 그대로.',
  ] },
};

// 정답(해시) — 키: 방.장치
export const ANSWERS = {
  'b1.gate': '8b94a24b', 'b2.drawer': 'a5f8a9b6', 'b2.chest': '35d0c9f8', 'b2.panel': 'b358e049', 
  'b3.valves': '0f37c65b', 'b3.plank': 'c9d02b5e', 'b3.door': '0b32b8c7', 'b4.shelf': 'fce90e47', 
  'b4.radio': '96f83d89', 'b6.order': '9b2fae6b', 'b7.light': '96a7aac7',
};

// 물건: rect = 누르는 영역(장면 좌표), at = 햄찌가 가서 설 자리(발밑). 겹치면 목록 뒤쪽이 위
const f = (k) => (run) => !!run.flags[k];
const got = (id) => (run) => run.inv.includes(id) || run.docs.includes(id);
export const sameAsFirst = (run) => Object.keys(DIFF).every((k) => diffOf(run, k, 2) === DIFF[k].a);
// 되돌아온 밤에 벽에 남아 있는 지난 밤의 낙서(방마다, 되돌아온 횟수만큼)
export const TRACES = {
  b1: ['시각대로', '찢긴 건 우비랑 등불에', '이른 게 위'],
  b2: ['거울 속만 믿어', '반쪽은 반쪽끼리', '문은 저쪽 벽지에'],
  b3: ['불 꺼 봐', '방울을 세', '발자국 끝'],
  b4: ['무거운 게 위', '밑줄이 아래', '추를 달아'],
  b5: ['사진이랑 똑같이', '내 표시', '안 바뀐 것도 있어'],
  b6: ['쪽지마다 시각이 있어', '침실 시계는 빨라', '무전은 자정 직전'],
  b7: ['나가지 마', '바늘이 북쪽', '엽서의 불빛'],
};
const O = (rect, at, hint) => ({ rect, at, ...(hint ? { hint } : {}) });
export const ROOMS = [
  {
    id: 'b1', no: 1, name: '현관', time: 12 * 60, hints: 3, home: { x: 150, y: 456 },
    goal: '그림엽서 한 장을 들고 찾아온 등대. 문이 닫히자 파도가 계단을 삼켰다.',
    carry: ['b1_card', 'b1_log', 'b1_photo'],
    objects: {
      seadoor: O([0, 70, 104, 269], { x: 70, y: 400 }), coat: O([75, 146, 46, 108], { x: 110, y: 380 }), baro: O([121, 138, 32, 36], { x: 140, y: 372 }), wall: O([119, 192, 36, 52], { x: 140, y: 372 }),
      door: O([147, 141, 100, 158], { x: 182, y: 370 }), poster: O([245, 158, 45, 70], { x: 235, y: 378 }), frame: O([291, 116, 39, 66], { x: 250, y: 395 }), bottle: O([232, 113, 58, 34], { x: 250, y: 395 }),
      desk: O([235, 259, 111, 110], { x: 225, y: 420 }), lantern: O([252, 232, 84, 32], { x: 225, y: 420 }), boots: O([78, 298, 44, 42], { x: 110, y: 410 }),
    },
    steps: [
      { target: 'desk', done: got('b1_log') },
      { target: 'poster', done: f('b1.seenChart') },
      { target: 'coat', done: f('b1.fog') },
      { target: 'lantern', done: f('b1.seenLamp') },
      { target: 'wall', done: f('b1.mark'), show: 'b1_chalk' },
      { target: 'door', done: f('b1.exit'), show: 'b1_log' },
    ],
  },
  {
    id: 'b2', no: 2, name: '거울의 방', time: 14 * 60, hints: 3, home: { x: 170, y: 452 },
    goal: '계단 위는 침실. 방금 올라온 문이 없어졌다. 천을 덮은 거울만 이쪽을 향해 있다.',
    carry: ['b2_diary'],
    objects: {
      window: O([5, 131, 60, 97], { x: 80, y: 400 }), dresser: O([60, 205, 83, 124], { x: 110, y: 396 }), clock: O([109, 114, 38, 57], { x: 140, y: 372 }), mirror: O([147, 163, 60, 133], { x: 176, y: 378 }),
      paper: O([216, 106, 132, 122], { x: 222, y: 385 }), bed: O([190, 229, 140, 136], { x: 205, y: 430 }), chest: O([0, 308, 94, 92], { x: 140, y: 440 }),
    },
    steps: [
      { target: 'mirror', done: f('b2.seenMirror') },
      { target: 'dresser', done: got('b2_glass') },
      { target: 'bed', done: (r) => f('b2.read')(r) || f('b2.chest')(r), show: 'b2_glass' },
      { target: 'chest', done: got('b2_knob') },
      { target: 'paper', done: f('b2.exit'), show: 'b2_knob' },
    ],
  },
  {
    id: 'b3', no: 3, name: '어둠의 방', time: 14 * 60, hints: 3, home: { x: 190, y: 452 },
    goal: '기름 냄새 나는 창고. 등불 하나가 흔들린다. 저 불은 정말 방을 비추고 있는 걸까.',
    carry: ['b3_star', 'b3_ledger'],
    objects: {
      barrels: O([22, 189, 140, 152], { x: 110, y: 390 }), sign: O([156, 142, 66, 32], { x: 180, y: 372 }), valves: O([160, 182, 58, 66], { x: 180, y: 372 }), sky: O([228, 132, 53, 94], { x: 228, y: 382 }),
      door: O([282, 157, 69, 182], { x: 270, y: 405 }), plank: O([32, 362, 259, 49], { x: 180, y: 440 }), lamp: O([156, 40, 48, 102], { x: 180, y: 410 }), cans: O([277, 296, 83, 99], { x: 240, y: 430 }),
    },
    steps: [
      { target: 'lamp', done: (r) => f('b3.seenDark')(r) },
      { target: 'barrels', done: (r) => f('b3.valves')(r) || (f('b3.seenLight')(r) && f('b3.seenDrops')(r)) },
      { target: 'valves', done: got('b3_thread') },
      { target: 'plank', done: got('b3_star') },
      { target: 'sky', done: (r) => f('b3.seenSky')(r) || f('b3.exit')(r), show: 'b3_star' },
      { target: 'door', done: f('b3.exit'), show: 'b3_thread' },
    ],
  },
  {
    id: 'b4', no: 4, name: '뒤집힌 방', time: 15 * 60, hints: 3, home: { x: 92, y: 456 },
    goal: '부엌이다. 그런데 바닥이 머리 위에 있다. 찻잔도 의자도 아무렇지 않게 매달려 있다.',
    carry: ['b4_note', 'b4_radio'],
    objects: {
      stove: O([26, 68, 94, 122], { x: 90, y: 420 }), memo: O([258, 74, 82, 133], { x: 130, y: 410 }), table: O([116, 75, 128, 78], { x: 180, y: 430 }), scale: O([135, 152, 111, 65], { x: 180, y: 420 }),
      shelf: O([193, 220, 86, 64], { x: 235, y: 405 }), jar: O([277, 359, 46, 74], { x: 265, y: 420 }), radio: O([43, 194, 72, 62], { x: 100, y: 405 }), glass: O([114, 198, 33, 52], { x: 240, y: 400 }), hatch: O([116, 386, 126, 46], { x: 180, y: 428 }),
    },
    steps: [
      { target: 'scale', done: (r) => f('b4.seenScale')(r) || f('b4.shelf')(r) },
      { target: 'shelf', done: got('b4_lead') },
      { target: 'jar', done: got('b4_key'), show: 'b4_lead' },
      { target: 'memo', done: (r) => f('b4.seenMemo')(r) || f('b4.radio')(r) },
      { target: 'radio', done: f('b4.radio') },
      { target: 'hatch', done: f('b4.exit'), show: 'b4_key' },
    ],
  },
  {
    id: 'b5', no: 5, name: '현관', time: 12 * 60, hints: 3, home: { x: 150, y: 456 },
    goal: '한참을 올라왔는데, 다시 현관이다. 어딘가 다르다. 책상 위 일지도 새것이다.',
    objects: {},
    steps: [
      { target: 'desk', done: got('b5_log') },
      ...Object.keys(DIFF).filter((k) => DIFF[k].a !== DIFF[k].b).map((k) => ({ target: k, done: (r) => diffOf(r, k, 2) === DIFF[k].a, show: 'b1_photo' })),
      { target: 'wall', done: (r) => f('b5.seenWall')(r) || f('b5.exit')(r) },
      { target: 'door', done: f('b5.exit') },
    ],
  },
  {
    id: 'b6', no: 6, name: '전시실', time: 14 * 60, hints: 3, home: { x: 180, y: 456 },
    goal: '낯익은 물건들이 유리 덮개 아래 놓여 있다. 이 전시의 제목은 〈그날 밤〉.',
    objects: {
      show: O([0, 209, 360, 187], { x: 180, y: 440 }),   // 맨 뒤(다른 물건이 위)
      sign: O([6, 145, 50, 76], { x: 80, y: 400 }), door: O([70, 137, 68, 85], { x: 118, y: 385 }), diver: O([148, 129, 64, 160], { x: 180, y: 385 }), paint: O([221, 140, 80, 73], { x: 235, y: 385 }), guest: O([198, 290, 72, 132], { x: 180, y: 440 }),
    },
    steps: [
      { target: 'sign', done: (r) => f('b6.seenSign')(r) || f('b6.order')(r) },
      { target: 'show', done: f('b6.order'), show: 'b2_diary' },
      { target: 'diver', done: got('b6_key') },
      { target: 'door', done: f('b6.exit'), show: 'b6_key' },
    ],
  },
  {
    id: 'b7', no: 7, name: '등롱실', time: 20 * 60, hints: 4, home: { x: 180, y: 456 },
    goal: '꼭대기다. 불은 꺼져 있고, 나가는 계단은 처음부터 열려 있었다.',
    objects: {
      sky: O([36, 84, 285, 150], { x: 120, y: 400 }), horn: O([4, 243, 64, 65], { x: 80, y: 410 }), diver: O([62, 173, 68, 158], { x: 110, y: 400 }), lens: O([130, 125, 100, 234], { x: 180, y: 430 }), chart: O([248, 243, 111, 125], { x: 235, y: 425 }), stairs: O([0, 308, 106, 94], { x: 120, y: 435 }),
    },
    steps: [
      { target: 'diver', done: (r) => got('b7_lamp')(r) || f('b7.lamp')(r) },
      { target: 'lens', done: f('b7.lamp'), show: 'b7_lamp' },
      { target: 'chart', done: (r) => r.flags['b7.ship'] === SHIP.join(','), show: 'b4_radio' },
      { target: 'sky', done: (r) => f('b7.seenNorth')(r), show: 'b3_star' },
      { target: 'lens', done: f('b7.exit'), show: 'b1_card' },
    ],
  },
];
ROOMS[4].objects = ROOMS[0].objects;   // 5방은 1방과 같은 방(둘째 밤)

export const REWARD = { coin: 1000, item: 'badge_beacon' };

// 엔딩 크레딧(정답·숫자는 넣지 않는다). '' = 빈 줄, { t, red } = 붉게, { t, big } = 크게
export const CREDITS = (owner) => [
  { t: themeName(THEME_ID), big: true }, '',
  '하룻밤만 봐 주면 된다고 했다.', '할아버지는 우비를 걸어 두고 나갔고,', '현하는 그림엽서를 주머니에 넣었다.', '', '',
  '태풍이 왔다.', '무서워서, 등불을 들고 달아났다.', '',
  { t: '그래서 불이 꺼졌다.', red: true }, '', '',
  '달아날 때마다 다시 저녁이 왔다.', '벽의 낙서도, 일지의 글씨도,', '계단을 따라오던 젖은 발소리도', '전부 지난밤의 나였다.', '', '',
  '끝내는 방법은 하나뿐이었다.', '나가지 않는 것.', '', '',
  '그날 밤 먼바다에서', '작은 배 한 척이', '불빛을 보았다.', '', '',
  '짧게, 길게.', { t: '여기 있어.', red: true }, '', '',
  '케이크는 조금 젖었지만', '초는 잘 켜졌다.', '', '',
  `${owner}네 햄찌가 눈을 떴을 때,`, '베개에서 바다 냄새가 났다.', '', '',
  { t: '…이것도 꿈이었나?', big: true },
];

// 그림 여러 곳이 같이 쓰는 작은 계산: 전시품 그림 id · 못판 못 자리 · 전시품이 지금 놓인 순서
export const RELIC_ART = { lamp: 'oldlamp', flag: 'flag', lead: 'lead', card: 'card', thread: 'thread', glass: 'glass' };
export const pegAt = (w, h, c, r) => [w * (0.14 + c * 0.18), h * (0.12 + r * 0.19)];
export const relicsAt = (run) => (run.flags['b6.at'] ? String(run.flags['b6.at']).split(',') : RELIC0);
