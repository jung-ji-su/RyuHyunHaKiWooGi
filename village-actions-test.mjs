// 마을 오브젝트 탭 행동 계획(순수 함수) 테스트. 실행: node village-actions-test.mjs
import { OBJ_ACTIONS, groundBounds, clampSpot, spotFor, tunnelPath, nearestHamster, planCommand, isNum } from './src/lib/villageActions.js';
let bad = 0; const ck = (n, c, x = '') => { if (!c) bad++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' → ' + JSON.stringify(x))); };
const inGround = (p, b) => isNum(p.x) && isNum(p.y) && p.x >= b.minX && p.x <= b.maxX && p.y >= b.minY && p.y <= b.maxY;

// 실제 레이아웃(HamsterVillage.makeLayout)과 같은 식 — 402×760(전체 화면)과 작은 카드(SMALL)
const fullL = (W, H, barH = 0) => {
  const sz = Math.round(Math.min(96, Math.max(72, W * 0.21))), scale = Math.min(3, Math.max(2.2, W / 150));
  const w = Math.round(44 * scale), h = Math.round(w / (400 / 375)), wh = Math.round(44 * scale), ww = Math.round(wh * (310 / 400)), horizon = Math.round(H * 0.17), base = horizon + Math.round(h * 0.55), edge = Math.round(W * 0.05);
  return { sz, horizon, yMin: horizon + 20, yMax: H - 32 - barH, speed: 30, scale, house: { w, h, left: edge, base }, wheel: { w: ww, h: wh, right: edge, base }, fill: true };
};
const SMALL = { sz: 56, horizon: 104, yMin: 126, yMax: 174, speed: 36, scale: 1.5, house: { w: 66, h: 62, left: 14, base: 122 }, wheel: { w: 51, h: 66, right: 14, base: 122 } };
const SLOTS = { bowl: { cx: 0.41, row: 'back' }, bottle: { cx: 0.59, row: 'back' }, plant: { cx: 0.075, row: 0.33 }, lamp: { cx: 0.925, row: 0.33 }, ball: { cx: 0.17, row: 0.64 }, seesaw: { cx: 0.79, row: 0.62 }, tunnel: { cx: 0.3, row: 0.93 } };
import { DIM } from './src/components/villageDecorData.js';
import { DEFAULT_CELL, cellXY } from './src/lib/villageGrid.js';
const geom = (W, H, barH = 0, extra = {}) => {
  const L = fullL(W, H, barH), unit = Math.min(1.3, Math.max(0.8, W / 402)), G = Math.max(1, H - L.horizon);
  const objs = Object.fromEntries(Object.keys(SLOTS).map((id) => [id, { cx: SLOTS[id].cx * W, base: SLOTS[id].row === 'back' ? L.house.base : L.horizon + SLOTS[id].row * G, hw: (DIM[id][0] * unit) / 2 }]));
  for (const id of Object.keys(DEFAULT_CELL)) if (!objs[id] && id !== 'house' && id !== 'wheel') objs[id] = { ...cellXY(DEFAULT_CELL[id], W, L), hw: (DIM[id][0] * unit) / 2 };   // 가구(미니룸 격자 칸)
  if (extra.grid) for (const id of ['house', 'wheel']) objs[id] = { ...cellXY(DEFAULT_CELL[id], W, L), hw: (DIM[id][0] * unit) / 2 };   // 미니룸: 집·쳇바퀴도 칸에
  return { W, L, objs, hasHouse: true, hasWheel: true, wheelBy: null, ...extra };
};

// ── 땅 범위 / clamp ──
const b402 = groundBounds(402, fullL(402, 760, 78));
ck('땅 범위: x 0..W-sz, y yMin..yMax', b402.minX === 0 && b402.maxX === 402 - 84 && b402.minY === Math.round(760 * 0.17) + 20 && b402.maxY === 760 - 32 - 78, b402);
ck('땅 범위: W가 NaN이어도 깨지지 않는다', groundBounds(NaN, fullL(402, 760)).maxX === 0);
ck('clamp: 범위 밖 → 땅 안으로', JSON.stringify(clampSpot({ x: -50, y: 9999 }, b402)) === JSON.stringify({ x: 0, y: b402.maxY }));
ck('clamp: x가 NaN이면 직전 x 유지', clampSpot({ x: NaN, y: 300 }, b402, { x: 123, y: 1 }).x === 123);
ck('clamp: y가 undefined면 직전 y 유지', clampSpot({ x: 100 }, b402, { x: 1, y: 321 }).y === 321);
ck('clamp: 직전 위치도 없으면 땅 가운데(0,0으로 가지 않는다)', (() => { const p = clampSpot({ x: NaN, y: NaN }, b402); return p.x === b402.maxX / 2 && p.y === (b402.minY + b402.maxY) / 2 && p.x > 0 && p.y > 0; })());
ck('clamp: Infinity도 거른다', clampSpot({ x: Infinity, y: -Infinity }, b402, { x: 50, y: 400 }).x === 50);

