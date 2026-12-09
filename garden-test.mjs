// 햄찌 정원 순수 판정 테스트 — node garden-test.mjs
import { SEEDS, GARDEN, gardenOf, stageOf, isDry, planBuySeed, planPlant, planWater, planHarvest, harvestCoinOf, wateredBy } from './src/lib/garden.js';
let bad = 0; const ck = (name, ok) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`); if (!ok) bad++; };
const T = '2026-12-09', T2 = '2026-12-10', T4 = '2026-12-12';

ck('씨앗 9종, 해바라기·장미·네잎클로버·바나나·식인괴물꽃 포함', SEEDS.length === 9 && ['sunflower', 'rose', 'clover', 'banana', 'monster'].every((id) => SEEDS.some((s) => s.id === id)));
ck('빈 데이터 = 빈 화단 4칸', gardenOf(null).plots.length === GARDEN.plots && gardenOf(null).plots.every((p) => p === null));
ck('이상한 값 정리(모르는 씨앗·음수)', gardenOf({ garden: { plots: [{ seed: 'x' }, { seed: 'rose', pts: -3 }], seeds: { rose: -1, tulip: 2.7, zzz: 3 } } }).plots[1].pts === 0 && gardenOf({ garden: { plots: [{ seed: 'x' }] } }).plots[0] === null && JSON.stringify(gardenOf({ garden: { seeds: { rose: -1, tulip: 2.7, zzz: 3 } } }).seeds) === '{"tulip":2}');

let u = { coins: 40 };
let r = planBuySeed(u, 'sunflower', 2);
ck('씨앗 사기: 15×2 = 30, 보유 2', r.ok && r.price === 30 && r.garden.seeds.sunflower === 2);
ck('코인 부족·죽은 햄찌·없는 씨앗 거부', planBuySeed({ coins: 10 }, 'rose').error === 'coins' && planBuySeed({ coins: 99, isDead: true }, 'rose').error === 'dead' && planBuySeed(u, 'zz').error === 'seed');
ck('종류마다 30개까지', planBuySeed({ coins: 999, garden: { seeds: { tulip: 29 } } }, 'tulip', 2).error === 'full');
u = { coins: 10, garden: r.garden };
r = planPlant(u, 0, 'sunflower', T);
ck('심기: 씨앗 1 줄고 칸에 씨앗(단계 0)', r.ok && r.garden.seeds.sunflower === 1 && stageOf(r.garden.plots[0]) === 0);
u = { ...u, garden: r.garden };
ck('찬 칸·씨앗 없음·칸 번호 밖 거부', planPlant(u, 0, 'sunflower', T).error === 'taken' && planPlant(u, 1, 'rose', T).error === 'noseed' && planPlant(u, 4, 'sunflower', T).error === 'plot');

r = planWater(u, 0, '지수', T);
ck('물 1번 = 싹(+1)', r.ok && r.plot.pts === 1 && stageOf(r.plot) === 1 && r.grew);
u = { ...u, garden: { ...u.garden, plots: r.plots } };
ck('같은 사람 같은 날 두 번 거부', planWater(u, 0, '지수', T).error === 'done' && wateredBy(u.garden.plots[0], T, '지수'));
r = planWater(u, 0, '현하', T);
ck('상대도 같은 날 주면 +1(둘이 같이 = 하루 2)', r.ok && r.both && r.plot.pts === 2);
u = { ...u, garden: { ...u.garden, plots: r.plots } };
ck('해바라기(물 4번): 2점 = 싹, 3점 = 봉오리', stageOf(u.garden.plots[0]) === 1 && stageOf({ seed: 'sunflower', pts: 3 }) === 2);
ck('다음 날은 다시 줄 수 있다', planWater(u, 0, '지수', T2).ok && planWater(u, 0, '지수', T2).plot.w.by.join() === '지수');
ck('이틀 넘게 안 주면 시듦, 물 주면 살아남', !isDry(u.garden.plots[0], T2) && isDry(u.garden.plots[0], T4) && planWater(u, 0, '지수', T4).revived);
ck('빈 칸 물주기 거부', planWater(u, 1, '지수', T).error === 'empty');
r = planWater(u, 0, '지수', T2); u = { ...u, garden: { ...u.garden, plots: r.plots } };
r = planWater(u, 0, '현하', T2);
ck('4점 = 꽃 피움(bloom)', r.ok && r.bloom && stageOf(r.plot) === 3);
u = { ...u, garden: { ...u.garden, plots: r.plots } };
ck('핀 꽃은 물주기 거부·시들지 않음', planWater(u, 0, '지수', '2026-12-11').error === 'bloomed' && !isDry(u.garden.plots[0], '2026-12-30'));
ck('덜 자란 꽃·빈 칸 수확 거부', planHarvest({ garden: { plots: [{ seed: 'rose', pts: 2 }] } }, 0).error === 'not_yet' && planHarvest(u, 2).error === 'empty');
r = planHarvest(u, 0, 0.1);
ck('수확: 씨앗값×1.6 코인, 도감 기록, 칸 비움', r.ok && r.coin === harvestCoinOf('sunflower') && r.coin === 24 && r.garden.bloomed.sunflower === 1 && r.garden.plots[0] === null);
const cl = { garden: { plots: [{ seed: 'clover', pts: 5 }] } };
ck('네잎클로버: 행운이면 두 배, 아니면 그대로', planHarvest(cl, 0, 0.1).coin === harvestCoinOf('clover') * 2 && planHarvest(cl, 0, 0.1).lucky && planHarvest(cl, 0, 0.9).coin === harvestCoinOf('clover'));
ck('수확 코인 > 씨앗값(모든 씨앗)', SEEDS.every((s) => harvestCoinOf(s.id) > s.price));
ck('단계 경계(장미 6): 0 씨앗, 1~3 싹, 4~5 봉오리, 6 꽃', [0, 1, 3, 4, 5, 6].map((pts) => stageOf({ seed: 'rose', pts })).join() === '0,1,1,2,2,3');

console.log(bad ? `${bad} FAIL` : 'ALL PASS');
process.exit(bad ? 1 : 0);
