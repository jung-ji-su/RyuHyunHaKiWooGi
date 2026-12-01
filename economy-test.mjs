// 햄찌 상점 구매 트랜잭션 에뮬레이터 테스트(라이브 무관). 실행: JDK 21 필요
//   firebase emulators:exec --only firestore --project demo-rules "node economy-test.mjs"
import { initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { readFileSync } from 'fs';
import { doc, getDoc, setDoc, increment } from 'firebase/firestore';
import { purchaseItem, planPurchase, cleanPetName, COIN } from './src/lib/hamsterEconomy.js';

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
check('집 구매: 코인 차감 + 소유 기록', r.ok && m.coins === 40 && m.ownedItems.length === 1 && m.ownedItems[0] === 'house', JSON.stringify([r, m]));

r = await purchaseItem(db, ref, U, 'house', '', T); m = await mine();
check('집 재구매 거부, 코인 그대로', !r.ok && r.error === 'owned' && m.coins === 40 && m.ownedItems.length === 1, JSON.stringify([r, m]));

r = await purchaseItem(db, ref, U, 'wheel', '', T); m = await mine();
check('코인 부족 거부(쳇바퀴 100 > 40), 변화 없음', !r.ok && r.error === 'coins' && m.coins === 40 && m.ownedItems.length === 1, JSON.stringify([r, m]));

check('다른 유저(현하) 데이터 무변화', (await getDoc(ref)).data().현하.coins === 7);

await reset({ coins: 1000 });
r = await purchaseItem(db, ref, U, 'ticket', '   ', T); m = await mine();
check('입양권: 이름이 비면 거부, 코인 그대로', !r.ok && r.error === 'name' && m.coins === 1000 && !m.pets, JSON.stringify([r, m]));

r = await purchaseItem(db, ref, U, 'ticket', '  몽실이   ', T); m = await mine();
check('입양권 1번째 300, 이름 공백 정리', r.ok && m.coins === 700 && m.pets.length === 1 && m.pets[0].name === '몽실이' && m.pets[0].adoptedAt === T && !!m.pets[0].id, JSON.stringify(m));

r = await purchaseItem(db, ref, U, 'ticket', '두번째', T); m = await mine();
check('입양권 2번째 500', r.ok && m.coins === 200 && m.pets.length === 2, JSON.stringify(m));

await reset({ coins: 5000, pets: [{ id: 'a', name: 'a' }, { id: 'b', name: 'b' }] });
r = await purchaseItem(db, ref, U, 'ticket', '셋째', T); m = await mine();
check('최대 마릿수(추가 2마리) 초과 거부', !r.ok && r.error === 'full' && m.coins === 5000 && m.pets.length === 2, JSON.stringify([r, m]));

await reset({ coins: 1000 });
const rs = await Promise.all([1, 2, 3, 4].map(() => purchaseItem(db, ref, U, 'house', '', T))); m = await mine();
check('집 4중 동시 구매 → 정확히 1번만 성공, 60만 차감', rs.filter((x) => x.ok).length === 1 && m.coins === 940 && m.ownedItems.length === 1, JSON.stringify([rs.map((x) => x.ok), m]));

await reset({ coins: 3000 });
const rt = await Promise.all([1, 2, 3, 4].map((i) => purchaseItem(db, ref, U, 'ticket', 'p' + i, T))); m = await mine();
check('입양권 4중 동시 구매 → 한도 2마리, 300+500만 차감', rt.filter((x) => x.ok).length === 2 && m.pets.length === 2 && m.coins === 2200, JSON.stringify([rt.map((x) => x.ok), m.coins, m.pets.length]));

await reset({ coins: 100 });
await Promise.all([
  purchaseItem(db, ref, U, 'house', '', T),
  ...Array.from({ length: 5 }, () => setDoc(ref, { [U]: { coins: increment(COIN.interact) } }, { merge: true })),
]); m = await mine();
check('구매와 코인 적립이 동시에 와도 합계 일치(100-60+15)', m.coins === 55 && m.ownedItems.length === 1, JSON.stringify(m));

await reset({ coins: 500, isDead: true });
r = await purchaseItem(db, ref, U, 'house', '', T); m = await mine();
check('죽은 햄찌는 구매 불가', !r.ok && r.error === 'dead' && m.coins === 500, JSON.stringify([r, m]));

await reset({ coins: 100 });
await setDoc(ref, { [U]: { stage: 4, level: 9, xp: 3, coins: increment(8) } }, { merge: true });
check('increment 적립은 다른 필드를 안 건드림', (await mine()).coins === 108 && (await mine()).stage === 4);

// 순수 함수
check('이름 8자 제한(이모지 포함 코드포인트 단위)', cleanPetName('가나다라마바사아자차') === '가나다라마바사아' && cleanPetName('🐹🐹🐹🐹🐹🐹🐹🐹🐹') === '🐹'.repeat(8));
check('필드 없는 옛 데이터도 안전(coins 0 → 부족)', planPurchase({}, 'house', '', T).error === 'coins');
check('알 수 없는 아이템 거부', planPurchase({ coins: 999 }, 'castle', '', T).error === 'unknown');

console.log(out.join('\n'));
await env.cleanup();
process.exit(bad ? 1 : 0);