// ── 목표 자리: 모든 물건·여러 화면 크기에서 땅 안, 숫자 ──
const sizes = [[402, 760, 78], [360, 640, 78], [320, 568, 0], [430, 932, 78], [768, 1024, 78]];
let allIn = true, worst = null;
for (const [W, H, bar] of sizes) {
  const g = geom(W, H, bar), b = groundBounds(W, g.L);
  for (const id of Object.keys(OBJ_ACTIONS)) {
    const s = spotFor(id, g); if (!s || !inGround(s, b)) { allIn = false; worst = { W, H, id, s, b }; }
    if (id === 'tunnel') { const p = tunnelPath(g, 0); if (!p || !inGround(p.enter, b) || !inGround(p.exit, b)) { allIn = false; worst = { W, id, p }; } }
  }
}
ck('모든 물건 × 5개 화면 크기: 목표 자리가 땅 안·유한값', allIn, worst);
{ const g = { W: 300, L: SMALL, objs: {}, hasHouse: true, hasWheel: true }, b = groundBounds(300, SMALL);
  ck('작은 카드(SMALL): 집·바퀴 자리도 땅 안', inGround(spotFor('house', g), b) && inGround(spotFor('wheel', g), b), [spotFor('house', g), spotFor('wheel', g)]); }
{ const g = geom(402, 760, 78), L = g.L;   // 예전 하드코딩 자리와 같아야 한다(집 문 앞·바퀴 위) — clamp가 값을 바꾸지 않는다
  const door = { x: L.house.left + L.house.w / 2 - L.sz / 2, y: L.house.base + L.house.h * 0.1 }, ws = { x: 402 - L.wheel.right - L.wheel.w * 0.5 - L.sz / 2, y: L.wheel.base - L.wheel.h * 0.28 + L.sz * 0.25 };   // 사진 쳇바퀴(2026-12-03): 바퀴 안쪽 바닥
  const sd = spotFor('house', g), sw = spotFor('wheel', g);
  ck('집 자리 = 기존 houseDoor(402×760)', Math.abs(sd.x - door.x) < 1e-9 && Math.abs(sd.y - door.y) < 1e-9, [sd, door]);
  ck('바퀴 자리 = wheelSpotOf 식(402×760)', Math.abs(sw.x - ws.x) < 1e-9 && Math.abs(sw.y - ws.y) < 1e-9, [sw, ws]); }
ck('안 산 집/바퀴는 자리 없음(null)', spotFor('house', geom(402, 760, 0, { hasHouse: false })) === null && spotFor('wheel', geom(402, 760, 0, { hasWheel: false })) === null);
ck('안 놓은 물건(objs에 없음)은 null', spotFor('bowl', { ...geom(402, 760), objs: {} }) === null);
ck('없는 id는 null', spotFor('nope', geom(402, 760)) === null);
ck('깨진 칸 좌표(NaN)는 null — 0,0으로 가지 않는다', spotFor('bowl', { ...geom(402, 760), objs: { bowl: { cx: NaN, base: 100, hw: 20 } } }) === null);
ck('act 물건은 옆자리: 햄찌 가운데가 물건 밖(왼쪽/오른쪽), 물건 쪽을 본다, y는 바닥보다 앞', (() => { const g = geom(402, 760, 78), o = g.objs.bowl;
  const L1 = spotFor('bowl', g, undefined, 0), R1 = spotFor('bowl', g, undefined, 400);
  return L1.x + g.L.sz / 2 < o.cx && L1.face === 1 && R1.x + g.L.sz / 2 > o.cx && R1.face === -1 && L1.y > o.base && R1.y > o.base; })());
