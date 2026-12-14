// 햄찌 농장 1단계(2026-12-09) — 채소 텃밭 + 창고 + 농부 도우미.
// 미니룸 오른쪽 벽의 새 문 → 꽃밭(기존 정원) → 길 → 표지판 → 텃밭. (2단계 목장, 3단계 지하 주방, 4단계 확장은 다음에)
//
// 텃밭: 6칸(3×2). 씨앗을 사서 심고(내 농장만), 하루 한 번 물을 주면 씨앗 → 싹 → 자람 → 다 익음. 다 익은 채소를 수확하면 창고(inv)에 쌓인다.
//   - 이틀 넘게 물을 못 받으면 시든다(그림), 나흘이면 말라 죽는다 → 뽑아야 한다. 다 익은 채소는 시들지 않는다.
//   - 벌레: 날마다 칸마다 정해진 확률(칸 고유값+날짜 해시 — 순수 계산). 있으면 물을 줘도 안 자라고, 사흘 두면 죽는다. 누르면 잡는다.
//   - 앱을 닫아 둔 동안의 시간은 열 때 날짜로 계산한다(정원과 같은 방식, 주기적 쓰기 없음).
// 창고: 채소별 개수(최대 99). 지금은 팔아서 코인(하루 상한) — 3단계 주방이 생기면 요리 재료가 된다.
// 농부 도우미: 첫 번째는 무료로 고용, 그다음 50 → 120 → 200코인(최대 4). 한 명이 3칸을 맡는다(1번 농부 = 0~2칸, 2번 = 3~5칸, 3번 = 6~8칸 — 1.0.260, 4칸이면 3번 농부가 1칸만 맡아 일당이 수익보다 컸다).
//   - 맡은 칸에 날마다 물을 주고 벌레를 잡는다(반복 일만 — 심기·수확·뽑기는 주인이). 앱을 열 때 지난 날들을 한 번에 정산(tendFarm 트랜잭션).
//   - 일당: 일한 날마다 농부 한 명당 FARM.wage 코인(수확 수입의 약 1/5). 코인이 모자라면 그날부터 쉰다.
//   - 일한 날 수로 레벨이 오른다(4일마다, 최대 5) — 2레벨 밀짚모자 · 3레벨 멜빵바지 · 4레벨부터 하루 두 번 물(빨라짐) · 5레벨 황금 모자.
// 저장 <유저>.farm = { plots:[6], seeds:{}, inv:{}, hands:[{ days }], sold:{ day, n } } — MONEY_KEYS(통째 저장 제외). 코인·씨앗·창고는 전부 트랜잭션.
//   농부 = { days(일한 날 수), from(고용한 날 — 그 전 날짜는 일하지 않는다), paid(일당 받은 마지막 날) }
//   칸 = { veg, k(칸 고유값), at(심은 날), pts, last(마지막 물), w(주인이 물 준 날), fw(농부가 일한 마지막 날), clr(벌레 잡은 날) }
import { runTransaction, increment } from 'firebase/firestore';
import { basePrice } from './priceBase.js';

