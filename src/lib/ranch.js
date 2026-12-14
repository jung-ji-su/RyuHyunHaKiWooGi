// 햄찌 목장(2026-12-09, 농장 2단계, 1.0.254) — 갈림길 표지판 → 목장. 우리 6칸에 동물을 사서 키운다(내 목장만).
// - 동물 6종: 닭·오리·돼지·양·염소·소. 산 날은 배부르다(fed = 산 날). 하루 한 번 밥(사료 또는 창고의 채소 하나).
// - 밥을 먹은 횟수(n)가 grow 이상이면 다 큰 동물 → 밥 먹을 때마다(every 번에 한 번) 생산물(달걀·우유·양털…)이 창고(farm.inv)에 쌓인다.
// - 굶은 날 = 마지막 밥 먹은 날부터 오늘까지. 1일부터 "배고파요" 말풍선, RANCH.starve(3)일이면 죽는다 → 묻어 주기(영혼이 하늘로).
// - 도축: 다 큰 동물만. 고기 meatN개가 창고로, 영혼이 하늘로 올라가는 연출(화면). 고기는 팔거나 3단계 주방 재료.
// - 목동: 60·130코인(최대 2명), 한 명이 우리 3칸을 맡아 날마다 밥을 준다(사료 먼저, 없으면 창고에서 제일 싼 채소). 일당 하루 3코인.
//   앱을 열 때 tendRanch 트랜잭션이 고용한 날 이후·최근 30일을 하루씩 정산한다(농부·정원사와 같은 방식). 밥이 없으면 그날은 못 준다.
// 저장 <유저>.ranch = { pens: [6 × 동물|null], feed: 사료 수, hands: [{ days, from, paid }] } — MONEY_KEYS. 생산물·고기는 <유저>.farm.inv.
//   동물 = { id, k(고유값), at(산 날), fed(마지막 밥 먹은 날), n(밥 먹은 횟수) }
// 전부 내 문서의 ranch·farm.inv·coins 트랜잭션(상대 문서 무변화).
import { runTransaction, increment } from 'firebase/firestore';
import { farmOf, VEG_IDS, sellOf, addDays, dayDiff, handLevel, lvOf, seedXp, invCap, landOf, planLand } from './farm.js';

