// 햄찌 마을 경제 — 코인 획득량·상점 가격·입양 한도, 그리고 원자적 구매.
// 설계 근거는 CLAUDE.md "햄찌 마을 경제". 숫자를 바꾸면 이미 쌓인 코인의 가치가 달라지니 신중하게.
import { runTransaction } from 'firebase/firestore';

// 행동별 코인(XP와 별개, 스트릭 배율 없음). 모든 행동이 하루 횟수 제한이라 하루 약 20, 최대 약 30.
export const COIN = { visit: 8, interact: 3, feed: 2, snack: 1, cleanPoop: 2, cheerReceived: 3 };

export const MAX_EXTRA_PETS = 2;          // 추가 햄찌 최대 2마리(메인 포함 3마리)
export const PET_NAME_MAX = 8;
// 가격(2026-12-01 인하 — "너무 비싸다"): 하루 약 20코인 기준. 집 30(1~2일) · 쳇바퀴 50(2~3일) · 청소부 70(3~4일) · 입양권 120(약 6일)/200(약 10일).
const TICKET_PRICES = [120, 200];

// 카테고리: object(마을에 놓는 물건 — 여러 개 동시에, 칸 slot에 자동 배치) · floor(바닥재 — 하나만 적용) · bg(배경 — 하나만 적용) · family(청소부·입양권)
// 꾸미기 가격(2026-12-01, 하루 약 20코인 기준): 작은 물건 40~80(2~4일) → 중간 100~150(5~8일) → 큰 것 200~240(10~12일). 전부 사면 약 1,900코인(3개월 남짓)이라 오래 모을 거리가 된다.
export const SHOP_ITEMS = [
  { id: 'house', cat: 'object', name: '햄찌집', desc: '아늑한 우리 집. 한 번만 살 수 있어요.', price: 30, unique: true },
  { id: 'wheel', cat: 'object', name: '쳇바퀴', desc: '열심히 굴러가는 쳇바퀴. 한 번만 살 수 있어요.', price: 50, unique: true },
  { id: 'bowl', cat: 'object', name: '먹이통', desc: '밥그릇에 알곡이 소복해요.', price: 40, unique: true, slot: true },
  { id: 'plant', cat: 'object', name: '화분', desc: '초록 잎이 마을을 싱그럽게 해요.', price: 50, unique: true, slot: true },
  { id: 'bottle', cat: 'object', name: '물병', desc: '시원한 물이 담긴 물병.', price: 60, unique: true, slot: true },
  { id: 'ball', cat: 'object', name: '공', desc: '알록달록한 놀이 공.', price: 80, unique: true, slot: true },
  { id: 'fence', cat: 'object', name: '울타리', desc: '마을 뒤쪽을 두르는 나무 울타리.', price: 100, unique: true, slot: true },
  { id: 'lamp', cat: 'object', name: '가로등', desc: '밤과 노을엔 더 환하게 켜져요.', price: 120, unique: true, slot: true },
  { id: 'tunnel', cat: 'object', name: '터널', desc: '주황색 놀이 터널.', price: 150, unique: true, slot: true },
  { id: 'seesaw', cat: 'object', name: '시소', desc: '끼익끼익 놀이 시소.', price: 200, unique: true, slot: true },
  { id: 'floor_white', cat: 'floor', name: '흰 톱밥', desc: '포슬포슬 밝은 톱밥 바닥.', price: 40, unique: true },
  { id: 'floor_hay', cat: 'floor', name: '건초', desc: '노랗게 바삭한 건초 바닥.', price: 70, unique: true },
  { id: 'floor_grass', cat: 'floor', name: '잔디', desc: '푸릇푸릇 잔디 바닥.', price: 110, unique: true },
  { id: 'floor_petal', cat: 'floor', name: '꽃잎', desc: '분홍 꽃잎이 깔린 바닥.', price: 160, unique: true },
  { id: 'bg_sunset', cat: 'bg', name: '노을', desc: '주황빛으로 물드는 저녁 하늘.', price: 70, unique: true },
  { id: 'bg_night', cat: 'bg', name: '밤하늘', desc: '달이 뜬 조용한 밤.', price: 110, unique: true },
  { id: 'bg_forest', cat: 'bg', name: '숲', desc: '멀리 나무가 늘어선 숲속.', price: 150, unique: true },
  { id: 'bg_stars', cat: 'bg', name: '별빛', desc: '별이 반짝이는 깊은 밤.', price: 240, unique: true },
  { id: 'cleaner', cat: 'family', name: '청소부 햄찌', desc: '마을에 살면서 똥을 쓸어 줘요(보상은 없어요). 한 번만 살 수 있어요.', price: 70, unique: true },
  { id: 'ticket', cat: 'family', name: '입양권', desc: '새 햄찌를 가족으로 맞아요. 이름도 지어줘요.', unique: false },
];
export const SHOP_TABS = [{ id: 'object', label: '물건' }, { id: 'floor', label: '바닥' }, { id: 'bg', label: '배경' }, { id: 'family', label: '가족' }];
export const itemOf = (id) => SHOP_ITEMS.find((i) => i.id === id);