export const VEGGIES = [
  { id: 'carrot', lv: 1, name: '당근', emoji: '🥕', price: 8, need: 3, yield: 2, desc: '금방 자라는 주황 당근. 처음 키우기 딱 좋아요.' },
  { id: 'onion', lv: 1, name: '양파', emoji: '🧅', price: 8, need: 3, yield: 2, desc: '동글동글 양파. 요리마다 쏙쏙 들어가요.' },
  { id: 'potato', lv: 1, name: '감자', emoji: '🥔', price: 10, need: 4, yield: 3, desc: '땅속에 주렁주렁. 한 번에 세 알!' },
  { id: 'rice', lv: 2, name: '벼', emoji: '🌾', price: 10, need: 5, yield: 4, desc: '황금빛으로 익으면 쌀 네 줌.' },
  { id: 'tomato', lv: 2, name: '토마토', emoji: '🍅', price: 12, need: 4, yield: 3, desc: '빨갛게 익은 방울토마토.' },
  { id: 'sweet_potato', lv: 3, name: '고구마', emoji: '🍠', price: 12, need: 5, yield: 3, desc: '달달한 자색 고구마. 군고구마 생각나요.' },
  { id: 'corn', lv: 4, name: '옥수수', emoji: '🌽', price: 14, need: 5, yield: 2, desc: '키다리 옥수수. 수염이 나면 다 익은 거예요.' },
  { id: 'cabbage', lv: 5, name: '배추', emoji: '🥬', price: 16, need: 6, yield: 1, desc: '커다란 통배추 한 포기. 김치의 시작!' },
  { id: 'pepper', lv: 2, name: '고추', emoji: '🌶️', price: 10, need: 4, yield: 3, desc: '빨갛게 익는 매콤 고추. 한 번에 세 개!' },
  { id: 'broccoli', lv: 3, name: '브로콜리', emoji: '🥦', price: 12, need: 4, yield: 2, desc: '몽글몽글 초록 나무 같은 브로콜리.' },
  { id: 'eggplant', lv: 4, name: '가지', emoji: '🍆', price: 14, need: 5, yield: 2, desc: '반들반들 보라색 가지 두 개.' },
  { id: 'pumpkin', lv: 5, name: '호박', emoji: '🎃', price: 18, need: 7, yield: 1, desc: '오래 걸리지만 커다란 늙은 호박 한 덩이.' },
];
export const VEG_IDS = VEGGIES.map((v) => v.id);
export const vegOf = (id) => VEGGIES.find((v) => v.id === id) ?? null;
// 목장 생산물·고기(1.0.254) — 창고(farm.inv)에 채소와 같이 쌓인다. value = 재료 값(팔 때 80%)
// sell = 팔 때 값을 따로 정한 것(2026-12-14: 달걀·오리알은 사료 한 끼 2코인보다 확실히 남게. 요리·배달 값은 value 그대로)
export const GOODS = [
  { id: 'egg', name: '달걀', emoji: '🥚', value: 5, sell: 6 }, { id: 'duck_egg', name: '오리알', emoji: '🥚', value: 6, sell: 7 },
  { id: 'milk', name: '우유', emoji: '🥛', value: 10 }, { id: 'goat_milk', name: '산양유', emoji: '🍼', value: 8 },
  { id: 'wool', name: '양털', emoji: '🧶', value: 12 }, { id: 'truffle', name: '송로버섯', emoji: '🍄', value: 22 },
  { id: 'chicken_meat', name: '닭고기', emoji: '🍗', value: 36, meat: true }, { id: 'duck_meat', name: '오리고기', emoji: '🍗', value: 42, meat: true },
  { id: 'pork', name: '돼지고기', emoji: '🥓', value: 48, meat: true }, { id: 'mutton', name: '양고기', emoji: '🍖', value: 50, meat: true },
  { id: 'goat_meat', name: '염소고기', emoji: '🍖', value: 44, meat: true }, { id: 'beef', name: '소고기', emoji: '🥩', value: 56, meat: true },
];
export const goodOf = (id) => GOODS.find((g) => g.id === id) ?? null;
export const INV_IDS = [...VEG_IDS, ...GOODS.map((g) => g.id)];
export const itemOf = (id) => vegOf(id) ?? goodOf(id);
// 재료 값(요리 3단계에도 쓴다) = (씨앗값 + 물 횟수 × 3) ÷ 수확 개수(목장 물건은 정해진 값). 팔 때는 그 80%
export const valueOf = (id) => { const v = vegOf(id); if (v) return Math.max(1, Math.round((basePrice(v) + v.need * 3) / v.yield)); return goodOf(id)?.value ?? 0; };
export const sellOf = (id) => goodOf(id)?.sell ?? Math.max(1, Math.round(valueOf(id) * 0.8));
export const FARM = { plots: 9, cols: 3, seedMax: 30, dryDays: 2, deadDays: 4, pestDead: 3, perHand: 3, wage: 3, sellCap: 80, maxScan: 30 };
export const HIRE = [0, 50, 120, 200, 300];   // n번째 농부 고용비(4·5번은 땅을 넓혀 4·5줄이 생겼을 때)
// 땅 넓히기·창고(농장 4단계, 1.0.264) — 한 번에 한 줄(3칸)씩. 값은 일부러 비싸게(농장 수입이 이미 기존 경제보다 커서).
// LAND[장소][k] = k+1번째로 넓힐 때 { 코인, 필요한 장소 레벨 }. 도우미는 한 명이 한 줄 — 줄이 늘면 고용할 수 있는 도우미 수도 는다.
export const LAND = {
  farm: [{ price: 300, lv: 2 }, { price: 600, lv: 4 }],
  garden: [{ price: 400, lv: 2 }, { price: 800, lv: 4 }],
  ranch: [{ price: 350, lv: 2 }, { price: 700, lv: 4 }],
};
export const landOf = (v, kind) => Math.min(LAND[kind].length, nat(v));
// 창고(farm.store 0~2): 종류마다 담는 개수. 올리려면 텃밭 레벨 + 코인
export const STORE = [{ cap: 99 }, { cap: 150, price: 150, lv: 3 }, { cap: 250, price: 350, lv: 5 }];
export const invCap = (f) => STORE[Math.min(STORE.length - 1, nat(f?.store))].cap;
export const PEST_P = 0.12;
// 장소별 농장 레벨(1.0.262) — 텃밭·꽃밭·목장마다 따로. 텃밭·꽃밭은 수확할 때 자란 날 수(need)만큼, 목장은 밥 한 끼 +1·도축 +자란 날 수.
// 레벨이 오르면 새 씨앗·동물(목록의 lv)을 가게에서 살 수 있다. 이미 가진 씨앗·동물은 레벨과 상관없이 쓴다.
// 저장 <유저>.farm.xp · garden.xp · ranch.xp. 없으면(옛 저장) 이미 가진 것 중 제일 높은 레벨이 열리는 만큼으로 시작한다(seedXp).
export const XP_STEPS = [0, 20, 50, 100, 170];   // Lv n이 되는 누적 경험치
export const MAX_LV = XP_STEPS.length;
export const lvOf = (xp) => XP_STEPS.filter((s) => nat(xp) >= s).length;
export const xpBar = (xp) => { const lv = lvOf(xp); if (lv >= MAX_LV) return { lv, cur: 1, need: 1 }; return { lv, cur: nat(xp) - XP_STEPS[lv - 1], need: XP_STEPS[lv] - XP_STEPS[lv - 1] }; };
export const seedXp = (raw, lvs) => (raw !== undefined && raw !== null ? nat(raw) : XP_STEPS[Math.max(1, ...lvs.filter(Boolean)) - 1]);
export const VSTAGES = ['씨앗', '싹', '자라는 중', '다 익음'];

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const nat = (v) => Math.max(0, Math.floor(Number(v) || 0));
const dayNum = (d) => (DAY.test(d) ? Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 86400000 : NaN);
export const dayDiff = (a, b) => dayNum(b) - dayNum(a);
export const addDays = (d, n) => new Date((dayNum(d) + n) * 86400000).toISOString().slice(0, 10);
const hash01 = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15; return (h >>> 0) / 4294967296; };
const maxDay = (...ds) => ds.filter((d) => DAY.test(d)).sort().pop() ?? '';