export const ANIMALS = [
  { id: 'chicken', lv: 1, name: '닭', baby: '병아리', emoji: '🐔', price: 20, grow: 3, prod: 'egg', every: 1, meat: 'chicken_meat', meatN: 1, desc: '날마다 달걀을 하나씩 낳아요.' },
  { id: 'duck', lv: 2, name: '오리', baby: '아기 오리', emoji: '🦆', price: 25, grow: 3, prod: 'duck_egg', every: 1, meat: 'duck_meat', meatN: 1, desc: '꽥꽥! 오리알을 낳아요.' },
  { id: 'pig', lv: 3, name: '돼지', baby: '아기 돼지', emoji: '🐷', price: 55, grow: 4, prod: 'truffle', every: 3, meat: 'pork', meatN: 2, desc: '코로 킁킁, 사흘에 한 번 송로버섯을 찾아요.' },
  { id: 'sheep', lv: 4, name: '양', baby: '아기 양', emoji: '🐑', price: 65, grow: 4, prod: 'wool', every: 2, meat: 'mutton', meatN: 2, desc: '이틀에 한 번 복슬복슬 양털.' },
  { id: 'goat', lv: 3, name: '염소', baby: '아기 염소', emoji: '🐐', price: 55, grow: 4, prod: 'goat_milk', every: 1, meat: 'goat_meat', meatN: 2, desc: '메에~ 산양유를 짜요.' },
  { id: 'cow', lv: 5, name: '소', baby: '송아지', emoji: '🐄', price: 95, grow: 5, prod: 'milk', every: 1, meat: 'beef', meatN: 3, desc: '음매~ 날마다 우유 한 병.' },
];
export const animalOf = (id) => ANIMALS.find((a) => a.id === id) ?? null;
export const RANCH = { pens: 6, cols: 3, bagN: 5, bagPrice: 10, feedMax: 99, starve: 3, hire: [60, 130, 200, 280], perHand: 3, wage: 3, maxScan: 30 };
// 건물(농장 4단계, 1.0.264): 닭장 = 닭·오리, 외양간 = 돼지·양·염소·소를 몇 마리까지 키우나. Lv1 → 3마리, 올리려면 목장 레벨 + 코인.
// 이미 키우는 동물은 그대로 두고 새로 사기만 막는다. 저장 ranch.coop·ranch.barn(1~3, 없으면 1)
// bonus(2026-12-14): 그 건물 동물의 생산물이 bonus 번째마다 하나 더(Lv2 = 3번에 한 번, Lv3 = 2번에 한 번)
export const BUILDINGS = {
  coop: { name: '닭장', emoji: '🐔', steps: [{ cap: 3 }, { cap: 6, price: 200, lv: 2, bonus: 3 }, { cap: 9, price: 450, lv: 4, bonus: 2 }] },
  barn: { name: '외양간', emoji: '🐄', steps: [{ cap: 3 }, { cap: 6, price: 300, lv: 3, bonus: 3 }, { cap: 9, price: 650, lv: 5, bonus: 2 }] },
};
export const houseOf = (id) => (id === 'chicken' || id === 'duck' ? 'coop' : 'barn');
export const capOf = (r, b) => BUILDINGS[b].steps[r[b] - 1].cap;
export const bonusOf = (r, id) => { const b = houseOf(id); return BUILDINGS[b].steps[r[b] - 1].bonus ?? 0; };
export const countIn = (r, b) => r.pens.filter((a) => a && houseOf(a.id) === b).length;   // 묘비도 자리를 차지한다(묻어 주면 빈다)
export const HERDER_LOOKS = ['', '새내기 목동', '밀짚모자 목동', '멜빵바지 목동', '척척 목동', '황금 목동'];

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const nat = (v) => Math.max(0, Math.floor(Number(v) || 0));
const cleanPen = (a) => {
  if (!a || !animalOf(a.id) || !DAY.test(a.at)) return null;
  const help = typeof a.hb === 'string' && a.hb && DAY.test(a.hd) ? { hb: a.hb.slice(0, 12), hd: a.hd, ha: nat(a.ha) } : {};   // 상대가 준 밥(누가·날·시각)
  return { id: a.id, k: typeof a.k === 'string' ? a.k.slice(0, 12) : '', at: a.at, fed: DAY.test(a.fed) ? a.fed : a.at, n: nat(a.n), ...help };
};
export const ranchOf = (u) => {
  const r = u?.ranch ?? {}, raw = Array.isArray(r.pens) ? r.pens : [], land = landOf(r.land, 'ranch');
  const pens = Array.from({ length: RANCH.pens + land * RANCH.cols }, (_, i) => cleanPen(raw[i]));
  const bl = (v) => Math.min(3, Math.max(1, nat(v) || 1));
  return {
    pens, land, coop: bl(r.coop), barn: bl(r.barn), got: Object.fromEntries(ANIMALS.filter((a) => nat(r.got?.[a.id]) > 0).map((a) => [a.id, nat(r.got[a.id])])),   // got = 다 키운 동물(도감)
    xp: seedXp(r.xp, pens.map((a) => a && animalOf(a.id).lv)),   // 농장 레벨(1.0.262): 밥 한 끼 +1 · 도축 +자란 날 수
    feed: Math.min(RANCH.feedMax, nat(r.feed)),
    hands: (Array.isArray(r.hands) ? r.hands : []).slice(0, pens.length / RANCH.perHand).map((h) => ({ days: nat(h?.days), from: DAY.test(h?.from) ? h.from : '', paid: DAY.test(h?.paid) ? h.paid : '' })),
  };
};

