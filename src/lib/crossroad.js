// 농장 갈림길 허브(2026-12-10, 1.0.265) — 떠돌이 상인 · 길 위 줍기 · 배달 의뢰 · 농장 알림 깃발 · 길손(동물 친구).
// 보상은 일부러 작게(농장 수입이 이미 크다): 줍기 하루 6번, 길손 선물 하루 3번, 배달 하루 1번, 상인 물건은 하루 한 번씩.
// 날짜(KST 'YYYY-MM-DD')와 이름으로 정해지는 순수 계산 + 내 문서 트랜잭션. 저장 <유저>.road = { day, pick, gift, buy[], dd } — MONEY_KEYS.
//   day = 아래 카운터의 날짜(바뀌면 0부터) · pick = 오늘 주운 수 · gift = 오늘 길손 선물 수 · buy = 오늘 상인에게 산 물건 id · dd = 배달을 마친 날
//   qd = 이장님 부탁을 마친 날 · met = 만난 길손 id(방문객 도감, 날이 바뀌어도 남음) — 2단계(1.0.266)
import { runTransaction, increment } from 'firebase/firestore';
import { VEGGIES, GOODS, FARM, farmOf, lvOf, valueOf, vegOf, goodOf, isRipe, isVDry, isVDead, vPestOf, invCap } from './farm.js';
import { SEEDS, GARDEN, gardenOf, stageOf, isDry, isDead, pestOf, scareOf, hash01 } from './garden.js';
import { ANIMALS, RANCH, ranchOf, hungryDays } from './ranch.js';
import { basePrice } from './priceBase.js';

export const ROAD = { pickCap: 6, giftCap: 3, merchantP: 0.35 };
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const nat = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Math.floor(Number(v)) : 0);

export const roadOf = (u, today) => {
  const r = u?.road ?? {}, same = DAY.test(r.day) && r.day === today;
  return { day: today, pick: same ? Math.min(99, nat(r.pick)) : 0, gift: same ? Math.min(99, nat(r.gift)) : 0, buy: same && Array.isArray(r.buy) ? r.buy.filter((s) => typeof s === 'string').slice(0, 9) : [], dd: DAY.test(r.dd) ? r.dd : '', qd: DAY.test(r.qd) ? r.qd : '', met: Array.isArray(r.met) ? r.met.filter((id) => VIS_IDS.includes(id)) : [] };
};

// ── 떠돌이 상인: 열흘에 서너 번, 그날 하루만. 둘 다 같은 날 같은 물건(날짜만으로 정함), 값·묶음은 내 레벨에 맞춰서 ──
const pick = (arr, r) => arr[Math.min(arr.length - 1, Math.floor(r * arr.length))];
export const merchantHere = (today) => DAY.test(today) && hash01(`merchant|${today}`) < ROAD.merchantP;
export function merchantOf(u, today) {
  if (!merchantHere(today)) return null;
  const f = farmOf(u), g = gardenOf(u), fl = lvOf(f.xp), gl = lvOf(g.xp);
  const veg = pick(VEGGIES.filter((v) => v.lv <= fl), hash01(`mv|${today}`)), flo = pick(SEEDS.filter((s) => !s.hybrid && s.lv <= gl), hash01(`mf|${today}`));
  const rare = VEGGIES.filter((v) => v.lv === fl + 1);   // 아직 못 사는 다음 레벨 씨앗 한 알(비싸게)
  const deals = [
    { id: 'veg', kind: 'veg', item: veg.id, n: 3, price: Math.round(basePrice(veg) * 3 * 0.7) },
    { id: 'flower', kind: 'flower', item: flo.id, n: 2, price: Math.round(basePrice(flo) * 2 * 0.7) },
    rare.length ? { id: 'rare', kind: 'veg', item: pick(rare, hash01(`mr|${today}`)).id, n: 1, price: Math.round(basePrice(pick(rare, hash01(`mr|${today}`))) * 2), rare: true }
      : { id: 'feed', kind: 'feed', item: 'feed', n: 5, price: 7 },
  ];
  return { deals };
}
export const dealName = (d) => (d.kind === 'veg' ? `${vegOf(d.item).name} 씨앗` : d.kind === 'flower' ? `${SEEDS.find((s) => s.id === d.item).name} 씨앗` : '사료');