// ── 농부 레벨 ──
export const handLevel = (h) => Math.min(5, 1 + Math.floor(nat(h?.days) / 4));
export const handRate = (lv) => (lv >= 4 ? 2 : 1);
export const HAND_LOOKS = ['', '새내기 농부', '밀짚모자 농부', '멜빵바지 농부', '척척 농부(하루 두 번 물)', '황금 농부'];
export const nextLevelIn = (h) => (handLevel(h) >= 5 ? 0 : 4 - (nat(h?.days) % 4));
export const handOfPlot = (i) => Math.floor(i / FARM.perHand);
export const covered = (f, i) => handOfPlot(i) < f.hands.length;
export const maxHandsOf = (f) => f.plots.length / FARM.perHand;   // 한 줄에 한 명

const cleanPlot = (p) => {
  if (!p || !vegOf(p.veg)) return null;
  return {
    veg: p.veg, k: typeof p.k === 'string' ? p.k.slice(0, 12) : '', at: DAY.test(p.at) ? p.at : '', pts: nat(p.pts), last: DAY.test(p.last) ? p.last : '',
    w: DAY.test(p.w) ? p.w : '', fw: DAY.test(p.fw) ? p.fw : '', clr: DAY.test(p.clr) ? p.clr : '',
  };
};
const counts = (o, max, ids = VEG_IDS) => { const out = {}; for (const id of ids) { const n = Math.min(max, nat(o?.[id])); if (n > 0) out[id] = n; } return out; };