ck('act 옆자리가 벽 밖이면 반대쪽(왼쪽 끝 물건)', (() => { const g = geom(402, 760, 78); g.objs.plant = { cx: 20, base: g.L.yMin + 50, hw: 15 }; const s = spotFor('plant', g, undefined, 0); return s.x + g.L.sz / 2 > 20 && s.face === -1; })());
ck('use 가구(소파)는 앞자리 그대로', (() => { const g = geom(402, 760, 78), s = spotFor('sofa', g), o = g.objs.sofa; return Math.abs(s.x + g.L.sz / 2 - o.cx) < 1e-9 && s.face === undefined; })());
ck('뒤쪽 줄(먹이통)은 땅 위쪽 한계로 clamp', (() => { const g = geom(402, 760, 78); return spotFor('bowl', g).y >= g.L.yMin; })());
ck('SMALL처럼 base+8이 yMin보다 위면 yMin으로 올라온다(땅 밖으로 안 나간다)', (() => { const g = { W: 300, L: SMALL, objs: { bowl: { cx: 100, base: 100, hw: 23 } } }; return spotFor('bowl', g).y === 126; })());

// ── 터널 ──
{ const g = geom(402, 760, 78), t = g.objs.tunnel;
  const L = tunnelPath(g, 0), R = tunnelPath(g, 400);
  ck('터널: 왼쪽에서 오면 왼쪽 입구 → 오른쪽 출구', L.enter.x < L.exit.x && L.flip === 1, L);
  ck('터널: 오른쪽에서 오면 오른쪽 입구 → 왼쪽 출구', R.enter.x > R.exit.x && R.flip === -1, R);
  ck('터널: 출구·입구는 터널 폭 안쪽', Math.abs(L.enter.x + g.L.sz / 2 - t.cx) <= t.hw && Math.abs(L.exit.x + g.L.sz / 2 - t.cx) <= t.hw);
  ck('터널: fromX가 NaN이어도 계획이 나온다', tunnelPath(g, NaN) !== null); }

// ── 가장 가까운 햄찌 ──
ck('가장 가까운 한 마리', nearestHamster([{ id: 'a', x: 0, y: 300 }, { id: 'b', x: 200, y: 300 }, { id: 'c', x: 390, y: 300 }], { x: 180, y: 300 }) === 'b');
ck('세로 가중 실제 확인: a(dx0,dy100→160) vs b(dx150,dy0→150) → b', nearestHamster([{ id: 'a', x: 100, y: 400 }, { id: 'b', x: 250, y: 300 }], { x: 100, y: 300 }) === 'b');
ck('동률이면 앞에 있는 햄찌', nearestHamster([{ id: 'a', x: 100, y: 300 }, { id: 'b', x: 100, y: 300 }], { x: 100, y: 300 }) === 'a');
ck('좌표가 NaN인 햄찌는 건너뛴다', nearestHamster([{ id: 'a', x: NaN, y: 300 }, { id: 'b', x: 10, y: 300 }], { x: 0, y: 300 }) === 'b');
ck('후보가 없으면 null', nearestHamster([], { x: 0, y: 0 }) === null && nearestHamster(null, { x: 0, y: 0 }) === null);

