// 공포 테마(2026-12-15, 이름은 ../themes.js) — 방·물건·단서 글·정답(해시)·시간·보상. 그림과 물건별 동작은 art.jsx / zooms.jsx.
// 이야기: 현하네 집. "엄마 얼굴을 한 그것"이 햄찌들을 하나씩 '병원'으로 데려갔다(솜이 → 밤이 → 콩이 → 현하).
// 1방 현하의 방(8분) → 바닥 문 → 2방 지하 병실(14분) → 3방 의식의 방(20분) → 444번째 문.
// 2026-12-19 난이도 낮춤("설명이 없어 헤맨다"): 방마다 꼭 거쳐야 하는 단계를 6개로 줄이고 시간·힌트를 늘림.
//   1방 블록 셋 = 장난감 상자 한 곳, 2방 손잡이 = 약장(필름과 같이), 3방 시계 분침 = 피 웅덩이(제단 퍼즐 삭제).
// 정답은 해시로만(engine.hashAnswer). 방 좌표는 장면 viewBox 360×480 기준.

import { themeName } from '../themes.js';

export const THEME_ID = 'horror';

// 쪽지(doc)는 방을 넘어가도 남는다. pages는 문자열 또는 (ctx) => 문자열. {{ }} = 핏빛 글씨, [[ ]] = 그어 버린 글씨
export const ITEMS = {
  // ── 1방 ──
  r1_diary: { doc: true, room: 'r1', name: '현하의 그림일기', paper: 'diary', pages: [
    '3월 2일 맑음\n엄마가 햄찌 세 마리를 데려왔다!\n콩이, 밤이, 솜이.\n\n엄마는 이 아이들이 "마지막 손님"이래.\n무슨 뜻이냐고 물었더니 엄마가 웃기만 했다.\n엄마 입이 귀까지 찢어지는 것 같았다.',
    '3월 9일 흐림\n밤마다 벽 속에서 사각사각 긁는 소리가 난다.\n엄마는 쥐라고 했다.\n\n근데 쥐가 내 이름을 부를 수 있어?\n{{"현하야… 문 열어 줘…"}}',
    '3월 14일\n무서워서 새벽에 깼는데\n내 방 시계가 2시 50분에 멈춰 있었다.\n\n솜이가 없었다.\n케이지 문은 잠겨 있었는데.\n바닥에 작은 발자국이 {{빨갛게}} 찍혀 있었다.\n\n엄마는 솜이가 "병원"에 갔대.',
  ] },
  r1_torn: { doc: true, room: 'r1', name: '찢어진 일기장', paper: 'note', pages: [
    '3월 21일\n밤이도 병원에 갔다.\n\n3월 28일\n콩이도.\n\n이제 케이지가 다 비었다.\n벽 속에서 세 마리가 같이 운다.',
    '아이들이 병원에 가기 전날 밤,\n각자 몇 번이나 울었는지\n사진 뒤에 줄을 그어 뒀다.\n\n서랍 자물쇠 번호도 그걸로 바꿨다.\n케이지에 있던 순서대로.\n\n엄마는 몰라.\n엄마는… [[엄마가]] {{엄마가 아니니까.}}',
  ] },
  r1_photo: { doc: true, room: 'r1', name: '폴라로이드 사진', view: 'photo' },
  r1_last: { doc: true, room: 'r1', name: '피 묻은 마지막 장', paper: 'blood', pages: [
    '4월 4일 새벽 4시 44분\n\n그게 내 방 문을 긁고 있어.\n엄마 목소리로 웃으면서\n{{"현하야, 너도 병원 가야지"}}\n\n아래층엔 병원이 없는데.\n우리 집엔 지하가 없는데.',
    '이건 바닥 문 열쇠야.\n그게 떨어뜨리고 갔어.\n\n누구든 이걸 읽으면 내려가지 마.\n\n…아니, 내려가야만 나갈 수 있어.\n그게 그랬어.\n{{444번째가 오면 문이 열린다고.}}',
  ] },
  // 이야기 조각(퍼즐과 무관, 2026-12-16): 깔개 밑·휠체어·거미줄 고치에서 — "현하에게 무슨 일이 있었나"
  r1_mom: { doc: true, room: 'r1', name: '부치지 못한 편지', paper: 'note', pages: [
    '엄마, 출장은 언제 끝나?\n\n엄마가 떠난 다음 날\n"엄마"가 돌아왔어.\n\n근데 그 엄마는\n밥을 한 숟갈도 안 먹어.\n집 안 거울을 다 천으로 덮었어.\n내 생일을 몰라.',
    '진짜 엄마는\n내 이름을 그렇게 길게 안 불러.\n\n{{"혀어어언하아아…"}}\n\n이 편지는 깔개 밑에 숨겨 둘게.\n엄마가 돌아오면 꼭 읽어 줘.',
  ] },
  r1_block_circle: { room: 'r1', name: '동그라미 블록' },
  r1_block_tri: { room: 'r1', name: '세모 블록' },
  r1_block_sq: { room: 'r1', name: '네모 블록' },
  r1_key: { room: 'r1', name: '녹슨 열쇠' },
  // ── 2방 ──
  r2_chart: { doc: true, room: 'r2', name: '병상 기록지', paper: 'chart', title: '병상 기록지', pages: [
    (c) => `환자번호  444\n이름  ${c.owner}네 햄찌\n상태  입원 대기\n처치  목소리 제거 · 눈 꿰매기\n\n투약 순서\n  🔴 → 🟢 → 🔵 → 🟡\n\n담당  원장`,
    '(뒷면, 연필로 꾹꾹 눌러 쓴 글씨)\n\n원장님은 약을 꼭 이 순서로 먹여야 한대.\n순서가 틀리면 아이들이 다시 "깨어난다"고.\n\n깨어나면 안 돼?\n\n— 간호 보조 Y',
  ] },
  r2_nurse: { doc: true, room: 'r2', name: '구겨진 쪽지', paper: 'note', pages: [
    '나는 이제 간호 보조다.\n원장님이 내 이름을 가져가고\n대신 이 하얀 옷을 줬다.\n\n밤마다 수술실에서\n작고 가는 비명이 들린다.\n원장님은 그게 "치료"래.',
    '출구 번호는\n마지막 환자의 몸속에 넣어 뒀대.\n사진도 찍어 뒀대.\n하얀 빛에 비추면 보인다고.\n\n근데 그 사진은 원장님처럼\n{{늘 거꾸로 웃고 있어.}}',
  ] },
  r2_ledger: { doc: true, room: 'r2', name: '환자 명부', paper: 'chart', title: '환자 명부', pages: [
    '001  단추 ······ 완치\n002  호두 ······ 완치\n003  깨비 ······ 완치\n004  모찌 ······ 완치\n  ⋮\n(이름이 끝없이 이어진다)\n\n모든 줄 끝에 "완치".\n"퇴원"은 한 줄도 없다.',
    (c) => `441  솜이 ······ 완치\n442  밤이 ······ 완치\n443  콩이 ······ 완치\n444  ${c.owner}네 햄찌 ······ {{입원 예정}}\n\n\n{{444번째가 차면 문이 열린다}}`,
  ] },
  r2_memo: { doc: true, room: 'r2', name: '원장의 메모', paper: 'note', pages: [
    '지하의 "방"은 준비됐다.\n\n다섯 개의 촛불.\n멈춘 시계.\n그리고 문.\n\n444번째 손님만 오면 된다.\n\n— 원장',
  ] },
  r2_band: { doc: true, room: 'r2', name: '작은 환자 팔찌', paper: 'chart', title: '환자 팔찌', pages: [
    '이름  현하\n나이  9\n보호자  엄마\n\n입원 사유  {{말을 너무 많이 함}}\n처치  목소리 제거 예정',
    '(팔찌 안쪽, 손톱으로 긁은 글씨)\n\n엄마 아니야\n엄마 아니야\n엄마 아니야\n\n{{나 아직 여기 있어}}',
  ] },
  r2_film: { room: 'r2', name: '엑스레이 필름' },
  r2_handle: { room: 'r2', name: '문 손잡이' },
  // ── 3방 ──
  r3_book: { doc: true, room: 'r3', name: '의식서', paper: 'book', title: '문을 여는 의식', pages: [
    '하나.\n다섯 촛불은 약을 먹인 순서대로 밝히고,\n마지막은 하얀 촛불로 닫는다.',
    '둘.\n시곗바늘은 피 웅덩이 바닥에\n가라앉아 있다.',
    '셋.\n시계는 첫 아이가 사라진 시각에\n멈춰야 한다.',
    '넷.\n돌아오지 못한 넷의 표식을\n사라진 순서대로 문에 새겨라.\n\n그러면 444번째는\n영원히 이 집의 것이 된다.',
    '(마지막 장 귀퉁이, 삐뚤빼뚤한 글씨)\n\n{{거꾸로야.}}\n이건 들어오는 문이 아니라 나가는 문이야.\n내가 끝내 못 한 걸, 너는 해 줘.\n\n— 현하',
  ] },
  r3_dollnote: { doc: true, room: 'r3', name: '인형 손의 쪽지', paper: 'blood', pages: [
    '콩이, 밤이, 솜이를 찾아 줘.\n걔들 케이지는 저 벽에 있어.\n\n내 건 너무 커서 거기 없어.\n\n{{나는 시계 안에 있어.}}',
  ] },
  r3_letter: { doc: true, room: 'r3', name: '고치 속 쪽지', paper: 'diary', pages: [
    '진짜 엄마한테.\n\n지하 맨 끝 방에서\n엄마 목소리가 들려.\n근데 거기 가면 안 된대.\n\n솜이랑 밤이랑 콩이가 먼저 갔어.\n나도 곧 갈 거야.',
    '그래도 이제 안 무서워.\n\n언젠가 작은 손님이 와서\n내 글씨를 따라 문을 열어 줄 거야.\n\n그때 우리 다 같이\n집에 가자.\n\n— 현하',
  ] },
  r3_hand: { room: 'r3', name: '시계 분침' },
  r3_ribbon: { room: 'r3', name: '현하의 리본' },
};