export const farmOf = (u) => {
  const f = u?.farm ?? {}, raw = Array.isArray(f.plots) ? f.plots : [], land = landOf(f.land, 'farm'), store = Math.min(STORE.length - 1, nat(f.store));
  const plots = Array.from({ length: FARM.plots + land * FARM.cols }, (_, i) => cleanPlot(raw[i])), seeds = counts(f.seeds, FARM.seedMax);
  return {
    plots, seeds, inv: counts(f.inv, STORE[store].cap, INV_IDS), land, store, got: counts(f.got, 99999),   // got = 지금까지 수확한 채소(도감)
    xp: seedXp(f.xp, [...plots.map((p) => p && vegOf(p.veg).lv), ...Object.keys(seeds).map((id) => vegOf(id).lv)]),
    hands: (Array.isArray(f.hands) ? f.hands : []).slice(0, plots.length / FARM.perHand).map((h) => ({ days: nat(h?.days), from: DAY.test(h?.from) ? h.from : '', paid: DAY.test(h?.paid) ? h.paid : '' })),
    sold: { day: DAY.test(f.sold?.day) ? f.sold.day : '', n: nat(f.sold?.n) },
  };
};

// ── 상태(순수) ──
export const vStageOf = (p) => { if (!p) return -1; const v = vegOf(p.veg); if (!v) return -1; return p.pts >= v.need ? 3 : p.pts >= Math.ceil(v.need / 2) ? 2 : p.pts >= 1 ? 1 : 0; };
export const isRipe = (p) => vStageOf(p) === 3;
// 벌레: (clr 또는 심은 날) 다음 날부터 하루씩, 그날 해시가 PEST_P 미만이면 그날 생긴다. 다 익은 채소엔 안 붙는다.
export function vPestOf(p, today) {
  if (!p || isRipe(p) || !DAY.test(today)) return null;
  const from = maxDay(p.clr, p.at); if (!from) return null;
  const n = dayDiff(from, today);
  for (let k = 1; k <= Math.min(n, 400); k++) {
    const d = addDays(from, k);
    if (hash01(`veg|${p.k}|${p.veg}|${d}`) < PEST_P) return { day: d, age: dayDiff(d, today) };
  }
  return null;
}
export const dryDaysOf = (p, today) => (p && !isRipe(p) ? dayDiff(maxDay(p.last, p.at), today) : 0);
export const isVDry = (p, today) => dryDaysOf(p, today) >= FARM.dryDays;
export const isVDead = (p, today) => { if (!p || isRipe(p)) return false; if (dryDaysOf(p, today) >= FARM.deadDays) return true; const x = vPestOf(p, today); return !!x && x.age >= FARM.pestDead; };
export const lifeOf = (p, today) => {   // 남은 기운 0~3(표시용) — 물 못 받은 날·벌레 나이 중 나쁜 쪽
  if (!p || isRipe(p)) return 3;
  const dry = Math.max(0, dryDaysOf(p, today) - 1), x = vPestOf(p, today), bug = x ? x.age + 1 : 0;
  return Math.max(0, 3 - Math.max(dry, bug));
};