// ── 상태(순수) ──
export const hungryDays = (a, today) => (a && DAY.test(today) ? Math.max(0, dayDiff(a.fed, today)) : 0);
export const isStarved = (a, today) => !!a && hungryDays(a, today) >= RANCH.starve;
export const isAdult = (a) => !!a && a.n >= (animalOf(a.id)?.grow ?? 99);
export const fedToday = (a, today) => !!a && a.fed === today;
export const lifeLeft = (a, today) => Math.max(0, RANCH.starve - hungryDays(a, today));   // 남은 날(♥)
export const herderOfPen = (i) => Math.floor(i / RANCH.perHand);
export const rCovered = (r, i) => herderOfPen(i) < r.hands.length;
export const maxHerders = (r) => r.pens.length / RANCH.perHand;

// 먹이기 공통: 밥 횟수 +1, 다 큰 동물이면 every 번에 한 번 생산물(건물 bonus 번째마다 +1). pn = 들어간 개수
const eat = (a, d, inv, cap, bonus = 0) => {
  const s = animalOf(a.id), adult = isAdult(a), na = { ...a, fed: d, n: a.n + 1 };
  let prod = null, pn = 0;
  if (adult && (a.n - s.grow) % s.every === 0 && (inv[s.prod] ?? 0) < cap) {
    const k = (a.n - s.grow) / s.every + 1, want = bonus && k % bonus === 0 ? 2 : 1;
    pn = Math.min(want, cap - (inv[s.prod] ?? 0)); inv[s.prod] = (inv[s.prod] ?? 0) + pn; prod = s.prod;
  }
  return { na, prod, pn, grew: !adult && isAdult(na) };
};
// 먹이: 'feed'(사료) 또는 창고의 채소 id. 목동은 사료 먼저, 없으면 제일 싼 채소
const cheapestVeg = (inv) => VEG_IDS.filter((id) => inv[id] > 0).sort((a, b) => sellOf(a) - sellOf(b))[0] ?? null;

