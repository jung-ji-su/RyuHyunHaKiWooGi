// 햄찌 마을 경제 — 코인 획득량·상점 가격·입양 한도, 그리고 원자적 구매.
// 설계 근거는 CLAUDE.md "햄찌 마을 경제". 숫자를 바꾸면 이미 쌓인 코인의 가치가 달라지니 신중하게.
import { runTransaction } from 'firebase/firestore';

// 행동별 코인(XP와 별개, 스트릭 배율 없음). 모든 행동이 하루 횟수 제한이라 하루 약 20, 최대 약 30.
export const COIN = { visit: 8, interact: 3, feed: 2, snack: 1, cleanPoop: 2, cheerReceived: 3 };

export const MAX_EXTRA_PETS = 2;          // 추가 햄찌 최대 2마리(메인 포함 3마리)
export const PET_NAME_MAX = 8;
const TICKET_PRICES = [300, 500];         // n번째 입양권 가격(약 2주 / 약 3.5주치)

export const SHOP_ITEMS = [
  { id: 'house', name: '햄찌집', desc: '아늑한 우리 집. 한 번만 살 수 있어요.', price: 60, unique: true },
  { id: 'wheel', name: '쳇바퀴', desc: '열심히 굴러가는 쳇바퀴. 한 번만 살 수 있어요.', price: 100, unique: true },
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
