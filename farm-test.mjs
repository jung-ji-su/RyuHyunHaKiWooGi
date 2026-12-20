// 농장 1단계(lib/farm.js) 순수 계산 테스트 — node farm-test.mjs
import * as F from './src/lib/farm.js';
import { vegSizes } from './src/lib/farmSprites.js';

let fail = 0;
const ok = (c, m) => { if (!c) { fail++; console.log('FAIL', m); } else console.log('ok  ', m); };
const D = '2026-12-10';
const mk = (coins = 500, farm = {}) => ({ coins, farm });
const apply = (u, r) => ({ ...u, coins: (u.coins ?? 0) - (r.price ?? 0) + (r.coin ?? 0) - (r.wage ?? 0), farm: r.farm ?? { ...F.farmOf(u), ...(r.plots ? { plots: r.plots } : {}), ...(r.hands ? { hands: r.hands } : {}) } });

// 그림
ok(vegSizes().every((x) => x.ok && x.filled), '채소 12종 × 4단계 그림 크기 24×32·비어 있지 않음');
ok(F.VEGGIES.length === 12 && new Set(F.VEG_IDS).size === 12, '채소 12종');
ok(F.VEG_IDS.every((id) => F.valueOf(id) > 0 && F.sellOf(id) <= F.valueOf(id)), '재료값·판매가');

// 씨앗 사기
let u = mk(20);
let r = F.planBuyVeg(u, 'carrot', 3); ok(!r.ok && r.error === 'coins', '코인 부족');
r = F.planBuyVeg(mk(500, { seeds: { carrot: 29 } }), 'carrot', 2); ok(!r.ok && r.error === 'full', '씨앗 30개 상한');
u = mk(100); r = F.planBuyVeg(u, 'carrot', 2); ok(r.ok && r.price === 16 && r.farm.seeds.carrot === 2, '씨앗 2개 16코인'); u = apply(u, r);

// 심기·물·수확
r = F.planPlantVeg(u, 0, 'carrot', D, 'k0'); ok(r.ok && r.farm.seeds.carrot === 1, '심으면 씨앗 하나 줄어듦'); u = apply(u, r);
ok(!F.planPlantVeg(u, 0, 'carrot', D).ok, '같은 칸에 또 못 심음');
r = F.planWaterVeg(u, 0, D); ok(r.ok && r.plot.pts === 1, '물 +1'); u = apply(u, r);
ok(F.planWaterVeg(u, 0, D).error === 'done', '하루 한 번');
let day = D;
for (let k = 1; k <= 2; k++) { day = F.addDays(D, k); const p = F.vPestOf(F.farmOf(u).plots[0], day); if (p) { u = apply(u, F.planCatchVeg(u, 0, day)); } r = F.planWaterVeg(u, 0, day); ok(r.ok, `${k + 1}일째 물`); u = apply(u, r); }
ok(F.isRipe(F.farmOf(u).plots[0]), '물 3번이면 당근 다 익음');
ok(F.planWaterVeg(u, 0, day).error === 'ripe' || F.planWaterVeg(u, 0, day).error === 'done', '다 익으면 물 안 줌');
r = F.planHarvestVeg(u, 0); ok(r.ok && r.n === 2 && r.farm.inv.carrot === 2 && !r.farm.plots[0], '수확 2개 → 창고, 칸 비움'); u = apply(u, r);
ok(F.planHarvestVeg(mk(0, { plots: [{ veg: 'carrot', k: 'x', at: D, pts: 1, last: D }] }), 0).error === 'notripe', '덜 익으면 수확 불가');
ok(F.planHarvestVeg(mk(0, { plots: [{ veg: 'carrot', k: 'x', at: D, pts: 3, last: D }], inv: { carrot: 99 } }), 0).error === 'full', '창고 가득');

// 팔기(하루 상한 없음)
r = F.planSell(u, 'carrot', 2, D); ok(r.ok && r.coin === F.sellOf('carrot') * 2 && !r.farm.inv.carrot, '전부 팔기');
const big = mk(0, { inv: { cabbage: 50 } }); r = F.planSell(big, 'cabbage', 50, D);
ok(r.ok && r.n === 50 && r.coin === F.sellOf('cabbage') * 50 && !r.farm.inv.cabbage && !('sold' in r.farm), '상한 없이 전부 팔림');
const big2 = mk(0, { inv: { cabbage: 30 }, sold: { day: D, n: 80 } }); r = F.planSell(big2, 'cabbage', 1, D);
ok(r.ok && r.coin === F.sellOf('cabbage') && !('sold' in r.farm), '옛 판매 기록이 80이어도 팔림 · 기록은 지워짐');
let many = big2, tot = 0; for (let i = 0; i < 30; i++) { const x = F.planSell(many, 'cabbage', 1, D); ok(x.ok, `연속 팔기 ${i + 1}`); tot += x.coin; many = apply(many, x); }
ok(tot === F.sellOf('cabbage') * 30 && F.planSell(many, 'cabbage', 1, D).error === 'none', '다 팔면 none');