// ── 계획(planCommand) ──
{ const g = geom(402, 760, 78), ball = spotFor('ball', g);
  const c = [{ id: 'main', x: ball.x + 10, y: ball.y, at: null }, { id: 'p1', x: 5, y: 300, at: null }, { id: 'p2', x: 380, y: 600, at: null }];
  const p = planCommand('ball', g, c);
  ck('세 마리 중 가장 가까운 main 하나만 지정', p.ok && p.id === 'main' && p.kind === 'act' && p.emoji === '⚽', p);
  ck('목표 자리는 땅 안', inGround(p.spot, groundBounds(402, g.L)), p.spot);
  const again = planCommand('ball', g, [{ ...c[0], at: 'ball' }, c[1], c[2]]);
  ck('이미 그 물건을 맡은 햄찌가 있으면 다른 햄찌가 몰려가지 않는다', !again.ok && again.reason === 'already' && again.by === 'main', again);
  const sw = planCommand('seesaw', g, [{ ...c[0], at: 'ball' }, c[1], c[2]]);
  ck('도중에 다른 물건을 탭하면 가까운 햄찌가 목표를 바꾼다(at이 ball이어도 시소 계획이 나온다)', sw.ok && sw.objId === 'seesaw', sw);
  const w1 = planCommand('wheel', geom(402, 760, 78, { wheelBy: 'p1' }), c);
  ck('쳇바퀴가 쓰이는 중이면 busy + 누가 쓰는지', !w1.ok && w1.reason === 'busy' && w1.by === 'p1', w1);
  const w2 = planCommand('wheel', g, c);
  ck('쳇바퀴가 비어 있으면 가장 가까운 햄찌(kind use — 바퀴 안에서 달리기)', w2.ok && w2.kind === 'use' && inGround(w2.spot, groundBounds(402, g.L)), w2);
  const h = planCommand('house', g, c);
  ck('집: kind use(문간에서 쿨쿨)', h.ok && h.kind === 'use', h);
  { const g0 = geom(402, 760, 78, { grid: true }), gg = { ...g0, L: { ...g0.L, sz: 52 } };   // 미니룸 햄찌 크기(폭의 0.13배)
    for (const id of ['house', 'wheel']) { const s = spotFor(id, gg), o = gg.objs[id]; ck(`미니룸 ${id}: 놓인 칸 바로 앞(가운데·바닥 아래)`, Math.abs(s.x + gg.L.sz / 2 - o.cx) < 1e-9 && s.y >= o.base && inGround(s, groundBounds(402, gg.L)), [s, o]); }
    const moved = { ...gg, objs: { ...gg.objs, house: { ...cellXY(18, 402, gg.L), hw: 40 } } };
    ck('미니룸: 집을 다른 칸으로 옮기면 햄찌도 그 칸으로 간다', Math.abs(spotFor('house', moved).x + gg.L.sz / 2 - moved.objs.house.cx) < 1e-9); }
  const t = planCommand('tunnel', g, c);
  ck('터널: path(enter/exit) 포함, spot=enter', t.ok && t.kind === 'tunnel' && t.path && t.spot === t.path.enter, t);
  ck('햄찌가 없으면 nohamster', planCommand('ball', g, []).reason === 'nohamster' && planCommand('ball', g, null).reason === 'nohamster');
  ck('후보 좌표가 전부 NaN이면 nohamster(좌표 0으로 안 보낸다)', planCommand('ball', g, [{ id: 'x', x: NaN, y: NaN }]).reason === 'nohamster');
  ck('없는 물건 unknown', planCommand('xx', g, c).reason === 'unknown');
  ck('안 산 집은 nospot', planCommand('house', geom(402, 760, 0, { hasHouse: false }), c).reason === 'nospot'); }

// ── 모든 동작 정의의 형태 ──
ck('모든 동작: kind·hold(양수 구간)·label 있음', Object.values(OBJ_ACTIONS).every((a) => a.kind && a.label && a.hold[0] > 0 && a.hold[1] >= a.hold[0]));
ck('물건 종류: 집·바퀴 + 슬롯 7종 + 가구 11종 + 새 가구 4종 + 아기 용품 4종 + 조명 3종 + 놀이 4종 + 가족 액자(2026-12-08) + 계절 한정 7종(2026-12-09) + 꽃 화분 13종', Object.keys(OBJ_ACTIONS).length === 57);
ck('놀이 아이템: 어항 구경·비눗방울 폴짝·트램펄린 use·미러볼 춤', OBJ_ACTIONS.fishbowl.anim === 'peek' && OBJ_ACTIONS.bubbles.anim === 'leap' && OBJ_ACTIONS.trampoline.kind === 'use' && OBJ_ACTIONS.discoball.anim === 'dance');

// ── 무작위 입력(퍼즈): 어떤 입력에서도 결과 좌표는 땅 안의 유한값 ──
{ let s = 12345; const r = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; const bad = [NaN, undefined, null, Infinity, -Infinity, 1e9, -1e9, 'x'];
  const pickv = (lo, hi) => (r() < 0.25 ? bad[Math.floor(r() * bad.length)] : lo + r() * (hi - lo));
  let ok = true, fails = null;
  for (let i = 0; i < 4000; i++) {
    const W = 280 + r() * 600, H = 480 + r() * 600, g = geom(W, H, r() < 0.5 ? 78 : 0), b = groundBounds(W, g.L), id = Object.keys(OBJ_ACTIONS)[Math.floor(r() * 9)];
    const cands = Array.from({ length: 1 + Math.floor(r() * 3) }, (_, k) => ({ id: 'h' + k, x: pickv(-100, W + 100), y: pickv(0, H), at: null }));
    const p = planCommand(id, g, cands);
    if (!p.ok) continue;
    if (!inGround(p.spot, b) || (p.path && (!inGround(p.path.enter, b) || !inGround(p.path.exit, b)))) { ok = false; fails = { id, W, H, cands, p }; break; }
  }
  ck('퍼즈 4000회(NaN/undefined/Infinity 섞음): 계획된 좌표는 항상 땅 안의 유한값', ok, fails); }

console.log(bad ? `\n${bad} FAIL` : '\nALL PASS');
process.exit(bad ? 1 : 0);
