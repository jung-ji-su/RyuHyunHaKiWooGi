// 응가 방치 건강 감소가 "한 번만" 적용되는지 + 건강 바닥. 실행: node pet-decay-test.mjs
import { applyPoopPenalty, withHealthFloor, poopTier, HEALTH_FLOOR } from './src/lib/petDecay.js';
let bad = 0; const ck = (n, c, x = '') => { if (!c) bad++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' → ' + x)); };
const H = 3600000, T0 = Date.parse('2026-12-01T00:00:00Z'), poopDate = new Date(T0).toISOString();
const base = { health: 100, poopCleaned: false, poopDate, poopPenalty: null };
ck('단계: 11h=0, 12h=1, 24h=2', poopTier(11.9) === 0 && poopTier(12) === 1 && poopTier(23.9) === 1 && poopTier(24) === 2);
// 예전 버그 재현: 같은 응가로 로드를 여러 번 해도 한 번만 깎인다
let d = { ...base }, now = T0 + 13 * H;
for (let i = 0; i < 10; i++) { const r = applyPoopPenalty(d, now); d = { ...d, ...r }; }
ck('13시간 방치 + 로드 10번 → -12 한 번만(88)', d.health === 88, d.health);
now = T0 + 30 * H;
for (let i = 0; i < 10; i++) { const r = applyPoopPenalty(d, now); d = { ...d, ...r }; }
ck('30시간 + 로드 10번 → 합계 -25 (75), 추가분 13만', d.health === 75, d.health);
d = { ...base }; d = { ...d, ...applyPoopPenalty(d, T0 + 30 * H) };
ck('처음부터 30시간 방치 → 한 번에 -25', d.health === 75);
ck('11시간은 벌칙 없음', applyPoopPenalty(base, T0 + 11 * H).health === 100);
ck('치웠으면(poopCleaned) 변화 없음', applyPoopPenalty({ ...base, poopCleaned: true }, T0 + 40 * H).health === 100);
ck('poopDate 없으면 변화 없음', applyPoopPenalty({ ...base, poopDate: null }, T0 + 40 * H).health === 100);
// 새 응가는 새로 센다
const d2 = { ...base, health: 75, poopDate: new Date(T0 + 48 * H).toISOString(), poopPenalty: { at: poopDate, tier: 2 } };
ck('새 응가(다른 poopDate)는 표식 무시하고 새로 센다', applyPoopPenalty(d2, T0 + 48 * H + 13 * H).health === 63);
ck('건강은 0 아래로 안 내려간다', applyPoopPenalty({ ...base, health: 5 }, T0 + 30 * H).health === 0);
ck('깨진 poopDate(NaN)는 무시', applyPoopPenalty({ ...base, poopDate: 'x' }, T0).health === 100);
ck('바닥: 죽지 않았으면 최소 ' + HEALTH_FLOOR, withHealthFloor(0, false) === HEALTH_FLOOR && withHealthFloor(55, false) === 55);
ck('죽었으면 0 그대로', withHealthFloor(0, true) === 0);
process.exit(bad ? 1 : 0);
