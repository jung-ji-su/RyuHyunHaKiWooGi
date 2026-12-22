// 미니룸 배치 칸(2026-12-07) — 물건·가구를 "원하는 칸"에 놓는 격자. 순수 함수(화면 측정 없음).
// 바닥을 7열 × 9줄 = 63칸으로 나눈다(2026-12-22 — 그 전엔 4열 × 6줄). 가로·세로 모두 홀수라 정가운데 칸(31)이 있다. 한 칸에 물건 하나. 집·쳇바퀴도 칸에 놓인다(기본은 맨 윗줄 양끝).
// 울타리는 벽 밑선에 그려져서 격자 밖.
// 저장: <유저>.village.pos = { [물건 id]: { n: 칸 번호(7×9) | 없음, f: 0|1(좌우반전) } }. n이 없거나 못 쓰면 기본 칸 → 빈 칸 순서.
// 예전(4×6) 저장값은 c였다. 읽을 때 cleanPos가 방 안의 비슷한 자리로 바꿔 주고(fromOld), 저장된 c는 건드리지 않는다(옛 번들 기기에선 예전 배치 그대로 보인다).

import { POT_ITEM_IDS } from './potIds.js';
export const COLS = 7, ROWS = 9, CELLS = COLS * ROWS;
// 예전 4×6 칸(줄×4+열) → 7×9 칸. 양 끝은 양 끝으로, 순서 유지, 서로 겹치지 않는다
const OLD_COL = [0, 2, 4, 6], OLD_ROW = [0, 2, 3, 5, 6, 8], OLD_CELLS = 24;
export const fromOld = (c) => (Number.isInteger(c) && c >= 0 && c < OLD_CELLS ? OLD_ROW[Math.floor(c / 4)] * COLS + OLD_COL[c % 4] : null);
// 기본 칸 — 예전 4×6 번호로 적고 fromOld로 바꾼다(옮긴 적 없는 물건도 지금 보이던 자리 그대로)
const OLD_DEFAULT = {
  house: 0, wheel: 3, bowl: 1, bottle: 2, plant: 4, lamp: 7, ball: 8, seesaw: 11, tunnel: 17,
  sofa: 9, bench: 10, bed: 5, vanity: 6, cushion: 13, dumbbell: 14, punch: 15, tent: 12, campfire: 16, arcade: 19, bookshelf: 18,
  // 2026-12-08 새 가구 — 판매를 끝낸 물건(먹이통·물병·가로등·덤벨)의 기본 칸을 물려받는다(둘 다 있으면 빈 칸으로)
  table: 1, xmas_tree: 2, turntable: 7, bath: 14,
  // 2026-12-08 아기 용품 — 새로 생긴 맨 아래 줄(모빌은 칸 없이 요람 위에 달린다)
  cradle: 20, stroller: 21, playmat: 22, changer: 23,
  // 2026-12-08 조명(별 전구는 벽에 걸려서 칸 없음)
  lamp_stand: 4, moodlight: 13, candles: 16,
  // 2026-12-08 움직이는 놀이 아이템(칸이 차 있으면 빈 칸으로)
  fishbowl: 6, bubbles: 8, trampoline: 10, discoball: 19,
  family_frame: 17,
  // 2026-12-09 계절 한정(한 철에 하나씩이라 겹칠 일이 적다, 차 있으면 빈 칸)
  snowman: 15, yut: 9, choco_box: 13, candy_jar: 13, sakura_pot: 4, jack_lantern: 16, songpyeon: 1,
  ...Object.fromEntries(POT_ITEM_IDS.map((id) => [id, 12])),   // 2026-12-09 정원 화분(차 있으면 빈 칸)
  dex_trophy: 18,   // 도감 보상 트로피   // 2026-12-08 가족 액자
};
export const DEFAULT_CELL = Object.fromEntries(Object.entries(OLD_DEFAULT).map(([id, c]) => [id, fromOld(c)]));
// 빈 칸을 고르는 순서: 예전 24칸 자리(널찍하게 띄운 자리) 먼저 → 나머지 칸
const FILL = (() => { const a = Array.from({ length: OLD_CELLS }, (_, c) => fromOld(c)); return [...a, ...Array.from({ length: CELLS }, (_, c) => c).filter((c) => !a.includes(c))]; })();
export const isGridItem = (id) => id !== 'fence' && id in DEFAULT_CELL;
// 막힌 칸 — 집·쳇바퀴도 칸에 놓이게 되면서 지금은 없다(예전 저장값 호환용으로 함수만 남김)
export const blockedCells = () => [];
// 칸에 놓이는 것 전부: 집·쳇바퀴(산 경우) + 놓인 물건. 집·쳇바퀴가 먼저 와야 기본 칸(0·3)을 먼저 차지한다.
export const gridItemsOf = (owned, placed) => [...['house', 'wheel'].filter((id) => owned.includes(id)), ...placed.filter((id) => id !== 'house' && id !== 'wheel')];

const okCell = (c) => Number.isInteger(c) && c >= 0 && c < CELLS;
export const flipOf = (pos, id) => (pos?.[id]?.f === 1 ? 1 : 0);
// 4방향 회전(2026-12-09): pos[id].d = 0 정면 · 1 오른쪽 · 2 뒷면 · 3 왼쪽. 돌린 적 없으면 null(예전처럼 그림 + 좌우 뒤집기)
const okDir = (d) => Number.isInteger(d) && d >= 0 && d < 4;
export const dirOf = (pos, id) => (okDir(pos?.[id]?.d) ? pos[id].d : null);
const entry = (pos, k, id, flip, d) => { const dd = k === id && d !== undefined ? d : dirOf(pos, k); return { f: k === id ? flip : flipOf(pos, k), ...(okDir(dd) ? { d: dd } : {}) }; };

