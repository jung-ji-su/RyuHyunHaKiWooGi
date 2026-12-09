// 마을 오브젝트를 탭하면 가장 가까운 햄찌 한 마리가 그 앞까지 걸어가 동작을 한다 — 그 "계획"을 세우는 순수 함수들.
// 규칙(2026-12-03): 화면 좌표 측정(getBoundingClientRect·DOMMatrix 등) 금지 — 입력은 전부 논리 좌표(마을 W×H, 레이아웃 L, 물건 칸 좌표)뿐.
// 모든 목표 좌표는 땅 영역으로 clamp, NaN/undefined가 섞이면 그 축은 직전 위치를 유지한다. DOM·시계·랜덤 없음. 테스트: village-actions-test.mjs
//
// 좌표 약속: 햄찌의 x는 스프라이트 "왼쪽", y는 "발 선"(그리기는 y - 크기). 물건은 cx(가운데 x)·base(바닥 y)·hw(반쪽 폭).

// 물건 → 동작. kind: use(가구 위에서 쉬기·운동 — 가구 그림이 바뀜) · enter(들어가 쉬기) · wheel(올라타 돌리기) · tunnel(한쪽으로 들어가 반대쪽으로 나오기) · act(앞에 서서 동작)
// hold: 동작을 하는 시간(초) [최소, 최대]. emoji: 동작 중 머리 위에 뜨는 표시. anim(act만): 몸짓 — nibble(오물오물) · hop(통통) · jab(빠르게 흔들기) · sway(살랑) · dance(춤) · rest(가만히)
// act는 물건 "옆"에 서서 물건 쪽을 본다(앞에 서면 작은 물건이 햄찌에 가려진다).
import { POT_ITEM_IDS } from './potIds.js';