// 물건 넣기(씨앗·사료·코인) — 상한을 넘으면 null
function give(u, kind, item, n) {
  if (kind === 'coin') return { coin: n };
  if (kind === 'veg') { const s = { ...(farmOf(u).seeds) }; if ((s[item] ?? 0) + n > FARM.seedMax) return null; s[item] = (s[item] ?? 0) + n; return { seeds: s }; }
  if (kind === 'flower') { const s = { ...(gardenOf(u).seeds) }; if ((s[item] ?? 0) + n > GARDEN.seedMax) return null; s[item] = (s[item] ?? 0) + n; return { gseeds: s }; }
  if (kind === 'feed') { const f = ranchOf(u).feed; if (f + n > RANCH.feedMax) return null; return { feed: f + n }; }
  return null;
}

export function planDeal(u, id, today) {
  const m = merchantOf(u, today), d = m?.deals.find((x) => x.id === id);
  if (!d) return { ok: false, error: 'gone' };
  const r = roadOf(u, today);
  if (r.buy.includes(id)) return { ok: false, error: 'sold' };
  if ((Number(u?.coins) || 0) < d.price) return { ok: false, error: 'coins' };
  const g = give(u, d.kind, d.item, d.n);
  if (!g) return { ok: false, error: 'full' };
  return { ok: true, price: d.price, ...g, road: { ...r, buy: [...r.buy, id] }, deal: d };
}

// ── 길 위 줍기: 화면을 보는 동안 가끔 반짝(나오는 때는 화면이 정함), 주우면 코인 1~2 · 씨앗 1 · 도토리(사료 1). 하루 6번 ──
export const PICKS = ['coin', 'coin', 'coin', 'seed', 'acorn', 'acorn'];
export function planPick(u, kind, today, rnd = Math.random()) {
  const r = roadOf(u, today);
  if (r.pick >= ROAD.pickCap) return { ok: false, error: 'cap' };
  const fl = lvOf(farmOf(u).xp);
  const got = kind === 'coin' ? { kind: 'coin', item: 'coin', n: rnd < 0.7 ? 1 : 2 }
    : kind === 'seed' ? { kind: 'veg', item: pick(VEGGIES.filter((v) => v.lv <= fl), rnd).id, n: 1 }
      : { kind: 'feed', item: 'feed', n: 1 };
  const g = give(u, got.kind, got.item, got.n) ?? { coin: 1 };   // 꽉 찼으면 코인 1
  return { ok: true, ...g, got: g.coin ? { kind: 'coin', item: 'coin', n: g.coin } : got, road: { ...r, pick: r.pick + 1 } };
}

// ── 길손(동물 친구): 가끔 지나가고, 누르면 작은 선물(하루 3번). 처음 만나면 방문객 도감에 남는다 ──
// tods = 나오는 시간대(daylight.todOf), w = 나오는 무게(작을수록 드묾)
export const VISITORS = [
  { id: 'fox', name: '여우', tods: ['morning', 'day', 'evening'], w: 3 },
  { id: 'rabbit', name: '토끼', tods: ['morning', 'day'], w: 3 },
  { id: 'cat', name: '고양이', tods: ['morning', 'day', 'evening', 'night'], w: 2 },
  { id: 'squirrel', name: '다람쥐', tods: ['morning', 'day'], w: 2 },
  { id: 'deer', name: '아기 사슴', tods: ['morning'], w: 0.6 },
  { id: 'hedgehog', name: '고슴도치', tods: ['evening', 'night'], w: 2 },
  { id: 'raccoon', name: '너구리', tods: ['night'], w: 2 },
  { id: 'owl', name: '부엉이', tods: ['night'], w: 0.6 },
];
const VIS_IDS = VISITORS.map((v) => v.id);
export const visitorOf = (id) => VISITORS.find((v) => v.id === id);
export function visitorFor(tod, rnd = Math.random()) {   // 이 시간대에 나올 길손 하나(무게대로)
  const list = VISITORS.filter((v) => v.tods.includes(tod)), sum = list.reduce((a, v) => a + v.w, 0);
  let t = rnd * sum;
  for (const v of list) { t -= v.w; if (t < 0) return v.id; }
  return list[list.length - 1].id;
}
export function planGift(u, who, today, rnd = Math.random()) {
  if (!VIS_IDS.includes(who)) return { ok: false, error: 'who' };
  const r = roadOf(u, today), met = r.met.includes(who) ? r.met : [...r.met, who];
  if (r.gift >= ROAD.giftCap) return met === r.met ? { ok: false, error: 'cap' } : { ok: true, road: { ...r, met }, first: true };
  const kind = rnd < 0.55 ? 'coin' : rnd < 0.8 ? 'seed' : 'acorn';
  const p = planPick({ ...u, road: { ...r, pick: 0 } }, kind, today, (rnd * 7) % 1);
  return { ...p, road: { ...r, gift: r.gift + 1, met }, first: met !== r.met };
}

