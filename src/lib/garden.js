// 햄찌 정원(2026-12-09) — 상점에서 씨앗을 사서 정원 화단(4칸)에 심고, 물을 주면 며칠에 걸쳐 씨앗 → 싹 → 봉오리 → 꽃으로 자란다.
// 물주기: 한 칸에 하루 한 번씩, 사람마다(지수·현하) 따로. 둘이 같은 날 주면 그날 두 배로 자란다(+1, +1). 상대 정원에도 물을 줄 수 있다.
// 이틀 넘게 물을 못 받으면 시든다(그림만 — 자란 만큼은 그대로, 물을 주면 다시 살아난다). 다 핀 꽃은 시들지 않는다.
// 수확(주인만): 씨앗값 × 1.6 코인(네잎클로버는 25% 확률로 두 배) + 꽃 도감 기록(bloomed). 화단은 다시 빈 칸.
// 저장 <유저>.garden = { plots: [칸 4개, 빈 칸 null], seeds: { 씨앗: 개수 }, bloomed: { 씨앗: 피운 수 } } — MONEY_KEYS(통째 저장에서 빠짐).
//   칸 = { seed, at(심은 날), pts(자란 점수), last(마지막으로 물 받은 날), w: { day, by: [이름] }(오늘 물 준 사람) }
// 코인·씨앗은 전부 트랜잭션. 상대 정원에 물을 줄 때는 상대 문서의 <상대>.garden.plots 한 필드만 쓴다(씨앗·코인은 안 건드림).
import { runTransaction, increment } from 'firebase/firestore';

export const SEEDS = [
  { id: 'sunflower', name: '해바라기', emoji: '🌻', price: 15, need: 4, desc: '햇볕을 좋아하는 키다리 꽃. 해바라기씨는 덤!' },
  { id: 'tulip', name: '튤립', emoji: '🌷', price: 15, need: 4, desc: '동그란 컵 모양 분홍 꽃. 금방 피어요.' },
  { id: 'clover', name: '네잎클로버', emoji: '🍀', price: 20, need: 5, desc: '행운의 풀. 수확할 때 가끔 코인이 두 배!' },
  { id: 'cactus', name: '선인장', emoji: '🌵', price: 20, need: 6, desc: '가시투성이지만 꼭대기에 분홍 꽃이 피어요.' },
  { id: 'rose', name: '장미', emoji: '🌹', price: 25, need: 6, desc: '빨간 장미 한 송이. 가시 조심!' },
  { id: 'strawberry', name: '딸기', emoji: '🍓', price: 25, need: 6, desc: '하얀 꽃이 지면 빨간 딸기가 주렁주렁.' },
  { id: 'banana', name: '바나나', emoji: '🍌', price: 35, need: 8, desc: '커다란 잎 아래 바나나 송이가 열려요.' },
  { id: 'monster', name: '식인괴물꽃', emoji: '👾', price: 40, need: 8, desc: '물 주다가 깨물릴지도… 가끔 햄찌를 놀래켜요.' },
  { id: 'rainbow', name: '무지개꽃', emoji: '🌈', price: 50, need: 10, desc: '꽃잎마다 색이 다른 전설의 꽃. 오래 걸려요.' },
];
export const SEED_IDS = SEEDS.map((s) => s.id);
export const GARDEN = { plots: 4, seedMax: 30, dryDays: 2, harvestMul: 1.6, luck: 0.25 };
export const seedOf = (id) => SEEDS.find((s) => s.id === id) ?? null;
export const harvestCoinOf = (id) => { const s = seedOf(id); return s ? Math.round(s.price * GARDEN.harvestMul) : 0; };

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const nat = (v) => Math.max(0, Math.floor(Number(v) || 0));
const dayNum = (d) => (DAY.test(d) ? Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 86400000 : NaN);
export const dayDiff = (a, b) => dayNum(b) - dayNum(a);

const cleanPlot = (p) => {
  if (!p || !seedOf(p.seed)) return null;
  const by = Array.isArray(p.w?.by) ? [...new Set(p.w.by.filter((x) => typeof x === 'string' && x))].slice(0, 2) : [];
  return { seed: p.seed, at: DAY.test(p.at) ? p.at : '', pts: nat(p.pts), last: DAY.test(p.last) ? p.last : '', w: { day: DAY.test(p.w?.day) ? p.w.day : '', by } };
};
const counts = (o) => { const out = {}; for (const id of SEED_IDS) { const n = nat(o?.[id]); if (n > 0) out[id] = n; } return out; };

export const gardenOf = (u) => {
  const g = u?.garden ?? {};
  return {
    plots: Array.from({ length: GARDEN.plots }, (_, i) => cleanPlot(Array.isArray(g.plots) ? g.plots[i] : null)),
    seeds: counts(g.seeds),
    bloomed: counts(g.bloomed),
  };
};

// 단계: 0 씨앗 · 1 싹 · 2 봉오리 · 3 꽃(빈 칸 -1)
export const stageOf = (p) => {
  const s = p && seedOf(p.seed); if (!s) return -1;
  return p.pts >= s.need ? 3 : p.pts >= Math.ceil(s.need * 0.55) ? 2 : p.pts >= 1 ? 1 : 0;
};
export const STAGE_NAMES = ['씨앗', '싹', '봉오리', '꽃'];
export const isDry = (p, today) => !!p && stageOf(p) < 3 && dayDiff(p.last || p.at, today) >= GARDEN.dryDays;
export const wateredBy = (p, today, who) => !!p && p.w.day === today && p.w.by.includes(who);
export const waterersToday = (p, today) => (p && p.w.day === today ? p.w.by : []);

