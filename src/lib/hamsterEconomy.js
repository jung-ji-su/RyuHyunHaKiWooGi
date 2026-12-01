// 햄찌 마을 경제 — 코인 획득량·상점 가격·입양 한도, 그리고 원자적 구매.
// 설계 근거는 CLAUDE.md "햄찌 마을 경제". 숫자를 바꾸면 이미 쌓인 코인의 가치가 달라지니 신중하게.
import { runTransaction } from 'firebase/firestore';

// 행동별 코인(XP와 별개, 스트릭 배율 없음). 모든 행동이 하루 횟수 제한이라 하루 약 20, 최대 약 30.
export const COIN = { visit: 8, interact: 3, feed: 2, snack: 1, cleanPoop: 2, cheerReceived: 3 };

export const MAX_EXTRA_PETS = 2;          // 추가 햄찌 최대 2마리(메인 포함 3마리)
export const PET_NAME_MAX = 8;
// 가격(2026-12-01 인하 — "너무 비싸다"): 하루 약 20코인 기준. 집 30(1~2일) · 쳇바퀴 50(2~3일) · 청소부 70(3~4일) · 입양권 120(약 6일)/200(약 10일).
const TICKET_PRICES = [120, 200];

export const SHOP_ITEMS = [
  { id: 'house', name: '햄찌집', desc: '아늑한 우리 집. 한 번만 살 수 있어요.', price: 30, unique: true },
  { id: 'wheel', name: '쳇바퀴', desc: '열심히 굴러가는 쳇바퀴. 한 번만 살 수 있어요.', price: 50, unique: true },
  { id: 'cleaner', name: '청소부 햄찌', desc: '마을에 살면서 똥을 쓸어 줘요(보상은 없어요). 한 번만 살 수 있어요.', price: 70, unique: true },
  { id: 'ticket', name: '입양권', desc: '새 햄찌를 가족으로 맞아요. 이름도 지어줘요.', unique: false },
];

export const ticketPrice = (petCount) => TICKET_PRICES[Math.min(petCount, TICKET_PRICES.length - 1)];
export const priceOf = (itemId, petCount) => (itemId === 'ticket' ? ticketPrice(petCount) : SHOP_ITEMS.find((i) => i.id === itemId)?.price);

// 유저 데이터에서 읽는 값(필드가 없던 옛 데이터 호환)
export const coinsOf = (u) => Math.max(0, Math.floor(Number(u?.coins) || 0));
export const ownedOf = (u) => (Array.isArray(u?.ownedItems) ? u.ownedItems : []);
export const petsOf = (u) => (Array.isArray(u?.pets) ? u.pets : []);

export const cleanPetName = (s) => Array.from(String(s ?? '').replace(/\s+/g, ' ').trim()).slice(0, PET_NAME_MAX).join('');

