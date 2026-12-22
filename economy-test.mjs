// 햄찌 상점 구매 트랜잭션 에뮬레이터 테스트(라이브 무관). 실행: JDK 21 필요
//   firebase emulators:exec --only firestore --project demo-rules "node economy-test.mjs"
import { initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { readFileSync } from 'fs';
import { doc, getDoc, setDoc, increment } from 'firebase/firestore';
import { sendGiftTx, openGiftTx, deleteGiftTx, GIFT, extOf } from './src/lib/voiceGift.js';
import { claimXmasGift, XMAS_GIFT, kstYmd, seasonFor, isGiftDayKST, isSeasonKST } from './src/lib/xmas.js';
import { purgeNamelessPets, petsOf, isRealPet } from './src/lib/hamsterEconomy.js';
import { WALLS, FLOORS, DOORS } from './src/lib/roomArt.js';
import { OBJ_SIZE, OBJ_MUL, WEAR_ART_IDS } from './src/lib/pixelSprites.js';
import { putOn, takeOff, cleanOutfit, outfitOf, planWear, WEAR_PARTS, babyOutfitOf, itemOf, GENDERS, randomGender, petStageOf, petScaleOf, planGrow, planFeedBabies, babiesToFeed, nextGrowOf, growBabies, feedBabies } from './src/lib/hamsterEconomy.js';
import { DIM } from './src/components/villageDecorData.js';
import { OBJ_ACTIONS } from './src/lib/villageActions.js';
const ART = { wall: WALLS, floor: FLOORS, door: DOORS };
import { awayTo, planSend, sendHamster, bringHome, planPlayCoin, rewardPlay, PLAY, DUO_KEYS } from './src/lib/hamsterAway.js';
import { roomEventOf } from './src/lib/roomEvent.js';
import { openRoom, planOpenRoom, KEY_ID } from './src/lib/hamsterEconomy.js';
import { splitRooms, planArrangeRooms, cleanPos, CELLS, COLS, DEFAULT_CELL, fromOld as F, cellXY } from './src/lib/villageGrid.js';   // F = 예전 4×6 칸 번호 → 7×9 칸 번호
import { tryBreed, planBreed, nameBaby, planNameBaby, breedChanceOf, shakeBonusOf, cleanShakes } from './src/lib/hamsterEconomy.js';
import { BGM, POST_COIN, bgmOf, playlistOf, planBuySong, buySong, planBgmEdit, editBgm, rewardPost, planVisitCount, countVisit, visitsOf, VISIT_GAP_MS, cleanSong, ilchonNameOf } from './src/lib/minihome.js';
import { collection, addDoc, updateDoc, arrayUnion, getDocs } from 'firebase/firestore';
import { simulatePoop, dirtyCount, xpPenaltyFor, xpMultOf, scaleXp, userPoop, removePoops, poopCoinFor, cleanersOf, cleanerPrice, CLEANER_PRICES, POOP_COIN_DAY, POOP_V2_EPOCH, DIRTY_MS } from './src/lib/hamsterEconomy.js';
import { purchaseItem, planPurchase, cleanPetName, COIN, priceOf, ticketPrice, poopCap, poopIntervalMs, planEquip, planArrangeFor, villageOf, placedOf, SHOP_ITEMS, onSale, shopItemsFor, leaveTrace, settleGuest, markGuestSeen, visitSentOf, VISIT } from './src/lib/hamsterEconomy.js';
const HOUSE = priceOf('house', 0), WHEEL = priceOf('wheel', 0), CLEANER = priceOf('cleaner', 0), T1 = ticketPrice(0), T2 = ticketPrice(1);

const env = await initializeTestEnvironment({ projectId: 'demo-rules', firestore: { rules: readFileSync('firestore.rules', 'utf8') } });
const db = env.authenticatedContext('jisu').firestore();       // 실제 규칙 아래, 지수 권한으로
const ref = doc(db, 'couple_tamagotchi/jisu_hyunha');
const U = '지수', T = '2026-12-01';
const out = []; let bad = 0;
const check = (name, cond, extra = '') => { if (!cond) bad++; out.push(`${cond ? 'PASS' : 'FAIL'} ${name}${cond ? '' : ' → ' + extra}`); };
const reset = (mine = {}) => setDoc(ref, { [U]: { stage: 1, level: 3, xp: 5, ...mine }, 현하: { stage: 0, level: 1, coins: 7 } });
const mine = async () => (await getDoc(ref)).data()[U];
// 기본 오락기(builtin, 2026-12-19)는 ownedOf가 늘 넣어 주므로 저장값에도 섞인다 — 산 것만 셀 때는 뺀다
const BUILTIN_IDS = SHOP_ITEMS.filter((i) => i.builtin).map((i) => i.id);
const bought = (a) => (a ?? []).filter((id) => !BUILTIN_IDS.includes(id));

await reset({ coins: 100 });
let r = await purchaseItem(db, ref, U, 'house', '', T);
let m = await mine();
check('집 구매: 코인 차감 + 소유 기록', r.ok && m.coins === 100 - HOUSE && bought(m.ownedItems).length === 1 && bought(m.ownedItems)[0] === 'house', JSON.stringify([r, m]));

r = await purchaseItem(db, ref, U, 'house', '', T); m = await mine();
check('집 재구매 거부, 코인 그대로', !r.ok && r.error === 'owned' && m.coins === 100 - HOUSE && bought(m.ownedItems).length === 1, JSON.stringify([r, m]));

r = await purchaseItem(db, ref, U, 'wheel', '', T); m = await mine();
await setDoc(ref, { [U]: { coins: WHEEL - 1, ownedItems: ['house'] } }, { merge: true });
r = await purchaseItem(db, ref, U, 'wheel', '', T); m = await mine();
check('코인 부족 거부(쳇바퀴 가격-1), 변화 없음', !r.ok && r.error === 'coins' && m.coins === WHEEL - 1 && bought(m.ownedItems).length === 1, JSON.stringify([r, m]));

check('다른 유저(현하) 데이터 무변화', (await getDoc(ref)).data().현하.coins === 7);

await reset({ coins: 1000 });
r = await purchaseItem(db, ref, U, 'ticket', '   ', T); m = await mine();
check('입양권: 이름이 비면 거부, 코인 그대로', !r.ok && r.error === 'name' && m.coins === 1000 && !m.pets, JSON.stringify([r, m]));

r = await purchaseItem(db, ref, U, 'ticket', '  몽실이   ', T); m = await mine();
check('입양권 1번째 가격, 이름 공백 정리', r.ok && m.coins === 1000 - T1 && m.pets.length === 1 && m.pets[0].name === '몽실이' && m.pets[0].adoptedAt === T && !!m.pets[0].id, JSON.stringify(m));

r = await purchaseItem(db, ref, U, 'ticket', '두번째', T); m = await mine();
check('입양권 2번째 가격', r.ok && m.coins === 1000 - T1 - T2 && m.pets.length === 2, JSON.stringify(m));

await reset({ coins: 5000, pets: [{ id: 'a', name: 'a' }, { id: 'b', name: 'b' }] });
r = await purchaseItem(db, ref, U, 'ticket', '셋째', T); m = await mine();
check('최대 마릿수(추가 2마리) 초과 거부', !r.ok && r.error === 'full' && m.coins === 5000 && m.pets.length === 2, JSON.stringify([r, m]));

await reset({ coins: 1000 });
const rs = await Promise.all([1, 2, 3, 4].map(() => purchaseItem(db, ref, U, 'house', '', T))); m = await mine();
check('집 4중 동시 구매 → 정확히 1번만 성공, 집 값만 차감', rs.filter((x) => x.ok).length === 1 && m.coins === 1000 - HOUSE && bought(m.ownedItems).length === 1, JSON.stringify([rs.map((x) => x.ok), m]));

await reset({ coins: 3000 });
const rt = await Promise.all([1, 2, 3, 4].map((i) => purchaseItem(db, ref, U, 'ticket', 'p' + i, T))); m = await mine();
check('입양권 4중 동시 구매 → 한도 2마리, 1·2번째 가격만 차감', rt.filter((x) => x.ok).length === 2 && m.pets.length === 2 && m.coins === 3000 - T1 - T2, JSON.stringify([rt.map((x) => x.ok), m.coins, m.pets.length]));

await reset({ coins: 100 });
await Promise.all([
  purchaseItem(db, ref, U, 'house', '', T),
  ...Array.from({ length: 5 }, () => setDoc(ref, { [U]: { coins: increment(COIN.interact) } }, { merge: true })),
]); m = await mine();
check('구매와 코인 적립이 동시에 와도 합계 일치(100-집값+15)', m.coins === 100 - HOUSE + 15 && bought(m.ownedItems).length === 1, JSON.stringify(m));

await reset({ coins: 500, isDead: true });
r = await purchaseItem(db, ref, U, 'house', '', T); m = await mine();
check('죽은 햄찌는 구매 불가', !r.ok && r.error === 'dead' && m.coins === 500, JSON.stringify([r, m]));

await reset({ coins: 100 });
await setDoc(ref, { [U]: { stage: 4, level: 9, xp: 3, coins: increment(8) } }, { merge: true });
check('increment 적립은 다른 필드를 안 건드림', (await mine()).coins === 108 && (await mine()).stage === 4);

// 청소부(2026-12-03: 햄찌 수만큼 여러 마리, 70 → 110 → 150)
await reset({ coins: 500 });
r = await purchaseItem(db, ref, U, 'cleaner', '', T); m = await mine();
check('청소부 구매: 코인 차감 + 소유 기록 + cleaners 1', r.ok && m.coins === 500 - CLEANER && m.ownedItems.includes('cleaner') && m.cleaners === 1 && CLEANER === 70, JSON.stringify(m));
r = await purchaseItem(db, ref, U, 'cleaner', '', T); m = await mine();
check('햄찌 1마리면 청소부 2번째 거부(햄찌 수까지)', !r.ok && r.error === 'cleanerFull' && m.coins === 500 - CLEANER && m.cleaners === 1, JSON.stringify([r, m]));
await reset({ coins: 1000, pets: [{ id: 'a', name: 'a' }, { id: 'b', name: 'b' }] });
for (let i = 0; i < 4; i++) r = await purchaseItem(db, ref, U, 'cleaner', '', T);
m = await mine();
check('햄찌 3마리: 청소부 3마리까지(70+110+150), 4번째 거부, ownedItems엔 cleaner 한 번', m.cleaners === 3 && m.coins === 1000 - 70 - 110 - 150 && !r.ok && r.error === 'cleanerFull' && m.ownedItems.filter((x) => x === 'cleaner').length === 1, JSON.stringify(m));
await reset({ coins: 1000 });
const rc = await Promise.all([1, 2, 3].map(() => purchaseItem(db, ref, U, 'cleaner', '', T))); m = await mine();
check('청소부 3중 동시 구매(햄찌 1마리) → 1번만', rc.filter((x) => x.ok).length === 1 && m.coins === 1000 - CLEANER && m.cleaners === 1, JSON.stringify(m.coins));
await reset({ coins: 1000, ownedItems: ['cleaner'], pets: [{ id: 'a', name: 'a' }] });
check('옛 데이터(ownedItems에 cleaner만) = 청소부 1마리, 다음 값 110', cleanersOf(await mine()) === 1 && priceOf('cleaner', 1, 1) === 110 && cleanerPrice(9) === CLEANER_PRICES.at(-1));
r = await purchaseItem(db, ref, U, 'cleaner', '', T); m = await mine();
check('옛 데이터에서 2번째 구매 → cleaners 2, 110 차감', r.ok && m.cleaners === 2 && m.coins === 890, JSON.stringify(m));
// 마을 똥 필드는 구매 트랜잭션이 건드리지 않는다
await reset({ coins: 500, villagePoop: { n: 3, at: 111 } });
await purchaseItem(db, ref, U, 'house', '', T); m = await mine();
check('물건 구매는 villagePoop 보존', m.villagePoop.n === 3 && m.villagePoop.at === 111, JSON.stringify(m.villagePoop));


const NOW_DEC = Date.parse('2026-12-10T12:00:00+09:00'), NOW_JAN = Date.parse('2027-01-01T00:00:00+09:00'), NOW_NOV = Date.parse('2026-11-30T23:59:59+09:00');
// 꾸미기 아이템(2026-12-01)
await reset({ coins: 1000, village: { floor: 'worn', bg: 'day', off: ['table'] } });
r = await purchaseItem(db, ref, U, 'table', '', T); m = await mine();
check('먹이통 구매: 코인 차감 + 소유, 마을 모양 그대로', r.ok && m.coins === 1000 - priceOf('table', 0) && m.ownedItems.includes('table') && m.village.floor === 'worn' && m.village.off[0] === 'table', JSON.stringify(m));
r = await purchaseItem(db, ref, U, 'floor_grass', '', T); m = await mine();
check('바닥재 구매: 사면 바로 적용(같은 트랜잭션), 다른 필드 보존', r.ok && m.village.floor === 'floor_grass' && m.village.bg === 'day' && m.village.off[0] === 'table' && m.coins === 1000 - priceOf('table', 0) - priceOf('floor_grass', 0), JSON.stringify(m));
r = await purchaseItem(db, ref, U, 'bg_space', '', T); m = await mine();
check('배경 구매 후 바닥 유지', r.ok && m.village.bg === 'bg_space' && m.village.floor === 'floor_grass', JSON.stringify(m.village));
r = await purchaseItem(db, ref, U, 'wall_brick', '', T); m = await mine();
check('벽지 구매: 바로 적용, 바닥·배경·치운 물건 유지', r.ok && m.village.wall === 'wall_brick' && m.village.floor === 'floor_grass' && m.village.bg === 'bg_space' && m.village.off[0] === 'table', JSON.stringify(m.village));
r = await purchaseItem(db, ref, U, 'door_royal', '', T); m = await mine();
check('문 구매: 바로 적용, 벽지 유지, 코인 정확히 차감', r.ok && m.village.door === 'door_royal' && m.village.wall === 'wall_brick' && m.coins === 1000 - ['table', 'floor_grass', 'bg_space', 'wall_brick', 'door_royal'].reduce((x, id) => x + priceOf(id, 0), 0), JSON.stringify([m.coins, m.village]));
const before = m.coins;
r = await purchaseItem(db, ref, U, 'floor_grass', '', T); m = await mine();
check('바닥재 재구매 거부, 코인 그대로', !r.ok && r.error === 'owned' && m.coins === before, JSON.stringify([r, m.coins]));
await reset({ coins: priceOf('bg_sea', 0) - 1 });
r = await purchaseItem(db, ref, U, 'bg_sea', '', T); m = await mine();
check('배경 코인 부족 거부, 변화 없음', !r.ok && r.error === 'coins' && !m.ownedItems && !m.village, JSON.stringify([r, m]));
await reset({ coins: 2000 });
const rb = await Promise.all([1, 2, 3, 4].map(() => purchaseItem(db, ref, U, 'bg_space', '', T))); m = await mine();
check('배경 4중 동시 구매 → 1번만, 한 번만 차감', rb.filter((x) => x.ok).length === 1 && m.coins === 2000 - priceOf('bg_space', 0) && bought(m.ownedItems).length === 1, JSON.stringify([rb.map((x) => x.ok), m.coins]));
await reset({ coins: 3000 });
const rm = await Promise.all(['table', 'plant', 'cushion', 'ball', 'floor_hay', 'bg_rain'].map((id) => purchaseItem(db, ref, U, id, '', T))); m = await mine();
const sum = ['table', 'plant', 'cushion', 'ball', 'floor_hay', 'bg_rain'].reduce((a, id) => a + priceOf(id, 0), 0);
check('서로 다른 6개 동시 구매 → 전부 성공, 합계만 차감, 소유 6개', rm.every((x) => x.ok) && m.coins === 3000 - sum && bought(m.ownedItems).length === 6, JSON.stringify([rm.map((x) => x.ok), m.coins, m.ownedItems]));
await reset({ coins: 100, isDead: true });
r = await purchaseItem(db, ref, U, 'table', '', T); m = await mine();
check('죽은 햄찌는 꾸미기도 구매 불가', !r.ok && r.error === 'dead' && m.coins === 100);
const own = { ownedItems: ['bowl', 'floor_grass', 'bg_space'], village: { floor: 'worn', bg: 'day', off: [] } };
check('적용: 산 바닥재만(안 산 건 거부, 기본은 공짜)', planEquip(own, 'floor', 'floor_grass').village.floor === 'floor_grass' && !planEquip(own, 'floor', 'floor_hay').ok && planEquip(own, 'floor', 'worn').ok && !planEquip(own, 'floor', 'sawdust').ok && !planEquip(own, 'floor', 'bg_space').ok);
check('적용: 배경도 종류가 맞고 산 것만', planEquip(own, 'bg', 'bg_space').village.bg === 'bg_space' && !planEquip(own, 'bg', 'bg_sea').ok && !planEquip(own, 'bg', 'floor_grass').ok);
const off1 = planEquip(own, 'object', 'bowl').village;
check('물건 치우기/놓기 토글, 안 산 물건 거부', off1.off.includes('bowl') && !planEquip({ ...own, village: off1 }, 'object', 'bowl').village.off.includes('bowl') && !planEquip(own, 'object', 'lamp').ok && !planEquip(own, 'object', 'house').ok);
check('placedOf: 산 물건 중 치워 두지 않은 것만(집·쳇바퀴 제외)', bought(placedOf({ ownedItems: ['house', 'bowl', 'plant'], village: { off: ['plant'] } })).join() === 'bowl');
check('villageOf: 안 산 바닥/배경이 저장돼 있어도 기본으로 안전하게', villageOf({ ownedItems: [], village: { floor: 'floor_grass', bg: 'bg_sea', off: ['bowl', 'zzz'] } }).floor === 'worn' && villageOf({ ownedItems: [], village: { bg: 'bg_sea' } }).bg === 'day' && villageOf({ village: { off: ['bowl', 'zzz'] } }).off.length === 1);
// ── 집·쳇바퀴·침대 모양(2026-12-08) ──
{
  const u0 = { coins: 1000, ownedItems: [] };
  const r1 = planPurchase(u0, 'bed_cloud', '', '2026-12-08');
  check('모양: 침대 없이 구름 침대를 사면 침대도 생기고 바로 구름 모양', r1.ok && r1.patch.ownedItems.includes('bed') && r1.patch.ownedItems.includes('bed_cloud') && r1.patch.village.skin.bed === 'bed_cloud' && r1.patch.coins === 1000 - 130);
  const u1 = { ...u0, ...r1.patch };
  check('모양: 같은 모양 두 번 못 삼', planPurchase(u1, 'bed_cloud', '', '2026-12-08').error === 'owned');
  check('모양: 모양을 사도 펫이 안 생김', !('pets' in r1.patch));
  check('모양: placedOf에 침대(bed)가 놓임 → 섹수하기 판정 그대로', placedOf(u1).includes('bed') && !placedOf(u1).includes('bed_cloud'));
  const e1 = planEquip(u1, 'skin', 'bed');
  check('모양: 기본 모양으로 되돌리기(키는 base로 남김, merge 안전)', e1.ok && e1.village.skin.bed === 'bed' && villageOf({ ...u1, village: e1.village }).skin.bed === undefined);
  check('모양: 안 산 모양은 적용 불가', !planEquip(u1, 'skin', 'bed_heart').ok && !planEquip(u1, 'skin', 'house_castle').ok);
  check('모양: 안 산 모양이 저장돼 있어도 villageOf가 무시', villageOf({ ownedItems: ['house'], village: { skin: { house: 'house_castle', wheel: 'bed_wood' } } }).skin.house === undefined);
  const off = { ...u1, village: { ...u1.village, off: ['bed'] } };
  check('모양: 치워 둔 침대에 모양을 적용하면 다시 놓임', planEquip(off, 'skin', 'bed_cloud').village.off.includes('bed') === false);
  check('모양: 상점 탭 — 집·바퀴·침대는 home에만, object에선 빠짐', shopItemsFor('home').length === 12 && !shopItemsFor('object').some((i) => ['house', 'wheel', 'bed'].includes(i.id)));
  const ps = await import('./src/lib/pixelSprites.js').catch(() => null);
  if (ps) check('모양: 그림 크기가 기본과 같음(문·바퀴·베개 자리 고정)', ['house_log', 'house_mushroom', 'house_castle'].every((k) => ps.OBJ_SIZE[k][0] === ps.OBJ_SIZE.house[0] && ps.OBJ_SIZE[k][1] === ps.OBJ_SIZE.house[1]) && ['wheel_wood', 'wheel_neon', 'wheel_gold'].every((k) => ps.OBJ_SIZE[k] + '' === ps.OBJ_SIZE.wheel + '') && ['bed_wood', 'bed_cloud', 'bed_heart'].every((k) => ps.OBJ_SIZE[k] + '' === ps.OBJ_SIZE.bed + ''));
}
check('villageOf: 옛 기본 바닥(sawdust)은 낡은 마루로, 벽지·문 기본은 worn', (() => { const v = villageOf({ ownedItems: [], village: { floor: 'sawdust' } }); return v.floor === 'worn' && v.wall === 'worn' && v.door === 'worn' && v.bg === 'day'; })());
check('적용: 벽지·문도 산 것만, 종류가 맞아야', (() => { const o = { ownedItems: ['wall_brick', 'door_iron'] }; return planEquip(o, 'wall', 'wall_brick').village.wall === 'wall_brick' && planEquip(o, 'door', 'door_iron').village.door === 'door_iron' && !planEquip(o, 'wall', 'wall_rose').ok && !planEquip(o, 'door', 'wall_brick').ok && planEquip(o, 'wall', 'worn').ok; })());
check('상품: 벽지·바닥·문 모두 그림이 있다', (() => { const ids = SHOP_ITEMS.filter((i) => ['wall', 'floor', 'door'].includes(i.cat)).map((i) => i.cat + ':' + i.id); return ids.every((k) => { const [c, id] = k.split(':'); return !!ART[c][id]; }); })());
{ // 배치 편집(칸 옮기기·뒤집기) — 순수 판정
  const u = { ownedItems: ['house', 'wheel', 'bowl', 'sofa', 'bench', 'fence'], village: { off: [] } };
  const a = planArrangeFor(u, 'sofa', { c: F(6) });
  check('배치: 빈 칸으로 옮기면 그 칸, 다른 물건 칸도 고정(집 0·쳇바퀴 3 포함)', a.ok && a.village.pos.sofa.n === F(6) && a.village.pos.bowl.n === F(1) && a.village.pos.bench.n === F(10) && a.village.pos.house.n === F(0) && a.village.pos.wheel.n === F(3), JSON.stringify(a));
  const u2 = { ...u, village: a.village };
  { const sw = planArrangeFor(u2, 'bench', { c: F(6) }); check('배치: 물건이 있는 칸으로 옮기면 서로 자리 바꿈(겹침 없음)', sw.ok && sw.village.pos.bench.n === F(6) && sw.village.pos.sofa.n === F(10) && sw.village.pos.bowl.n === F(1) && new Set(Object.values(sw.village.pos).map((p) => p.n)).size === Object.keys(sw.village.pos).length, JSON.stringify(sw.village?.pos)); }
  check('배치: 범위 밖 거부', planArrangeFor(u2, 'bench', { c: CELLS }).error === 'cell' && planArrangeFor(u2, 'bench', { c: 2.5 }).error === 'cell' && planArrangeFor(u2, 'bench', { c: -1 }).error === 'cell');
  { const h = planArrangeFor(u2, 'house', { c: F(17) }); check('배치: 집도 옮길 수 있다', h.ok && h.village.pos.house.n === F(17) && h.village.pos.sofa.n === F(6), JSON.stringify(h.village?.pos)); }
  { const w = planArrangeFor(u2, 'wheel', { c: F(0) }); check('배치: 쳇바퀴를 집 칸으로 → 둘이 자리 바꿈', w.ok && w.village.pos.wheel.n === F(0) && w.village.pos.house.n === F(3), JSON.stringify(w.village?.pos)); }
  { const wf = planArrangeFor(u2, 'wheel', { f: 1 }); check('배치: 쳇바퀴 뒤집기', wf.ok && wf.village.pos.wheel.f === 1 && wf.village.pos.wheel.n === F(3)); }
  check('배치: 안 산 물건·안 산 집·울타리는 못 옮김', planArrangeFor(u2, 'bed', { c: F(7) }).error === 'item' && planArrangeFor(u2, 'fence', { c: F(7) }).error === 'item' && planArrangeFor({ ownedItems: ['bowl'], village: {} }, 'house', { c: F(7) }).error === 'item');
  check('배치: 예전 저장값(집·쳇바퀴 칸 없음)이면 집 0·쳇바퀴 3', (() => { const r = planArrangeFor({ ownedItems: ['house', 'wheel', 'bowl'], village: { pos: { bowl: { c: 5, f: 0 } } } }, 'bowl', { f: 1 }); return r.ok && r.village.pos.house.n === F(0) && r.village.pos.wheel.n === F(3) && r.village.pos.bowl.n === F(5); })());
  const fl = planArrangeFor(u2, 'sofa', { f: 1 });
  check('배치: 뒤집기는 칸 유지 + f=1, 다시 뒤집으면 0', fl.ok && fl.village.pos.sofa.n === F(6) && fl.village.pos.sofa.f === 1 && planArrangeFor({ ...u, village: fl.village }, 'sofa', { f: 0 }).village.pos.sofa.f === 0);
  check('액자: 상점에 있고(바닥 칸 아님) 사진 주소는 https만 남는다', SHOP_ITEMS.find((i) => i.id === 'frame')?.slot && !planArrangeFor({ ownedItems: ['frame'], village: {} }, 'frame', { c: F(5) }).ok
    && villageOf({ ownedItems: ['frame'], village: { photo: 'https://firebasestorage.googleapis.com/x.jpg' } }).photo === 'https://firebasestorage.googleapis.com/x.jpg'
    && villageOf({ village: { photo: 'javascript:alert(1)' } }).photo === null && villageOf({ village: { photo: 'http://a/b.jpg' } }).photo === null && villageOf({}).photo === null);
  check('액자 사진은 배치 편집을 해도 유지', planArrangeFor({ ownedItems: ['sofa', 'frame'], village: { photo: 'https://a.b/c.jpg' } }, 'sofa', { c: 4 }).village.photo === 'https://a.b/c.jpg');
  check('villageOf: 이상한 pos 값은 정리', JSON.stringify(villageOf({ ownedItems: [], village: { pos: { sofa: { c: 99, f: 7 }, zzz: { c: 1 }, bowl: 'x' } } }).pos) === JSON.stringify({ sofa: { n: null, f: 0 } }));
  check('집·쳇바퀴: 그림 크기 = DIM(×OBJ_MUL), 동작 use', ['house', 'wheel'].every((id) => Math.abs(DIM[id][0] - OBJ_SIZE[id][0] * 2 * OBJ_MUL[id]) < 1 && Math.abs(DIM[id][1] - OBJ_SIZE[id][1] * 2 * OBJ_MUL[id]) < 1 && OBJ_ACTIONS[id].kind === 'use'));
  check('가구 11종: 상점에 있고 그림·크기·동작이 있다', ['sofa', 'bed', 'vanity', 'cushion', 'bench', 'dumbbell', 'punch', 'tent', 'campfire', 'arcade', 'bookshelf'].every((id) => SHOP_ITEMS.find((i) => i.id === id)?.slot && OBJ_SIZE[id] && DIM[id] && OBJ_ACTIONS[id] && DIM[id][0] === OBJ_SIZE[id][0] * 2 && DIM[id][1] === OBJ_SIZE[id][1] * 2));
}
// 상점 정리(2026-12-08): 판매 끝(retired) · 12월 한정(month) · 새 가구
{
  const RET = ['bowl', 'bottle', 'fence', 'lamp', 'dumbbell', 'floor_white'], rich = { coins: 99999, ownedItems: [] };
  check('판매 끝 6종: 구매 거부(retired), 코인 그대로', RET.every((id) => planPurchase(rich, id, '', T, NOW_DEC).error === 'retired'));
  check('판매 끝: 안 가진 사람 상점엔 안 보이고, 가진 사람에겐 보인다(놓기/치우기)', !shopItemsFor('object', [], NOW_DEC).some((i) => RET.includes(i.id)) && shopItemsFor('object', ['lamp', 'bowl'], NOW_DEC).filter((i) => RET.includes(i.id)).length === 2 && !shopItemsFor('floor', [], NOW_DEC).some((i) => i.id === 'floor_white'));
  check('판매 끝 물건도 가진 건 그대로 놓이고 치울 수 있다', bought(placedOf({ ownedItems: ['lamp', 'bowl'], village: {} })).join() === 'lamp,bowl' && planEquip({ ownedItems: ['lamp'], village: {} }, 'object', 'lamp').ok);
  check('크리스마스 트리: 12월(KST)에만 판매', planPurchase(rich, 'xmas_tree', '', T, NOW_DEC).ok && planPurchase(rich, 'xmas_tree', '', T, NOW_JAN).error === 'season' && planPurchase(rich, 'xmas_tree', '', T, NOW_NOV).error === 'season' && shopItemsFor('object', [], NOW_JAN).every((i) => i.id !== 'xmas_tree') && shopItemsFor('object', ['xmas_tree'], NOW_JAN).some((i) => i.id === 'xmas_tree'));
  check('새 가구 4종: 그림 크기 = DIM, 동작·기본 칸 있음, 구매 가능', ['table', 'turntable', 'bath', 'xmas_tree'].every((id) => OBJ_SIZE[id] && DIM[id][0] === OBJ_SIZE[id][0] * 2 && DIM[id][1] === OBJ_SIZE[id][1] * 2 && OBJ_ACTIONS[id] && planPurchase(rich, id, '', T, NOW_DEC).ok && placedOf({ ownedItems: [id], village: {} })[0] === id));
  check('놀이 아이템 4종(1.0.231): 그림 크기 = DIM, 동작·기본 칸 있음, 구매 가능', ['fishbowl', 'bubbles', 'trampoline', 'discoball'].every((id) => OBJ_SIZE[id] && DIM[id][0] === OBJ_SIZE[id][0] * 2 && DIM[id][1] === OBJ_SIZE[id][1] * 2 && OBJ_ACTIONS[id] && planPurchase(rich, id, '', T, NOW_DEC).ok && placedOf({ ownedItems: [id], village: {} })[0] === id));
  check('욕조 = use(그림 속 목욕), 턴테이블 = 춤', OBJ_ACTIONS.bath.kind === 'use' && OBJ_ACTIONS.turntable.anim === 'dance');
}
// 햄찌 옷장(2026-12-08)
{
  const WEAR = SHOP_ITEMS.filter((i) => i.cat === 'wear'), rich = { coins: 99999, ownedItems: [] };
  check('옷: 40종, 부위가 맞고, 전부 도트 그림이 있다', WEAR.length >= 40 && WEAR.every((i) => WEAR_PARTS.includes(i.part) && WEAR_ART_IDS.has(i.id) && (i.missionOnly || i.price > 0) && i.unique), WEAR.filter((i) => !WEAR_ART_IDS.has(i.id)).map((i) => i.id).join());
  check('옷 구매 = 바로 입는다(같은 부위는 바꿔 입음)', (() => { const r = planPurchase({ ...rich, ownedItems: ['w_cap'], outfit: { head: 'w_cap', eyes: 'zz' } }, 'w_crown', '', T, NOW_DEC); return r.ok && r.patch.outfit.head === 'w_crown' && !r.patch.outfit.eyes && r.patch.ownedItems.includes('w_crown'); })());
  check('컨셉복 ↔ 상의·하의는 서로 벗긴다', (() => { const a = putOn({ top: 'w_tee', bottom: 'w_jeans', head: 'w_cap' }, 'w_police'); const b = putOn(a, 'w_jeans'); return a.suit === 'w_police' && !a.top && !a.bottom && a.head === 'w_cap' && b.bottom === 'w_jeans' && !b.suit; })());
  check('벗기·정리: 모르는 id·부위 안 맞는 것·안 산 것 제거', !takeOff({ head: 'w_cap' }, 'w_cap').head && JSON.stringify(cleanOutfit({ head: 'w_tee', top: 'w_tee', zz: 1, suit: 'w_tux' })) === JSON.stringify({ suit: 'w_tux' }) && JSON.stringify(outfitOf({ ownedItems: ['w_cap'], outfit: { head: 'w_cap', eyes: 'w_sunglass' } })) === JSON.stringify({ head: 'w_cap' }));
  check('입기 저장(planWear): 산 것만', planWear({ ownedItems: ['w_cap'] }, { head: 'w_cap' }).ok && planWear({ ownedItems: ['w_cap'] }, { head: 'w_cap', eyes: 'w_sunglass' }).error === 'notOwned');
  check('12월 한정 옷(산타 모자·산타 옷·스웨터)', ['w_santa', 'w_santa_suit', 'w_xmas_sweater'].every((id) => planPurchase(rich, id, '', T, NOW_DEC).ok && planPurchase(rich, id, '', T, NOW_JAN).error === 'season'));
  await reset({ coins: 500, ownedItems: ['w_cap'], outfit: { head: 'w_cap' } });
  const rw = await purchaseItem(db, ref, U, 'w_tux', '', T); let mw = await mine();
  check('옷 구매 트랜잭션: 코인 차감 + 소유 + 입기(모자 유지)', rw.ok && mw.coins === 500 - priceOf('w_tux') && mw.ownedItems.includes('w_tux') && mw.outfit.suit === 'w_tux' && mw.outfit.head === 'w_cap' && rw.user.outfit.suit === 'w_tux', JSON.stringify(mw));
  await updateDoc(ref, { [`${U}.outfit`]: { suit: 'w_tux' } }); mw = await mine();
  check('입기 저장(필드 경로 updateDoc)은 맵을 통째 바꿔 벗은 부위가 지워진다, 코인 무변화', !mw.outfit.head && mw.outfit.suit === 'w_tux' && mw.coins === 500 - priceOf('w_tux'), JSON.stringify(mw));
}
// 입양 아기 햄찌 성장 · 성별 · 아기 옷 · 아기 용품 · 프라이드 옷(2026-12-08)
{
  const rich = { coins: 99999, ownedItems: [], pets: [] };
  const adopt = planPurchase(rich, 'ticket', '콩이', T, NOW_DEC, () => 0.99);
  const np = adopt.patch?.pets?.[0];
  check('입양 = 아기(baby) + 성별 랜덤 + 점수 0', adopt.ok && np.baby === true && np.gender === 'nonbinary' && np.grow.pts === 0 && np.grow.day === T, JSON.stringify(np));
  check('성별 6가지가 모두 나올 수 있다', new Set([0, 0.17, 0.34, 0.5, 0.67, 0.84, 0.999].map((r) => randomGender(() => r))).size === 6 && GENDERS.map((g) => g.label).join() === '아들,딸,게이,레즈,트랜스젠더,논바이너리');
  const bp = (pts, extra = {}) => ({ id: 'p1', name: '콩이', baby: true, gender: 'girl', grow: { pts, day: '', fed: '' }, ...extra });
  check('단계: 0→1 · 3→2 · 7→3 · 14→4 · 28→5', [0, 2, 3, 6, 7, 13, 14, 27, 28].map((n) => petStageOf(bp(n), 5)).join() === '1,1,2,2,3,3,4,4,5');
  check('단계: 메인보다 커지지 않음, 메인이 알이면 알, 예전 입양(baby 없음)은 메인 단계', petStageOf(bp(28), 3) === 3 && petStageOf(bp(10), 0) === 0 && petStageOf({ id: 'x', name: 'a' }, 4) === 4);
  check('크기: 0.65 → 1', petScaleOf(bp(0)) === 0.65 && petScaleOf(bp(28)) === 1 && petScaleOf({ id: 'x', name: 'a' }) === 1);
  const old = { id: 'p0', name: '옛', adoptedAt: '2026-11-01' };
  const g1 = planGrow({ pets: [old, bp(2, { grow: { pts: 2, day: '2026-12-01', fed: '' } })] }, '2026-12-02');
  const g2 = planGrow({ pets: g1.pets }, '2026-12-02');
  check('방문 점수: 하루 1번만 +1, 예전 햄찌는 그대로', g1.n === 1 && g1.pets[1].grow.pts === 3 && g2.n === 0 && g1.pets[0] === old);
  check('방문 점수: 다 크면(28) 더 안 오름', planGrow({ pets: [bp(28)] }, '2026-12-02').n === 0);
  check('분유: 젖병 없으면 불가', planFeedBabies({ ownedItems: [], pets: [bp(1)] }, T).error === 'bottle' && babiesToFeed({ ownedItems: [], pets: [bp(1)] }, T) === 0);
  const f1 = planFeedBabies({ ownedItems: ['baby_bottle'], pets: [bp(1)] }, T);
  check('분유: 하루 1번 +1(방문 점수와 별개)', f1.ok && f1.pets[0].grow.pts === 2 && f1.pets[0].grow.fed === T && planFeedBabies({ ownedItems: ['baby_bottle'], pets: f1.pets }, T).error === 'done' && nextGrowOf(f1.pets[0]) === 1);
  // 트랜잭션(실제 규칙 + 에뮬레이터): 동시에 여러 번 불러도 하루 1번
  await reset({ coins: 50, ownedItems: ['baby_bottle'], pets: [old, bp(0, { grow: { pts: 0, day: '2026-11-30', fed: '' } })] });
  const gr = await Promise.all([1, 2, 3].map(() => growBabies(db, ref, U, T)));
  const fr = await Promise.all([1, 2, 3].map(() => feedBabies(db, ref, U, T)));
  let mb = await mine();
  check('성장 트랜잭션: 방문 3중 동시 = +1, 분유 3중 동시 = +1, 코인·예전 햄찌 무변화', gr.filter((x) => x.ok).length === 1 && fr.filter((x) => x.ok).length === 1 && mb.pets[1].grow.pts === 2 && mb.coins === 50 && JSON.stringify(mb.pets[0]) === JSON.stringify(old), JSON.stringify(mb.pets));
  // 아기 옷: 사면 babyOutfit에(메인 옷장은 그대로), 메인 옷 저장에는 못 섞는다
  await reset({ coins: 500, ownedItems: ['w_cap'], outfit: { head: 'w_cap' } });
  const rb = await purchaseItem(db, ref, U, 'w_bib', '', T); mb = await mine();
  check('아기 옷 구매 = 아기 옷장에 입힘, 메인 옷 그대로', rb.ok && mb.babyOutfit?.top === 'w_bib' && mb.outfit.head === 'w_cap' && mb.coins === 500 - priceOf('w_bib'), JSON.stringify(mb));
  check('옷장 분리: 메인 옷 저장에 아기 옷 X, 아기 옷장에 메인 옷 X', !planWear({ ownedItems: ['w_bib', 'w_cap'] }, { top: 'w_bib', head: 'w_cap' }).outfit.top && !planWear({ ownedItems: ['w_bib', 'w_cap'] }, { top: 'w_bib', head: 'w_cap' }, true).outfit.head && babyOutfitOf({ ownedItems: ['w_bib'], babyOutfit: { top: 'w_bib' } }).top === 'w_bib' && !outfitOf({ ownedItems: ['w_bib'], outfit: { top: 'w_bib' } }).top);
  const PRIDE = ['w_drag', 'w_disco', 'w_tutu', 'w_drag_wig', 'w_tiara', 'w_rainbow_glass', 'w_platform', 'w_pride_flag', 'w_discoball', 'w_rainbow_cape'], BABYW = ['w_pacifier', 'w_bib', 'w_babyhat', 'w_onesie', 'w_rattle'];
  check('프라이드 옷 10종 + 아기 옷 5종: 상점에 있고 그림이 있다', [...PRIDE, ...BABYW].every((id) => SHOP_ITEMS.find((i) => i.id === id)?.cat === 'wear' && WEAR_ART_IDS.has(id)) && BABYW.every((id) => itemOf(id).baby) && PRIDE.every((id) => !itemOf(id).baby));
  check('아기 용품: 요람·유모차·놀이매트·갈이대 = 그림 크기 = DIM, 동작·기본 칸 있음 / 모빌·젖병 상점', ['cradle', 'stroller', 'playmat', 'changer'].every((id) => DIM[id][0] === OBJ_SIZE[id][0] * 2 && DIM[id][1] === OBJ_SIZE[id][1] * 2 && OBJ_ACTIONS[id] && planPurchase(rich, id, '', T, NOW_DEC).ok && placedOf({ ownedItems: [id], village: {} })[0] === id) && OBJ_SIZE.mobile && planPurchase(rich, 'baby_bottle', '', T, NOW_DEC).ok);
  check('꾸미기 가격 인하: 가장 비싼 것 160 이하, 150 이상이던 소파 100', Math.max(...SHOP_ITEMS.filter((i) => ['object', 'wall', 'floor', 'door', 'bg'].includes(i.cat) && !i.retired && i.id !== 'gold_key').map((i) => i.price)) <= 160 && priceOf('sofa', 0) === 100);
}
check('가격 티어: 작은 물건 ≤ 80, 전부 사면 약 1,900', priceOf('bowl', 0) <= 80 && SHOP_ITEMS.filter((i) => i.price).reduce((a, i) => a + i.price, 0) + T1 + T2 > 1500, String(SHOP_ITEMS.filter((i) => i.price).reduce((a, i) => a + i.price, 0)));

// 순수 함수
// 마을 똥 모델 v2(2026-12-03): 생성 시각별 추적 · 12시간 = 오염 · XP 획득 계수 · 청소부 처리량 = 햄찌 1마리분
const H = 3600000, t0 = POOP_V2_EPOCH + 10 * 24 * H;
const V0 = { ts: [], gen: t0, cln: t0 };
const sim = (n, mm, hours, vp = V0) => simulatePoop(vp, t0 + hours * H, n, mm);
const dirtyAt = (n, mm, hours, vp = V0) => dirtyCount(sim(n, mm, hours, vp).ts, t0 + hours * H);
check('똥: 1마리 6시간에 1개(5.9시간엔 0)', sim(1, 0, 6).ts.length === 1 && sim(1, 0, 5.9).ts.length === 0);
check('똥: 마릿수가 많을수록 자주(3마리는 2시간에 1개)', sim(3, 0, 2).ts.length === 1 && poopIntervalMs(3) < poopIntervalMs(2) && poopIntervalMs(2) < poopIntervalMs(1));
check('똥: 상한 2N+1(3/5/7)', sim(1, 0, 999).ts.length === 3 && sim(2, 0, 999).ts.length === 5 && sim(3, 0, 999).ts.length === 7 && poopCap(3) === 7);
check('똥: 생성 시각이 각각 기록된다(6h·12h·18h)', JSON.stringify(sim(1, 0, 19).ts) === JSON.stringify([t0 + 6 * H, t0 + 12 * H, t0 + 18 * H]));
check('오염: 12시간 넘은 똥만(11.9h=0, 12h=1)', dirtyAt(1, 0, 6 + 11.9) === 0 && dirtyAt(1, 0, 18) === 1);
check('XP 계수: 오염 1개 −10%, 3개 −30%, 5개 이상 −50%(상한)', xpPenaltyFor(1) === 0.1 && Math.abs(xpPenaltyFor(3) - 0.3) < 1e-9 && xpPenaltyFor(5) === 0.5 && xpPenaltyFor(7) === 0.5 && xpPenaltyFor(0) === 0);
check('결정적: 같은 입력이면 몇 번 불러도 같은 결과(읽기는 상태를 안 바꾼다)', JSON.stringify(sim(3, 1, 77)) === JSON.stringify(sim(3, 1, 77)) && JSON.stringify(V0) === JSON.stringify({ ts: [], gen: t0, cln: t0 }));
// 청소부 M × 햄찌 N 장기 누적(30일 손 놓음)
const steady = {};
for (const n of [1, 2, 3]) for (let mm = 0; mm <= n; mm++) {
  const maxDirty = Math.max(...Array.from({ length: 48 }, (_, k) => dirtyAt(n, mm, 30 * 24 + k)));
  const maxN = Math.max(...Array.from({ length: 48 }, (_, k) => sim(n, mm, 30 * 24 + k).ts.length));
  steady[`N${n}M${mm}`] = { dirty: maxDirty, n: maxN };
}
console.log('정상 상태(30일 손 놓음, 이후 48시간 중 최대):', JSON.stringify(steady));
check('M = N이면 균형: 오염 0, 쌓여도 1개', [1, 2, 3].every((n) => steady[`N${n}M${n}`].dirty === 0 && steady[`N${n}M${n}`].n <= 1), JSON.stringify(steady));
check('M < N이면 쌓인다: 오염 생김, 모자란 수가 클수록 많거나 같음', steady.N2M1.dirty > 0 && steady.N3M2.dirty > 0 && steady.N3M1.dirty >= steady.N3M2.dirty && steady.N3M0.dirty >= steady.N3M1.dirty, JSON.stringify(steady));
check('모자란 청소부 1마리 → 약 −30%(오염 3), 2마리 이상 → −50%', [['N1M0'], ['N2M1'], ['N3M2']].every(([k]) => steady[k].dirty === 3) && xpPenaltyFor(steady.N3M1.dirty) === 0.5 && xpPenaltyFor(steady.N3M0.dirty) === 0.5, JSON.stringify(steady));
check('청소부는 가장 오래된 똥부터(N2 M1, 7h: 3h·6h 중 3h 것이 남지 않음)', (() => { const s = simulatePoop(V0, t0 + 6 * H, 2, 1); return s.ts.length === 1 && s.ts[0] === t0 + 6 * H; })());
check('청소부는 햄찌 수에 안 들어간다(생성 간격은 햄찌 수로만)', sim(1, 1, 999).ts.length <= 1 && sim(1, 0, 6).ts.length === 1 && poopIntervalMs(1) === 6 * H);
check('청소부 없던 동안은 청소 시계가 멈춤(나중에 사도 과거로 안 치움)', (() => { const a = simulatePoop(V0, t0 + 30 * H, 1, 0); const b = simulatePoop(a, t0 + 30 * H + 1, 1, 1); return a.ts.length === 3 && b.ts.length === 3 && a.cln === t0 + 30 * H; })());
check('아주 오래 비워도(400일) 계산이 끝나고 상한 유지', sim(3, 0, 400 * 24).ts.length === 7 && sim(3, 3, 400 * 24).ts.length <= 1);
check('옛 저장값 {n, at}: 새 규칙 시작 시각에 생긴 것으로(배포 직후 갑자기 오염 안 됨)', (() => { const s = simulatePoop({ n: 3, at: 5 }, POOP_V2_EPOCH + 1, 1, 0); return s.ts.length === 3 && dirtyCount(s.ts, POOP_V2_EPOCH + 1) === 0 && dirtyCount(s.ts, POOP_V2_EPOCH + 12 * H) === 3; })());
check('저장값이 없으면 시작 시각부터(0개에서 시작)', simulatePoop(undefined, POOP_V2_EPOCH, 1, 0).ts.length === 0);
// XP 계수: 얻는 순간에만 곱한다 — 중복 불가
const dirtyU = { villagePoop: { ts: [t0, t0 + H, t0 + 2 * H], gen: t0 + 2 * H, cln: t0 }, pets: [{ id: 'a', name: 'a' }, { id: 'b', name: 'b' }] };
const now30 = t0 + 14 * H;
check('xpMultOf: 오염 3개 → 0.7, 몇 번 읽어도 같은 값(깎지 않음)', xpMultOf(dirtyU, now30) === 0.7 && xpMultOf(dirtyU, now30) === 0.7 && JSON.stringify(dirtyU.villagePoop.ts) === JSON.stringify([t0, t0 + H, t0 + 2 * H]));
check('scaleXp: 10×0.7=7, 10×0.5=5, 2×0.5=1(최소 1), 0은 0', scaleXp(10, 0.7) === 7 && scaleXp(10, 0.5) === 5 && scaleXp(2, 0.5) === 1 && scaleXp(3, 0.5) === 2 && scaleXp(0, 0.5) === 0 && scaleXp(10, 1) === 10);
check('XP 계수는 이미 가진 XP를 안 건드린다: 10번 연속 행동해도 각 행동이 같은 비율(누적 곱 아님)', (() => { let xp = 0; for (let i = 0; i < 10; i++) xp += scaleXp(10, xpMultOf(dirtyU, now30)); return xp === 70; })());
{
  const cleaned = removePoops(dirtyU, now30, 'all');
  check('치우면 즉시 원래대로(계수 1)', xpMultOf({ ...dirtyU, villagePoop: cleaned.vp }, now30) === 1 && cleaned.removed === 7 && cleaned.dirty === 3, JSON.stringify(cleaned));   // 2시간마다 새로 생긴 깨끗한 똥 4개 + 오염 3개
  const once = removePoops(dirtyU, now30, [t0]); const twice = removePoops({ ...dirtyU, villagePoop: once.vp }, now30, [t0]);
  check('같은 똥 두 번 치우기 → 두 번째는 0개(코인 중복 없음)', once.removed === 1 && twice.removed === 0);
  // 상대가 앱을 여는 경로(evaluateOnLoad → withoutMoney 저장)는 villagePoop을 쓰지 않는다 → 계수 무변화. 여기서는 "상대 기기의 시각에 다시 계산"해도 같은 값인지 확인.
  const partnerView = JSON.parse(JSON.stringify(dirtyU));
  check('상대가 열어도 영향 없음: 같은 저장값이면 어느 기기에서 계산해도 같은 계수, 저장값 불변', xpMultOf(partnerView, now30) === xpMultOf(dirtyU, now30) && JSON.stringify(partnerView) === JSON.stringify(dirtyU));
}
check('마을 똥 코인: 하나에 +1, 하루 ' + POOP_COIN_DAY + '까지, 다음 날 다시', (() => {
  const a = poopCoinFor({}, T, 2), b = poopCoinFor({ poopCoin: a.poopCoin }, T, 5), c = poopCoinFor({ poopCoin: b.poopCoin }, T, 1), d = poopCoinFor({ poopCoin: b.poopCoin }, '2026-12-02', 4);
  return a.coins === 2 && b.coins === 1 && c.coins === 0 && b.poopCoin.n === 3 && d.coins === 3;
})());
check('MONEY_KEYS: 새 필드(cleaners·poopCoin)는 통째 저장에서 빠진다', (() => { const src = readFileSync('src/CoupleTamagotchi.jsx', 'utf8'); const line = src.split('\n').find((l) => l.startsWith('const MONEY_KEYS')); return line.includes("'cleaners'") && line.includes("'poopCoin'") && line.includes("'villagePoop'"); })());
// 구매가 햄찌/청소부 수를 바꿀 때 지금까지의 똥을 옛 수로 확정
{
  const u = { coins: 999, villagePoop: { ts: [], gen: t0, cln: t0 } };
  const p = planPurchase(u, 'cleaner', '', T, t0 + 19 * H);
  check('청소부 구매 시 똥 상태를 옛 수(청소부 0)로 확정 후 저장', p.ok && p.patch.villagePoop.ts.length === 3 && p.patch.villagePoop.cln === t0 + 19 * H, JSON.stringify(p.patch.villagePoop));
  const q = planPurchase(u, 'ticket', '콩', T, t0 + 7 * H);
  check('입양 시에도 확정(1마리 기준 7시간 → 1개)', q.ok && q.patch.villagePoop.ts.length === 1);
  check('다른 물건은 똥 필드를 안 건드림', planPurchase(u, 'house', '', T, t0).patch.villagePoop === undefined);
}
check('userPoop: 옛 소유(cleaner) = 1마리분 처리', userPoop({ ownedItems: ['cleaner'], villagePoop: V0 }, t0 + 999 * H).ts.length <= 1 && DIRTY_MS === 12 * H);
check('이름 8자 제한(이모지 포함 코드포인트 단위)', cleanPetName('가나다라마바사아자차') === '가나다라마바사아' && cleanPetName('🐹🐹🐹🐹🐹🐹🐹🐹🐹') === '🐹'.repeat(8));
check('필드 없는 옛 데이터도 안전(coins 0 → 부족)', planPurchase({}, 'house', '', T).error === 'coins');
check('알 수 없는 아이템 거부', planPurchase({ coins: 999 }, 'castle', '', T).error === 'unknown');


// ── 상대 마을 흔적(밥/좋아요) ─────────────────────────────────────────
const O = '현하';
const vfull = { stage: 2, level: 4, xp: 50, hunger: 40, love: 50, health: 70, weight: 55, coins: 77, ownedItems: ['house', 'lamp'], pets: [{ id: 'p1', name: 'a' }], village: { floor: 'hay', bg: 'night', off: ['lamp'] }, villagePoop: { n: 2, at: 5 }, todayInteracted: T, todayFeedCount: 2, todayFeedDate: T, todaySnack: 1, lastSnackDate: T };
const vseed = (o = {}, me = {}) => setDoc(ref, { [U]: { ...vfull, ...me }, [O]: { ...vfull, ...o } });
const vboth = async () => (await getDoc(ref)).data();
const vstrip = (u) => { const c = { ...u }; delete c.guest; delete c.visitSent; return c; };

await vseed();
const vb = await vboth();
r = await leaveTrace(db, ref, U, O, 'feed', T);
let a = await vboth();
check('밥 주고 오기: 성공, 상대 guest에 흔적(밥 대기 1)', r.ok && a[O].guest.from === U && a[O].guest.fed === true && a[O].guest.pendingFeed === 1 && a[O].guest.seen === false, JSON.stringify(a[O].guest));
check('밥 주고 오기: 상대 문서에서 guest 외 모든 필드 그대로(코인·꾸미기·수치·한도)', JSON.stringify(vstrip(a[O])) === JSON.stringify(vstrip(vb[O])), JSON.stringify(a[O]));
check('밥 주고 오기: 내 문서도 visitSent 외 그대로(코인·보상 없음)', JSON.stringify(vstrip(a[U])) === JSON.stringify(vstrip(vb[U])) && a[U].visitSent.fed === true && a[U].visitSent.liked === false, JSON.stringify(a[U]));
check('밥을 줘도 상대 수치는 주인이 정산하기 전엔 그대로(hunger 40)', a[O].hunger === 40 && a[O].love === 50);

r = await leaveTrace(db, ref, U, O, 'feed', T); a = await vboth();
check('같은 날 밥 2번째 거부, 대기 수 그대로', !r.ok && r.error === 'done' && a[O].guest.pendingFeed === 1);
r = await leaveTrace(db, ref, U, O, 'like', T); a = await vboth();
check('좋아요는 별개 한도로 성공, 밥 기록 유지', r.ok && a[O].guest.liked === true && a[O].guest.fed === true && a[O].guest.pendingFeed === 1 && a[U].visitSent.fed && a[U].visitSent.liked, JSON.stringify([a[O].guest, a[U].visitSent]));
r = await leaveTrace(db, ref, U, O, 'like', T);
check('좋아요 2번째 거부', !r.ok && r.error === 'done');
r = await leaveTrace(db, ref, U, O, 'coins', T);
check('허용 안 된 종류(coins) 거부', !r.ok && r.error === 'kind');
r = await leaveTrace(db, ref, U, U, 'feed', T);
check('자기 마을엔 불가', !r.ok && r.error === 'self');

r = await leaveTrace(db, ref, U, O, 'feed', '2026-12-02'); a = await vboth();
check('다음 날 다시 가능, 안 읽은 밥 대기 누적 2, 오늘 기준으로 흔적 갱신', r.ok && a[O].guest.day === '2026-12-02' && a[O].guest.pendingFeed === 2 && a[O].guest.liked === false && a[O].guest.fed === true, JSON.stringify(a[O].guest));
for (const d of ['2026-12-03', '2026-12-04', '2026-12-05']) await leaveTrace(db, ref, U, O, 'feed', d);
a = await vboth();
check('밥 대기는 상한 3', a[O].guest.pendingFeed === VISIT.pendingCap, String(a[O].guest.pendingFeed));

let vs = await settleGuest(db, ref, O); a = await vboth();
check('주인 정산: 밥 3개 → 포만 +30·애정 +15, 대기 0', vs.ok && vs.applied === 3 && a[O].hunger === 70 && a[O].love === 65 && a[O].guest.pendingFeed === 0, JSON.stringify([vs, a[O]]));
check('정산이 건드린 건 hunger/love/guest뿐(코인·꾸미기·한도·XP 그대로)', (() => { const f = (u) => { const c = vstrip(u); delete c.hunger; delete c.love; return JSON.stringify(Object.entries(c).sort()); }; return f(a[O]) === f(vb[O]); })());
vs = await settleGuest(db, ref, O); a = await vboth();
check('정산 2번째는 아무것도 안 함(이중 반영 없음)', vs.ok && vs.applied === 0 && a[O].hunger === 70 && a[O].love === 65);

await vseed({ guest: { from: U, day: T, at: 1, seen: false, fed: true, liked: false, pendingFeed: 1 } });
const vrs = await Promise.all([settleGuest(db, ref, O), settleGuest(db, ref, O), settleGuest(db, ref, O)]); a = await vboth();
check('동시 정산 3번 → 포만 +10 한 번만', a[O].hunger === 40 + VISIT.feedHunger && a[O].guest.pendingFeed === 0 && vrs.filter((x) => x.applied > 0).length === 1, JSON.stringify([vrs, a[O]]));

await vseed();
const rv = await Promise.all([leaveTrace(db, ref, U, O, 'feed', T), leaveTrace(db, ref, U, O, 'feed', T), leaveTrace(db, ref, U, O, 'feed', T)]); a = await vboth();
check('동시 밥 3번 → 1번만 성공, 대기 1', rv.filter((x) => x.ok).length === 1 && a[O].guest.pendingFeed === 1, JSON.stringify(rv.map((x) => x.ok)));

await vseed({ guest: { from: U, day: '2026-11-30', at: 1, seen: true, fed: true, liked: false, pendingFeed: 1 } });
const rr = await Promise.all([settleGuest(db, ref, O), leaveTrace(db, ref, U, O, 'feed', T)]); a = await vboth();
const s3 = await settleGuest(db, ref, O); a = await vboth();
check('정산과 방문이 겹쳐도 밥 2개 모두 한 번씩만 반영(포만 40→60)', a[O].hunger === 60 && a[O].guest.pendingFeed === 0 && rr[1].ok, JSON.stringify([rr, s3, a[O]]));

await vseed({ isDead: true, hunger: 0, love: 0 });
r = await leaveTrace(db, ref, U, O, 'feed', T);
check('죽은 햄찌에겐 밥 불가', !r.ok && r.error === 'dead');
r = await leaveTrace(db, ref, U, O, 'like', T);
check('죽은 햄찌에도 좋아요(다녀감)는 가능', r.ok);
await vseed({ isDead: true, hunger: 0, love: 0, guest: { from: U, day: T, at: 1, seen: false, fed: true, liked: false, pendingFeed: 2 } });
vs = await settleGuest(db, ref, O); a = await vboth();
check('죽은 뒤 정산: 수치 그대로, 대기 비움', vs.ok && vs.applied === 0 && a[O].hunger === 0 && a[O].guest.pendingFeed === 0);

await vseed({ hunger: 95, love: 98, guest: { from: U, day: T, at: 1, seen: false, fed: true, liked: false, pendingFeed: 1 } });
await settleGuest(db, ref, O); a = await vboth();
check('정산은 100을 넘지 않는다', a[O].hunger === 100 && a[O].love === 100);

await vseed({ guest: { from: U, day: T, at: 111, seen: false, fed: false, liked: true, pendingFeed: 0 } });
let sn = await markGuestSeen(db, ref, O, 999); a = await vboth();
check('다른(새) 흔적이면 확인 처리 안 함', !sn.ok && a[O].guest.seen === false);
sn = await markGuestSeen(db, ref, O, 111); a = await vboth();
check('보던 흔적이면 seen=true, 나머지 그대로', sn.ok && a[O].guest.seen === true && a[O].guest.liked === true && a[O].guest.at === 111);

await vseed({}, { visitSent: { day: T, fed: true, liked: true } });
r = await leaveTrace(db, ref, U, O, 'feed', T);
check('서버에 오늘 기록이 있으면 거부(기기 상태 무관)', !r.ok && r.error === 'done');
check('visitSentOf: 옛 날짜는 오늘 기준 빈 기록', JSON.stringify(visitSentOf({ visitSent: { day: '2026-01-01', fed: true, liked: true } }, T)) === JSON.stringify({ day: T, fed: false, liked: false }));



// ── 음성 선물상자 ─────────────────────────────────────────────────────
const gref = (id) => doc(db, 'voiceGifts', id);
const gmeta = (id, o = {}) => ({ from: U, to: O, path: `voiceGifts/${id}.m4a`, url: 'https://x/' + id, mime: 'audio/mp4;codecs=mp4a.40.2', dur: 5.2, size: 40000, ...o });
const gget = async (id) => { const s = await getDoc(gref(id)); return s.exists() ? s.data() : null; };
const gall = async () => (await getDoc(ref)).data();
const gstrip = (u) => { const c = { ...u }; delete c.giftSent; delete c.giftPending; return JSON.stringify(Object.entries(c).sort()); };
{
  await vseed();
  const g0 = await gall();
  let gr = await sendGiftTx(db, ref, gref('g1'), gmeta('g1'), T); let ga = await gall(); let gd = await gget('g1');
  check('선물 보내기: 문서 생성(안 열림), 내 하루 기록·상대 대기 1', gr.ok && gd.from === U && gd.to === O && gd.openedAt === null && gd.mime === 'audio/mp4' && ga[U].giftSent.day === T && ga[O].giftPending === 1, JSON.stringify([gr, gd, ga[U].giftSent, ga[O].giftPending]));
  check('선물 보내기: 두 문서 모두 giftSent/giftPending 외 필드 무변화(코인 포함)', gstrip(ga[U]) === gstrip(g0[U]) && gstrip(ga[O]) === gstrip(g0[O]));
  gr = await sendGiftTx(db, ref, gref('g2'), gmeta('g2'), T); ga = await gall();
  check('같은 날 2번째 거부(문서 안 생김, 대기 그대로)', !gr.ok && gr.error === 'done' && !(await gget('g2')) && ga[O].giftPending === 1);
  gr = await sendGiftTx(db, ref, gref('g3'), gmeta('g3'), '2026-12-03'); ga = await gall();
  check('다음 날 가능, 대기 2', gr.ok && ga[O].giftPending === 2);
  await sendGiftTx(db, ref, gref('g4'), gmeta('g4'), '2026-12-04');
  gr = await sendGiftTx(db, ref, gref('g5'), gmeta('g5'), '2026-12-05'); ga = await gall();
  check('안 열린 상자 3개면 4번째 거부(full)', !gr.ok && gr.error === 'full' && !(await gget('g5')) && ga[O].giftPending === 3);
  gr = await sendGiftTx(db, ref, gref('g6'), gmeta('g6', { from: O, to: O }), T);
  check('자기에게 보내기 불가', !gr.ok && gr.error === 'self');

  // 열기
  const coins0 = (await gall())[U].coins;
  const wrong = await openGiftTx(db, ref, gref('g1'), U);
  check('보낸 사람은 못 연다(받는 사람만)', !wrong.ok && wrong.error === 'nobox' && (await gall())[U].coins === coins0);
  let go = await openGiftTx(db, ref, gref('g1'), O); ga = await gall(); gd = await gget('g1');
  check('열기: openedAt 기록, 보낸 사람 코인 +10, 대기 -1, 상대 외 필드 무변화', go.ok && !!gd.openedAt && ga[U].coins === coins0 + GIFT.coin && ga[O].giftPending === 2 && gstrip(ga[O]) === gstrip(g0[O]), JSON.stringify([go, ga[U].coins, ga[O].giftPending]));
  go = await openGiftTx(db, ref, gref('g1'), O); ga = await gall();
  check('이미 연 상자 재열기: 코인 중복 없음', !go.ok && go.error === 'opened' && ga[U].coins === coins0 + GIFT.coin);
  // 동시 열기 3중
  const c1 = (await gall())[U].coins;
  const gp = await Promise.all([openGiftTx(db, ref, gref('g3'), O), openGiftTx(db, ref, gref('g3'), O), openGiftTx(db, ref, gref('g3'), O)]); ga = await gall();
  check('동시 열기 3번 → 코인 +10 한 번만', gp.filter((x) => x.ok).length === 1 && ga[U].coins === c1 + GIFT.coin && ga[O].giftPending === 1, JSON.stringify([gp.map((x) => x.ok), ga[U].coins - c1, ga[O].giftPending]));
  // 동시 보내기(두 기기)
  await vseed();
  const gs = await Promise.all([sendGiftTx(db, ref, gref('h1'), gmeta('h1'), T), sendGiftTx(db, ref, gref('h2'), gmeta('h2'), T), sendGiftTx(db, ref, gref('h3'), gmeta('h3'), T)]);
  ga = await gall();
  check('동시 보내기 3번 → 1개만, 대기 1', gs.filter((x) => x.ok).length === 1 && ga[O].giftPending === 1 && [await gget('h1'), await gget('h2'), await gget('h3')].filter(Boolean).length === 1, JSON.stringify(gs.map((x) => x.ok)));

  // 삭제
  await vseed(); await sendGiftTx(db, ref, gref('d1'), gmeta('d1'), T);
  let gdl = await deleteGiftTx(db, ref, gref('d1'), O);
  check('받는 사람은 안 연 상자를 못 지움(열기 우회 불가)', !gdl.ok && gdl.error === 'unopened' && !!(await gget('d1')));
  gdl = await deleteGiftTx(db, ref, gref('d1'), U); ga = await gall();
  check('보낸 사람은 안 연 상자를 거둘 수 있고 대기 수가 되돌아옴(오늘 한도는 그대로)', gdl.ok && !(await gget('d1')) && (ga[O].giftPending ?? 0) === 0 && ga[U].giftSent.day === T);
  await vseed(); await sendGiftTx(db, ref, gref('d2'), gmeta('d2'), T); await openGiftTx(db, ref, gref('d2'), O);
  const c2 = (await gall())[U].coins;
  gdl = await deleteGiftTx(db, ref, gref('d2'), O);
  check('열린 상자는 받는 사람이 삭제 가능, 코인은 그대로(재지급·회수 없음)', gdl.ok && !(await gget('d2')) && (await gall())[U].coins === c2);
  gdl = await deleteGiftTx(db, ref, gref('d2'), O);
  check('이미 없는 상자 삭제는 무해', gdl.ok);
  gdl = await deleteGiftTx(db, ref, gref('d1'), '제3자');
  check('없는 문서/제3자 삭제 무해·거부', gdl.ok || gdl.error === 'forbidden');
  await vseed(); await sendGiftTx(db, ref, gref('d3'), gmeta('d3'), T);
  gdl = await deleteGiftTx(db, ref, gref('d3'), '제3자');
  check('제3자는 남의 상자를 못 지움', !gdl.ok && gdl.error === 'forbidden' && !!(await gget('d3')));
  check('GIFT 상수: 코인 10·10초·3개', GIFT.coin === 10 && GIFT.maxSec === 10 && GIFT.maxPending === 3 && extOf('audio/webm;codecs=opus') === 'webm' && extOf('audio/mp4') === 'm4a');
}


// ── 크리스마스 선물상자 + 시즌 날짜(KST) ─────────────────────────────
{
  const at = (s) => Date.parse(s);
  const D23 = at('2026-12-23T23:59:59+09:00'), D24a = at('2026-12-24T00:00:00+09:00'), D24b = at('2026-12-24T23:59:59+09:00'), D25 = at('2026-12-25T12:00:00+09:00'), D26 = at('2026-12-26T00:00:00+09:00');
  check('KST 날짜: UTC로는 12/23 15:00이어도 KST 12/24', kstYmd(at('2026-12-23T15:00:00Z')).iso === '2026-12-24');
  check('이벤트 날짜: 12/23 끝=닫힘, 12/24 0시=열림, 12/25=열림, 12/26 0시=닫힘', !isGiftDayKST(D23) && isGiftDayKST(D24a) && isGiftDayKST(D24b) && isGiftDayKST(D25) && !isGiftDayKST(D26));
  check('시즌: 12/2·12/25·12/31 23:59 켜짐, 1/1 0시 꺼짐, 11/30 꺼짐', seasonFor(at('2026-12-02T09:00:00+09:00')) === 'christmas' && seasonFor(D25) === 'christmas' && seasonFor(at('2026-12-31T23:59:59+09:00')) === 'christmas' && seasonFor(at('2027-01-01T00:00:00+09:00')) === 'none' && seasonFor(at('2026-11-30T23:59:59+09:00')) === 'none');
  check('시즌: 기기 시간대가 달라도 KST 기준(UTC 12/31 15:00 = KST 1/1 → 꺼짐)', seasonFor(at('2026-12-31T15:00:00Z')) === 'none' && seasonFor(at('2026-12-31T14:59:59Z')) === 'christmas');
  check('시즌: 직접 끈 선택은 같은 해에만(작년 선택은 무시, 연도 없는 예전 값은 존중), 켠 선택은 기간 밖이면 무효',
    seasonFor(D25, 'none', 2026) === 'none' && seasonFor(at('2027-12-10T12:00:00+09:00'), 'none', 2026) === 'christmas' && seasonFor(D25, 'none', null) === 'none' && seasonFor(at('2027-02-01T12:00:00+09:00'), 'christmas', 2026) === 'none');
  check('isSeasonKST', isSeasonKST(D25) && !isSeasonKST(at('2027-01-01T00:00:00+09:00')));
  check('시즌: 벚꽃은 수동 선택이면 날짜와 상관없이 켜짐(4월·12월 모두)', seasonFor(at('2027-04-05T12:00:00+09:00'), 'sakura', 2027) === 'sakura' && seasonFor(D25, 'sakura', 2026) === 'sakura' && seasonFor(at('2027-04-05T12:00:00+09:00'), null, null) === 'none');

  const base = { stage: 1, level: 3, xp: 5 };
  await reset({ ...base, coins: 100 });
  let x = await claimXmasGift(db, ref, U, D23);
  check('이벤트 전날: 거부, 코인 그대로', !x.ok && x.error === 'closed' && (await mine()).coins === 100);
  x = await claimXmasGift(db, ref, U, D24a); m = await mine();
  check('12/24: 코인 +' + XMAS_GIFT.coin + ' + 기록', x.ok && m.coins === 100 + XMAS_GIFT.coin && JSON.stringify(m.xmasClaim) === '["2026-12-24"]', JSON.stringify([x, m]));
  x = await claimXmasGift(db, ref, U, D24b); m = await mine();
  check('12/24 두 번째: 거부(하루 1번), 코인 그대로', !x.ok && x.error === 'done' && m.coins === 100 + XMAS_GIFT.coin, JSON.stringify([x, m]));
  const par = await Promise.all([claimXmasGift(db, ref, U, D25), claimXmasGift(db, ref, U, D25)]); m = await mine();
  check('12/25 두 기기 동시: 정확히 1번만 지급', par.filter((p) => p.ok).length === 1 && m.coins === 100 + 2 * XMAS_GIFT.coin && m.xmasClaim.length === 2, JSON.stringify([par, m]));
  x = await claimXmasGift(db, ref, U, D26); m = await mine();
  check('12/26: 거부, 총 2번(12/24·25)만 받음', !x.ok && x.error === 'closed' && m.coins === 100 + 2 * XMAS_GIFT.coin);
  const hd = (await getDoc(ref)).data()['현하'];
  check('상대(현하) 문서는 안 건드림', hd.coins === 7 && hd.xmasClaim === undefined);
  x = await claimXmasGift(db, ref, '없는사람', D24a);
  check('없는 사용자 거부', !x.ok && x.error === 'nodata');
}

// ── 회귀: 입양권 말고는 햄찌(pets)를 만들지 않는다(1.0.166 else 바인딩 버그) ──
{
  const u0 = { coins: 99999, ownedItems: [], pets: [] };
  const bad = SHOP_ITEMS.filter((it) => it.id !== 'ticket' && onSale(it, NOW_DEC)).filter((it) => { const p = planPurchase(u0, it.id, '', T, NOW_DEC); return !p.ok || p.patch.pets !== undefined; }).map((it) => it.id);
  check('입양권 외 모든 상품(물건·바닥·배경·청소부) 구매는 pets를 건드리지 않는다', bad.length === 0, bad.join(','));
  const pt = planPurchase(u0, 'ticket', '콩이', T);
  check('입양권은 이름 있는 햄찌를 정확히 1마리 만든다', pt.ok && pt.patch.pets.length === 1 && pt.patch.pets[0].name === '콩이');
  await reset({ coins: 1000, pets: [] });
  for (const id of ['house', 'wheel', 'plant', 'cleaner', 'floor_honey', 'bg_space']) await purchaseItem(db, ref, U, id, '', T);
  m = await mine();
  check('여러 상품 구매 후에도 pets 비어 있음 + 소유 6개', (m.pets ?? []).length === 0 && bought(m.ownedItems).length === 6, JSON.stringify(m.pets));
}

// ── 창밖 풍경 교체 + 예전 배경 환불 + 액자 벽 + 조명(2026-12-08) ──
{
  const { planBgRefund, refundOldBgs, OLD_BG_REFUND, planFrameSide } = await import('./src/lib/hamsterEconomy.js');
  const bgs = SHOP_ITEMS.filter((i) => i.cat === 'bg');
  check('새 창밖 풍경 8종, 30~80코인, 예전 4종은 상점에 없음', bgs.length === 8 && bgs.every((i) => i.price >= 30 && i.price <= 80 && onSale(i, NOW_DEC)) && !Object.keys(OLD_BG_REFUND).some((id) => itemOf(id)), bgs.map((i) => i.id + i.price).join());
  check('예전 배경 구매 불가(unknown)', !planPurchase({ coins: 999 }, 'bg_night_x', '', T).ok && Object.keys(OLD_BG_REFUND).every((id) => planPurchase({ coins: 9999 }, id, '', T).error === 'unknown'));
  // 환불: 산 값만큼 코인, ownedItems에서 빠짐, 적용 중이면 기본 하늘, 기록 남김
  await reset({ coins: 10, ownedItems: ['house', 'bg_night', 'bg_stars', 'floor_grass'], village: { floor: 'floor_grass', bg: 'bg_stars', wall: 'worn', off: [] } });
  let rr = await refundOldBgs(db, ref, U, 123); m = await mine();
  check('환불: 밤하늘 110 + 별빛 240 = 350 돌려줌', rr.ok && rr.coins === 350 && m.coins === 360, JSON.stringify([rr, m.coins]));
  check('환불: 예전 배경만 빠지고 다른 소유품·바닥 그대로, 배경은 기본으로', bought(m.ownedItems).join() === 'house,floor_grass' && m.village.bg === 'day' && m.village.floor === 'floor_grass', JSON.stringify([m.ownedItems, m.village]));
  check('환불 기록 bgRefund', m.bgRefund?.length === 1 && m.bgRefund[0].coins === 350 && m.bgRefund[0].at === 123, JSON.stringify(m.bgRefund));
  rr = await refundOldBgs(db, ref, U); m = await mine();
  check('두 번째 환불은 없음(코인 그대로)', !rr.ok && m.coins === 360 && m.bgRefund.length === 1);
  await reset({ coins: 0, ownedItems: ['bg_sunset', 'bg_forest'], village: { bg: 'day' } });
  const rr3 = await Promise.all([1, 2, 3].map(() => refundOldBgs(db, ref, U))); m = await mine();
  check('동시 3번 환불 → 1번만(70+150)', rr3.filter((x) => x.ok).length === 1 && m.coins === 220 && bought(m.ownedItems).length === 0 && m.village.bg === 'day', JSON.stringify([rr3.map((x) => x.ok), m.coins]));
  await reset({ coins: 5, ownedItems: ['bg_night'] });
  rr = await refundOldBgs(db, ref, U); m = await mine();
  check('village가 없던 사람도 환불, village는 안 만듦', rr.ok && m.coins === 115 && m.village === undefined, JSON.stringify(m));
  check('예전 배경이 없으면 환불 계획 없음', !planBgRefund({ ownedItems: ['house', 'bg_space'] }).ok);
  await reset({ coins: 3, ownedItems: ['bg_space'], village: { bg: 'bg_space' } });
  rr = await refundOldBgs(db, ref, U); m = await mine();
  check('새 배경은 환불 대상 아님', !rr.ok && m.coins === 3 && m.village.bg === 'bg_space');
  // 상대 문서 무변화
  const other = (await getDoc(ref)).data().현하;
  check('환불은 내 문서만', other.coins === 7);
  // 액자 벽
  check('액자 벽: 액자를 산 사람만, l/r만', planFrameSide({ ownedItems: ['frame'] }, 'r').village.frameSide === 'r' && !planFrameSide({ ownedItems: [] }, 'r').ok && !planFrameSide({ ownedItems: ['frame'] }, 'x').ok);
  check('villageOf: frameSide 기본 l, 이상한 값은 l', villageOf({ village: {} }).frameSide === 'l' && villageOf({ village: { frameSide: 'r' } }).frameSide === 'r' && villageOf({ village: { frameSide: 'zz' } }).frameSide === 'l');
  // 조명
  check('조명 3종: 그림 크기 = DIM, 동작·기본 칸, 구매 가능 / 별 전구는 벽(칸 없음)', ['lamp_stand', 'moodlight', 'candles'].every((id) => DIM[id][0] === OBJ_SIZE[id][0] * 2 && DIM[id][1] === OBJ_SIZE[id][1] * 2 && OBJ_ACTIONS[id] && planPurchase({ coins: 999 }, id, '', T).ok && placedOf({ ownedItems: [id], village: {} })[0] === id) && OBJ_SIZE.fairy && planPurchase({ coins: 999 }, 'fairy', '', T).ok && !OBJ_ACTIONS.fairy);
}

// ── 가짜(이름 없는) 햄찌 정리 ──
{
  await reset({ coins: 50, ownedItems: ['house'], pets: [{ id: 'pfake1', name: '', adoptedAt: T }, { id: 'preal', name: '콩이', adoptedAt: T }, { id: 'pfake2', adoptedAt: T }], villagePoop: { n: 2, at: 5 } });
  check('읽기 필터: 이름 없는 햄찌는 petsOf에서 빠진다(개수·가격·그림)', petsOf(await mine()).length === 1 && petsOf(await mine())[0].name === '콩이' && !isRealPet({ id: 'x', name: '  ' }));
  let pr = await purgeNamelessPets(db, ref, U); m = await mine();
  check('정리: 이름 있는 햄찌만 남고 가짜 2개 제거', pr.ok && pr.removed.length === 2 && m.pets.length === 1 && m.pets[0].id === 'preal', JSON.stringify([pr, m.pets]));
  check('정리: 코인·소유품·마을 똥 등 다른 필드는 그대로', m.coins === 50 && JSON.stringify(m.ownedItems) === '["house"]' && m.villagePoop.n === 2);
  check('정리: 지운 값이 petsRemoved에 기록(되돌릴 수 있게)', m.petsRemoved.length === 2 && m.petsRemoved[0].id === 'pfake1' && m.petsRemoved[1].id === 'pfake2' && !!m.petsRemoved[0].removedAt);
  pr = await purgeNamelessPets(db, ref, U); m = await mine();
  check('정리 두 번째 호출은 아무 일도 없음(멱등)', pr.ok && pr.removed.length === 0 && m.petsRemoved.length === 2 && m.pets.length === 1);
  const hd2 = (await getDoc(ref)).data()['현하'];
  check('정리: 상대 문서는 안 건드림', hd2.coins === 7 && hd2.pets === undefined);
  pr = await purgeNamelessPets(db, ref, '없는사람');
  check('없는 사용자/pets 없는 문서는 무해', pr.ok && pr.removed.length === 0);
}

// ── 햄찌홈피: BGM 구매·목록 / 하루 첫 글 코인 / 방문자 수 / 방명록 ──
{
  const S = (id) => ({ id, title: '노래' + id, artist: '가수', preview: 'https://audio.example/' + id + '.m4a', small: 'https://img.example/a.jpg' });
  check('곡 정리: https 미리듣기만', cleanSong(S(1)) && !cleanSong({ id: 1, preview: 'http://x' }) && !cleanSong(null));
  await reset({ coins: BGM.price * 2 + 3 });
  let r = await buySong(db, ref, U, S(1)); let m = await mine();
  check('BGM 사기: 코인 차감 + 목록에 추가', r.ok && m.coins === BGM.price + 3 && bgmOf(m).list.length === 1 && bgmOf(m).list[0].id === '1', JSON.stringify([r, m.bgm]));
  r = await buySong(db, ref, U, S(1)); m = await mine();
  check('같은 곡 다시 사기 거부, 코인 그대로', !r.ok && r.error === 'owned' && m.coins === BGM.price + 3);
  r = await buySong(db, ref, U, { ...S(2), preview: 'javascript:alert(1)' });
  check('이상한 곡 주소 거부', !r.ok && r.error === 'song');
  const rr = await Promise.all([2, 3, 4].map((i) => buySong(db, ref, U, S(i)))); m = await mine();
  check('코인 한 곡 값 남았을 때 3곡 동시 구매 → 1곡만, 코인 음수 없음', rr.filter((x) => x.ok).length === 1 && m.coins === 3 && bgmOf(m).list.length === 2, JSON.stringify([rr.map((x) => x.error), m.coins]));
  r = await buySong(db, ref, U, S(9)); m = await mine();
  check('코인 부족 거부', !r.ok && r.error === 'coins' && m.coins === 3);
  const second = bgmOf(m).list[1].id;
  r = await editBgm(db, ref, U, second, 'top'); m = await mine();
  check('맨 위로: 순서만 바뀜, 코인 그대로', r.ok && bgmOf(m).list[0].id === second && bgmOf(m).list.length === 2 && m.coins === 3);
  r = await editBgm(db, ref, U, '1', 'off'); m = await mine();
  check('끄기: 재생 목록에서만 빠지고 산 곡은 그대로', r.ok && bgmOf(m).list.length === 2 && playlistOf(m).length === 1 && playlistOf(m)[0].id === second);
  r = await editBgm(db, ref, U, '1', 'on'); m = await mine();
  check('켜기', r.ok && playlistOf(m).length === 2);
  r = await editBgm(db, ref, U, 'nope', 'top');
  check('안 산 곡은 목록 편집으로 못 넣음', !r.ok && r.error === 'song');
  check('목록 최대', !planBuySong({ coins: 999, bgm: { list: Array.from({ length: BGM.max }, (_, i) => S('x' + i)) } }, S('new')).ok);
  check('저장값이 깨져도 안전(중복·이상한 항목 제거)', bgmOf({ bgm: { list: [S(1), S(1), null, { preview: 'x' }], off: ['1', 'zz'] } }).list.length === 1 && bgmOf({ bgm: { list: [S(1)], off: ['1', 'zz'] } }).off.length === 1);

  await reset({ coins: 0 });
  r = await rewardPost(db, ref, U, 'ilchon', T); m = await mine();
  check('하루 첫 일촌평 코인', r.ok && m.coins === POST_COIN.ilchon && m.postCoin.ilchon && !m.postCoin.guest);
  r = await rewardPost(db, ref, U, 'ilchon', T); m = await mine();
  check('같은 날 두 번째 일촌평은 코인 없음', !r.ok && r.error === 'done' && m.coins === POST_COIN.ilchon);
  const g3 = await Promise.all([1, 2, 3].map(() => rewardPost(db, ref, U, 'guest', T))); m = await mine();
  check('방명록 코인 동시 3번 → 1번만', g3.filter((x) => x.ok).length === 1 && m.coins === POST_COIN.ilchon + POST_COIN.guest && m.postCoin.ilchon && m.postCoin.guest);
  r = await rewardPost(db, ref, U, 'ilchon', '2026-12-02'); m = await mine();
  check('다음 날엔 다시 받음', r.ok && m.coins === POST_COIN.ilchon * 2 + POST_COIN.guest && m.postCoin.day === '2026-12-02' && !m.postCoin.guest);
  check('모르는 글 종류 거부', !(await rewardPost(db, ref, U, 'hack', T)).ok);

  await reset({ coins: 5 });
  r = await countVisit(db, ref, '현하', U, T); m = await mine();
  check('방문자 수 +1(상대가 놀러 옴)', r.ok && m.visits.total === 1 && m.visits.today === 1 && m.visits.day === T && m.coins === 5);
  r = await countVisit(db, ref, '현하', U, T); m = await mine();
  check('10분 안에 다시 오면 안 셈', !r.ok && r.error === 'recent' && m.visits.total === 1);
  check('내 홈피는 안 셈', !(await countVisit(db, ref, U, U, T)).ok);
  const pv = planVisitCount({ visits: { total: 7, day: '2026-11-30', today: 4, at: 1 } }, T, 1 + VISIT_GAP_MS);
  check('날짜가 바뀌면 TODAY는 1부터, TOTAL은 이어서', pv.ok && pv.visits.today === 1 && pv.visits.total === 8);
  check('TODAY 표시: 지난 날 값은 0', visitsOf({ visits: { total: 3, day: '2026-11-30', today: 2 } }, T).today === 0 && visitsOf(null, T).total === 0);
  const hd = (await getDoc(ref)).data()['현하'];
  check('방문 집계는 상대(방문자) 문서를 안 건드림', hd.coins === 7 && hd.visits === undefined);
  check('일촌명 기본값·길이', ilchonNameOf({}) === '일촌' && ilchonNameOf({ ilchonFor: '  부리   공주님 최고야  ' }).length <= 8);

  const gb = collection(db, 'minihome', '현하', 'guestbook');
  const pref = await addDoc(gb, { from: U, text: '안녕', stage: 2, createdAt: new Date(), replies: [] });
  await updateDoc(pref, { replies: arrayUnion({ from: '현하', text: '반가워', at: 1 }) });
  const list = (await getDocs(gb)).docs.map((d) => d.data());
  check('방명록 쓰기·댓글(실제 규칙, 하위 컬렉션 와일드카드)', list.length === 1 && list[0].replies.length === 1 && list[0].replies[0].text === '반가워');
  const anon = env.unauthenticatedContext().firestore();
  let denied = false; try { await getDocs(collection(anon, 'minihome', '현하', 'guestbook')); } catch { denied = true; }
  check('로그인 안 한 사람은 방명록 못 읽음', denied);
}

// ── 햄찌 놀러 보내기 · 같이 놀기 코인 · 캘린더 연동(2026-12-08) ──
{
  const US = ['지수', '현하'];
  await reset({ coins: 10, health: 80 });
  let r = await sendHamster(db, ref, U, '현하', US, 1000); let m = await mine();
  check('햄찌 보내기: 내 away 한 필드만', r.ok && m.away.to === '현하' && m.away.at === 1000 && m.coins === 10 && m.stage === 1);
  const hd0 = (await getDoc(ref)).data()['현하'];
  check('보내기는 상대 문서를 안 건드림', hd0.coins === 7 && hd0.away === undefined && hd0.guest === undefined);
  r = await sendHamster(db, ref, U, '현하', US, 2000); m = await mine();
  check('이미 가 있으면 그대로(멱등, 시각 유지)', r.ok && r.same && m.away.at === 1000);
  check('자기 집·모르는 사람에겐 못 보냄', !(await sendHamster(db, ref, U, U, US)).ok && !(await sendHamster(db, ref, U, '누구', US)).ok);
  const rr = await Promise.all([1, 2, 3].map(() => bringHome(db, ref, U))); m = await mine();
  check('데려오기(동시 3번도 안전)', rr.every((x) => x.ok) && m.away === null && m.coins === 10);
  await reset({ stage: 0, health: 80 });
  check('알은 못 감', (await sendHamster(db, ref, U, '현하', US)).error === 'egg');
  await reset({ stage: 2, health: 0 });
  check('건강 0이면 못 감', (await sendHamster(db, ref, U, '현하', US)).error === 'dead');
  await reset({ stage: 2, health: 50, isDead: true });
  check('죽은 햄찌는 못 감', (await sendHamster(db, ref, U, '현하', US)).error === 'dead');
  check('awayTo: 깨진 값·자기 자신은 집에 있는 것으로', awayTo({ away: { to: '지수' } }, '지수', US) === null && awayTo({ away: { to: 7 } }, '지수', US) === null && awayTo({ away: { to: '해커' } }, '지수', US) === null && awayTo({ away: { to: '현하' } }, '지수', US) === '현하' && awayTo(null, '지수', US) === null);
  check('planSend 순수 판정', planSend({ stage: 3, health: 10 }, '지수', '현하', 5, US).away.at === 5 && !planSend(null, '지수', '현하', 5, US).ok);

  await reset({ coins: 4 });
  r = await rewardPlay(db, ref, U, T, 0.5); m = await mine();
  check('놀이 코인: 꽝(확률 밖)이면 아무것도 안 씀', r.ok && r.coin === 0 && m.coins === 4 && !m.playCoin);
  r = await rewardPlay(db, ref, U, T, 0.099); m = await mine();
  check('놀이 코인: 당첨 최대 3코인', r.coin === 3 && m.coins === 7 && m.playCoin.n === 3);
  r = await rewardPlay(db, ref, U, T, 0); m = await mine();
  check('놀이 코인: 당첨 최소 1코인', r.coin === 1 && m.coins === 8 && m.playCoin.n === 4);
  const rp = await Promise.all([1, 2, 3, 4, 5].map(() => rewardPlay(db, ref, U, T, 0.099))); m = await mine();
  check('놀이 코인: 하루 최대 10(동시 5번 당첨도 넘지 않음)', m.playCoin.n === 10 && m.coins === 4 + 10 && rp.filter((x) => x.coin > 0).reduce((a, x) => a + x.coin, 0) === 6);
  r = await rewardPlay(db, ref, U, T, 0); m = await mine();
  check('놀이 코인: 10 채운 뒤엔 거부', r.error === 'cap' && m.coins === 14);
  r = await rewardPlay(db, ref, U, '2026-12-02', 0.05); m = await mine();
  check('다음 날엔 다시(0부터)', r.ok && r.coin === 2 && m.playCoin.n === 2 && m.coins === 16);
  check('같이 놀기 코인은 상대 코인 무변화', (await getDoc(ref)).data()['현하'].coins === 7);
  check('planPlayCoin 순수: 확률·범위·상한·옛 값', planPlayCoin({}, T, 0.1).coin === 0 && planPlayCoin({}, T, 0.0333).coin === 1 && planPlayCoin({}, T, 0.0667).coin === 3 && planPlayCoin({ playCoin: { day: T, n: 9 } }, T, 0.09).coin === 1 && planPlayCoin({ playCoin: { day: T } }, T, 0).coin === 1 && planPlayCoin({}, T, NaN).coin === 0);
  { let won = 0, sum = 0; for (let i = 0; i < 10000; i++) { const p = planPlayCoin({}, T, (i + 0.5) / 10000); if (p.coin) { won++; sum += p.coin; } } check('놀이 코인: 당첨 확률 10%, 평균 2코인', won === 1000 && Math.abs(sum / won - 2) < 0.01); }
  check('같이 놀기 종류 3개', DUO_KEYS.join() === 'kiss,dance,tag');

  // ── 두 번째 방(??? 황금열쇠, 2026-12-08) ──
  await reset({ coins: 350, ownedItems: ['house', 'wheel'] });
  r = await purchaseItem(db, ref, U, KEY_ID, '', T); m = await mine();
  check('???(황금열쇠) 300코인에 구매', r.ok && m.coins === 50 && m.ownedItems.includes(KEY_ID) && itemOf(KEY_ID).name === '???' && itemOf(KEY_ID).price === 300 && !itemOf(KEY_ID).slot);
  check('열쇠 없으면 문이 안 열림(순수)', planOpenRoom({ ownedItems: [] }).error === 'nokey');
  const op = await Promise.all([1, 2, 3].map(() => openRoom(db, ref, U))); m = await mine();
  check('문 열기: 열쇠 1회 소모, room2 저장(동시 3번)', op.every((x) => x.ok) && op.filter((x) => !x.already).length >= 1 && !m.ownedItems.includes(KEY_ID) && m.village.room2 === true && villageOf(m).room2 && m.coins === 50);
  r = await openRoom(db, ref, U);
  check('이미 열린 방은 그대로(열쇠 없어도)', r.ok && r.already);
  check('방을 연 뒤엔 ???를 다시 못 산다', planPurchase({ ...m, coins: 999 }, KEY_ID, '', T).error === 'owned');
  check('room2는 다른 꾸미기 저장에도 남는다(villageOf)', planEquip({ ...m, ownedItems: [...m.ownedItems, 'wall_cream'] }, 'wall', 'wall_cream').village.room2 === true);
  check('문 열기는 상대 문서 무변화', (await getDoc(ref)).data()['현하'].coins === 7);
  {
    const many = Object.keys(DEFAULT_CELL);
    const [a0, a1] = splitRooms(many, {}, false);
    check(`바닥 물건 ${many.length}개를 전부 사도 한 방에 다 놓이고 안 겹친다`, many.length <= CELLS && Object.keys(a0).length === many.length && new Set(Object.values(a0)).size === many.length && !Object.keys(a1).length);
    let p = planArrangeRooms(many, {}, true, 'sofa', { r: 1 });
    const [c0, c1] = splitRooms(many, p.pos, true);
    check('옆방으로 옮기기: sofa가 두 번째 방, 겹침 없음', p.ok && 'sofa' in c1 && !('sofa' in c0) && new Set(Object.values(c1)).size === Object.keys(c1).length && new Set(Object.values(c0)).size === Object.keys(c0).length);
    check('r은 0도 적는다(merge 저장 대비)', p.pos.house.r === 0 && p.pos.sofa.r === 1 && cleanPos(p.pos).sofa.r === 1 && !('r' in cleanPos(p.pos).house));
    const back = planArrangeRooms(many, p.pos, true, 'sofa', { r: 0 });
    check('옮긴 자리만큼 첫 방에 빈 칸 → 다시 돌아올 수 있음', back.ok && back.pos.sofa.r === 0);
    // 7×9로 넓히기(2026-12-22): 예전 저장값 옮겨오기
    const all24 = Array.from({ length: 24 }, (_, c) => F(c));
    check('예전 24칸 → 새 칸: 겹치지 않고 위아래·좌우 순서 유지', new Set(all24).size === 24 && all24.every((n, c) => n >= 0 && n < CELLS && (c % 4 === 3 || n % COLS < F(c + 1) % COLS) && (c > 19 || Math.floor(n / COLS) < Math.floor(F(c + 4) / COLS))));
    const oldPos = Object.fromEntries(many.slice(0, 24).map((id, c) => [id, { c, f: c % 2, ...(c > 20 ? { r: 1 } : {}) }]));
    const conv = cleanPos(oldPos);
    check('예전 저장값 읽기: 칸 바꿈·뒤집기·방 유지', many.slice(0, 24).every((id, c) => conv[id].n === F(c) && conv[id].f === c % 2 && (conv[id].r === 1) === (c > 20)));
    check('새 칸(n)이 있으면 예전 칸(c)은 무시', cleanPos({ sofa: { c: 3, n: 31, f: 0 } }).sofa.n === 31);
    check('정가운데 칸(31)은 방 한가운데', cellXY(31, 326, { yMin: 149, yMax: 364 }).cx === 163 && planArrangeRooms(many, conv, true, 'ball', { c: 31 }).pos.ball.n === 31);
    const few = ['house', 'wheel', 'plant', 'sofa'];
    p = planArrangeRooms(few, {}, true, 'plant', { r: 1 });
    const q = planArrangeRooms(few, p.pos, true, 'plant', { r: 0 });
    check('옆방 갔다가 다시 첫 방으로', p.ok && q.ok && q.pos.plant.r === 0 && 'plant' in splitRooms(few, q.pos, true)[0]);
    check('방이 닫혀 있으면 옆방으로 못 보냄', planArrangeRooms(few, {}, false, 'plant', { r: 1 }).error === 'locked');
    const s1 = planArrangeRooms(few, p.pos, true, 'sofa', { r: 1 }), sw = planArrangeRooms(few, s1.pos, true, 'sofa', { c: s1.pos.plant.n });
    check('두 번째 방 안에서 자리 바꾸기', sw.ok && sw.pos.sofa.n === s1.pos.plant.n && sw.pos.plant.n === s1.pos.sofa.n && sw.pos.sofa.r === 1 && sw.pos.plant.r === 1);
    check('planArrangeFor가 room2를 따른다', planArrangeFor({ ownedItems: few, village: { room2: true } }, 'plant', { r: 1 }).village.pos.plant.r === 1 && planArrangeFor({ ownedItems: few, village: {} }, 'plant', { r: 1 }).error === 'locked');
  }

  const ev = (l) => roomEventOf(l)?.kind ?? null;
  check('캘린더: 일정 없음/평범 → 장식 없음', ev([]) === null && ev(null) === null && ev([{ title: '장보기', category: '개인일정' }]) === null);
  check('캘린더: 생일이 제일 먼저', ev([{ title: '데이트', category: '데이트' }, { title: '현하 생일', category: '개인일정' }]) === 'birthday');
  check('캘린더: 100일 단위·주년', ev([{ title: '우리 300일', category: '개인일정' }]) === 'hundred' && ev([{ title: '1주년 🎉' }]) === 'hundred' && ev([{ title: '1000 일' }]) === 'hundred');
  check('캘린더: 30일은 100일 단위 아님', ev([{ title: '30일', category: '개인일정' }]) === null);
  check('캘린더: 기념일 > 데이트 > 중요', ev([{ title: 'a', category: '데이트' }, { title: 'b', category: '기념일' }]) === 'anniv' && ev([{ title: 'a', isImportant: true }, { title: 'b', category: '데이트' }]) === 'date' && ev([{ title: '회의', isImportant: true }]) === 'star');
  const two = roomEventOf([{ id: 'x', title: '영화', category: '데이트' }, { id: 'x', title: '영화', category: '데이트' }, { id: 'y', title: '카페', category: '데이트' }]);
  check('캘린더: 두 쿼리에 겹친 일정은 한 번만', two.titles.join() === '영화,카페');
}

// ── 섹수하기(아기 낳기, 2026-12-08) ──
{
  const D = '2026-12-08', D2 = '2026-12-09';
  await reset({ coins: 5, health: 80, stage: 3 });
  let r = await tryBreed(db, ref, U, '현하', D, 1000, () => 0.99); let m = await mine();
  check('실패: 아기 없음·실패 1회·다음 확률 6%', r.ok && !r.success && petsOf(m).length === 0 && m.breed.fails === 1 && m.breed.day === D && Math.abs(r.nextChance - 0.06) < 1e-9);
  r = await tryBreed(db, ref, U, '현하', D, 1000, () => 0); m = await mine();
  check('하루 1번(같은 날 두 번째는 거부)', !r.ok && r.error === 'done' && m.breed.tries === 1);
  r = await tryBreed(db, ref, U, '현하', D2, 2000, () => 0.055); m = await mine();
  check('실패 누적 확률(6%)로 성공', r.ok && r.success && m.breed.fails === 0 && m.breed.born === 1);
  const b = petsOf(m)[0];
  check('아기: 임시 이름·이름 대기·부모·성장 시작', b && b.name === '아기' && b.naming === true && b.born === true && b.baby === true && b.parents.join() === '지수,현하' && b.grow.pts === 0 && !!b.gender);
  check('아기는 가짜 햄찌 정리에서 안 지워짐', isRealPet(b));
  check('성공하면 확률 5%로 복귀', breedChanceOf(m) === 0.05);
  check('누른 사람 문서만(상대 무변화)', (await getDoc(ref)).data()['현하'].pets === undefined && (await getDoc(ref)).data()['현하'].coins === 7);
  check('코인 무변화', m.coins === 5);
  r = await nameBaby(db, ref, U, b.id, '  부리부리 주니어야  '); m = await mine();
  check('이름 짓기(앞뒤 공백 제거·8자로 자름)', r.ok && petsOf(m)[0].name === '부리부리 주니어' && petsOf(m)[0].naming === false);
  check('이름은 한 번만', !(await nameBaby(db, ref, U, b.id, '다른')).ok);
  check('빈 이름 거부', planNameBaby({ pets: [{ id: 'x', name: '아기', naming: true }] }, 'x', '   ').error === 'name');
  check('확률 상한 100%', breedChanceOf({ breed: { fails: 500 } }) === 1);
  // 흔들기 부스트: 20회에서 잘라 비례(20회 = +5%p), 음수·NaN·소수는 0~20 정수로
  check('흔들기 0회 = 보너스 0', shakeBonusOf(0) === 0 && shakeBonusOf(undefined) === 0 && shakeBonusOf('abc') === 0 && shakeBonusOf(-5) === 0);
  check('흔들기 10회 = +2.5%p', Math.abs(shakeBonusOf(10) - 0.025) < 1e-12);
  check('흔들기 20회 이상 = +5%p로 고정', Math.abs(shakeBonusOf(20) - 0.05) < 1e-12 && shakeBonusOf(999) === shakeBonusOf(20) && cleanShakes(7.9) === 7);
  { const pb = planBreed({ stage: 3, health: 50, breed: { fails: 2 } }, U, '현하', 'x', 1, () => 0.099, 20);
    check('기본 5%+실패 2%p+흔들기 5%p = 12%, 기록에 흔든 횟수', Math.abs(pb.chance - 0.12) < 1e-12 && pb.success === true && pb.patch.breed.shakes === 20 && pb.shakes === 20);
    const pc = planBreed({ stage: 3, health: 50 }, U, '현하', 'x', 1, () => 0.06, 0);
    check('안 흔들면 5% 그대로(0.06은 실패)', pc.chance === 0.05 && pc.success === false && pc.patch.breed.shakes === 0);
    check('확률 100% 상한 유지', planBreed({ stage: 3, health: 50, breed: { fails: 500 } }, U, '현하', 'x', 1, () => 0.5, 20).chance === 1); }
  const ten = Array.from({ length: 10 }, (_, i) => ({ id: 'b' + i, name: '아기' + i, born: true, baby: true }));
  check('태어난 아기 10마리면 시도 전 거부', planBreed({ stage: 3, health: 50, pets: ten }, U, '현하', D, 1, () => 0).error === 'full');
  check('알·쉬는 햄찌 거부', planBreed({ stage: 0, health: 50 }, U, '현하', D).error === 'egg' && planBreed({ stage: 2, health: 0 }, U, '현하', D).error === 'dead');
  await reset({ coins: 999, health: 80, stage: 3, pets: ten });
  r = await purchaseItem(db, ref, U, 'ticket', '입양이', D); m = await mine();
  check('태어난 아기는 입양 상한(2)에 안 셈', r.ok && petsOf(m).length === 11 && m.coins === 999 - T1);
  await reset({ coins: 5, health: 80, stage: 3 });
  const rr = await Promise.all([1, 2, 3].map(() => tryBreed(db, ref, U, '현하', D, 3000, () => 0))); m = await mine();
  check('동시 3번 눌러도 1번(아기 1마리)', rr.filter((x) => x.ok).length === 1 && petsOf(m).length === 1 && m.breed.born === 1);
}

// ── 산책 마을·도감(2026-12-09): 트랜잭션 ──
{
  const { recordWalk, WALK } = await import('./src/lib/hamsterWalk.js');
  const { claimDex, dexList } = await import('./src/lib/dex.js');
  await reset({ coins: 0, stage: 2 });
  const ww = await Promise.all([1, 2, 3].map(() => recordWalk(db, ref, U, 'park', '2026-12-09'))); m = await mine();
  check('산책 동시 3번: 코인은 하루 +3·첫 도장 +5 한 번만, 횟수 3', ww.every((x) => x.ok) && m.coins === WALK.coin + WALK.firstCoin && m.walk.n.park === 3, JSON.stringify(m.walk));
  const oth = (await getDoc(ref)).data()['현하'];
  check('산책: 상대 문서 무변화', oth.coins === 7 && !oth.walk);
  const wear = dexList('wear');
  await reset({ coins: 0, stage: 2, ownedItems: wear.slice(0, Math.ceil(wear.length / 2)) });
  const cc = await Promise.all([1, 2, 3].map(() => claimDex(db, ref, U, '현하', 'wear:half'))); m = await mine();
  check('도감 보상 동시 3번: 1번만(+10코인, 칭호)', cc.filter((x) => x.ok).length === 1 && m.coins === 10 && m.dex.got['wear:half'] === 1 && m.dex.title === '멋쟁이 햄찌', JSON.stringify(m.dex));
  r = await claimDex(db, ref, U, '현하', 'deco:half'); m = await mine();
  check('도감: 덜 모은 분야 보상 거부', !r.ok && r.error === 'not_yet' && m.coins === 10);
  await updateDoc(ref, { [`${U}.dex.eggs`]: arrayUnion('pout') }); await updateDoc(ref, { [`${U}.dex.eggs`]: arrayUnion('pout') }); m = await mine();
  check('이스터에그 기록: 같은 것 두 번 써도 하나, 받은 보상 유지', m.dex.eggs.length === 1 && m.dex.got['wear:half'] === 1);
}


// ── 정원(2026-12-09, 2차 1.0.249): 씨앗·심기·물주기(상대 포함)·벌레 잡기·손님·수확/화분 트랜잭션 ──
{
  const { buySeed, plantSeed, waterPlot, harvestPlot, harvestCoinOf, catchPest, catchGuest, pestOf, weatherOf, addDays } = await import('./src/lib/garden.js');
  let T = '2026-12-09'; while (weatherOf(T) !== 'sun') T = addDays(T, 1);
  await reset({ coins: 30, stage: 2 });
  const bb = await Promise.all([1, 2, 3].map(() => buySeed(db, ref, U, 'sunflower', 1))); m = await mine();
  check('씨앗 동시 3번(코인 30, 15씩): 2개만, 코인 0', bb.filter((x) => x.ok).length === 2 && m.coins === 0 && m.garden.seeds.sunflower === 2, JSON.stringify(m.garden));
  const pp = await Promise.all([1, 2, 3].map(() => plantSeed(db, ref, U, 5, 'sunflower', T))); m = await mine();
  check('6번째 칸 동시 심기 3번: 1번만, 씨앗 1 남음', pp.filter((x) => x.ok).length === 1 && m.garden.seeds.sunflower === 1 && m.garden.plots[5].seed === 'sunflower');
  const ww = await Promise.all([1, 2, 3].map(() => waterPlot(db, ref, U, U, 5, T, { rnd: [0.9, 0.9] }))); m = await mine();
  check('물주기 동시 3번: 하루 1번(+1)', ww.filter((x) => x.ok).length === 1 && m.garden.plots[5].pts === 1);
  const before = (await getDoc(ref)).data()['현하'];
  r = await waterPlot(db, ref, U, '현하', 5, T, { rnd: [0.9, 0.9] }); m = await mine();
  const after = (await getDoc(ref)).data()['현하'];
  check('상대가 내 정원에 물주기: 둘이 같이 +1, 방문 기록, 씨앗·코인 그대로', r.ok && r.both && m.garden.plots[5].pts === 2 && m.garden.plots[5].vis?.who === '현하' && m.garden.seeds.sunflower === 1 && m.coins === 0);
  check('물 준 사람(상대) 문서 무변화', JSON.stringify(before) === JSON.stringify(after));
  r = await harvestPlot(db, ref, U, 5, { today: T });
  check('덜 자란 꽃은 수확 불가', !r.ok && r.error === 'not_yet');
  // 벌레: 다음 날 벌레가 붙는 키로 심어 두고 상대가 동시에 3번 잡기
  let bk = ''; for (let i = 0; i < 5000 && !bk; i++) { const k = 'q' + i; if (pestOf({ seed: 'rose', k, at: T, pts: 0 }, addDays(T, 1))) bk = k; }
  const T1 = addDays(T, 1);
  await updateDoc(ref, { [U + '.garden.plots']: [{ seed: 'rose', k: bk, at: T, pts: 1, last: T, w: { day: '', by: [] }, clr: '', rain: '', mut: '' }, null, null, null, null, m.garden.plots[5]] });
  const meBefore = JSON.stringify({ ...(await mine()), garden: null });
  const cc = await Promise.all([1, 2, 3].map(() => catchPest(db, ref, U, '현하', 0, T1)));
  const h = (await getDoc(ref)).data()['현하']; m = await mine();
  check('벌레 동시 3번 잡기: 1번만, 잡은 사람 +1코인', cc.filter((x) => x.ok).length === 1 && h.coins === (before.coins ?? 0) + 1 && h.garden.pc.n === 1 && m.garden.plots[0].clr === T1);
  check('남의 벌레 잡기: 주인 문서는 garden.plots만 바뀜', JSON.stringify({ ...m, garden: null }) === meBefore && m.garden.seeds.sunflower === 1);
  // 손님 하루 3번(동시 5번)
  const gg = await Promise.all([1, 2, 3, 4, 5].map(() => catchGuest(db, ref, U, 'butterfly', T))); m = await mine();
  check('손님 동시 5번: 3번만, 나비 +2씩', gg.filter((x) => x.ok).length === 3 && m.coins === 6 && m.garden.gst.n === 3);
  // 수확: 코인 / 화분
  await updateDoc(ref, { [U + '.garden.plots']: [null, null, null, null, null, { ...m.garden.plots[5], pts: 4 }] });
  const hh = await Promise.all([1, 2, 3].map(() => harvestPlot(db, ref, U, 5, { today: T, rnd: 0.9 }))); m = await mine();
  check('수확 동시 3번: 1번만, 코인 +' + harvestCoinOf('sunflower') + ', 도감 1, 칸 비움', hh.filter((x) => x.ok).length === 1 && m.coins === 6 + harvestCoinOf('sunflower') && m.garden.bloomed.sunflower === 1 && m.garden.plots[5] === null, JSON.stringify(m.garden));
  await updateDoc(ref, { [U + '.garden.plots']: [{ seed: 'monster', k: 'x', at: T, pts: 8, last: T, w: { day: '', by: [] }, clr: '', rain: '', mut: '' }, null, null, null, null, null] });
  const c0 = m.coins, po = await Promise.all([1, 2, 3].map(() => harvestPlot(db, ref, U, 0, { pot: true, today: T, rnd: 0.9 }))); m = await mine();
  // 정원사(1.0.253): 동시 고용 2번 → 40 + 90, 정산 동시 3번 → 한 번만
  {
    const { hireGardener, tendGarden } = await import('./src/lib/garden.js');
    await updateDoc(ref, { [U + '.coins']: 200, [U + '.garden.hands']: [], [U + '.garden.plots']: [{ seed: 'rainbow', k: 'gz', at: addDays(T, -1), pts: 0, last: addDays(T, -1), w: { day: '', by: [] }, clr: '', rain: '', mut: '' }, null, null, null, null, null, null, null, null] });
    const gh = await Promise.all([1, 2].map(() => hireGardener(db, ref, U, addDays(T, -1)))); let g = await mine();
    check('정원사 동시 고용 2번: 40 + 90코인, 2명', gh.filter((x) => x.ok).length === 2 && g.coins === 70 && g.garden.hands.length === 2, JSON.stringify({ c: g.coins, h: g.garden.hands }));
    const hb = (await getDoc(ref)).data()['현하'];
    const gt = await Promise.all([1, 2, 3].map(() => tendGarden(db, ref, U, addDays(T, 1)))); g = await mine();
    check('정원사 정산 동시 3번: 한 번만(3일 × 물 1, 일당 2×3)', gt.filter((x) => x.ok).length === 1 && g.coins === 64 && g.garden.plots[0].pts === 3 && g.garden.hands[0].days === 3, JSON.stringify({ c: g.coins, p: g.garden.plots[0], h: g.garden.hands }));
    check('정원사 동작은 상대 문서를 안 건드림', JSON.stringify((await getDoc(ref)).data()['현하']) === JSON.stringify(hb));
    await updateDoc(ref, { [U + '.coins']: m.coins });
  }
  check('화분 만들기 동시 3번: 1번만, 코인 그대로, 소유품 pot_monster 하나', po.filter((x) => x.ok).length === 1 && m.coins === c0 && m.ownedItems.filter((x) => x === 'pot_monster').length === 1);
}


// ── 지하 주방(1.0.255): 요리·먹기·선물·요리사 — 동시 실행에도 한 번씩, 선물은 상대의 kitchen.gifts만 ──
{
  const Kt = await import('./src/lib/kitchen.js');
  const D = '2026-12-10';
  await reset({ coins: 10, farm: { inv: { egg: 2 } } });
  const ck3 = await Promise.all([1, 2, 3].map(() => Kt.cookDish(db, ref, U, 'fried_egg'))); m = await mine();
  check('달걀 프라이 동시 3번(달걀 2): 2접시만', ck3.filter((x) => x.ok).length === 2 && m.kitchen.dishes.fried_egg === 2 && !m.farm.inv.egg);
  const e3 = await Promise.all([1, 2, 3].map(() => Kt.eatDish(db, ref, U, 'fried_egg', D))); m = await mine();
  check('먹기 동시 3번(2접시): 2번만, 코인 +요리 값×2', e3.filter((x) => x.ok).length === 2 && m.coins === 10 + 2 * Kt.dishValue('fried_egg') && m.kitchen.ate.n === 2, JSON.stringify([m.coins, m.kitchen.ate]));
  await updateDoc(ref, { [U + '.kitchen.dishes']: { curry: 5 } });
  const before = (await getDoc(ref)).data()['현하'];
  const g5 = await Promise.all([1, 2, 3, 4, 5].map(() => Kt.giftDish(db, ref, U, '현하', 'curry', D))); m = await mine();
  const o = (await getDoc(ref)).data()['현하'];
  check('선물 동시 5번: 하루 3번만, 접시 -3, 상대 gifts 3', g5.filter((x) => x.ok).length === 3 && m.kitchen.dishes.curry === 2 && o.kitchen.gifts.length === 3, JSON.stringify(o));
  const { kitchen: _k, ...oRest } = o;
  check('선물은 상대의 kitchen.gifts 말고 안 건드림', JSON.stringify(oRest) === JSON.stringify(before) && Object.keys(o.kitchen).join() === 'gifts');
  const key = o.kitchen.gifts[0].k;
  const eg = await Promise.all([1, 2, 3].map(() => Kt.eatGift(db, ref, '현하', key, D)));
  const o2 = (await getDoc(ref)).data()['현하'];
  check('받은 선물 동시 3번 먹기: 1번만, 보너스 코인', eg.filter((x) => x.ok).length === 1 && o2.coins === 7 + Kt.giftValue('curry') && o2.kitchen.gate.n === 1 && o2.kitchen.gifts.length === 2, JSON.stringify([o2.coins, o2.kitchen.gate]));
  await updateDoc(ref, { [U + '.coins']: 100, [U + '.farm.inv']: { egg: 5 }, [U + '.kitchen.hands']: [{ days: 0, from: D }] });
  const t3 = await Promise.all([1, 2, 3].map(() => Kt.tendKitchen(db, ref, U, D))); m = await mine();
  check('요리사 정산 동시 3번: 한 번만(1접시, 일당 4)', t3.filter((x) => x.ok).length === 1 && m.coins === 96 && m.farm.inv.egg === 4);
}

// ── 목장(1.0.254): 동물 사기·먹이·도축·목동 — 내 문서의 ranch·farm.inv·coins만, 동시 실행에도 한 번씩 ──
{
  const Rn = await import('./src/lib/ranch.js');
  const D = '2026-12-10', D1 = '2026-12-11';
  await reset({ coins: 50, stage: 2 });
  const before = (await getDoc(ref)).data()['현하'];
  const ba = await Promise.all([1, 2, 3].map(() => Rn.buyAnimal(db, ref, U, 'chicken', D))); m = await mine();
  check('병아리 동시 3번(코인 50, 20씩): 2마리만, 코인 10', ba.filter((x) => x.ok).length === 2 && m.coins === 10 && m.ranch.pens.filter(Boolean).length === 2, JSON.stringify(m.ranch));
  await Rn.buyFeed(db, ref, U); m = await mine();
  const ff = await Promise.all([1, 2, 3].map(() => Rn.feedAnimal(db, ref, U, 0, 'feed', D1))); m = await mine();
  check('같은 동물 동시 먹이 3번: 하루 1번, 사료 -1', ff.filter((x) => x.ok).length === 1 && m.ranch.pens[0].n === 1 && m.ranch.feed === 4);
  await updateDoc(ref, { [U + '.ranch.pens']: [{ id: 'cow', k: 'cw', at: D, fed: D, n: 5 }, null, null, null, null, null], [U + '.farm.inv']: {} });
  const bt = await Promise.all([1, 2, 3].map(() => Rn.butcherAnimal(db, ref, U, 0, D))); m = await mine();
  check('도축 동시 3번: 1번만, 소고기 3', bt.filter((x) => x.ok).length === 1 && m.farm.inv.beef === 3 && m.ranch.pens[0] === null);
  await updateDoc(ref, { [U + '.coins']: 100, [U + '.ranch.feed']: 5, [U + '.ranch.hands']: [{ days: 0, from: D }], [U + '.ranch.pens']: [{ id: 'chicken', k: 'ck', at: D, fed: D, n: 3 }, null, null, null, null, null] });
  const tt = await Promise.all([1, 2, 3].map(() => Rn.tendRanch(db, ref, U, D1))); m = await mine();
  check('목동 정산 동시 3번: 한 번만(밥 1, 달걀 1, 일당 3)', tt.filter((x) => x.ok).length === 1 && m.coins === 97 && m.ranch.feed === 4 && m.farm.inv.egg === 1 && m.ranch.pens[0].fed === D1, JSON.stringify({ c: m.coins, r: m.ranch, i: m.farm.inv }));
  check('목장 동작은 상대 문서를 안 건드림', JSON.stringify((await getDoc(ref)).data()['현하']) === JSON.stringify(before));
}

// ── 농장 1단계(2026-12-09): 텃밭 씨앗·심기·수확·팔기·농부 정산 — 내 문서의 farm·coins만, 동시 실행에도 한 번씩 ──
{
  const F = await import('./src/lib/farm.js');
  const D = '2026-12-10';
  await reset({ coins: 100 });
  const before = (await getDoc(ref)).data()['현하'];
  const bb = await Promise.all([1, 2, 3, 4].map(() => F.buyVegSeed(db, ref, U, 'carrot', 10)));
  let m = await mine();
  check('씨앗 동시 4번(80코인씩, 가진 돈 100): 1번만', bb.filter((x) => x.ok).length === 1 && m.farm.seeds.carrot === 10 && m.coins === 20, JSON.stringify({ c: m.coins, s: m.farm.seeds }));
  await reset({ coins: 1000 });
  await Promise.all([1, 2, 3, 4].map(() => F.buyVegSeed(db, ref, U, 'carrot', 10)));
  m = await mine();
  check('씨앗 동시 4번(10개씩): 30개 상한·240코인', m.farm.seeds.carrot === 30 && m.coins === 1000 - 240);
  const pp = await Promise.all([1, 2, 3].map(() => F.plantVeg(db, ref, U, 0, 'carrot', D))); m = await mine();
  check('같은 칸 동시 심기 3번: 1번만, 씨앗 1개 줄어듦', pp.filter((x) => x.ok).length === 1 && m.farm.seeds.carrot === 29 && m.farm.plots[0].veg === 'carrot');
  const ww = await Promise.all([1, 2, 3].map(() => F.waterVeg(db, ref, U, 0, D))); m = await mine();
  check('동시 물주기 3번: 하루 1번', ww.filter((x) => x.ok).length === 1 && m.farm.plots[0].pts === 1);
  const hh0 = await Promise.all([1, 2].map(() => F.hireHand(db, ref, U, D))); m = await mine();
  check('농부 동시 고용 2번: 무료 1명 + 50코인 1명', hh0.filter((x) => x.ok).length === 2 && m.farm.hands.length === 2 && m.coins === 1000 - 240 - 50, JSON.stringify({ c: m.coins, h: m.farm.hands }));
  const c1 = m.coins, D3 = F.addDays(D, 2);
  const tt = await Promise.all([1, 2, 3].map(() => F.tendFarm(db, ref, U, D3))); m = await mine();
  check('농부 정산 동시 3번: 한 번만(익기 전 이틀치 일당 6)', tt.filter((x) => x.ok).length === 1 && m.coins === c1 - 6 && m.farm.plots[0].pts === 3 && m.farm.hands[0].days === 2, JSON.stringify({ c: m.coins, c1, p: m.farm.plots[0], h: m.farm.hands }));
  const hv = await Promise.all([1, 2, 3].map(() => F.harvestVeg(db, ref, U, 0))); m = await mine();
  check('수확 동시 3번: 1번만, 당근 2개 창고', hv.filter((x) => x.ok).length === 1 && m.farm.inv.carrot === 2 && m.farm.plots[0] === null);
  await updateDoc(ref, { [U + '.farm.inv']: { cabbage: 60 } });
  const c2 = (await mine()).coins;
  await Promise.all([1, 2, 3, 4].map(() => F.sellCrop(db, ref, U, 'cabbage', 20, D))); m = await mine();
  const got = m.coins - c2;
  check('동시 팔기 4번: 상한 없이 60개 전부, 코인 = 판 개수만큼', got === 60 * F.sellOf('cabbage') && !m.farm.inv.cabbage && !m.farm.sold, JSON.stringify({ got, inv: m.farm.inv }));
  const after = (await getDoc(ref)).data()['현하'];
  check('농장 동작은 상대 문서를 안 건드림', JSON.stringify(after) === JSON.stringify(before));
}

console.log(out.join('\n'));
await env.cleanup();
process.exit(bad ? 1 : 0);