// ── 계획(순수) ──
export function planBuyAnimal(u, id, today, key = Math.random().toString(36).slice(2, 10)) {
  const s = animalOf(id), r = ranchOf(u);
  if (!s || !DAY.test(today)) return { ok: false, error: 'bad' };
  if (lvOf(r.xp) < s.lv) return { ok: false, error: 'locked' };
  const i = r.pens.findIndex((p) => !p);
  if (i < 0) return { ok: false, error: 'full' };
  const b = houseOf(id);
  if (countIn(r, b) >= capOf(r, b)) return { ok: false, error: b };
  if ((Number(u?.coins) || 0) < s.price) return { ok: false, error: 'coins' };
  const pens = [...r.pens]; pens[i] = { id, k: key, at: today, fed: today, n: 0 };
  return { ok: true, i, price: s.price, ranch: { ...r, pens } };
}
export function planBuyFeed(u) {
  const r = ranchOf(u);
  if (r.feed + RANCH.bagN > RANCH.feedMax) return { ok: false, error: 'full' };
  if ((Number(u?.coins) || 0) < RANCH.bagPrice) return { ok: false, error: 'coins' };
  return { ok: true, price: RANCH.bagPrice, ranch: { ...r, feed: r.feed + RANCH.bagN } };
}
export function planFeed(u, i, food, today) {
  const r = ranchOf(u), f = farmOf(u), a = r.pens[i];
  if (!a || !DAY.test(today)) return { ok: false, error: 'empty' };
  if (isStarved(a, today)) return { ok: false, error: 'dead' };
  if (fedToday(a, today)) return { ok: false, error: 'done' };
  let feed = r.feed; const inv = { ...f.inv };
  if (food === 'feed') { if (feed < 1) return { ok: false, error: 'nofood' }; feed--; }
  else { if (!VEG_IDS.includes(food) || !(inv[food] > 0)) return { ok: false, error: 'nofood' }; inv[food]--; if (!inv[food]) delete inv[food]; }
  const { na, prod, pn, grew } = eat(a, today, inv, invCap(f), bonusOf(r, a.id));
  const pens = [...r.pens]; pens[i] = na;
  const got = grew ? { ...r.got, [a.id]: (r.got[a.id] ?? 0) + 1 } : r.got;
  return { ok: true, prod, pn, grew, first: grew && !r.got[a.id], animal: na, ranch: { ...r, pens, feed, xp: r.xp + 1, got }, inv };
}
export function planButcher(u, i, today) {
  const r = ranchOf(u), f = farmOf(u), a = r.pens[i];
  if (!a) return { ok: false, error: 'empty' };
  if (isStarved(a, today)) return { ok: false, error: 'dead' };
  if (!isAdult(a)) return { ok: false, error: 'baby' };
  const s = animalOf(a.id), inv = { ...f.inv }, have = inv[s.meat] ?? 0;
  if (have >= invCap(f)) return { ok: false, error: 'invfull' };
  const n = Math.min(s.meatN, invCap(f) - have); inv[s.meat] = have + n;
  const pens = [...r.pens]; pens[i] = null;
  return { ok: true, id: a.id, meat: s.meat, n, ranch: { ...r, pens, xp: r.xp + s.grow }, inv };
}
export function planBury(u, i, today) {
  const r = ranchOf(u), a = r.pens[i];
  if (!a) return { ok: false, error: 'empty' };
  if (!isStarved(a, today)) return { ok: false, error: 'alive' };
  const pens = [...r.pens]; pens[i] = null;
  return { ok: true, id: a.id, ranch: { ...r, pens } };
}
export function planHireHerder(u, today = '') {
  const r = ranchOf(u), price = RANCH.hire[r.hands.length];
  if (price === undefined || r.hands.length >= maxHerders(r)) return { ok: false, error: 'max' };
  if ((Number(u?.coins) || 0) < price) return { ok: false, error: 'coins' };
  return { ok: true, price, ranch: { ...r, hands: [...r.hands, { days: 0, from: DAY.test(today) ? today : '' }] } };
}
// 목동 정산: 하루씩 — 맡은 우리의 산(굶어 죽지 않은) 동물 중 그날 아직 안 먹은 동물에게 밥. 밥이 하나라도 들어간 날만 일당.
// 밥 = 사료 → (사료가 없으면) 코인으로 사료 한 봉지 사기 → (코인도 모자라면) 창고의 제일 싼 채소. bought = 산 봉지 수
export function planTendRanch(u, today) {
  const r = ranchOf(u), f = farmOf(u);
  if (!DAY.test(today) || !r.hands.length) return { ok: false, error: 'none' };
  let coins = Number(u?.coins) || 0, feed = r.feed, wage = 0, meals = 0, prods = 0, worked = 0, hungry = 0, bought = 0;
  const pens = r.pens.map((a) => (a ? { ...a } : null)), hands = r.hands.map((h) => ({ ...h })), inv = { ...f.inv }, broke = new Set(), got = { ...r.got }, cap = invCap(f);
  const start = addDays(today, -(RANCH.maxScan - 1));
  for (let k = 0; k < RANCH.maxScan; k++) {
    const d = addDays(start, k);
    hands.forEach((h, hi) => {
      if (broke.has(hi) || (h.from && d < h.from)) return;
      const mine = [];
      for (let i = hi * RANCH.perHand; i < Math.min(pens.length, (hi + 1) * RANCH.perHand); i++) {
        const a = pens[i];
        if (!a || a.at > d || a.fed >= d || isStarved(a, d)) continue;
        mine.push(i);
      }
      if (!mine.length) return;
      const fresh = h.paid !== d;
      if (fresh && coins < RANCH.wage) { broke.add(hi); return; }
      if (feed < 1 && coins - (fresh ? RANCH.wage : 0) < RANCH.bagPrice && !cheapestVeg(inv)) { hungry++; return; }
      if (fresh) { coins -= RANCH.wage; wage += RANCH.wage; h.paid = d; h.days++; }
      worked++;
      for (const i of mine) {
        if (feed < 1 && coins >= RANCH.bagPrice) { coins -= RANCH.bagPrice; feed += RANCH.bagN; bought++; }
        if (feed > 0) feed--;
        else { const v = cheapestVeg(inv); if (!v) { hungry++; break; } inv[v]--; if (!inv[v]) delete inv[v]; }
        const e = eat(pens[i], d, inv, cap, bonusOf(r, pens[i].id)); pens[i] = e.na; meals++; prods += e.pn; if (e.grew) got[e.na.id] = (got[e.na.id] ?? 0) + 1;
      }
    });
  }
  if (!worked && !broke.size) return { ok: false, error: 'idle', hungry };
  return { ok: true, pens, hands, feed, inv, wage, meals, prods, hungry, broke: broke.size > 0, worked, xp: r.xp + meals, got, bought, feedCost: bought * RANCH.bagPrice };
}
// 상대 목장 보기(2026-12-14): 주인이 아직 안 연 날의 목동 정산까지 반영한 모습(순수 계산, 저장 안 함)
export const ranchView = (u, today) => { const r = ranchOf(u), t = planTendRanch(u, today); return t.ok ? { ...r, pens: t.pens, hands: t.hands, feed: t.feed, xp: t.xp } : r; };
// 상대 동물 밥 주기(무료): 내 사료·코인·채소도, 주인의 사료도 안 쓴다. 주인이 직접 준 것처럼 밥 횟수·생산물·경험치가 주인에게.
// 살았는지·오늘 먹었는지는 목동 정산까지 반영한 모습(ranchView)으로 판단하고, 그 동물 칸만 바꾼다(다른 칸·사료·목동은 주인이 열 때 정산).
export function planHelpFeed(u, i, today, by, now = 0) {
  const r = ranchOf(u), f = farmOf(u), a = ranchView(u, today).pens[i];
  if (!a || !DAY.test(today) || !by) return { ok: false, error: 'empty' };
  if (isStarved(a, today)) return { ok: false, error: 'dead' };
  if (fedToday(a, today)) return { ok: false, error: 'done' };
  const inv = { ...f.inv }, { na, prod, pn, grew } = eat(a, today, inv, invCap(f), bonusOf(r, a.id));
  const pens = [...r.pens]; pens[i] = { ...na, hb: by, hd: today, ha: nat(now) };
  const got = grew ? { ...r.got, [a.id]: (r.got[a.id] ?? 0) + 1 } : r.got;
  return { ok: true, prod, pn, grew, animal: pens[i], pens, inv, xp: r.xp + 1, got };
}
// 주인이 볼 "상대가 밥 줬어요": seen(ms) 이후 상대가 준 밥 수
export const helpsSince = (r, me, seen) => r.pens.filter((a) => a?.hb && a.hb !== me && a.ha > seen).length;