// 정답(해시) — 키: 방.장치
export const ANSWERS = {
  'r1.drawer': '107662dc',
  'r2.cabinet': 'cd3f185c',
  'r2.locker': '0c2e3810',
  'r2.door': '3e9a182d',
  'r3.candles': '48b760a5',
  'r3.clock': '44f7c3ad',
  'r3.door': '5e841d4a',
};

// 물건: rect = 누르는 영역(장면 좌표), at = 햄찌가 가서 설 자리(발밑)
const f = (k) => (run) => !!run.flags[k];
const got = (id) => (run) => run.inv.includes(id) || run.docs.includes(id);
export const ROOMS = [
  {
    id: 'r1', no: 1, name: '현하의 방', time: 8 * 60, hints: 3, home: { x: 206, y: 458 },
    goal: '바닥 문이 잠겨 있다. 열쇠는 이 방 어딘가에…',
    objects: {
      drawing: { rect: [98, 28, 66, 94], at: { x: 150, y: 272 } },
      window: { rect: [16, 53, 62, 127], at: { x: 120, y: 300 } },
      cages: { rect: [196, 62, 104, 99], at: { x: 240, y: 272 } },
      cabinet: { rect: [250, 97, 108, 218], at: { x: 262, y: 326 } },
      dresser: { rect: [84, 176, 100, 100], at: { x: 176, y: 292 } },
      diary: { rect: [108, 146, 58, 32], at: { x: 170, y: 290 } },
      rug: { rect: [200, 318, 62, 52], at: { x: 214, y: 352 } },
      bed: { rect: [0, 226, 96, 110], at: { x: 120, y: 340 } },
      doll: { rect: [138, 250, 58, 92], at: { x: 196, y: 360 } },
      musicbox: { rect: [72, 310, 44, 40], at: { x: 120, y: 362 } },
      toybox: { rect: [260, 304, 94, 84], at: { x: 278, y: 404 } },
      hatch: { rect: [122, 384, 122, 60], at: { x: 183, y: 432 } },
    },
    steps: [
      { target: 'diary', done: got('r1_diary') },
      { target: 'bed', done: got('r1_torn') },
      { target: 'toybox', done: (r) => f('r1.cabinet')(r) || ['sq', 'circle', 'tri'].every((k) => got(`r1_block_${k}`)(r) || f(`r1.slot.${k}`)(r)) },
      { target: 'cabinet', done: f('r1.cabinet'), show: 'r1_block_tri' },
      { target: 'dresser', done: f('r1.drawer'), show: 'r1_photo' },
      { target: 'hatch', done: f('r1.exit'), show: 'r1_key' },
    ],
  },
  {
    id: 'r2', no: 2, name: '지하 병실', time: 14 * 60, hints: 4, home: { x: 196, y: 452 },
    goal: '나가는 길은 저 철문 하나. 손잡이도, 번호도 없다.',
    objects: {
      lightbox: { rect: [75, 31, 50, 79], at: { x: 112, y: 300 } },
      shelf: { rect: [194, 33, 62, 62], at: { x: 228, y: 302 } },
      mirror: { rect: [11, 46, 64, 112], at: { x: 92, y: 334 } },
      locker: { rect: [118, 66, 66, 190], at: { x: 150, y: 302 } },
      cabinet: { rect: [186, 100, 72, 160], at: { x: 214, y: 304 } },
      door: { rect: [278, 101, 66, 187], at: { x: 296, y: 322 } },
      curtain: { rect: [4, 168, 62, 152], at: { x: 84, y: 362 } },
      bed: { rect: [150, 240, 112, 110], at: { x: 236, y: 376 } },
      chart: { rect: [262, 278, 32, 44], at: { x: 272, y: 362 } },
      ledger: { rect: [234, 324, 78, 80], at: { x: 252, y: 422 } },
      wheelchair: { rect: [119, 337, 68, 78], at: { x: 150, y: 432 } },
      light: { rect: [254, 138, 28, 44], at: { x: 270, y: 302 } },
    },
    steps: [
      { target: 'chart', done: got('r2_chart') },
      { target: 'shelf', done: (r) => f('r2.seenBottles')(r) || f('r2.cabinet')(r), show: 'r2_chart' },
      { target: 'cabinet', done: f('r2.cabinet'), show: 'r2_chart' },
      { target: 'bed', done: got('r2_nurse') },
      { target: 'lightbox', done: f('r2.flip'), show: 'r2_film' },
      { target: 'door', done: f('r2.exit'), show: 'r2_handle' },
    ],
  },
  {
    id: 'r3', no: 3, name: '의식의 방', time: 20 * 60, hints: 5, home: { x: 186, y: 452 },
    goal: '다섯 촛불, 멈춘 시계, 그리고 기호가 새겨진 문.',
    objects: {
      cages: { rect: [8, 40, 138, 200], at: { x: 112, y: 302 } },
      door: { rect: [196, 40, 70, 200], at: { x: 222, y: 292 } },
      writing: { rect: [270, 54, 40, 118], at: { x: 270, y: 312 } },
      clock: { rect: [288, 127, 62, 176], at: { x: 300, y: 334 } },
      web: { rect: [306, 30, 54, 76], at: { x: 300, y: 334 } },
      candles: { rect: [89, 268, 130, 70], at: { x: 160, y: 372 } },
      book: { rect: [240, 307, 48, 66], at: { x: 252, y: 392 } },
      doll: { rect: [28, 226, 56, 80], at: { x: 92, y: 332 } },
      pool: { rect: [0, 320, 112, 58], at: { x: 122, y: 384 } },
      collars: { rect: [176, 372, 104, 52], at: { x: 230, y: 432 } },
    },
    steps: [
      { target: 'book', done: got('r3_book') },
      { target: 'candles', done: f('r3.candles'), show: 'r2_chart' },
      { target: 'pool', done: (r) => got('r3_hand')(r) || f('r3.hand')(r) },
      { target: 'clock', done: f('r3.clock'), show: 'r1_diary' },
      { target: 'cages', done: f('r3.seenCages') },
      { target: 'door', done: f('r3.exit'), show: 'r3_ribbon' },
    ],
  },
];