// ── 순수 판정 ──
export function planBuySeed(u, id, n = 1) {
  const s = seedOf(id); n = Math.floor(Number(n) || 0);
  if (!s || n < 1 || n > 10) return { ok: false, error: 'seed' };
  if (!u) return { ok: false, error: 'nodata' };
  if (u.isDead) return { ok: false, error: 'dead' };
  const g = gardenOf(u), have = g.seeds[id] ?? 0, price = s.price * n;
  if (have + n > GARDEN.seedMax) return { ok: false, error: 'full' };
  if ((Number(u.coins) || 0) < price) return { ok: false, error: 'coins' };
  return { ok: true, price, garden: { ...g, seeds: { ...g.seeds, [id]: have + n } } };
}

export function planPlant(u, i, id, today) {
  if (!Number.isInteger(i) || i < 0 || i >= GARDEN.plots) return { ok: false, error: 'plot' };
  if (!seedOf(id)) return { ok: false, error: 'seed' };
  const g = gardenOf(u);
  if (g.plots[i]) return { ok: false, error: 'taken' };
  if (!(g.seeds[id] > 0)) return { ok: false, error: 'noseed' };
  const seeds = { ...g.seeds, [id]: g.seeds[id] - 1 }; if (!seeds[id]) delete seeds[id];
  const plots = g.plots.slice(); plots[i] = { seed: id, at: today, pts: 0, last: today, w: { day: '', by: [] } };
  return { ok: true, garden: { ...g, plots, seeds } };
}

// owner = 정원 주인의 데이터, who = 물 주는 사람 이름
export function planWater(owner, i, who, today) {
  if (!Number.isInteger(i) || i < 0 || i >= GARDEN.plots) return { ok: false, error: 'plot' };
  if (!who || !DAY.test(today)) return { ok: false, error: 'who' };
  const g = gardenOf(owner), p = g.plots[i];
  if (!p) return { ok: false, error: 'empty' };
  if (stageOf(p) >= 3) return { ok: false, error: 'bloomed' };
  if (wateredBy(p, today, who)) return { ok: false, error: 'done' };
  const before = stageOf(p), wasDry = isDry(p, today);
  const by = p.w.day === today ? [...p.w.by, who] : [who];
  const np = { ...p, pts: p.pts + 1, last: today, w: { day: today, by } };
  const plots = g.plots.slice(); plots[i] = np;
  return { ok: true, plots, plot: np, grew: stageOf(np) > before, bloom: stageOf(np) === 3, both: by.length >= 2, revived: wasDry };
}

// rnd = 0~1 난수(테스트에서 넣는다). 네잎클로버는 rnd < luck이면 코인 두 배
export function planHarvest(u, i, rnd = Math.random()) {
  if (!Number.isInteger(i) || i < 0 || i >= GARDEN.plots) return { ok: false, error: 'plot' };
  const g = gardenOf(u), p = g.plots[i];
  if (!p) return { ok: false, error: 'empty' };
  if (stageOf(p) < 3) return { ok: false, error: 'not_yet' };
  const lucky = p.seed === 'clover' && rnd < GARDEN.luck;
  const coin = harvestCoinOf(p.seed) * (lucky ? 2 : 1);
  const plots = g.plots.slice(); plots[i] = null;
  return { ok: true, coin, lucky, seed: p.seed, garden: { ...g, plots, bloomed: { ...g.bloomed, [p.seed]: (g.bloomed[p.seed] ?? 0) + 1 } } };
}

// ── 트랜잭션 ──
const readUser = async (tx, docRef, name) => { const snap = await tx.get(docRef); return snap.exists() ? snap.data()?.[name] ?? null : null; };

export async function buySeed(db, docRef, me, id, n = 1) {
  return runTransaction(db, async (tx) => {
    const u = await readUser(tx, docRef, me), p = planBuySeed(u, id, n);
    if (!p.ok) return p;
    tx.update(docRef, { [`${me}.garden`]: p.garden, [`${me}.coins`]: increment(-p.price) });
    return { ...p, coins: (Number(u.coins) || 0) - p.price };
  });
}
export async function plantSeed(db, docRef, me, i, id, today) {
  return runTransaction(db, async (tx) => {
    const p = planPlant(await readUser(tx, docRef, me), i, id, today);
    if (p.ok) tx.update(docRef, { [`${me}.garden`]: p.garden });
    return p;
  });
}
// 내 정원이든 상대 정원이든 — 주인 문서의 garden.plots 한 필드만 쓴다
export async function waterPlot(db, docRef, owner, who, i, today) {
  return runTransaction(db, async (tx) => {
    const p = planWater(await readUser(tx, docRef, owner), i, who, today);
    if (p.ok) tx.update(docRef, { [`${owner}.garden.plots`]: p.plots });
    return p;
  });
}
export async function harvestPlot(db, docRef, me, i, rnd = Math.random()) {
  return runTransaction(db, async (tx) => {
    const u = await readUser(tx, docRef, me), p = planHarvest(u, i, rnd);
    if (!p.ok) return p;
    tx.update(docRef, { [`${me}.garden`]: p.garden, [`${me}.coins`]: increment(p.coin) });
    return { ...p, coins: (Number(u.coins) || 0) + p.coin };
  });
}