export const OBJ_ACTIONS = {
  // 정원 화분(2026-12-09): 꽃 향기 킁킁(식인괴물꽃·바나몬 화분은 깜짝)
  ...Object.fromEntries(POT_ITEM_IDS.map((id) => [id, id === 'pot_monster' || id === 'pot_bananamon' ? { kind: 'act', emoji: '😱', label: '깜짝!', hold: [2.5, 3.5], anim: 'hop' } : { kind: 'act', emoji: '🌸', label: '꽃 향기 킁킁', hold: [2.5, 4], anim: 'sway' }])),
  // 집·쳇바퀴도 use(2026-12-07): 집 = 문간에서 얼굴 내밀고 쿨쿨(Zzz), 쳇바퀴 = 바퀴 안에서 달리고 바퀴살이 돈다
  house: { kind: 'use', emoji: '', label: '집에서 쿨쿨', hold: [5, 8] },
  wheel: { kind: 'use', emoji: '', label: '쳇바퀴 달리기', hold: [5, 7.5] },
  bowl: { kind: 'act', emoji: '🍚', label: '먹이 먹기', hold: [3, 4.5], anim: 'nibble' },
  bottle: { kind: 'act', emoji: '💧', label: '물 마시기', hold: [3, 4.5], anim: 'nibble' },
  plant: { kind: 'act', emoji: '🌱', label: '화분 킁킁', hold: [2.5, 4], anim: 'nibble' },
  ball: { kind: 'act', emoji: '⚽', label: '공 가지고 놀기', hold: [3.5, 5], anim: 'hop' },
  tunnel: { kind: 'tunnel', emoji: '', label: '터널 통과', hold: [0.9, 0.9] },
  seesaw: { kind: 'use', emoji: '', label: '시소 타기', hold: [4, 6] },
  lamp: { kind: 'act', emoji: '💤', label: '가로등 아래 쉬기', hold: [4, 6], anim: 'rest' },
  // 가구(2026-12-07) — use: 햄찌가 가구 위로 올라가 가구 그림이 '쓰는 중'으로 바뀐다(소파·침대에서 자기, 벤치프레스 들기). 햄찌 자신은 그동안 숨는다.
  sofa: { kind: 'use', emoji: '', label: '소파에서 쿨쿨', hold: [5, 7] },
  bed: { kind: 'use', emoji: '', label: '침대에서 쿨쿨', hold: [5, 7] },
  bench: { kind: 'use', emoji: '', label: '벤치프레스', hold: [4.5, 6.5] },
  tent: { kind: 'use', emoji: '', label: '텐트에서 쿨쿨', hold: [4.5, 7] },
  cushion: { kind: 'act', emoji: '💗', label: '쿠션에서 뒹굴', hold: [3, 4.5], anim: 'hop' },
  campfire: { kind: 'act', emoji: '🔥', label: '불 쬐기', hold: [3.5, 5], anim: 'sway' },
  bookshelf: { kind: 'act', emoji: '📖', label: '책 읽기', hold: [3.5, 5], anim: 'rest' },
  dumbbell: { kind: 'act', emoji: '💪', label: '덤벨 들기', hold: [3, 4.5], anim: 'hop' },
  punch: { kind: 'act', emoji: '🥊', label: '샌드백 치기', hold: [3, 4.5], anim: 'jab' },
  vanity: { kind: 'act', emoji: '💄', label: '거울 보기', hold: [3, 4.5], anim: 'sway' },
  arcade: { kind: 'act', emoji: '🎮', label: '오락하기', hold: [4, 6], anim: 'jab' },
  // 2026-12-08
  table: { kind: 'act', emoji: '🍚', label: '밥상에서 냠냠', hold: [3, 4.5], anim: 'nibble' },
  turntable: { kind: 'act', emoji: '🎵', label: '음악에 맞춰 춤', hold: [5, 8], anim: 'dance' },
  bath: { kind: 'use', emoji: '', label: '거품 목욕', hold: [5, 7.5] },
  xmas_tree: { kind: 'act', emoji: '🎄', label: '트리 구경', hold: [3, 4.5], anim: 'sway' },
  // 아기 용품(2026-12-08)
  cradle: { kind: 'use', emoji: '', label: '요람에서 새근새근', hold: [5, 8] },
  stroller: { kind: 'use', emoji: '', label: '유모차 타기', hold: [4.5, 7] },
  playmat: { kind: 'act', emoji: '🧸', label: '매트에서 데굴데굴', hold: [3, 4.5], anim: 'hop' },
  changer: { kind: 'act', emoji: '👶', label: '기저귀 갈기', hold: [3, 4.5], anim: 'rest' },
  // 조명(2026-12-08)
  lamp_stand: { kind: 'act', emoji: '📖', label: '불빛 아래서 책 읽기', hold: [3.5, 5], anim: 'rest' },
  moodlight: { kind: 'act', emoji: '💜', label: '무드등 앞에서 멍', hold: [3, 4.5], anim: 'sway' },
  candles: { kind: 'act', emoji: '🕯️', label: '촛불 구경', hold: [3, 4.5], anim: 'sway' },
  // 움직이는 놀이 아이템(2026-12-08, 1.0.231)
  family_frame: { kind: 'act', emoji: '🖼️', label: '가족사진 보기', hold: [3, 4.5], anim: 'peek' },
  fishbowl: { kind: 'act', emoji: '🐟', label: '금붕어 구경', hold: [3.5, 5], anim: 'peek' },
  bubbles: { kind: 'act', emoji: '🫧', label: '비눗방울 잡기', hold: [3.5, 5], anim: 'leap' },
  trampoline: { kind: 'use', emoji: '', label: '트램펄린 통통', hold: [4.5, 6.5] },
  discoball: { kind: 'act', emoji: '🪩', label: '미러볼 아래서 춤', hold: [5, 7], anim: 'dance' },
  // 계절 한정(2026-12-09)
  snowman: { kind: 'act', emoji: '⛄', label: '눈사람이랑 놀기', hold: [3, 4.5], anim: 'hop' },
  yut: { kind: 'act', emoji: '🎲', label: '윷 던지기', hold: [3.5, 5], anim: 'leap' },
  choco_box: { kind: 'act', emoji: '🍫', label: '초콜릿 냠냠', hold: [3, 4.5], anim: 'nibble' },
  candy_jar: { kind: 'act', emoji: '🍬', label: '사탕 꺼내 먹기', hold: [3, 4.5], anim: 'nibble' },
  sakura_pot: { kind: 'act', emoji: '🌸', label: '꽃잎 구경', hold: [3.5, 5], anim: 'sway' },
  jack_lantern: { kind: 'act', emoji: '🎃', label: '호박등 구경', hold: [3, 4.5], anim: 'peek' },
  dex_trophy: { kind: 'act', emoji: '🏆', label: '트로피 자랑', hold: [3, 4.5], anim: 'hop' },
  songpyeon: { kind: 'act', emoji: '🌕', label: '송편 냠냠', hold: [3, 4.5], anim: 'nibble' },
};
export const TAPPABLE = Object.keys(OBJ_ACTIONS);

