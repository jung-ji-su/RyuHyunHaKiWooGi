// 미니룸 배치 칸(2026-12-07) — 물건·가구를 "원하는 칸"에 놓는 격자. 순수 함수(화면 측정 없음).
// 바닥을 4열 × 6줄 = 24칸으로 나눈다(2026-12-08 전엔 5줄). 한 칸에 물건 하나. 집·쳇바퀴도 칸에 놓인다(기본은 맨 윗줄 양끝 0·3, 2026-12-07부터 옮길 수 있음).
// 울타리는 벽 밑선에 그려져서 격자 밖.
// 저장: <유저>.village.pos = { [물건 id]: { c: 칸 번호 | 없음, f: 0|1(좌우반전) } }. c가 없거나 못 쓰면 기본 칸 → 빈 칸 순서.

// 2026-12-08: 아기 용품이 늘어 5줄 → 6줄(칸 번호 = 줄×4+열이라 예전 저장 칸은 그대로, 맨 아래 줄 20~23이 새로 생김)
import { POT_ITEM_IDS } from './potIds.js';
export const COLS = 4, ROWS = 6, CELLS = COLS * ROWS;
// 예전 자동 배치 자리와 비슷한 기본 칸(줄×4+열)
export const DEFAULT_CELL = {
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
  for (const id of ids) { const c = pos?.[id]?.c; if (okCell(c) && !used.has(c)) { out[id] = c; used.add(c); } }
  for (const id of ids) { if (id in out) continue; const c = DEFAULT_CELL[id]; if (!used.has(c)) { out[id] = c; used.add(c); } }
  for (const id of ids) {
    if (id in out) continue;
    for (let c = 0; c < CELLS; c++) if (!used.has(c)) { out[id] = c; used.add(c); break; }
  }
  return out;
}

// 칸 → 화면 자리(px). L = makeLayout 결과(yMin·yMax), W = 장면 폭
export function cellXY(c, W, L) {
  const col = c % COLS, row = Math.floor(c / COLS);
  const top = L.yMin + 8, step = Math.max(1, (L.yMax - top) / (ROWS - 1));
  return { cx: W * (0.13 + col * 0.247), base: top + row * step, w: W * 0.235, h: step };
}

// 옮기기·뒤집기 판정(순수). → { ok, error?, pos? }  error: 'item' | 'cell' | 'blocked'. 다른 물건이 있는 칸으로 옮기면 둘이 자리를 바꾼다.
export function planArrange(placed, pos, blocked, id, { c, f, d } = {}) {
  if (d !== undefined && !okDir(d)) return { ok: false, error: 'dir' };
  if (!isGridItem(id) || !placed.includes(id)) return { ok: false, error: 'item' };
  const cur = assignCells(placed, pos, blocked), cells = { ...cur };
  if (c !== undefined) {
    if (!okCell(c)) return { ok: false, error: 'cell' };
    if (blocked.includes(c)) return { ok: false, error: 'blocked' };
    const who = Object.keys(cur).find((k) => cur[k] === c && k !== id);
    if (who) cells[who] = cur[id];   // 물건이 있는 칸이면 서로 자리를 바꾼다(칸이 꽉 차도 옮길 수 있게)
    cells[id] = c;
  }
  const flip = f === undefined ? flipOf(pos, id) : f ? 1 : 0;
  // 모든 놓인 물건의 칸을 고정해 저장(나중에 물건이 늘어 자동 배정이 바뀌어도 자리가 안 움직이게)
  const next = { ...(pos ?? {}) };
  for (const k of Object.keys(cells)) next[k] = { c: cells[k], ...entry(pos, k, id, flip, d) };
  return { ok: true, pos: next };
}

// ── 두 번째 방(2026-12-08, ??? 황금열쇠로 연다) ── pos[id].r = 1이면 두 번째 방. 방마다 24칸.
// 첫 방에 다 안 들어가는 물건(24개 초과)은 두 번째 방이 열려 있으면 그쪽에 자동으로 보인다. 닫혀 있으면 r = 1도 첫 방으로 본다.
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
      target = !used.has(d) ? d : Array.from({ length: CELLS }, (_, k) => k).find((k) => !used.has(k));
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
  rooms.forEach((cells, ri) => { for (const k of Object.keys(cells)) next[k] = { c: cells[k], ...entry(pos, k, id, flip, d), r: ri }; });   // r은 0도 꼭 적는다(merge 저장이라 안 적으면 예전 r: 1이 남는다)
  return { ok: true, pos: next };
}

// 저장된 pos 정리(모르는 id·잘못된 값 버림)
export function cleanPos(pos) {
  const out = {};
  if (!pos || typeof pos !== 'object') return out;
  for (const [id, v] of Object.entries(pos)) {
    if (!isGridItem(id) || !v || typeof v !== 'object') continue;
    out[id] = { c: okCell(v.c) ? v.c : null, f: v.f === 1 ? 1 : 0, ...(v.r === 1 ? { r: 1 } : {}), ...(okDir(v.d) ? { d: v.d } : {}) };
  }
  return out;
}