// 시듦·죽음·뽑기
const p0 = { veg: 'potato', k: 'zz', at: D, pts: 1, last: D };
ok(!F.isVDry(p0, F.addDays(D, 1)) && F.isVDry(p0, F.addDays(D, 2)), '이틀 물 없으면 시듦');
ok(F.isVDead(p0, F.addDays(D, 4)), '나흘이면 말라 죽음');
ok(!F.isVDead({ ...p0, pts: 4 }, F.addDays(D, 30)), '다 익은 채소는 안 죽음');
ok(F.planPullVeg(mk(0, { plots: [p0] }), 0, F.addDays(D, 4)).ok && F.planPullVeg(mk(0, { plots: [p0] }), 0, D).error === 'alive', '죽은 것만 뽑기');
ok(F.planWaterVeg(mk(0, { plots: [p0] }), 0, F.addDays(D, 4)).error === 'dead', '죽으면 물 못 줌');
// 벌레: 결정적, 사흘 두면 죽음
let found = null;
for (let k = 0; k < 200 && !found; k++) { const p = { veg: 'rice', k: 'b' + k, at: D, pts: 1, last: '2099-01-01' }; const x = F.vPestOf(p, F.addDays(D, 1)); if (x) found = p; }
ok(!!found, '벌레가 생기는 칸 있음');
if (found) {
  const d1 = F.addDays(D, 1), pf = { ...found, last: d1 };
  ok(JSON.stringify(F.vPestOf(pf, d1)) === JSON.stringify(F.vPestOf({ ...pf }, d1)), '벌레 결정적');
  ok(F.planWaterVeg(mk(0, { plots: [pf] }), 0, d1).error === 'pest', '벌레 있으면 물 못 줌');
  ok(F.isVDead({ ...pf, last: F.addDays(D, 4) }, F.addDays(D, 4)), '벌레 사흘 → 죽음');
  ok(F.planCatchVeg(mk(0, { plots: [pf] }), 0, d1).ok, '벌레 잡기');
}

// 농부
u = mk(0); r = F.planHire(u, D); ok(r.ok && r.price === 0, '첫 농부 무료'); u = apply(u, r);
r = F.planHire(u, D); ok(!r.ok && r.error === 'coins' && F.hirePrice(u) === 50, '두 번째 50코인');
u = { ...u, coins: 1000 }; for (const want of [50, 120]) { r = F.planHire(u, D); ok(r.ok && r.price === want, `고용비 ${want}`); u = apply(u, r); }
ok(F.planHire(u, D).error === 'max', '농부 최대 3명(9칸)');
ok(F.covered(F.farmOf(u), 5) && F.handOfPlot(5) === 1 && F.handOfPlot(6) === 2 && F.covered(F.farmOf(u), 8) && F.handOfPlot(8) === 2, '6번 칸 = 2번 농부, 7~9번 칸 = 3번 농부(3칸씩)');