// ── 농부 정산(순수) ── 지난 마지막 일한 날 다음 날부터 오늘까지 하루씩: 맡은 칸이 살아 있고 덜 익었으면 벌레를 잡고 물을 준다.
// 그날 일할 칸이 하나라도 있는 농부는 일당 FARM.wage. 코인이 모자라면 그 농부는 그날부터 쉰다. 최대 FARM.maxScan일만 거슬러 본다.
export function planTend(u, today) {
  const f = farmOf(u);
  if (!DAY.test(today) || !f.hands.length) return { ok: false, error: 'none' };
  let coins = Number(u?.coins) || 0, wage = 0, waters = 0, bugs = 0, worked = 0;
  const plots = f.plots.map((p) => (p ? { ...p } : null)), hands = f.hands.map((h) => ({ ...h })), broke = new Set();
  const start = addDays(today, -(FARM.maxScan - 1));
  for (let k = 0; k < FARM.maxScan; k++) {
    const d = addDays(start, k);
    hands.forEach((h, hi) => {
      if (broke.has(hi) || (h.from && d < h.from)) return;
      const mine = [];
      for (let i = hi * FARM.perHand; i < Math.min(plots.length, (hi + 1) * FARM.perHand); i++) {
        const p = plots[i];
        if (!p || (p.fw && p.fw >= d) || p.at > d || isRipe(p) || isVDead(p, d)) continue;
        mine.push(i);
      }
      if (!mine.length) return;
      const fresh = h.paid !== d;   // 같은 날 다시 열어 새 칸을 돌봐도 일당은 하루 한 번
      if (fresh && coins < FARM.wage) { broke.add(hi); return; }
      if (fresh) { coins -= FARM.wage; wage += FARM.wage; h.paid = d; h.days++; }
      worked++;
      const rate = handRate(handLevel(h));
      for (const i of mine) {
        const p = plots[i], v = vegOf(p.veg);
        if (vPestOf(p, d)) { p.clr = d; bugs++; }
        p.pts = Math.min(v.need, p.pts + rate); p.last = d; p.fw = d; waters++;
      }
    });
  }
  if (!worked && !broke.size) return { ok: false, error: 'idle' };
  return { ok: true, plots, hands, wage, waters, bugs, broke: broke.size > 0, worked };
}

