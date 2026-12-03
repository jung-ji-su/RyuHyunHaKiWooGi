// 햄찌 상점 구매 트랜잭션 에뮬레이터 테스트(라이브 무관). 실행: JDK 21 필요
//   firebase emulators:exec --only firestore --project demo-rules "node economy-test.mjs"
import { initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { readFileSync } from 'fs';
import { doc, getDoc, setDoc, increment } from 'firebase/firestore';
import { sendGiftTx, openGiftTx, deleteGiftTx, GIFT, extOf } from './src/lib/voiceGift.js';
import { claimXmasGift, XMAS_GIFT, kstYmd, seasonFor, isGiftDayKST, isSeasonKST } from './src/lib/xmas.js';
import { purgeNamelessPets, petsOf, isRealPet } from './src/lib/hamsterEconomy.js';
import { purchaseItem, planPurchase, cleanPetName, COIN, priceOf, ticketPrice, poopCountNow, settlePoop, poopCap, poopIntervalMs, CLEANER_OFFLINE_MAX, planEquip, villageOf, placedOf, SHOP_ITEMS, leaveTrace, settleGuest, markGuestSeen, visitSentOf, VISIT } from './src/lib/hamsterEconomy.js';
const HOUSE = priceOf('house', 0), WHEEL = priceOf('wheel', 0), CLEANER = priceOf('cleaner', 0), T1 = ticketPrice(0), T2 = ticketPrice(1);

const env = await initializeTestEnvironment({ projectId: 'demo-rules', firestore: { rules: readFileSync('firestore.rules', 'utf8') } });
const db = env.authenticatedContext('jisu').firestore();       // 실제 규칙 아래, 지수 권한으로
const ref = doc(db, 'couple_tamagotchi/jisu_hyunha');
const U = '지수', T = '2026-12-01';
const out = []; let bad = 0;
const check = (name, cond, extra = '') => { if (!cond) bad++; out.push(`${cond ? 'PASS' : 'FAIL'} ${name}${cond ? '' : ' → ' + extra}`); };
const reset = (mine = {}) => setDoc(ref, { [U]: { stage: 1, level: 3, xp: 5, ...mine }, 현하: { stage: 0, level: 1, coins: 7 } });
const mine = async () => (await getDoc(ref)).data()[U];

await reset({ coins: 100 });
let r = await purchaseItem(db, ref, U, 'house', '', T);
let m = await mine();
check('집 구매: 코인 차감 + 소유 기록', r.ok && m.coins === 100 - HOUSE && m.ownedItems.length === 1 && m.ownedItems[0] === 'house', JSON.stringify([r, m]));

r = await purchaseItem(db, ref, U, 'house', '', T); m = await mine();
check('집 재구매 거부, 코인 그대로', !r.ok && r.error === 'owned' && m.coins === 100 - HOUSE && m.ownedItems.length === 1, JSON.stringify([r, m]));

r = await purchaseItem(db, ref, U, 'wheel', '', T); m = await mine();
await setDoc(ref, { [U]: { coins: WHEEL - 1, ownedItems: ['house'] } }, { merge: true });
r = await purchaseItem(db, ref, U, 'wheel', '', T); m = await mine();
check('코인 부족 거부(쳇바퀴 가격-1), 변화 없음', !r.ok && r.error === 'coins' && m.coins === WHEEL - 1 && m.ownedItems.length === 1, JSON.stringify([r, m]));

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
check('집 4중 동시 구매 → 정확히 1번만 성공, 집 값만 차감', rs.filter((x) => x.ok).length === 1 && m.coins === 1000 - HOUSE && m.ownedItems.length === 1, JSON.stringify([rs.map((x) => x.ok), m]));

await reset({ coins: 3000 });
const rt = await Promise.all([1, 2, 3, 4].map((i) => purchaseItem(db, ref, U, 'ticket', 'p' + i, T))); m = await mine();
check('입양권 4중 동시 구매 → 한도 2마리, 1·2번째 가격만 차감', rt.filter((x) => x.ok).length === 2 && m.pets.length === 2 && m.coins === 3000 - T1 - T2, JSON.stringify([rt.map((x) => x.ok), m.coins, m.pets.length]));

await reset({ coins: 100 });
await Promise.all([
  purchaseItem(db, ref, U, 'house', '', T),
  ...Array.from({ length: 5 }, () => setDoc(ref, { [U]: { coins: increment(COIN.interact) } }, { merge: true })),
]); m = await mine();
check('구매와 코인 적립이 동시에 와도 합계 일치(100-집값+15)', m.coins === 100 - HOUSE + 15 && m.ownedItems.length === 1, JSON.stringify(m));

await reset({ coins: 500, isDead: true });
r = await purchaseItem(db, ref, U, 'house', '', T); m = await mine();
check('죽은 햄찌는 구매 불가', !r.ok && r.error === 'dead' && m.coins === 500, JSON.stringify([r, m]));

await reset({ coins: 100 });
await setDoc(ref, { [U]: { stage: 4, level: 9, xp: 3, coins: increment(8) } }, { merge: true });
check('increment 적립은 다른 필드를 안 건드림', (await mine()).coins === 108 && (await mine()).stage === 4);

// 청소부
await reset({ coins: 500 });
r = await purchaseItem(db, ref, U, 'cleaner', '', T); m = await mine();
check('청소부 구매: 코인 차감 + 소유 기록', r.ok && m.coins === 500 - CLEANER && m.ownedItems.includes('cleaner'), JSON.stringify(m));
r = await purchaseItem(db, ref, U, 'cleaner', '', T); m = await mine();
check('청소부 재구매 거부', !r.ok && r.error === 'owned' && m.coins === 500 - CLEANER, JSON.stringify([r, m]));
await reset({ coins: 1000 });
const rc = await Promise.all([1, 2, 3].map(() => purchaseItem(db, ref, U, 'cleaner', '', T))); m = await mine();
check('청소부 3중 동시 구매 → 1번만', rc.filter((x) => x.ok).length === 1 && m.coins === 1000 - CLEANER, JSON.stringify(m.coins));
// 마을 똥 필드는 구매 트랜잭션이 건드리지 않는다
await reset({ coins: 500, villagePoop: { n: 3, at: 111 } });
await purchaseItem(db, ref, U, 'house', '', T); m = await mine();
check('구매해도 villagePoop 보존', m.villagePoop.n === 3 && m.villagePoop.at === 111, JSON.stringify(m.villagePoop));


// 꾸미기 아이템(2026-12-01)
await reset({ coins: 1000, village: { floor: 'sawdust', bg: 'day', off: ['bowl'] } });
r = await purchaseItem(db, ref, U, 'bowl', '', T); m = await mine();
check('먹이통 구매: 코인 차감 + 소유, 마을 모양 그대로', r.ok && m.coins === 1000 - priceOf('bowl', 0) && m.ownedItems.includes('bowl') && m.village.floor === 'sawdust' && m.village.off[0] === 'bowl', JSON.stringify(m));
r = await purchaseItem(db, ref, U, 'floor_grass', '', T); m = await mine();
check('바닥재 구매: 사면 바로 적용(같은 트랜잭션), 다른 필드 보존', r.ok && m.village.floor === 'floor_grass' && m.village.bg === 'day' && m.village.off[0] === 'bowl' && m.coins === 1000 - priceOf('bowl', 0) - priceOf('floor_grass', 0), JSON.stringify(m));
r = await purchaseItem(db, ref, U, 'bg_night', '', T); m = await mine();
check('배경 구매 후 바닥 유지', r.ok && m.village.bg === 'bg_night' && m.village.floor === 'floor_grass', JSON.stringify(m.village));
const before = m.coins;
r = await purchaseItem(db, ref, U, 'floor_grass', '', T); m = await mine();
check('바닥재 재구매 거부, 코인 그대로', !r.ok && r.error === 'owned' && m.coins === before, JSON.stringify([r, m.coins]));
await reset({ coins: priceOf('bg_stars', 0) - 1 });
r = await purchaseItem(db, ref, U, 'bg_stars', '', T); m = await mine();
check('배경 코인 부족 거부, 변화 없음', !r.ok && r.error === 'coins' && !m.ownedItems && !m.village, JSON.stringify([r, m]));
await reset({ coins: 2000 });
const rb = await Promise.all([1, 2, 3, 4].map(() => purchaseItem(db, ref, U, 'bg_night', '', T))); m = await mine();
check('배경 4중 동시 구매 → 1번만, 한 번만 차감', rb.filter((x) => x.ok).length === 1 && m.coins === 2000 - priceOf('bg_night', 0) && m.ownedItems.length === 1, JSON.stringify([rb.map((x) => x.ok), m.coins]));
await reset({ coins: 3000 });
const rm = await Promise.all(['bowl', 'plant', 'bottle', 'ball', 'floor_hay', 'bg_sunset'].map((id) => purchaseItem(db, ref, U, id, '', T))); m = await mine();
const sum = ['bowl', 'plant', 'bottle', 'ball', 'floor_hay', 'bg_sunset'].reduce((a, id) => a + priceOf(id, 0), 0);
check('서로 다른 6개 동시 구매 → 전부 성공, 합계만 차감, 소유 6개', rm.every((x) => x.ok) && m.coins === 3000 - sum && m.ownedItems.length === 6, JSON.stringify([rm.map((x) => x.ok), m.coins, m.ownedItems]));
await reset({ coins: 100, isDead: true });
r = await purchaseItem(db, ref, U, 'bowl', '', T); m = await mine();
check('죽은 햄찌는 꾸미기도 구매 불가', !r.ok && r.error === 'dead' && m.coins === 100);
const own = { ownedItems: ['bowl', 'floor_grass', 'bg_night'], village: { floor: 'sawdust', bg: 'day', off: [] } };
check('적용: 산 바닥재만(안 산 건 거부, 기본은 공짜)', planEquip(own, 'floor', 'floor_grass').village.floor === 'floor_grass' && !planEquip(own, 'floor', 'floor_hay').ok && planEquip(own, 'floor', 'sawdust').ok && !planEquip(own, 'floor', 'bg_night').ok);
check('적용: 배경도 종류가 맞고 산 것만', planEquip(own, 'bg', 'bg_night').village.bg === 'bg_night' && !planEquip(own, 'bg', 'bg_stars').ok && !planEquip(own, 'bg', 'floor_grass').ok);
const off1 = planEquip(own, 'object', 'bowl').village;
check('물건 치우기/놓기 토글, 안 산 물건 거부', off1.off.includes('bowl') && !planEquip({ ...own, village: off1 }, 'object', 'bowl').village.off.includes('bowl') && !planEquip(own, 'object', 'lamp').ok && !planEquip(own, 'object', 'house').ok);
check('placedOf: 산 물건 중 치워 두지 않은 것만(집·쳇바퀴 제외)', placedOf({ ownedItems: ['house', 'bowl', 'plant'], village: { off: ['plant'] } }).join() === 'bowl');
check('villageOf: 안 산 바닥/배경이 저장돼 있어도 기본으로 안전하게', villageOf({ ownedItems: [], village: { floor: 'floor_grass', bg: 'bg_stars', off: ['bowl', 'zzz'] } }).floor === 'sawdust' && villageOf({ ownedItems: [], village: { bg: 'bg_stars' } }).bg === 'day' && villageOf({ village: { off: ['bowl', 'zzz'] } }).off.length === 1);
check('가격 티어: 작은 물건 ≤ 80, 전부 사면 약 1,900', priceOf('bowl', 0) <= 80 && SHOP_ITEMS.filter((i) => i.price).reduce((a, i) => a + i.price, 0) + T1 + T2 > 1500, String(SHOP_ITEMS.filter((i) => i.price).reduce((a, i) => a + i.price, 0)));

// 순수 함수
// 마을 똥 모델
const H = 3600000, t0 = 1_000_000_000_000;
check('똥: 1마리 6시간에 1개', poopCountNow({ n: 0, at: t0 }, t0 + 6 * H, 1, false) === 1 && poopCountNow({ n: 0, at: t0 }, t0 + 5.9 * H, 1, false) === 0);
check('똥: 마릿수가 많을수록 자주(3마리는 2시간에 1개)', poopCountNow({ n: 0, at: t0 }, t0 + 2 * H, 3, false) === 1 && poopIntervalMs(3) < poopIntervalMs(2) && poopIntervalMs(2) < poopIntervalMs(1));
check('똥: 상한(5/7/8)을 넘지 않는다', poopCountNow({ n: 0, at: t0 }, t0 + 999 * H, 1, false) === 5 && poopCountNow({ n: 0, at: t0 }, t0 + 999 * H, 2, false) === 7 && poopCountNow({ n: 0, at: t0 }, t0 + 999 * H, 3, false) === 8 && poopCap(3) === 8);
check('똥: 청소부가 있으면 오래 비워도 최대 ' + CLEANER_OFFLINE_MAX + '개', poopCountNow({ n: 0, at: t0 }, t0 + 999 * H, 3, true) === CLEANER_OFFLINE_MAX);
check('똥: 저장값이 없으면(처음) 0개', poopCountNow(undefined, t0, 1, false) === 0);
const s1 = settlePoop({ n: 0, at: t0 }, t0 + 8 * H, 1, false, 0);
check('똥 정산: 8시간 → 1개 확정, 남은 2시간은 시계에 보존', s1.n === 1 && s1.at === t0 + 6 * H, JSON.stringify(s1));
const s2 = settlePoop({ n: 0, at: t0 }, t0 + 999 * H, 1, false, 1);
check('똥 정산: 상한이면 하나 치운 뒤 시계가 지금부터 다시', s2.n === 4 && s2.at === t0 + 999 * H, JSON.stringify(s2));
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
  const bad = SHOP_ITEMS.filter((it) => it.id !== 'ticket').filter((it) => { const p = planPurchase(u0, it.id, '', T); return !p.ok || p.patch.pets !== undefined; }).map((it) => it.id);
  check('입양권 외 모든 상품(물건·바닥·배경·청소부) 구매는 pets를 건드리지 않는다', bad.length === 0, bad.join(','));
  const pt = planPurchase(u0, 'ticket', '콩이', T);
  check('입양권은 이름 있는 햄찌를 정확히 1마리 만든다', pt.ok && pt.patch.pets.length === 1 && pt.patch.pets[0].name === '콩이');
  await reset({ coins: 1000, pets: [] });
  for (const id of ['house', 'wheel', 'lamp', 'cleaner', 'floor_white', 'bg_night']) await purchaseItem(db, ref, U, id, '', T);
  m = await mine();
  check('여러 상품 구매 후에도 pets 비어 있음 + 소유 6개', (m.pets ?? []).length === 0 && m.ownedItems.length === 6, JSON.stringify(m.pets));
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

console.log(out.join('\n'));
await env.cleanup();
process.exit(bad ? 1 : 0);
