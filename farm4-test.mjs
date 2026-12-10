// 농장 4단계(1.0.264) — 땅 넓히기·건물(창고·닭장·외양간)·도감(채소·동물·요리) 순수 계산 테스트 — node farm4-test.mjs
import * as F from './src/lib/farm.js';
import * as R from './src/lib/ranch.js';
import * as G from './src/lib/garden.js';
import { dexList, dexFound, DEX_CATS } from './src/lib/dex.js';

let fail = 0;
const ok = (c, m) => { if (!c) { fail++; console.log('FAIL', m); } else console.log('ok  ', m); };
const D = '2026-12-10';

// 텃밭 땅
let u = { coins: 1000, farm: { xp: 0 } };
ok(F.farmOf(u).plots.length === 9 && F.maxHandsOf(F.farmOf(u)) === 3, '처음 9칸·농부 3명');
ok(F.planLandFarm(u).error === 'locked', 'Lv1이면 땅 못 넓힘');
u = { coins: 299, farm: { xp: 20 } }; ok(F.planLandFarm(u).error === 'coins', '300코인 모자람');
u = { coins: 1000, farm: { xp: 20, plots: [{ veg: 'carrot', at: D, k: 'a' }] } };
let r = F.planLandFarm(u); ok(r.ok && r.price === 300 && r.farm.plots.length === 12 && r.farm.plots[0]?.veg === 'carrot', '4줄 300코인, 기존 칸 유지');
u = { coins: 700, farm: r.farm };
ok(F.planLandFarm(u).error === 'locked', '5줄은 Lv4');
u.farm.xp = 100; r = F.planLandFarm(u); ok(r.ok && r.price === 600 && r.farm.plots.length === 15, '5줄 600코인');
ok(F.planLandFarm({ coins: 9999, farm: r.farm }).error === 'max', '5줄이 끝');
ok(F.planPlantVeg({ coins: 0, farm: { ...r.farm, seeds: { carrot: 1 } } }, 14, 'carrot', D).ok, '15번째 칸에 심기');
ok(F.planPlantVeg({ coins: 0, farm: { seeds: { carrot: 1 } } }, 9, 'carrot', D).error === 'bad', '안 넓힌 칸엔 못 심음');
// 농부 4명은 땅이 있어야
const h3 = [{}, {}, {}];
ok(F.planHire({ coins: 999, farm: { hands: h3 } }).error === 'max', '9칸이면 4번 농부 못 씀');
r = F.planHire({ coins: 999, farm: { hands: h3, land: 1 } }); ok(r.ok && r.price === 200, '4줄이면 4번 농부 200');
// 농부가 늘어난 칸을 맡는다
const plots = Array(12).fill(null); plots[10] = { veg: 'carrot', at: '2026-12-09', k: 'zz', pts: 0, last: '2026-12-09' };
r = F.planTend({ coins: 99, farm: { land: 1, plots, hands: [...h3, { from: '2026-12-09' }].map((h) => ({ days: 0, ...h })) } }, D);
ok(r.ok && r.plots[10].pts >= 1, '4번 농부가 10~12번 칸에 물');
// 창고
ok(F.invCap(F.farmOf({ farm: {} })) === 99, '창고 Lv1 99개');
ok(F.planStore({ coins: 999, farm: { xp: 20 } }).error === 'locked', '창고는 텃밭 Lv3부터');
r = F.planStore({ coins: 999, farm: { xp: 50 } }); ok(r.ok && r.price === 150 && F.invCap(r.farm) === 150, '창고 Lv2 150코인 → 150개');
ok(F.farmOf({ farm: { store: 1, inv: { carrot: 140 } } }).inv.carrot === 140 && F.farmOf({ farm: { inv: { carrot: 140 } } }).inv.carrot === 99, '창고 상한은 레벨 따라');
const ripe = { veg: 'carrot', at: D, k: 'r', pts: 3, last: D };
r = F.planHarvestVeg({ farm: { store: 1, inv: { carrot: 99 }, plots: [ripe] } }, 0); ok(r.ok && r.farm.inv.carrot === 101, 'Lv2 창고면 99개 넘게 수확');
ok(r.first && r.farm.got.carrot === 1, '처음 수확 = 도감 기록');