// ── 계획(순수) ──
export function planBuyVeg(u, id, n = 1) {
  const v = vegOf(id), f = farmOf(u), have = f.seeds[id] ?? 0;
  n = Math.max(1, Math.min(10, nat(n)));
  if (!v) return { ok: false, error: 'unknown' };
  if (lvOf(f.xp) < v.lv) return { ok: false, error: 'locked' };
  if (have + n > FARM.seedMax) return { ok: false, error: 'full' };
  const price = v.price * n;
  if ((Number(u?.coins) || 0) < price) return { ok: false, error: 'coins' };
  return { ok: true, price, farm: { ...f, seeds: { ...f.seeds, [id]: have + n } } };
}
export function planPlantVeg(u, i, id, today, key = Math.random().toString(36).slice(2, 10)) {
  const f = farmOf(u);
  if (!vegOf(id) || !DAY.test(today) || i < 0 || i >= f.plots.length) return { ok: false, error: 'bad' };
  if (f.plots[i]) return { ok: false, error: 'taken' };
  if (!(f.seeds[id] > 0)) return { ok: false, error: 'noseed' };
  const plots = [...f.plots]; plots[i] = { veg: id, k: key, at: today, pts: 0, last: today, w: '', fw: '', clr: '' };
  const seeds = { ...f.seeds, [id]: f.seeds[id] - 1 }; if (!seeds[id]) delete seeds[id];
  return { ok: true, farm: { ...f, plots, seeds } };
}
export function planWaterVeg(u, i, today) {
  const f = farmOf(u), p = f.plots[i];
  if (!p || !DAY.test(today)) return { ok: false, error: 'empty' };
  if (isVDead(p, today)) return { ok: false, error: 'dead' };
  if (isRipe(p)) return { ok: false, error: 'ripe' };
  if (vPestOf(p, today)) return { ok: false, error: 'pest' };
  if (p.w === today) return { ok: false, error: 'done' };
  const before = vStageOf(p), v = vegOf(p.veg), revived = isVDry(p, today);
  const np = { ...p, pts: Math.min(v.need, p.pts + 1), last: today, w: today };
  const plots = [...f.plots]; plots[i] = np;
  return { ok: true, plots, plot: np, grew: vStageOf(np) > before, ripe: vStageOf(np) === 3, revived };
}
export function planCatchVeg(u, i, today) {
  const f = farmOf(u), p = f.plots[i];
  if (!p) return { ok: false, error: 'empty' };
  if (isVDead(p, today)) return { ok: false, error: 'dead' };
  if (!vPestOf(p, today)) return { ok: false, error: 'nopest' };
  const plots = [...f.plots]; plots[i] = { ...p, clr: today };
  return { ok: true, plots };
}
export function planPullVeg(u, i, today) {
  const f = farmOf(u), p = f.plots[i];
  if (!p) return { ok: false, error: 'empty' };
  if (!isVDead(p, today)) return { ok: false, error: 'alive' };
  const plots = [...f.plots]; plots[i] = null;
  return { ok: true, farm: { ...f, plots } };
}
export function planHarvestVeg(u, i) {
  const f = farmOf(u), p = f.plots[i];
  if (!p || !isRipe(p)) return { ok: false, error: 'notripe' };
  const v = vegOf(p.veg), have = f.inv[v.id] ?? 0, cap = invCap(f);
  if (have >= cap) return { ok: false, error: 'full' };
  const n = Math.min(v.yield, cap - have);
  const plots = [...f.plots]; plots[i] = null;
  return { ok: true, id: v.id, n, xp: v.need, first: !f.got[v.id], farm: { ...f, plots, inv: { ...f.inv, [v.id]: have + n }, xp: f.xp + v.need, got: { ...f.got, [v.id]: (f.got[v.id] ?? 0) + 1 } } };
}
export function planSell(u, id, n, today) {
  const f = farmOf(u), have = f.inv[id] ?? 0, unit = sellOf(id);
  if (!itemOf(id) || !DAY.test(today)) return { ok: false, error: 'bad' };
  if (!have) return { ok: false, error: 'none' };
  const used = f.sold.day === today ? f.sold.n : 0, room = Math.floor((FARM.sellCap - used) / unit);
  if (room <= 0) return { ok: false, error: 'cap' };
  const k = Math.max(1, Math.min(nat(n) || 1, have, room)), coin = k * unit;
  const inv = { ...f.inv, [id]: have - k }; if (!inv[id]) delete inv[id];
  return { ok: true, n: k, coin, farm: { ...f, inv, sold: { day: today, n: used + coin } } };
}
export const hirePrice = (u) => HIRE[farmOf(u).hands.length] ?? null;
export function planHire(u, today = '') {
  const f = farmOf(u), price = HIRE[f.hands.length];
  if (price === undefined || f.hands.length >= maxHandsOf(f)) return { ok: false, error: 'max' };
  if ((Number(u?.coins) || 0) < price) return { ok: false, error: 'coins' };
  return { ok: true, price, farm: { ...f, hands: [...f.hands, { days: 0, from: DAY.test(today) ? today : '' }] } };
}

