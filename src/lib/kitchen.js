// 햄찌 지하 주방(2026-12-09, 농장 3단계, 1.0.255) — 미니룸 바닥 구멍 → 계단 → 지하 주방.
// - 레시피 20종: 재료는 창고(farm.inv: 텃밭 채소 + 목장 생산물·고기). 레시피를 누르면 재료·보유 개수(모자라면 빨강)·구하는 곳.
// - 요리 값(dishValue) = 재료 값 합 × 2.7 + 수고(work) × 2 — 재료비의 약 3배(재료 20코인 → 약 60코인, 1.0.260). 요리하면 접시(kitchen.dishes)에 쌓인다(종류마다 30).
// - 먹기: 요리 값만큼 코인, 하루 KITCHEN.eatCap접시까지(접시 수 상한이라 비싼 요리도 제값). 상한을 넘겨도 먹을 수는 있다(배불러서 코인 0).
// - 선물: 내 접시 하나를 상대에게(보내는 사람 하루 3번, 상대 대기 최대 10). 받은 음식을 먹으면 요리 값 × 1.5(선물 보너스), 하루 giftCap접시까지 따로.
//   상대 문서에는 <상대>.kitchen.gifts 한 필드만 쓴다(그 외 무변화). 주인의 쓰기는 늘 kitchen 하위 필드 단위(gifts를 덮지 않게).
// - 요리사: 80·160코인(최대 2명). 앱을 열 때 tendKitchen이 고용한 날 이후·최근 30일을 하루씩 — 단골 메뉴(order)가 되면 그것, 아니면 지금 만들 수 있는
//   제일 비싼 요리를 하루 1접시(Lv4부터 2접시). 만든 날만 일당 4코인, 코인이 모자라면 그날부터 쉼. 레벨은 농부 규칙(handLevel).
// 저장 <유저>.kitchen = { dishes{id:n}, gifts[{k, id, from, at}], ate{day,n}, gate{day,n}(먹은 접시 수 — 1.0.259까지의 eat·geat는 코인 합이라 안 씀), sent{day,n}, hands[], order, cooked{id:n} } — MONEY_KEYS.
import { runTransaction, increment } from 'firebase/firestore';
import { farmOf, FARM, vegOf, goodOf, itemOf, valueOf, addDays, handLevel, handRate } from './farm.js';
import { ANIMALS } from './ranch.js';