// ── 이장님 부탁: 하루 한 가지(오늘 갈림길에서 하는 일). 다 하면 코인 6 + 선물 상자(씨앗·사료) ──
export const QUESTS = [
  { id: 'pick', n: 3, emoji: '✨', name: '줍기' },
  { id: 'gift', n: 2, emoji: '🐾', name: '길손 만나기' },
  { id: 'deliver', n: 1, emoji: '📮', name: '배달' },
  { id: 'buy', n: 1, emoji: '🛒', name: '상인 물건 사기' },
];
export function questOf(u, me, today) {
  const list = QUESTS.filter((q) => q.id !== 'buy' || merchantHere(today)), q = pick(list, hash01(`chief|${me}|${today}`)), r = roadOf(u, today);
  const have = q.id === 'pick' ? r.pick : q.id === 'gift' ? r.gift : q.id === 'deliver' ? (r.dd === today ? 1 : 0) : r.buy.length;
  return { ...q, have: Math.min(q.n, have), ready: have >= q.n, done: r.qd === today };
}
export function planQuest(u, me, today, rnd = Math.random()) {
  const q = questOf(u, me, today);
  if (q.done) return { ok: false, error: 'done' };
  if (!q.ready) return { ok: false, error: 'not_yet' };
  const fl = lvOf(farmOf(u).xp), gl = lvOf(gardenOf(u).xp);
  const box = rnd < 0.45 ? { kind: 'veg', item: pick(VEGGIES.filter((v) => v.lv <= fl), (rnd * 13) % 1).id, n: 2 }
    : rnd < 0.75 ? { kind: 'flower', item: pick(SEEDS.filter((s) => !s.hybrid && s.lv <= gl), (rnd * 17) % 1).id, n: 1 }
      : { kind: 'feed', item: 'feed', n: 3 };
  const g = give(u, box.kind, box.item, box.n);
  return { ok: true, ...(g ?? {}), coin: g ? 6 : 8, box: g ? box : { kind: 'coin', item: 'coin', n: 2 }, road: { ...roadOf(u, today), qd: today } };   // 상자 칸이 꽉 찼으면 코인 2 더
}

// ── 배달 의뢰: 하루 한 장. 내 레벨로 키울 수 있는 채소·목장 물건 중 하나를 몇 개. 갖다주면 재료값의 1.25배 + 2코인, 그 장소 경험치 +3 ──
const GOOD_FROM = Object.fromEntries(ANIMALS.map((a) => [a.prod, a]));
export function orderOf(u, me, today) {
  const fl = lvOf(farmOf(u).xp), rl = lvOf(ranchOf(u).xp), r = hash01(`deliv|${me}|${today}`);
  const list = [...VEGGIES.filter((v) => v.lv <= fl).map((v) => ({ id: v.id, n: v.yield >= 3 ? 3 : 2, place: 'farm' })),
    ...GOODS.filter((g) => GOOD_FROM[g.id] && GOOD_FROM[g.id].lv <= rl).map((g) => ({ id: g.id, n: g.value >= 10 ? 1 : 2, place: 'ranch' }))];
  const o = pick(list, r);
  return { ...o, coin: Math.round(valueOf(o.id) * o.n * 1.25) + 2, xp: 3 };
}
export const orderDone = (u, today) => roadOf(u, today).dd === today;
export function planDeliver(u, me, today) {
  if (orderDone(u, today)) return { ok: false, error: 'done' };
  const o = orderOf(u, me, today), f = farmOf(u);
  if ((f.inv[o.id] ?? 0) < o.n) return { ok: false, error: 'short' };
  const inv = { ...f.inv, [o.id]: f.inv[o.id] - o.n };
  if (!inv[o.id]) delete inv[o.id];
  const xp = o.place === 'farm' ? { farmXp: f.xp + o.xp } : { ranchXp: ranchOf(u).xp + o.xp };
  return { ok: true, coin: o.coin, inv, ...xp, order: o, road: { ...roadOf(u, today), dd: today } };
}
export const itemName = (id) => vegOf(id)?.name ?? goodOf(id)?.name ?? id;
export { invCap };