// 목장 땅·건물
let ru = { coins: 999, ranch: { xp: 20 } };
r = R.planLandRanch(ru); ok(r.ok && r.price === 350 && r.ranch.pens.length === 9 && R.maxHerders(r.ranch) === 3, '목장 3줄 350코인·목동 3명');
ok(R.planHireHerder({ coins: 999, ranch: { hands: [{}, {}] } }).error === 'max', '2줄이면 3번 목동 못 씀');
const chicks = Array.from({ length: 3 }, (_, i) => ({ id: 'chicken', k: `c${i}`, at: D, fed: D, n: 0 }));
ru = { coins: 999, ranch: { xp: 20, pens: chicks } };
ok(R.planBuyAnimal(ru, 'duck', D).error === 'coop', '닭장 3마리면 오리 못 삼');
ok(R.planBuyAnimal({ coins: 999, ranch: { xp: 999, pens: chicks } }, 'cow', D).ok, '외양간은 따로');
ok(R.planBuild(ru, 'coop').ok && R.planBuild(ru, 'coop').price === 200, '닭장 Lv2 200코인(목장 Lv2)');
ok(R.planBuild(ru, 'barn').error === 'locked', '외양간 Lv2는 목장 Lv3');
const up = R.planBuild(ru, 'coop').ranch; ok(R.capOf(up, 'coop') === 6 && R.planBuyAnimal({ coins: 999, ranch: up }, 'duck', D).ok, '닭장 Lv2면 6마리');
ok(R.ranchOf({ ranch: { coop: 9 } }).coop === 3 && R.ranchOf({}).barn === 1, '건물 레벨 1~3');
// 다 키우면 도감
const grown = { id: 'chicken', k: 'g', at: '2026-12-01', fed: '2026-12-09', n: 2 };
r = R.planFeed({ coins: 0, ranch: { pens: [grown], feed: 1 }, farm: {} }, 0, 'feed', D); ok(r.ok && r.grew && r.first && r.ranch.got.chicken === 1, '다 자라면 동물 도감');
r = R.planTendRanch({ coins: 99, ranch: { pens: [grown], feed: 5, hands: [{ from: D }] }, farm: {} }, D); ok(r.ok && r.got.chicken === 1, '목동이 키워도 도감');

// 꽃밭 땅
let gu = { coins: 999, garden: { xp: 20 } };
r = G.planLandGarden(gu); ok(r.ok && r.price === 400 && r.garden.plots.length === 12, '꽃밭 4줄 400코인');
ok(G.planHireGardener({ coins: 999, garden: { hands: [{}, {}, {}] } }).error === 'max' && G.planHireGardener({ coins: 999, garden: { land: 1, hands: [{}, {}, {}] } }).price === 220, '4번 정원사는 땅이 있어야 220');
ok(G.planPlant({ garden: { land: 1, seeds: { tulip: 1 } } }, 11, 'tulip', D).ok && G.planPlant({ garden: { seeds: { tulip: 1 } } }, 11, 'tulip', D).error === 'plot', '꽃밭 12번째 칸');
ok(G.gardenOf({ garden: { land: 1, plots: [] } }).plots.length === 12 && G.gardenOf({}).plots.length === 9, '옛 저장은 9칸');

// 도감
ok(['veg', 'animal', 'dish'].every((c) => DEX_CATS.some((x) => x.id === c)) && dexList('veg').length === 12 && dexList('animal').length === 6 && dexList('dish').length === 20, '도감 분야 3개 추가(12·6·20)');
const du = { farm: { got: { carrot: 1 }, inv: { potato: 2, milk: 1 } }, ranch: { pens: [{ id: 'pig', n: 9 }, { id: 'sheep', n: 0 }] }, kitchen: { cooked: { curry: 1 }, dishes: { kimchi: 1 } } };
ok(dexFound('veg', du).sort().join() === 'carrot,potato', '채소: 수확 기록 + 창고');
ok(dexFound('animal', du).sort().join() === 'cow,pig', '동물: 다 큰 동물 + 생산물(우유 → 소), 아기 양은 아님');
ok(dexFound('dish', du).sort().join() === 'curry,kimchi', '요리: 만든 것 + 가진 접시');

console.log(fail ? `\n${fail} FAIL` : '\nALL PASS');
process.exit(fail ? 1 : 0);