// 땅 넓히기(우리 한 줄 3칸) · 건물 올리기
export function planLandRanch(u) {
  const r = ranchOf(u), x = planLand(r, 'ranch', u?.coins);
  if (!x.ok) return x;
  return { ...x, ranch: { ...r, land: x.land, pens: [...r.pens, ...Array(RANCH.cols).fill(null)] } };
}
export function planBuild(u, b) {
  const r = ranchOf(u), step = BUILDINGS[b]?.steps[r[b]];
  if (!BUILDINGS[b]) return { ok: false, error: 'bad' };
  if (!step) return { ok: false, error: 'max' };
  if (lvOf(r.xp) < step.lv) return { ok: false, error: 'locked' };
  if ((Number(u?.coins) || 0) < step.price) return { ok: false, error: 'coins' };
  return { ok: true, price: step.price, ranch: { ...r, [b]: r[b] + 1 } };
}

// ── 트랜잭션(내 문서의 ranch·farm.inv·coins만) ──
const readUser = async (tx, docRef, name) => { const snap = await tx.get(docRef); return (snap.exists() ? snap.data() ?? {} : {})[name] ?? null; };
const run = (db, docRef, me, plan, write) => runTransaction(db, async (tx) => {
  const u = await readUser(tx, docRef, me), p = plan(u);
  if (!p.ok) return p;
  tx.update(docRef, write(p));
  return { ...p, coins: (Number(u?.coins) || 0) - (p.price ?? 0) - (p.wage ?? 0) - (p.feedCost ?? 0) };
});
const R = (me, p) => ({ [`${me}.ranch`]: p.ranch });
export const buyAnimal = (db, docRef, me, id, today) => run(db, docRef, me, (u) => planBuyAnimal(u, id, today), (p) => ({ ...R(me, p), [`${me}.coins`]: increment(-p.price) }));
export const buyFeed = (db, docRef, me) => run(db, docRef, me, (u) => planBuyFeed(u), (p) => ({ ...R(me, p), [`${me}.coins`]: increment(-p.price) }));
export const feedAnimal = (db, docRef, me, i, food, today) => run(db, docRef, me, (u) => planFeed(u, i, food, today), (p) => ({ ...R(me, p), [`${me}.farm.inv`]: p.inv }));
export const butcherAnimal = (db, docRef, me, i, today) => run(db, docRef, me, (u) => planButcher(u, i, today), (p) => ({ ...R(me, p), [`${me}.farm.inv`]: p.inv }));
export const buryAnimal = (db, docRef, me, i, today) => run(db, docRef, me, (u) => planBury(u, i, today), (p) => R(me, p));
export const hireHerder = (db, docRef, me, today) => run(db, docRef, me, (u) => planHireHerder(u, today), (p) => ({ ...R(me, p), [`${me}.coins`]: increment(-p.price) }));
export const tendRanch = (db, docRef, me, today) => run(db, docRef, me, (u) => planTendRanch(u, today),
  (p) => ({ [`${me}.ranch.pens`]: p.pens, [`${me}.ranch.hands`]: p.hands, [`${me}.ranch.feed`]: p.feed, [`${me}.ranch.xp`]: p.xp, [`${me}.ranch.got`]: p.got, [`${me}.farm.inv`]: p.inv, ...(p.wage + p.feedCost ? { [`${me}.coins`]: increment(-(p.wage + p.feedCost)) } : {}) }));
export const buyRanchLand = (db, docRef, me) => run(db, docRef, me, (u) => planLandRanch(u), (p) => ({ ...R(me, p), [`${me}.coins`]: increment(-p.price) }));
export const buildUp = (db, docRef, me, b) => run(db, docRef, me, (u) => planBuild(u, b), (p) => ({ [`${me}.ranch.${b}`]: p.ranch[b], [`${me}.coins`]: increment(-p.price) }));
// 상대 동물 밥 주기: 상대 문서의 ranch.pens·ranch.xp·ranch.got(+생산물이면 farm.inv)만. 내 문서 무변화
export const helpFeed = (db, docRef, owner, me, i, today) => runTransaction(db, async (tx) => {
  const u = await readUser(tx, docRef, owner), p = planHelpFeed(u, i, today, me, Date.now());
  if (!p.ok) return p;
  tx.update(docRef, { [`${owner}.ranch.pens`]: p.pens, [`${owner}.ranch.xp`]: p.xp, [`${owner}.ranch.got`]: p.got, ...(p.pn ? { [`${owner}.farm.inv`]: p.inv } : {}) });
  return p;
});
export { handLevel };