export const RECIPES = [
  { id: 'baked_sp', name: '군고구마', emoji: '🍠', ing: { sweet_potato: 2 }, work: 1, desc: '호호 불어 먹는 달달 군고구마.' },
  { id: 'fried_egg', name: '달걀 프라이', emoji: '🍳', ing: { egg: 1 }, work: 1, desc: '노른자 톡! 반숙 프라이.' },
  { id: 'potato_pancake', name: '감자전', emoji: '🥞', ing: { potato: 2, onion: 1 }, work: 2, desc: '겉바속촉 감자전.' },
  { id: 'butter_corn', name: '버터 옥수수', emoji: '🌽', ing: { corn: 2, milk: 1 }, work: 2, desc: '고소한 우유 버터 옥수수.' },
  { id: 'eggplant_stir', name: '가지볶음', emoji: '🍆', ing: { eggplant: 2, pepper: 1 }, work: 2, desc: '매콤 촉촉 가지볶음.' },
  { id: 'duck_egg_jorim', name: '오리알 장조림', emoji: '🥚', ing: { duck_egg: 2, onion: 1 }, work: 2, desc: '짭조름한 밥도둑.' },
  { id: 'kimchi', name: '김치', emoji: '🥬', ing: { cabbage: 1, pepper: 2, onion: 1 }, work: 4, desc: '정성껏 담근 배추김치.' },
  { id: 'bibimbap', name: '비빔밥', emoji: '🍚', ing: { rice: 2, carrot: 1, broccoli: 1, egg: 1 }, work: 3, desc: '알록달록 쓱쓱 비빔밥.' },
  { id: 'curry', name: '카레라이스', emoji: '🍛', ing: { rice: 2, potato: 1, carrot: 1, onion: 1 }, work: 3, desc: '감자 당근 듬뿍 카레.' },
  { id: 'pumpkin_porridge', name: '호박죽', emoji: '🎃', ing: { pumpkin: 1, rice: 1, goat_milk: 1 }, work: 3, desc: '산양유를 넣은 고소한 호박죽.' },
  { id: 'omurice', name: '오므라이스', emoji: '🍳', ing: { rice: 2, duck_egg: 2, tomato: 1, onion: 1 }, work: 3, desc: '폭신한 오리알 이불 덮은 밥.' },
  { id: 'pudding', name: '우유 푸딩', emoji: '🍮', ing: { milk: 2, egg: 2 }, work: 3, desc: '탱글탱글 달콤 푸딩.' },
  { id: 'fried_chicken', name: '치킨', emoji: '🍗', ing: { chicken_meat: 1, potato: 1 }, work: 3, desc: '바삭바삭 치킨에 감자튀김.' },
  { id: 'roast_duck', name: '오리 구이', emoji: '🦆', ing: { duck_meat: 1, onion: 1 }, work: 3, desc: '기름 쫙 뺀 오리 구이.' },
  { id: 'samgyeop', name: '삼겹살 쌈', emoji: '🥓', ing: { pork: 1, cabbage: 1, pepper: 1 }, work: 2, desc: '배추에 싸 먹는 삼겹살.' },
  { id: 'lamb_skewer', name: '양꼬치', emoji: '🍢', ing: { mutton: 1, onion: 1, pepper: 1 }, work: 3, desc: '쯔란 솔솔 양꼬치.' },
  { id: 'goat_hotpot', name: '염소 전골', emoji: '🍲', ing: { goat_meat: 1, cabbage: 1, broccoli: 1 }, work: 4, desc: '보글보글 몸보신 전골.' },
  { id: 'bulgogi', name: '소불고기', emoji: '🥩', ing: { beef: 1, onion: 1, carrot: 1, rice: 1 }, work: 4, desc: '달콤 짭짤 소불고기 덮밥.' },
  { id: 'truffle_risotto', name: '트러플 리조또', emoji: '🍄', ing: { truffle: 1, rice: 2, milk: 1 }, work: 5, desc: '송로버섯 향 가득 리조또.' },
  { id: 'feast', name: '햄찌 잔치상', emoji: '🎉', ing: { beef: 1, chicken_meat: 1, rice: 2, tomato: 1, corn: 1, egg: 1 }, work: 5, desc: '온 가족 모여 먹는 한 상.' },
];
export const recipeOf = (id) => RECIPES.find((r) => r.id === id) ?? null;
export const KITCHEN = { dishMax: 30, eatCap: 3, giftCap: 3, giftBonus: 1.5, sendMax: 3, giftMax: 10, hire: [80, 160], maxHands: 2, wage: 4, maxScan: 30 };
export const CHEF_LOOKS = ['', '새내기 요리사', '앞치마 요리사', '두건 요리사', '척척 요리사(하루 두 접시)', '황금 셰프'];

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const nat = (v) => Math.max(0, Math.floor(Number(v) || 0));
export const dishValue = (id) => { const r = recipeOf(id); if (!r) return 0; return Math.round(Object.entries(r.ing).reduce((s, [k, n]) => s + valueOf(k) * n, 0) * 2.7 + r.work * 2); };
export const giftValue = (id) => Math.round(dishValue(id) * KITCHEN.giftBonus);
// 구하는 곳: 채소 = 텃밭, 생산물 = 목장 그 동물, 고기 = 목장 그 동물 도축
export const sourceOf = (id) => {
  if (vegOf(id)) return '🥕 텃밭';
  const a = ANIMALS.find((x) => x.prod === id); if (a) return `${a.emoji} 목장 ${a.name}`;
  const m = ANIMALS.find((x) => x.meat === id); if (m) return `🔪 목장 ${m.name} 도축`;
  return '';
};
const counter = (c, today) => (c && c.day === today ? nat(c.n) : 0);
const cleanCount = (o, ids, max) => { const out = {}; for (const id of ids) { const n = Math.min(max, nat(o?.[id])); if (n) out[id] = n; } return out; };
const RIDS = RECIPES.map((r) => r.id);
export const kitchenOf = (u) => {
  const k = u?.kitchen ?? {};
  return {
    dishes: cleanCount(k.dishes, RIDS, KITCHEN.dishMax),
    gifts: (Array.isArray(k.gifts) ? k.gifts : []).filter((g) => g && recipeOf(g.id) && typeof g.k === 'string').slice(0, KITCHEN.giftMax).map((g) => ({ k: g.k.slice(0, 16), id: g.id, from: String(g.from ?? '').slice(0, 8), at: DAY.test(g.at) ? g.at : '' })),
    ate: k.ate && DAY.test(k.ate.day) ? { day: k.ate.day, n: nat(k.ate.n) } : null,
    gate: k.gate && DAY.test(k.gate.day) ? { day: k.gate.day, n: nat(k.gate.n) } : null,
    sent: k.sent && DAY.test(k.sent.day) ? { day: k.sent.day, n: nat(k.sent.n) } : null,
    hands: (Array.isArray(k.hands) ? k.hands : []).slice(0, KITCHEN.maxHands).map((h) => ({ days: nat(h?.days), from: DAY.test(h?.from) ? h.from : '', paid: DAY.test(h?.paid) ? h.paid : '' })),
    order: recipeOf(k.order) ? k.order : null,
    cooked: cleanCount(k.cooked, RIDS, 99999),
  };
};
// 재료 확인: [{ id, need, have, short }]
export const needsOf = (id, inv) => { const r = recipeOf(id); if (!r) return []; return Object.entries(r.ing).map(([k, n]) => ({ id: k, item: itemOf(k), need: n, have: nat(inv?.[k]), short: nat(inv?.[k]) < n, from: sourceOf(k) })); };
export const canCook = (id, inv) => !!recipeOf(id) && needsOf(id, inv).every((x) => !x.short);
export const eatLeft = (k, today) => Math.max(0, KITCHEN.eatCap - counter(k.ate, today));
export const giftEatLeft = (k, today) => Math.max(0, KITCHEN.giftCap - counter(k.gate, today));
export const sentToday = (k, today) => counter(k.sent, today);
const takeIng = (inv, id) => { const out = { ...inv }; for (const [k, n] of Object.entries(recipeOf(id).ing)) { out[k] = nat(out[k]) - n; if (!out[k]) delete out[k]; } return out; };

