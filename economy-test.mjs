// 햄찌 상점 구매 트랜잭션 에뮬레이터 테스트(라이브 무관). 실행: JDK 21 필요
//   firebase emulators:exec --only firestore --project demo-rules "node economy-test.mjs"
import { initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { readFileSync } from 'fs';
import { doc, getDoc, setDoc, increment } from 'firebase/firestore';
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


console.log(out.join('\n'));
await env.cleanup();
process.exit(bad ? 1 : 0);