// ── 농장 알림 깃발: 'care'(시든 꽃·마른 밭·벌레·배고픈 동물·죽음) > 'ripe'(수확할 것) > null ──
export function flagsOf(u, today) {
  const f = farmOf(u), g = gardenOf(u), rn = ranchOf(u), sc = scareOf(g);
  const veg = f.plots.some((p) => p && (isVDead(p, today) || (!isRipe(p) && (isVDry(p, today) || vPestOf(p, today))))) ? 'care' : f.plots.some((p) => p && isRipe(p)) ? 'ripe' : null;
  const flower = g.plots.some((p) => p && (isDead(p, today, sc) || isDry(p, today) || (stageOf(p) < 3 && pestOf(p, today, sc)))) ? 'care' : g.plots.some((p) => p && stageOf(p) === 3) ? 'ripe' : null;
  const ranch = rn.pens.some((a) => a && hungryDays(a, today) >= 1) ? 'care' : null;
  return { flower, veg, ranch };
}

// ── 트랜잭션(내 문서의 road·coins·farm.seeds·farm.inv·farm.xp·garden.seeds·ranch.feed·ranch.xp만) ──
const writeOf = (me, p) => ({
  [`${me}.road`]: p.road,
  ...(p.coin ? { [`${me}.coins`]: increment(p.coin) } : {}),
  ...(p.price ? { [`${me}.coins`]: increment(-p.price) } : {}),
  ...(p.seeds ? { [`${me}.farm.seeds`]: p.seeds } : {}),
  ...(p.gseeds ? { [`${me}.garden.seeds`]: p.gseeds } : {}),
  ...(p.feed !== undefined ? { [`${me}.ranch.feed`]: p.feed } : {}),
  ...(p.inv ? { [`${me}.farm.inv`]: p.inv } : {}),
  ...(p.farmXp !== undefined ? { [`${me}.farm.xp`]: p.farmXp } : {}),
  ...(p.ranchXp !== undefined ? { [`${me}.ranch.xp`]: p.ranchXp } : {}),
});
const run = (db, docRef, me, plan) => runTransaction(db, async (tx) => {
  const snap = await tx.get(docRef), u = (snap.exists() ? snap.data() ?? {} : {})[me] ?? {}, p = plan(u);
  if (!p.ok) return p;
  tx.update(docRef, writeOf(me, p));
  return { ...p, coins: (Number(u.coins) || 0) + (p.coin ?? 0) - (p.price ?? 0) };
});
export const buyDeal = (db, docRef, me, id, today) => run(db, docRef, me, (u) => planDeal(u, id, today));
export const pickUp = (db, docRef, me, kind, today) => run(db, docRef, me, (u) => planPick(u, kind, today));
export const takeGift = (db, docRef, me, who, today) => run(db, docRef, me, (u) => planGift(u, who, today));
export const deliver = (db, docRef, me, today) => run(db, docRef, me, (u) => planDeliver(u, me, today));
export const finishQuest = (db, docRef, me, today) => run(db, docRef, me, (u) => planQuest(u, me, today));

// 화면(onPatch)에 넘길 내 문서 조각 — 트랜잭션이 쓴 것과 같은 값
export function patchOf(md, p) {
  const out = { road: p.road, ...(p.coins !== undefined ? { coins: p.coins } : {}) };
  if (p.seeds || p.inv || p.farmXp !== undefined) out.farm = { ...(md?.farm ?? {}), ...(p.seeds ? { seeds: p.seeds } : {}), ...(p.inv ? { inv: p.inv } : {}), ...(p.farmXp !== undefined ? { xp: p.farmXp } : {}) };
  if (p.gseeds) out.garden = { ...(md?.garden ?? {}), seeds: p.gseeds };
  if (p.feed !== undefined || p.ranchXp !== undefined) out.ranch = { ...(md?.ranch ?? {}), ...(p.feed !== undefined ? { feed: p.feed } : {}), ...(p.ranchXp !== undefined ? { xp: p.ranchXp } : {}) };
  return out;
}