export const isNum = (n) => typeof n === 'number' && Number.isFinite(n);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// 햄찌가 설 수 있는 땅 범위(스프라이트 왼쪽 x, 발 선 y)
export function groundBounds(W, L) {
  const sz = isNum(L?.sz) ? L.sz : 0;
  const yMin = isNum(L?.yMin) ? L.yMin : 0;
  const yMax = isNum(L?.yMax) ? Math.max(yMin, L.yMax) : yMin;
  return { minX: 0, maxX: Math.max(0, (isNum(W) ? W : 0) - sz), minY: yMin, maxY: yMax };
}

// 점을 땅 안으로. 한 축이라도 숫자가 아니면 그 축은 prev(직전 위치)를 쓰고, prev도 없으면 땅 가운데.
export function clampSpot(pt, b, prev) {
  const pick = (v, pv, lo, hi) => clamp(isNum(v) ? v : isNum(pv) ? pv : (lo + hi) / 2, lo, hi);
  return { x: pick(pt?.x, prev?.x, b.minX, b.maxX), y: pick(pt?.y, prev?.y, b.minY, b.maxY) };
}

// 집 문 앞(사진 집의 아치 입구 = 가운데)·쳇바퀴 안(사진: 바퀴 안쪽 바닥 ≈ 위에서 72%, 가로 가운데). useWander와 같은 식을 쓴다.
// 쳇바퀴 위 햄찌는 translateY(-0.25×크기)·scale(0.62)로 그려지므로, 보이는 발끝이 바퀴 안 바닥에 오도록 y를 맞춘다.
export const houseDoorOf = (L) => ({ x: L.house.left + L.house.w / 2 - L.sz / 2, y: L.house.base + L.house.h * 0.1 });
export const wheelSpotOf = (W, L) => ({ x: W - L.wheel.right - L.wheel.w * 0.5 - L.sz / 2, y: L.wheel.base - L.wheel.h * 0.28 + L.sz * 0.25 });

// 오브젝트 앞에 서는 자리. g = { W, L, objs: { id: {cx, base, hw} }, hasHouse, hasWheel, wheelBy }
// act 물건은 옆자리: fromX(햄찌 지금 x)에 가까운 쪽. 그쪽이 땅 밖이라 많이 밀리면 반대쪽. → 결과에 face(물건 쪽: 1 오른쪽, -1 왼쪽)
export function spotFor(objId, g, prev, fromX) {
  const L = g?.L; if (!L || !OBJ_ACTIONS[objId]) return null;
  const b = groundBounds(g.W, L);
  let raw;
  const o0 = g.objs?.[objId];
  if ((objId === 'house' || objId === 'wheel') && o0) {   // 미니룸: 집·쳇바퀴도 칸에 놓인다 → 다른 물건처럼 바로 앞
    if (!isNum(o0.cx) || !isNum(o0.base)) return null;
    raw = { x: o0.cx - L.sz / 2, y: o0.base + 8 };
  } else if (objId === 'house') {
    if (!g.hasHouse || !L.house) return null;
    raw = houseDoorOf(L);
  } else if (objId === 'wheel') {
    if (!g.hasWheel || !L.wheel) return null;
    raw = wheelSpotOf(g.W, L);
  } else {
    const o = g.objs?.[objId];
    if (!o || !isNum(o.cx) || !isNum(o.base)) return null;
    if (OBJ_ACTIONS[objId].kind === 'act' && isNum(o.hw)) {
      const left = { x: o.cx - o.hw - L.sz * 0.62, y: o.base + 3 }, right = { x: o.cx + o.hw - L.sz * 0.38, y: o.base + 3 };
      const prefer = isNum(fromX) && fromX + L.sz / 2 > o.cx ? [right, left] : [left, right];
      const fits = (p) => { const c = clampSpot(p, b, prev); return Math.abs(c.x - p.x) < L.sz * 0.25 ? c : null; };
      const a = fits(prefer[0]) ?? fits(prefer[1]) ?? clampSpot(prefer[0], b, prev);
      return { ...a, face: a.x + L.sz / 2 < o.cx ? 1 : -1 };
    }
    raw = { x: o.cx - L.sz / 2, y: o.base + 8 };
  }
  return clampSpot(raw, b, prev);
}