// 마을 모양: 바닥·배경은 하나만, 물건은 산 것 중 "치워 둔 것"(off)만 빼고 전부 놓인다. 기본 바닥(sawdust)·배경(day)은 공짜.
export const DEFAULT_FLOOR = 'sawdust', DEFAULT_BG = 'day';
export const villageOf = (u) => {
  const v = u?.village ?? {}, owned = ownedOf(u);
  const floor = v.floor === DEFAULT_FLOOR || (owned.includes(v.floor) && itemOf(v.floor)?.cat === 'floor') ? v.floor : DEFAULT_FLOOR;
  const bg = v.bg === DEFAULT_BG || (owned.includes(v.bg) && itemOf(v.bg)?.cat === 'bg') ? v.bg : DEFAULT_BG;
  return { floor, bg, off: Array.isArray(v.off) ? v.off.filter((id) => itemOf(id)?.slot) : [] };
};
// 마을에 놓인 물건 id들(산 것 중 치워 두지 않은 것, 칸이 있는 것만)
export const placedOf = (u) => { const off = villageOf(u).off; return ownedOf(u).filter((id) => itemOf(id)?.slot && !off.includes(id)); };
// 적용/해제 판정(순수). kind: 'floor' | 'bg' | 'object'. 산 것만 가능. → { ok, village? }
export function planEquip(u, kind, id) {
  const v = villageOf(u), owned = ownedOf(u);
  if (kind === 'floor' || kind === 'bg') {
    const def = kind === 'floor' ? DEFAULT_FLOOR : DEFAULT_BG;
    if (id !== def && !(owned.includes(id) && itemOf(id)?.cat === kind)) return { ok: false };
    return { ok: true, village: { ...v, [kind]: id } };
  }
  if (kind === 'object') {
    if (!itemOf(id)?.slot || !owned.includes(id)) return { ok: false };
    return { ok: true, village: { ...v, off: v.off.includes(id) ? v.off.filter((x) => x !== id) : [...v.off, id] } };
  }
  return { ok: false };
}

export const ticketPrice = (petCount) => TICKET_PRICES[Math.min(petCount, TICKET_PRICES.length - 1)];
export const priceOf = (itemId, petCount) => (itemId === 'ticket' ? ticketPrice(petCount) : SHOP_ITEMS.find((i) => i.id === itemId)?.price);

// 유저 데이터에서 읽는 값(필드가 없던 옛 데이터 호환)
export const coinsOf = (u) => Math.max(0, Math.floor(Number(u?.coins) || 0));
export const ownedOf = (u) => (Array.isArray(u?.ownedItems) ? u.ownedItems : []);
// 진짜 햄찌 = id와 이름이 있는 것. 입양권(이름 필수)으로만 생기므로, 이름 없는 항목은 1.0.166~173의 구매 버그가 만든 가짜다 — 읽을 때 걸러낸다(개수·가격·그림 모두).
export const isRealPet = (p) => !!p && typeof p.id === 'string' && p.id !== '' && cleanPetName(p.name) !== '';
export const petsOf = (u) => (Array.isArray(u?.pets) ? u.pets.filter(isRealPet) : []);