// 순수 판정: 이 상태에서 이 구매가 가능한가? → { ok, error?, price, patch? }  (트랜잭션 안에서 서버 값으로 다시 부른다)
export function planPurchase(u, itemId, name, today) {
  const item = SHOP_ITEMS.find((i) => i.id === itemId);
  if (!item) return { ok: false, error: 'unknown' };
  const coins = coinsOf(u), owned = ownedOf(u), pets = petsOf(u);
  const price = priceOf(itemId, pets.length);
  if (u?.isDead) return { ok: false, error: 'dead', price };
  if (item.unique && owned.includes(itemId)) return { ok: false, error: 'owned', price };
  if (itemId === 'ticket') {
    if (pets.length >= MAX_EXTRA_PETS) return { ok: false, error: 'full', price };
    if (!cleanPetName(name)) return { ok: false, error: 'name', price };
  }
  if (coins < price) return { ok: false, error: 'coins', price };
  const patch = { coins: coins - price };
  if (item.unique) patch.ownedItems = [...owned, itemId];
  else patch.pets = [...pets, { id: `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, name: cleanPetName(name), adoptedAt: today }];
  return { ok: true, price, patch };
}

// 트랜잭션 구매: 서버의 최신 문서를 읽어 판정 → 코인 차감과 소유 기록을 한 번에 쓴다(둘 중 하나만 반영되는 일 없음).
// 반환: { ok, error?, user? }  user = 구매 후 그 유저의 coins/ownedItems/pets (화면 갱신용)
export async function purchaseItem(db, docRef, user, itemId, name, today) {
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(docRef);
    const u = snap.exists() ? snap.data()?.[user] : null;
    if (!u) return { ok: false, error: 'nodata' };
    const plan = planPurchase(u, itemId, name, today);
    if (!plan.ok) return { ok: false, error: plan.error, user: { coins: coinsOf(u), ownedItems: ownedOf(u), pets: petsOf(u) } };
    const upd = {};
    for (const [k, v] of Object.entries(plan.patch)) upd[`${user}.${k}`] = v;
    tx.update(docRef, upd);
    return { ok: true, user: { coins: plan.patch.coins, ownedItems: plan.patch.ownedItems ?? ownedOf(u), pets: plan.patch.pets ?? petsOf(u) } };
  });
}

// ── 마을 똥(2026-12-01) ─────────────────────────────────────────────
// 마을의 햄찌들이 시간이 지나면 똥을 싼다 — 순수 장식(건강·XP·코인에 영향 없음).
//  - 시간은 마을을 안 봐도 흐른다: 저장하는 건 {n, at}(그때의 개수와 기준 시각)뿐이고, 개수는 볼 때마다 시간으로 계산한다.
//  - 햄찌(메인+입양) 수가 많을수록 자주: 간격 = POOP_HOURS_PER_HAMSTER / 마릿수 (1마리 6시간, 2마리 3시간, 3마리 2시간).
//  - 상한 = 3 + 2×마릿수 (5/7/8개, 최대 POOP_CAP_MAX) — 화면이 똥으로 뒤덮이지 않게.
//  - 청소부가 있으면 안 보는 동안에도 쓸어 둬서 돌아왔을 때 남은 건 최대 2개(CLEANER_OFFLINE_MAX). 마을을 보는 동안엔 눈앞에서 하나씩 치운다.
//  - 청소부가 치운 똥은 XP/코인/건강 보상이 없다(방치 수익 방지). 보상은 햄찌 카드의 [응가 치우기] 버튼의 원래 응가(밥 뒤 6~12시간)에만 있다.
export const POOP_HOURS_PER_HAMSTER = 6;
export const POOP_CAP_MAX = 8;
export const CLEANER_OFFLINE_MAX = 2;
const H_MS = 3600000;
export const poopCap = (hamsters) => Math.min(POOP_CAP_MAX, 3 + 2 * Math.max(1, hamsters));
export const poopIntervalMs = (hamsters) => (POOP_HOURS_PER_HAMSTER * H_MS) / Math.max(1, hamsters);
export const hamsterCountOf = (u) => 1 + petsOf(u).length;
export const hasCleanerOf = (u) => ownedOf(u).includes('cleaner');

// vp = 저장값 { n, at(ms) } (없으면 방금 시작) → 지금 마을에 있는 똥 개수
export function poopCountNow(vp, now, hamsters, hasCleaner) {
  const cap = poopCap(hamsters);
  const base = Math.max(0, Math.min(cap, Math.floor(Number(vp?.n) || 0)));
  const at = Number(vp?.at) || now;
  const made = Math.max(0, Math.floor((now - at) / poopIntervalMs(hamsters)));
  const raw = Math.min(cap, base + made);
  return hasCleaner ? Math.min(raw, CLEANER_OFFLINE_MAX) : raw;
}
// 지금 시점의 개수를 확정해 새 저장값을 만든다(removed개를 치운 뒤). 상한에 닿아 있던 동안은 시계가 멈춘 것으로 본다.
export function settlePoop(vp, now, hamsters, hasCleaner, removed = 0) {
  const cap = poopCap(hamsters), I = poopIntervalMs(hamsters);
  const n = Math.max(0, poopCountNow(vp, now, hamsters, hasCleaner) - removed);
  const at0 = Number(vp?.at) || now;
  const base = Math.max(0, Math.min(cap, Math.floor(Number(vp?.n) || 0)));
  const made = Math.max(0, Math.floor((now - at0) / I));
  const capped = base + made >= cap || hasCleaner;
  return { n, at: capped ? now : at0 + made * I };
}
export const villagePoopNow = (u, now) => poopCountNow(u?.villagePoop, now, hamsterCountOf(u), hasCleanerOf(u));