// 터널: 가까운 쪽 입구로 들어가 반대쪽 출구로 나온다. fromX = 햄찌의 지금(목적지) x
export function tunnelPath(g, fromX, prev) {
  const o = g?.objs?.tunnel, L = g?.L; if (!o || !L || !isNum(o.cx) || !isNum(o.base) || !isNum(o.hw)) return null;
  const b = groundBounds(g.W, L), y = o.base + 4;
  const a = clampSpot({ x: o.cx - o.hw * 0.6 - L.sz / 2, y }, b, prev), z = clampSpot({ x: o.cx + o.hw * 0.6 - L.sz / 2, y }, b, prev);
  const nearA = !isNum(fromX) || Math.abs(fromX - a.x) <= Math.abs(fromX - z.x);
  const enter = nearA ? a : z, exit = nearA ? z : a;
  return { enter, exit, flip: exit.x >= enter.x ? 1 : -1 };
}

// 가장 가까운 햄찌 하나(세로 거리는 1.6배로 — 마을은 가로로 넓다). 같으면 앞에 있는 햄찌. cands: [{id, x, y}]
export function nearestHamster(cands, spot) {
  let best = null, bestD = Infinity;
  for (const c of cands ?? []) {
    if (!c || !isNum(c.x) || !isNum(c.y)) continue;
    const d = Math.hypot(c.x - spot.x, (c.y - spot.y) * 1.6);
    if (d < bestD) { best = c.id; bestD = d; }
  }
  return best;
}

// 탭 한 번의 계획. cands: [{id, x, y, at}] (at = 지금 그 햄찌가 맡은 오브젝트 id, 없으면 null)
// 성공: { ok:true, id, objId, kind, spot, hold, emoji, path? }  실패: { ok:false, reason, by? }
//   unknown(없는 물건) · nospot(안 샀거나 좌표 불량) · nohamster · already(이미 누가 하는 중/가는 중) · busy(쳇바퀴가 쓰이는 중)
export function planCommand(objId, g, cands) {
  const a = OBJ_ACTIONS[objId]; if (!a) return { ok: false, reason: 'unknown' };
  const spot = spotFor(objId, g); if (!spot) return { ok: false, reason: 'nospot' };
  const list = (cands ?? []).filter((c) => c && isNum(c.x) && isNum(c.y));
  if (!list.length) return { ok: false, reason: 'nohamster' };
  const mine = list.find((c) => c.at === objId);
  if (mine) return { ok: false, reason: 'already', by: mine.id };            // 한 오브젝트에는 한 마리만 — 몰려가지 않게
  if (objId === 'wheel' && g.wheelBy) return { ok: false, reason: 'busy', by: g.wheelBy };
  const id = nearestHamster(list, spot); if (id == null) return { ok: false, reason: 'nohamster' };
  const me = list.find((c) => c.id === id);
  const fin = a.kind === 'act' ? (spotFor(objId, g, undefined, me.x) ?? spot) : spot;   // act: 그 햄찌에게 가까운 쪽 옆자리
  const out = { ok: true, id, objId, kind: a.kind, spot: { x: fin.x, y: fin.y }, hold: a.hold, emoji: a.emoji, anim: a.anim ?? null, face: fin.face ?? null };
  if (a.kind === 'tunnel') {
    const p = tunnelPath(g, list.find((c) => c.id === id).x); if (!p) return { ok: false, reason: 'nospot' };
    out.path = p; out.spot = p.enter;
  }
  return out;
}