// 정산: 맡은 칸에 날마다 물 + 일당, 고용 전 날짜는 안 함
let fu = { coins: 100, farm: { hands: [{ days: 0, from: D }], plots: [{ veg: 'cabbage', k: 'c1', at: '2026-12-09', pts: 0, last: '2026-12-09' }, { veg: 'carrot', k: 'c2', at: D, pts: 0, last: D }] } };
r = F.planTend(fu, D);
ok(r.ok && r.worked === 1 && r.wage === 3 && r.plots[0].pts === 1 && r.plots[1].pts === 1, '고용한 날 하루만 일함(어제 심은 칸도 고용 전 날짜는 안 함)');
fu = apply(fu, r);
ok(F.planTend(fu, D).ok === false, '같은 날 두 번 정산 안 함');
r = F.planTend(fu, F.addDays(D, 3)); ok(r.ok && r.worked === 3 && r.wage === 9 && r.plots[1].pts === 3 && F.isRipe(r.plots[1]), '사흘 뒤 열면 사흘치(당근 다 익음)');
fu = apply(fu, r); ok(fu.coins === 88 && fu.farm.hands[0].days === 4, '일당 차감·일한 날 4');
ok(F.handLevel(fu.farm.hands[0]) === 2, '4일 일하면 Lv2');
ok(!F.isVDead(F.farmOf(fu).plots[0], F.addDays(D, 3)), '농부가 돌보면 안 죽음');
// 코인 부족 → 쉼
let poor = { coins: 4, farm: { hands: [{ days: 0, from: D }], plots: [{ veg: 'cabbage', k: 'p', at: D, pts: 0, last: D }] } };
r = F.planTend(poor, F.addDays(D, 2)); ok(r.ok && r.worked === 1 && r.wage === 3 && r.broke, '코인 모자라면 그날부터 쉼');
// Lv4 = 하루 두 번
const pro = { coins: 100, farm: { hands: [{ days: 12, from: '2026-01-01' }], plots: [{ veg: 'cabbage', k: 'q', at: D, pts: 0, last: D }] } };
r = F.planTend(pro, D); ok(r.ok && r.plots[0].pts === 2 && F.handRate(F.handLevel(pro.farm.hands[0])) === 2, 'Lv4 하루 물 2번');
// 맡지 않은 칸(4번째)은 안 함 — 1.0.260부터 농부 1명 3칸
const unc = { coins: 100, farm: { hands: [{ days: 0, from: D }], plots: [null, null, null, { veg: 'carrot', k: 'u', at: D, pts: 0, last: D }] } };
ok(F.planTend(unc, D).ok === false, '농부 1명은 1~3번 칸만');
// 오래 비워도 30일만
const old = { coins: 1000, farm: { hands: [{ days: 0, from: '2026-01-01' }], plots: [{ veg: 'cabbage', k: 'o', at: '2026-10-30', pts: 0, last: '2026-11-10' }] } };
r = F.planTend(old, D); ok(r.ok && r.worked <= F.FARM.maxScan, '최대 30일만 거슬러 정산');
// 이상한 저장값
const bad = F.farmOf({ farm: { plots: [{ veg: 'nope' }, 'x', { veg: 'corn', pts: -5 }], seeds: { carrot: -1, corn: 999 }, inv: { x: 3 }, hands: [{ days: 'a' }, {}, {}, {}, {}, {}] } });
ok(bad.plots.length === 9 && bad.plots[0] === null && bad.plots[2].pts === 0 && !bad.seeds.carrot && bad.seeds.corn === 30 && !bad.inv.x && bad.hands.length === 3, '깨진 저장값 정리');

// 같은 날 새 칸을 심고 다시 열면: 새 칸은 돌보지만 일당은 하루 한 번
{ let x = { coins: 100, farm: { hands: [{ days: 0, from: D }], plots: [{ veg: 'carrot', k: 's1', at: D, pts: 0, last: D }] } };
  let r1 = F.planTend(x, D); x = apply(x, r1);
  const fx = F.farmOf(x); fx.plots[1] = { veg: 'onion', k: 's2', at: D, pts: 0, last: D, w: '', fw: '', clr: '' }; x = { ...x, farm: fx };
  const r2 = F.planTend(x, D); ok(r1.wage === 3 && r2.ok && r2.wage === 0 && r2.plots[1].pts === 1 && r2.hands[0].days === 1, '같은 날 두 번째 정산: 새 칸만 물, 일당 0'); }
console.log(fail ? `${fail} FAIL` : 'ALL PASS');
// 농장 레벨(1.0.262)
ok(F.lvOf(0) === 1 && F.lvOf(19) === 1 && F.lvOf(20) === 2 && F.lvOf(170) === 5 && F.lvOf(999) === 5, '레벨 경계 0/20/50/100/170');
ok(F.planBuyVeg(mk(), 'rice').error === 'locked' && F.planBuyVeg(mk(), 'carrot').ok, '새 텃밭 Lv1: 당근은 되고 벼는 잠김');
ok(F.farmOf(mk(0, { seeds: { corn: 2 } })).xp === 100 && F.farmOf(mk(0, { xp: 7, seeds: { corn: 2 } })).xp === 7, '옛 저장: 가진 씨앗 레벨만큼 시작, 저장된 xp는 그대로');
{ const u = mk(0, { xp: 18, plots: [{ veg: 'potato', k: 'a', at: D, pts: 4, last: D }] }), r = F.planHarvestVeg(u, 0); ok(r.ok && r.farm.xp === 22 && F.lvOf(r.farm.xp) === 2 && F.planBuyVeg({ coins: 99, farm: r.farm }, 'rice').ok, '감자 수확 +4 → Lv2, 벼 열림'); }

process.exit(fail ? 1 : 0);