// ── 계획(순수) ──
export function planCook(u, id) {
  const k = kitchenOf(u), f = farmOf(u);
  if (!recipeOf(id)) return { ok: false, error: 'bad' };
  if (!canCook(id, f.inv)) return { ok: false, error: 'short' };
  if ((k.dishes[id] ?? 0) >= KITCHEN.dishMax) return { ok: false, error: 'full' };
  return { ok: true, inv: takeIng(f.inv, id), dishes: { ...k.dishes, [id]: (k.dishes[id] ?? 0) + 1 }, cooked: { ...k.cooked, [id]: (k.cooked[id] ?? 0) + 1 } };
}
export function planEat(u, id, today) {
  const k = kitchenOf(u);
  if (!DAY.test(today) || !(k.dishes[id] > 0)) return { ok: false, error: 'none' };
  const full = !eatLeft(k, today), coin = full ? 0 : dishValue(id);
  const dishes = { ...k.dishes, [id]: k.dishes[id] - 1 }; if (!dishes[id]) delete dishes[id];
  return { ok: true, coin, full, dishes, ate: { day: today, n: counter(k.ate, today) + (full ? 0 : 1) } };
}
export function planEatGift(u, key, today) {
  const k = kitchenOf(u), g = k.gifts.find((x) => x.k === key);
  if (!DAY.test(today) || !g) return { ok: false, error: 'none' };
  const full = !giftEatLeft(k, today), coin = full ? 0 : giftValue(g.id);
  return { ok: true, coin, id: g.id, from: g.from, full, gifts: k.gifts.filter((x) => x.k !== key), gate: { day: today, n: counter(k.gate, today) + (full ? 0 : 1) } };
}
// 선물: 내 접시 -1, 상대 gifts에 하나 추가
export function planGift(me, other, meName, id, today, key = Math.random().toString(36).slice(2, 12)) {
  const k = kitchenOf(me), ok = kitchenOf(other);
  if (!DAY.test(today) || !(k.dishes[id] > 0)) return { ok: false, error: 'none' };
  if (sentToday(k, today) >= KITCHEN.sendMax) return { ok: false, error: 'limit' };
  if (ok.gifts.length >= KITCHEN.giftMax) return { ok: false, error: 'full' };
  const dishes = { ...k.dishes, [id]: k.dishes[id] - 1 }; if (!dishes[id]) delete dishes[id];
  return { ok: true, dishes, sent: { day: today, n: sentToday(k, today) + 1 }, gifts: [...ok.gifts, { k: key, id, from: meName, at: today }] };
}
export function planOrder(u, id) { if (id !== null && !recipeOf(id)) return { ok: false, error: 'bad' }; return { ok: true, order: id }; }
export const chefPrice = (u) => KITCHEN.hire[kitchenOf(u).hands.length] ?? null;
export function planHireChef(u, today = '') {
  const k = kitchenOf(u), price = chefPrice(u);
  if (price === null) return { ok: false, error: 'max' };
  if ((Number(u?.coins) || 0) < price) return { ok: false, error: 'coins' };
  return { ok: true, price, hands: [...k.hands, { days: 0, from: DAY.test(today) ? today : '' }] };
}
// 요리사가 고를 요리: 단골 메뉴가 되면 그것, 아니면 만들 수 있는 것 중 제일 비싼 것(접시가 꽉 찬 건 빼고)
export const chefPick = (order, inv, dishes) => {
  const ok = (id) => canCook(id, inv) && (dishes[id] ?? 0) < KITCHEN.dishMax;
  if (order && ok(order)) return order;
  return RIDS.filter(ok).sort((a, b) => dishValue(b) - dishValue(a))[0] ?? null;
};
export function planTendKitchen(u, today) {
  const k = kitchenOf(u), f = farmOf(u);
  if (!DAY.test(today) || !k.hands.length) return { ok: false, error: 'none' };
  let coins = Number(u?.coins) || 0, inv = { ...f.inv }, wage = 0, made = 0, worked = 0;
  const dishes = { ...k.dishes }, cooked = { ...k.cooked }, hands = k.hands.map((h) => ({ ...h })), broke = new Set(), list = {};
  const start = addDays(today, -(KITCHEN.maxScan - 1));
  for (let d0 = 0; d0 < KITCHEN.maxScan; d0++) {
    const d = addDays(start, d0);
    hands.forEach((h, hi) => {
      if (broke.has(hi) || (h.from && d < h.from) || h.paid >= d) return;   // 고용한 날부터, 하루 한 번
      if (!chefPick(k.order, inv, dishes)) return;
      if (coins < KITCHEN.wage) { broke.add(hi); return; }
      coins -= KITCHEN.wage; wage += KITCHEN.wage; h.paid = d; h.days++; worked++;
      for (let t = 0; t < handRate(handLevel(h)); t++) {
        const id = chefPick(k.order, inv, dishes); if (!id) break;
        inv = takeIng(inv, id); dishes[id] = (dishes[id] ?? 0) + 1; cooked[id] = (cooked[id] ?? 0) + 1; made++; list[id] = (list[id] ?? 0) + 1;
      }
    });
  }
  if (!worked) return { ok: false, error: broke.size ? 'broke' : 'idle' };
  return { ok: true, inv, dishes, cooked, hands, wage, made, list, broke: broke.size > 0 };
}