export const REWARD = { coin: 444, item: 'badge_horror' };

// 3방: 문 다이얼 기호, 촛불 색·놓인 자리(왼→오)
export const SYMBOLS = ['moon', 'hand', 'eye', 'spider', 'skull', 'key'];
export const CANDLE_COLORS = { red: '#b31b1b', green: '#2c8a3c', blue: '#2a4fb0', yellow: '#d0a51a', white: '#e8e4d8' };
export const CANDLE_ORDER = ['yellow', 'red', 'white', 'green', 'blue'];
// 쪽지 장(이름이 들어가는 장은 함수)
export const pagesOf = (owner, id) => (ITEMS[id]?.pages ?? []).map((p) => (typeof p === 'function' ? p({ owner }) : p));

// 탈출 엔딩 크레딧(검은 화면에 위로 흐르는 줄). '' = 빈 줄, { t, red } = 핏빛, { t, big } = 크게
export const CREDITS = (owner) => [
  { t: themeName(THEME_ID), big: true }, '',
  '현하네 집에는 원래 지하가 없었다.', '',
  '엄마 얼굴을 한 그것은', '이 집에 손님을 모았다.', '한 마리씩, 444번째가 찰 때까지.', '',
  '솜이가 먼저,', '그다음 주엔 밤이가,', '그다음 주엔 콩이가', '"병원"에 갔다.', '',
  '명부의 줄 끝은 모두 "완치".', '"퇴원"은 한 줄도 없었다.', '',
  '현하는 마지막까지 일기를 썼다.', '바닥 문 열쇠를 남기고,', '인형 손에 쪽지를 쥐여 주고,', '자기 리본을 시계 속에 숨겼다.', '',
  '그리고 어느 밤,', `${owner}네 햄찌가 떨어졌다.`, { t: '444번째 손님으로.', red: true }, '',
  '햄찌는 현하가 남긴 글씨를 따라', '약을 먹인 순서를 되짚고,', '다섯 촛불을 밝히고,', '멈춘 시계를 그 시각에 돌려 놓았다.', '',
  '그 문은 들어오는 문이 아니라', '나가는 문이었다.', '',
  '현하가 끝내 못 한 일을', '작은 햄찌가 끝냈다.', '',
  '벽 속의 세 마리가', '처음으로 조용해졌다.', '',
  { t: '고마워.', red: true }, '— 현하', '', '', '',
  '…', '', '',
  '명부 맨 끝에', '새 줄이 하나 생겼다.', '',
  { t: `444  ${owner}네 햄찌 ······ 퇴원`, mono: true },
  { t: '445  ··········· 입원 예정', mono: true, red: true }, '', '',
  { t: '444번째 침대는 아직 따뜻하다.', red: true, big: true },
];