export const cleanPetName = (s) => Array.from(String(s ?? '').replace(/\s+/g, ' ').trim()).slice(0, PET_NAME_MAX).join('');

// 가짜(이름 없는) 햄찌 정리 — 트랜잭션으로 그 유저의 pets만 다시 쓰고, 지운 값은 <유저>.petsRemoved에 남긴다(되돌릴 수 있게). 코인·소유품·그 밖의 필드는 건드리지 않는다.
export async function purgeNamelessPets(db, docRef, user) {
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(docRef);
    const u = snap.exists() ? snap.data()?.[user] : null;
    if (!u || !Array.isArray(u.pets)) return { ok: true, removed: [] };
    const keep = u.pets.filter(isRealPet), removed = u.pets.filter((p) => !isRealPet(p));
    if (!removed.length) return { ok: true, removed: [] };
    const log = Array.isArray(u.petsRemoved) ? u.petsRemoved : [];
    tx.update(docRef, { [`${user}.pets`]: keep, [`${user}.petsRemoved`]: [...log, ...removed.map((p) => ({ ...(p && typeof p === 'object' ? p : { raw: String(p) }), removedAt: Date.now(), why: 'nameless-pet-bug-1.0.166' }))] });
    return { ok: true, removed, pets: keep };
  });
}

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
  if (item.cat === 'floor' || item.cat === 'bg') patch.village = { ...villageOf(u), [item.cat]: itemId };   // 사면 바로 적용(되돌리기는 상점의 [적용])
  // ⚠️ 입양권(ticket)만 햄찌를 만든다. (1.0.166~: 위 if 사이에 줄이 끼면서 else가 floor/bg 쪽에 붙어, 물건·청소부를 사도 이름 없는 햄찌가 하나씩 생겼다)
  if (itemId === 'ticket') patch.pets = [...pets, { id: `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, name: cleanPetName(name), adoptedAt: today }];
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
    if (!plan.ok) return { ok: false, error: plan.error, user: { coins: coinsOf(u), ownedItems: ownedOf(u), pets: petsOf(u), village: u.village } };
    const upd = {};
    for (const [k, v] of Object.entries(plan.patch)) upd[`${user}.${k}`] = v;
    tx.update(docRef, upd);
    return { ok: true, user: { coins: plan.patch.coins, ownedItems: plan.patch.ownedItems ?? ownedOf(u), pets: plan.patch.pets ?? petsOf(u), village: plan.patch.village ?? u.village } };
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

// ── 상대 마을에 흔적 남기기(2026-12-02) ─────────────────────────────────
// 놀러 가서 할 수 있는 건 딱 둘: 밥 주고 오기(feed) · 좋아요(like). 하루에 각각 1번(보내는 사람 기준).
//  - 방문자가 상대 문서에 쓰는 필드는 `<상대>.guest` 하나뿐이다(+자기 `<나>.visitSent` 하루 기록). 상대의 hunger/love/coins/village/ownedItems 등은 건드리지 않는다.
//    밥 효과는 guest.pendingFeed(받은 밥 대기 수)로만 남기고, 주인이 자기 기기에서 settleGuest 트랜잭션으로 한 번만 자기 수치에 반영한다
//    → 주인이 옛 상태로 통째 저장해도 방문자의 쓰기가 덮이지 않고, 두 번 반영되지도 않는다.
//  - 하루 한도는 서버 문서의 visitSent로 트랜잭션 안에서 판정(기기 상태를 믿지 않음). 상대의 밥·간식·쓰다듬기 하루 한도와는 별개라 대신 소모하지 않는다.
//  - 코인·XP·체중은 아무에게도 안 준다(서로 눌러 주기만 해서 쌓이는 방치 수익 방지). 밥은 포만감 +10·애정 +5가 전부.
export const VISIT = { feedHunger: 10, feedLove: 5, pendingCap: 3 };
export const VISIT_KINDS = ['feed', 'like'];
export const visitSentOf = (u, today) => (u?.visitSent?.day === today ? { day: today, fed: !!u.visitSent.fed, liked: !!u.visitSent.liked } : { day: today, fed: false, liked: false });

// 순수 판정 — sender/owner는 각자 문서(맵). 반환 { ok, error?, sent?, guest? }
export function planVisit(senderName, sender, owner, kind, today, now) {
  if (!VISIT_KINDS.includes(kind)) return { ok: false, error: 'kind' };
  const sent = visitSentOf(sender, today);
  if (kind === 'feed' && sent.fed) return { ok: false, error: 'done' };
  if (kind === 'like' && sent.liked) return { ok: false, error: 'done' };
  if (kind === 'feed' && owner?.isDead) return { ok: false, error: 'dead' };
  const g = owner?.guest, same = g?.day === today;
  const pend = Math.max(0, Math.min(VISIT.pendingCap, Math.floor(Number(g?.pendingFeed) || 0)));
  return {
    ok: true,
    sent: { ...sent, ...(kind === 'feed' ? { fed: true } : { liked: true }) },
    guest: {
      from: senderName, day: today, at: now, seen: false,
      fed: (same && !!g.fed) || kind === 'feed', liked: (same && !!g.liked) || kind === 'like',
      pendingFeed: Math.min(VISIT.pendingCap, pend + (kind === 'feed' ? 1 : 0)),
    },
  };
}

// 방문자 쪽 트랜잭션: 쓰는 곳은 `<상대>.guest`와 `<나>.visitSent` 두 필드뿐.
export async function leaveTrace(db, docRef, senderName, ownerName, kind, today) {
  if (!senderName || !ownerName || senderName === ownerName) return { ok: false, error: 'self' };
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(docRef);
    const all = snap.exists() ? snap.data() : null;
    if (!all?.[senderName] || !all?.[ownerName]) return { ok: false, error: 'nodata' };
    const plan = planVisit(senderName, all[senderName], all[ownerName], kind, today, Date.now());
    if (!plan.ok) return { ok: false, error: plan.error, sent: visitSentOf(all[senderName], today) };
    tx.update(docRef, { [`${senderName}.visitSent`]: plan.sent, [`${ownerName}.guest`]: plan.guest });
    return { ok: true, sent: plan.sent, guest: plan.guest };
  });
}

// 주인 쪽 트랜잭션: 받은 밥을 내 수치에 한 번만 반영하고 대기 수를 0으로. 죽어 있으면 반영 없이 비운다.
export async function settleGuest(db, docRef, user) {
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(docRef);
    const u = snap.exists() ? snap.data()?.[user] : null;
    if (!u) return { ok: false, error: 'nodata' };
    const pend = Math.max(0, Math.min(VISIT.pendingCap, Math.floor(Number(u.guest?.pendingFeed) || 0)));
    if (!pend) return { ok: true, applied: 0, user: { guest: u.guest ?? null } };
    const upd = { [`${user}.guest.pendingFeed`]: 0 };
    let hunger = u.hunger, love = u.love;
    if (!u.isDead) {
      hunger = Math.min(100, (Number(u.hunger) || 0) + pend * VISIT.feedHunger);
      love = Math.min(100, (Number(u.love) || 0) + pend * VISIT.feedLove);
      upd[`${user}.hunger`] = hunger; upd[`${user}.love`] = love;
    }
    tx.update(docRef, upd);
    return { ok: true, applied: u.isDead ? 0 : pend, user: { hunger, love, guest: { ...u.guest, pendingFeed: 0 } } };
  });
}

// 주인이 "다녀갔어요" 배너를 확인했을 때 — 보고 있던 그 흔적일 때만(그 사이 새 흔적이 오면 유지)
export async function markGuestSeen(db, docRef, user, at) {
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(docRef);
    const g = snap.exists() ? snap.data()?.[user]?.guest : null;
    if (!g || g.at !== at || g.seen) return { ok: false };
    tx.update(docRef, { [`${user}.guest.seen`]: true });
    return { ok: true };
  });
}