// ── 트랜잭션: 내 문서의 kitchen 하위 필드·farm.inv·coins (선물만 상대의 kitchen.gifts) ──
const readDoc = async (tx, docRef) => { const s = await tx.get(docRef); return s.exists() ? s.data() ?? {} : {}; };
const run = (db, docRef, me, plan, write) => runTransaction(db, async (tx) => {
  const all = await readDoc(tx, docRef), u = all[me] ?? null, p = plan(u, all);
  if (!p.ok) return p;
  tx.update(docRef, write(p));
  return { ...p, coins: (Number(u?.coins) || 0) + (p.coin ?? 0) - (p.price ?? 0) - (p.wage ?? 0) };
});
const K = (me) => `${me}.kitchen`;
export const cookDish = (db, docRef, me, id) => run(db, docRef, me, (u) => planCook(u, id),
  (p) => ({ [`${me}.farm.inv`]: p.inv, [`${K(me)}.dishes`]: p.dishes, [`${K(me)}.cooked`]: p.cooked }));
export const eatDish = (db, docRef, me, id, today) => run(db, docRef, me, (u) => planEat(u, id, today),
  (p) => ({ [`${K(me)}.dishes`]: p.dishes, [`${K(me)}.ate`]: p.ate, ...(p.coin ? { [`${me}.coins`]: increment(p.coin) } : {}) }));
export const eatGift = (db, docRef, me, key, today) => run(db, docRef, me, (u) => planEatGift(u, key, today),
  (p) => ({ [`${K(me)}.gifts`]: p.gifts, [`${K(me)}.gate`]: p.gate, ...(p.coin ? { [`${me}.coins`]: increment(p.coin) } : {}) }));
export const giftDish = (db, docRef, me, other, id, today) => run(db, docRef, me, (u, all) => planGift(u, all[other] ?? null, me, id, today),
  (p) => ({ [`${K(me)}.dishes`]: p.dishes, [`${K(me)}.sent`]: p.sent, [`${K(other)}.gifts`]: p.gifts, [`${me}.stat.dishGift`]: increment(1) }));   // stat.dishGift = 선물 미션(lib/missionStat.js)
export const setOrder = (db, docRef, me, id) => run(db, docRef, me, (u) => planOrder(u, id), (p) => ({ [`${K(me)}.order`]: p.order }));
export const hireChef = (db, docRef, me, today) => run(db, docRef, me, (u) => planHireChef(u, today),
  (p) => ({ [`${K(me)}.hands`]: p.hands, [`${me}.coins`]: increment(-p.price) }));
export const tendKitchen = (db, docRef, me, today) => run(db, docRef, me, (u) => planTendKitchen(u, today),
  (p) => ({ [`${me}.farm.inv`]: p.inv, [`${K(me)}.dishes`]: p.dishes, [`${K(me)}.cooked`]: p.cooked, [`${K(me)}.hands`]: p.hands, ...(p.wage ? { [`${me}.coins`]: increment(-p.wage) } : {}) }));
export { handLevel, FARM, goodOf };