// 땅 넓히기(텃밭·꽃밭·목장 공용 판정) — 장소 데이터 x(plots/pens·land·xp)로 다음 단계를 본다
export function planLand(x, kind, coins) {
  const step = LAND[kind][x.land];
  if (!step) return { ok: false, error: 'max' };
  if (lvOf(x.xp) < step.lv) return { ok: false, error: 'locked' };
  if ((Number(coins) || 0) < step.price) return { ok: false, error: 'coins' };
  return { ok: true, price: step.price, land: x.land + 1 };
}
export const nextLand = (x, kind) => LAND[kind][x.land] ?? null;
export function planLandFarm(u) {
  const f = farmOf(u), r = planLand(f, 'farm', u?.coins);
  if (!r.ok) return r;
  return { ...r, farm: { ...f, land: r.land, plots: [...f.plots, ...Array(FARM.cols).fill(null)] } };
}
export function planStore(u) {
  const f = farmOf(u), step = STORE[f.store + 1];
  if (!step) return { ok: false, error: 'max' };
  if (lvOf(f.xp) < step.lv) return { ok: false, error: 'locked' };
  if ((Number(u?.coins) || 0) < step.price) return { ok: false, error: 'coins' };
  return { ok: true, price: step.price, farm: { ...f, store: f.store + 1 } };
}

// ── 트랜잭션(전부 내 문서의 farm(+coins)만) ──
const readUser = async (tx, docRef, name) => { const snap = await tx.get(docRef); return (snap.exists() ? snap.data() ?? {} : {})[name] ?? null; };
const run = (db, docRef, me, plan, write) => runTransaction(db, async (tx) => {
  const u = await readUser(tx, docRef, me), p = plan(u);
  if (!p.ok) return p;
  tx.update(docRef, write(p));
  return { ...p, coins: (Number(u?.coins) || 0) + (p.coin ?? 0) - (p.price ?? 0) - (p.wage ?? 0) };
});
export const buyVegSeed = (db, docRef, me, id, n = 1) => run(db, docRef, me, (u) => planBuyVeg(u, id, n), (p) => ({ [`${me}.farm`]: p.farm, [`${me}.coins`]: increment(-p.price) }));
export const plantVeg = (db, docRef, me, i, id, today) => run(db, docRef, me, (u) => planPlantVeg(u, i, id, today), (p) => ({ [`${me}.farm`]: p.farm }));
export const waterVeg = (db, docRef, me, i, today) => run(db, docRef, me, (u) => planWaterVeg(u, i, today), (p) => ({ [`${me}.farm.plots`]: p.plots }));
export const catchVegPest = (db, docRef, me, i, today) => run(db, docRef, me, (u) => planCatchVeg(u, i, today), (p) => ({ [`${me}.farm.plots`]: p.plots }));
export const pullVeg = (db, docRef, me, i, today) => run(db, docRef, me, (u) => planPullVeg(u, i, today), (p) => ({ [`${me}.farm`]: p.farm }));
export const harvestVeg = (db, docRef, me, i) => run(db, docRef, me, (u) => planHarvestVeg(u, i), (p) => ({ [`${me}.farm`]: p.farm }));
export const sellCrop = (db, docRef, me, id, n, today) => run(db, docRef, me, (u) => planSell(u, id, n, today), (p) => ({ [`${me}.farm`]: p.farm, [`${me}.coins`]: increment(p.coin) }));
export const hireHand = (db, docRef, me, today) => run(db, docRef, me, (u) => planHire(u, today), (p) => ({ [`${me}.farm`]: p.farm, ...(p.price ? { [`${me}.coins`]: increment(-p.price) } : {}) }));
export const buyFarmLand = (db, docRef, me) => run(db, docRef, me, (u) => planLandFarm(u), (p) => ({ [`${me}.farm`]: p.farm, [`${me}.coins`]: increment(-p.price) }));
export const upgradeStore = (db, docRef, me) => run(db, docRef, me, (u) => planStore(u), (p) => ({ [`${me}.farm.store`]: p.farm.store, [`${me}.coins`]: increment(-p.price) }));
export const tendFarm = (db, docRef, me, today) => run(db, docRef, me, (u) => planTend(u, today), (p) => ({ [`${me}.farm.plots`]: p.plots, [`${me}.farm.hands`]: p.hands, ...(p.wage ? { [`${me}.coins`]: increment(-p.wage) } : {}) }));