// 놓인 물건들 → 칸 배정 { id: 칸 }. 저장된 칸 → 기본 칸 → 빈 칸 순. 겹치지 않는다(먼저 온 것이 이긴다: 저장된 칸 먼저).
export function assignCells(placed, pos, blocked = []) {
  const used = new Set(blocked), out = {};
  const ids = placed.filter(isGridItem);
  for (const id of ids) { const c = pos?.[id]?.n; if (okCell(c) && !used.has(c)) { out[id] = c; used.add(c); } }
  for (const id of ids) { if (id in out) continue; const c = DEFAULT_CELL[id]; if (!used.has(c)) { out[id] = c; used.add(c); } }
  for (const id of ids) {
    if (id in out) continue;
    const c = FILL.find((k) => !used.has(k));
    if (c !== undefined) { out[id] = c; used.add(c); }
  }
  return out;
}

// 칸 → 화면 자리(px). L = makeLayout 결과(yMin·yMax), W = 장면 폭
export function cellXY(c, W, L) {
  const col = c % COLS, row = Math.floor(c / COLS);
  const top = L.yMin + 8 * (L.z ?? 1), step = Math.max(1, (L.yMax - top) / (ROWS - 1));
  return { cx: (W * (col + 0.5)) / COLS, base: top + row * step, w: (W * 0.95) / COLS, h: step };   // 가운데 열(3)은 정확히 방 한가운데(W/2)
}

// ── 두 번째 방(2026-12-08, ??? 황금열쇠로 연다) ── pos[id].r = 1이면 두 번째 방. 방마다 63칸.
// 첫 방에 다 안 들어가는 물건(63개 초과)은 두 번째 방이 열려 있으면 그쪽에 자동으로 보인다. 닫혀 있으면 r = 1도 첫 방으로 본다.
export const roomOfPos = (pos, id) => (pos?.[id]?.r === 1 ? 1 : 0);
export function splitRooms(items, pos, open) {
  const ids = items.filter(isGridItem);
  const first = ids.filter((id) => !open || roomOfPos(pos, id) === 0);
  const c0 = assignCells(first, pos);
  if (!open) return [c0, {}];
  const second = [...ids.filter((id) => roomOfPos(pos, id) === 1), ...first.filter((id) => !(id in c0))];
  return [c0, assignCells(second, pos)];
}
// 옮기기·뒤집기·방 바꾸기(순수). change = { c?, f?, r? } — r을 주면 그 방의 빈 칸(기본 칸이 비어 있으면 거기)으로 간다.
// 같은 방 안에서 물건이 있는 칸으로 옮기면 자리를 바꾼다. 결과 pos에는 두 방에 보이는 물건의 칸·방을 모두 고정해 저장한다.
export function planArrangeRooms(items, pos, open, id, { c, f, r, d } = {}) {
  if (d !== undefined && !okDir(d)) return { ok: false, error: 'dir' };
  if (!isGridItem(id) || !items.includes(id)) return { ok: false, error: 'item' };
  const sp = splitRooms(items, pos, open);
  const cur = id in sp[1] ? 1 : 0;
  const to = r === undefined ? cur : r ? 1 : 0;
  if (to === 1 && !open) return { ok: false, error: 'locked' };
  const rooms = [{ ...sp[0] }, { ...sp[1] }];
  const old = rooms[cur][id];
  delete rooms[cur][id];
  let target = c;
  if (target === undefined) {
    if (to === cur && old !== undefined) target = old;
    else {
      const used = new Set(Object.values(rooms[to]));
      const d = DEFAULT_CELL[id];
      target = !used.has(d) ? d : FILL.find((k) => !used.has(k));
      if (target === undefined) return { ok: false, error: 'full' };
    }
  }
  if (!okCell(target)) return { ok: false, error: 'cell' };
  const who = Object.keys(rooms[to]).find((k) => rooms[to][k] === target);
  if (who) {
    if (to !== cur || old === undefined) return { ok: false, error: 'taken' };
    rooms[to][who] = old;   // 같은 방: 자리 바꾸기
  }
  rooms[to][id] = target;
  const flip = f === undefined ? flipOf(pos, id) : f ? 1 : 0;
  const next = { ...(pos ?? {}) };
  rooms.forEach((cells, ri) => { for (const k of Object.keys(cells)) next[k] = { n: cells[k], ...entry(pos, k, id, flip, d), r: ri }; });   // r은 0도 꼭 적는다(merge 저장이라 안 적으면 예전 r: 1이 남는다)
  return { ok: true, pos: next };
}

// 저장된 pos 정리(모르는 id·잘못된 값 버림, 예전 4×6 칸 c → 7×9 칸 n)
export function cleanPos(pos) {
  const out = {};
  if (!pos || typeof pos !== 'object') return out;
  for (const [id, v] of Object.entries(pos)) {
    if (!isGridItem(id) || !v || typeof v !== 'object') continue;
    out[id] = { n: okCell(v.n) ? v.n : fromOld(v.c), f: v.f === 1 ? 1 : 0, ...(v.r === 1 ? { r: 1 } : {}), ...(okDir(v.d) ? { d: v.d } : {}) };
  }
  return out;
}
