// 산책 마을 순수 테스트: node walk-test.mjs
import { planWalk, walkOf, PLACES, WALK, visitedPlaces } from './src/lib/hamsterWalk.js';

let fail = 0, n = 0;
const ck = (name, ok) => { n++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`); };
const u0 = { stage: 2, coins: 10 };
const a = planWalk(u0, 'park', '2026-12-09');
ck('첫 산책: 하루 코인 + 첫 방문 도장', a.ok && a.coin === WALK.coin + WALK.firstCoin && a.first && a.daily && a.walk.n.park === 1 && a.walk.paid);
const b = planWalk({ ...u0, walk: a.walk }, 'park', '2026-12-09');
ck('같은 날 같은 곳 다시: 코인 없음, 횟수만', b.ok && b.coin === 0 && b.walk.n.park === 2);
const c = planWalk({ ...u0, walk: b.walk }, 'cafe', '2026-12-09');
ck('같은 날 새 장소: 도장 코인만', c.coin === WALK.firstCoin && !c.daily && c.walk.n.cafe === 1);
const d = planWalk({ ...u0, walk: c.walk }, 'park', '2026-12-10');
ck('다음 날: 하루 코인 다시', d.coin === WALK.coin && d.daily && d.walk.day === '2026-12-10');
const ph = planWalk({ ...u0, walk: c.walk }, 'beach', '2026-12-10', true);
ck('사진 기록: 코인 없음·도장 안 찍힘·사진 수만 +1, 하루 코인은 그대로 받을 수 있음', ph.coin === 0 && !ph.walk.n.beach && ph.walk.photos === 1 && ph.walk.paid === false && planWalk({ ...u0, walk: ph.walk }, 'park', '2026-12-10').daily);
ck('알·죽은 햄찌·모르는 장소 거부', planWalk({ stage: 0 }, 'park', 'x').error === 'pet' && planWalk({ stage: 2, isDead: true }, 'park', 'x').error === 'pet' && planWalk(u0, 'moon', 'x').error === 'place');
ck('walkOf: 이상한 값 정리', JSON.stringify(walkOf({ walk: { n: { park: '2', zzz: 9, cafe: -1 }, photos: 'a' } }).n) === '{"park":2}' && walkOf({ walk: { photos: 'a' } }).photos === 0);
ck('장소 6곳, 도장 목록', PLACES.length === 6 && visitedPlaces({ walk: { n: { park: 1, hill: 3 } } }).join() === 'park,hill');
console.log(`\n${fail ? `${fail} FAIL` : 'ALL PASS'} (${n})`);
process.exit(fail ? 1 : 0);
