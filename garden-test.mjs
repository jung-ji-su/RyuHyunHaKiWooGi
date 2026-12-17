// 햄찌 정원 순수 판정 테스트 — node garden-test.mjs (2차: 9칸(3×3)·정원사·벌레/잡초·죽음·비·요정·변이·교배·손님·화분·꾸미기)
import { SEEDS, HYBRID_IDS, SEED_IDS, GARDEN, MUTS, gardenOf, stageOf, isDry, isDead, pestOf, hpOf, planBuySeed, planBuyDeco, planPlant, planWater, planRain, planCatch, planPull, planHarvest, planGuest,
  harvestCoinOf, hybridOf, weatherOf, addDays, neighborsOf, visitsSince, rollMut, potId, GARDENER, planTendGarden, planHireGardener, gCovered } from './src/lib/garden.js';
import { POT_ITEM_IDS } from './src/lib/potIds.js';
import { SHOP_ITEMS, onSale } from './src/lib/hamsterEconomy.js';
import { OBJ_SIZE } from './src/lib/pixelSprites.js';
import { DIM } from './src/components/villageDecorData.js';
import { DEFAULT_CELL } from './src/lib/villageGrid.js';
import { OBJ_ACTIONS } from './src/lib/villageActions.js';
let bad = 0; const ck = (name, ok) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`); if (!ok) bad++; };
// 맑은 날만 골라 쓴다(비·무지개 효과가 끼지 않게)
const sunny = (from, n = 1) => { let d = from; const out = []; while (out.length < n) { if (weatherOf(d) === 'sun') out.push(d); d = addDays(d, 1); } return out; };
const [T] = sunny('2026-12-09');
const plot = (seed, extra = {}) => ({ seed, k: 'k1', at: T, pts: 0, last: T, w: { day: '', by: [] }, clr: '', rain: '', mut: '', ...extra });
// 벌레가 안 생기는 키 / 바로 다음 날 생기는 키 찾기
const keyWith = (fn) => { for (let i = 0; i < 5000; i++) { const k = 'k' + i; if (fn(k)) return k; } return null; };
const T1 = addDays(T, 1);
const clean = keyWith((k) => !pestOf(plot('sunflower', { k }), addDays(T, 6)));
const bugK = keyWith((k) => pestOf(plot('sunflower', { k }), T1)?.kind === 'bug');
const weedK = keyWith((k) => pestOf(plot('sunflower', { k }), T1)?.kind === 'weed');

ck('기본 씨앗 9종 + 교배 품종 4종, 교배 품종은 상점에서 못 삼', SEED_IDS.length === 9 && HYBRID_IDS.length === 4 && SEEDS.length === 13 && HYBRID_IDS.every((id) => planBuySeed({ coins: 999 }, id).error === 'seed'));
ck('빈 데이터 = 화단 9칸(3×3), 옛 4·6칸 데이터도 9칸으로', gardenOf(null).plots.length === 9 && GARDEN.cols === 3 && gardenOf({ garden: { plots: [plot('rose'), null, null, null, null, plot('tulip')] } }).plots.length === 9 && gardenOf({ garden: { plots: [null, null, null, null, null, plot('tulip')] } }).plots[5].seed === 'tulip');
ck('이웃 칸: 0→1,3 · 4→1,3,5,7 · 8→5,7', neighborsOf(0).sort().join() === '1,3' && neighborsOf(4).sort().join() === '1,3,5,7' && neighborsOf(8).sort().join() === '5,7');
ck('이상한 값 정리', gardenOf({ garden: { plots: [{ seed: 'x' }], seeds: { rose: -1, tulip: 2.7, zzz: 3 }, deco: ['scarecrow', 'nope'], mut: { gold: 2, x: 1 } } }).plots[0] === null && JSON.stringify(gardenOf({ garden: { seeds: { rose: -1, tulip: 2.7, zzz: 3 } } }).seeds) === '{"tulip":2}' && gardenOf({ garden: { deco: ['scarecrow', 'nope'] } }).deco.join() === 'scarecrow');

ck('농장 레벨: 새 정원은 Lv1(장미 잠김), 피운 꽃만큼 경험치로 시작, 수확하면 +need', planBuySeed({ coins: 99 }, 'rose').error === 'locked' && gardenOf({ garden: { bloomed: { rose: 5, tulip: 4 } } }).xp === 46 && planBuySeed({ coins: 99, garden: { bloomed: { rose: 5, tulip: 5 } } }, 'rose').ok && gardenOf({ garden: { seeds: { rainbow: 1 } } }).xp === 170 && gardenOf({ garden: { xp: 3, bloomed: { rose: 9 } } }).xp === 3);
let r = planBuySeed({ coins: 40 }, 'sunflower', 2);
ck('씨앗 사기 15×2', r.ok && r.price === 30 && r.garden.seeds.sunflower === 2);
ck('코인 부족·죽은 햄찌·30개 상한', planBuySeed({ coins: 10 }, 'tulip').error === 'coins' && planBuySeed({ coins: 99, isDead: true }, 'tulip').error === 'dead' && planBuySeed({ coins: 999, garden: { seeds: { tulip: 29 } } }, 'tulip', 2).error === 'full');
ck('꾸미기: 허수아비 사기·중복·코인 부족', planBuyDeco({ coins: 40 }, 'scarecrow').ok && planBuyDeco({ coins: 99, garden: { deco: ['scarecrow'] } }, 'scarecrow').error === 'owned' && planBuyDeco({ coins: 5 }, 'sign').error === 'coins');

r = planPlant({ garden: { seeds: { sunflower: 1 } } }, 5, 'sunflower', T, 0.9, clean);
ck('6번째 칸(5) 심기·씨앗 줄어듦', r.ok && r.garden.plots[5].seed === 'sunflower' && !r.garden.seeds.sunflower && planPlant({ garden: { seeds: { sunflower: 1 } } }, 9, 'sunflower', T).error === 'plot');
const rbDay = (() => { let d = T; for (let i = 0; i < 400; i++) { if (weatherOf(d) === 'rainbow') return d; d = addDays(d, 1); } return null; })();
const rainDay = (() => { let d = T; for (let i = 0; i < 400; i++) { if (weatherOf(d) === 'rain') return d; d = addDays(d, 1); } return null; })();
ck('무지개 날 심기: 20% 확률로 무지개꽃 씨앗으로 변신', rbDay && planPlant({ garden: { seeds: { rose: 1 } } }, 0, 'rose', rbDay, 0.1).garden.plots[0].seed === 'rainbow' && planPlant({ garden: { seeds: { rose: 1 } } }, 0, 'rose', rbDay, 0.5).garden.plots[0].seed === 'rose');

// 물주기·요정
const base = { garden: { plots: [plot('sunflower', { k: clean }), plot('rose', { k: clean }), null, plot('tulip', { k: clean, pts: 3 }), null, null] } };
r = planWater(base, 0, '지수', T, { ownerName: '지수', rnd: [0.9, 0.9] });
ck('물주기 +1, 내 정원이면 방문 기록 없음', r.ok && r.plot.pts === 1 && !r.plot.vis && !r.fairy);
let u2 = { garden: { ...gardenOf(base), plots: r.plots } };
ck('같은 날 두 번 불가', planWater(u2, 0, '지수', T).error === 'done');
r = planWater(u2, 0, '현하', T, { ownerName: '지수', now: 123, rnd: [0.9, 0.1] });
ck('상대가 주면 둘이 같이(+1) + 방문 기록(팝업용)', r.ok && r.both && r.plot.pts === 2 && r.plot.vis?.who === '현하' && r.plot.vis.at === 123 && visitsSince({ ...gardenOf(u2), plots: r.plots }, '현하', 100).length === 1 && visitsSince({ ...gardenOf(u2), plots: r.plots }, '현하', 200).length === 0);
ck('둘 다 준 날 요정(35%): 다른 자라는 꽃도 +1', r.fairy && r.fairyGrew === 2 && r.plots[1].pts === 1 && r.plots[3].pts === 4);
ck('요정은 하루 한 번(fairy 기록)', !planWater({ garden: { ...gardenOf(u2), fairy: T } }, 0, '현하', T, { ownerName: '지수', rnd: [0.9, 0.1] }).fairy && !planWater(u2, 0, '현하', T, { ownerName: '지수', rnd: [0.9, 0.5] }).fairy);
// 변이
ck('변이 판정: 황금 5% · 거대 8%, 무지개 날 두 배', rollMut(0.04) === 'gold' && rollMut(0.1) === 'giant' && rollMut(0.2) === '' && rollMut(0.09, true) === 'gold' && rollMut(0.2, true) === 'giant');
r = planWater({ garden: { plots: [plot('sunflower', { k: clean, pts: 3 })] } }, 0, '지수', T, { rnd: [0.01, 0.9] });
ck('피는 순간 황금꽃 → 수확 코인 ×3', r.bloom && r.plot.mut === 'gold' && harvestCoinOf('sunflower', 'gold') === harvestCoinOf('sunflower') * 3 && harvestCoinOf('sunflower', 'giant') === harvestCoinOf('sunflower') * 2);

// 벌레·잡초·죽음
const bp = plot('sunflower', { k: bugK }), wp = plot('sunflower', { k: weedK });
ck('벌레·잡초는 결정적(같은 날 같은 결과), 심은 날엔 없음', bugK && weedK && !pestOf(bp, T) && pestOf(bp, T1).kind === 'bug' && pestOf(wp, T1).kind === 'weed' && JSON.stringify(pestOf(bp, addDays(T, 2))) === JSON.stringify(pestOf(bp, addDays(T, 2))));
ck('방치하면 ♥ 3→2→1→0(죽음)', hpOf(bp, T1) === 3 && hpOf(bp, addDays(T, 2)) === 2 && hpOf(bp, addDays(T, 3)) === 1 && !isDead(bp, addDays(T, 3)) && isDead(bp, addDays(T, 4)));
ck('벌레 있는 꽃엔 물 못 줌, 죽은 꽃도', planWater({ garden: { plots: [bp] } }, 0, '지수', T1).error === 'pest' && planWater({ garden: { plots: [bp] } }, 0, '지수', addDays(T, 4)).error === 'dead');
r = planCatch({ garden: { plots: [bp] } }, 0, '현하', T1, { coins: 0 }, { ownerName: '지수', now: 5 });
ck('잡기: 상대도 가능, 잡은 사람 +1코인, 방문 기록(bug)', r.ok && r.kind === 'bug' && r.coin === 1 && r.pc.n === 1 && r.plots[0].clr === T1 && r.plots[0].vis.what === 'bug');
const caught = { garden: { plots: r.plots } };
ck('잡은 뒤엔 벌레 없음 → 물 줄 수 있음', !pestOf(caught.garden.plots[0], T1) && planWater(caught, 0, '지수', T1).ok);
ck('잡기 코인 하루 3번까지(4번째는 0코인, 잡기는 됨)', planCatch({ garden: { plots: [bp] } }, 0, '지수', T1, { garden: { pc: { day: T1, n: 3 } } }).coin === 0 && planCatch({ garden: { plots: [bp] } }, 0, '지수', T1, { garden: { pc: { day: T1, n: 3 } } }).ok);
ck('죽은 뒤엔 잡기 불가, 주인이 뽑기만', planCatch({ garden: { plots: [bp] } }, 0, '지수', addDays(T, 4), {}).error === 'dead' && planPull({ garden: { plots: [bp] } }, 0, addDays(T, 4)).ok && planPull({ garden: { plots: [bp] } }, 0, T1).error === 'alive');
ck('허수아비면 벌레가 덜 생김(13% → 5%)', (() => { let a = 0, b = 0; for (let i = 0; i < 2000; i++) { const p = plot('rose', { k: 'z' + i }); if (pestOf(p, T1)?.kind === 'bug') a++; if (pestOf(p, T1, true)?.kind === 'bug') b++; } return a > 200 && b < 140; })());
ck('시듦: 이틀 안 주면 시듦(점수 그대로)', isDry(plot('rose', { k: clean, pts: 2 }), addDays(T, 2)) && !isDry(plot('rose', { k: clean, pts: 2 }), T1));

// 비
r = rainDay ? planRain({ garden: { plots: [plot('rose', { k: clean, at: addDays(rainDay, -1), last: addDays(rainDay, -1) }), plot('rose', { k: clean, at: addDays(rainDay, -1), pts: 6 }), null] } }, rainDay, 0.9) : null;
ck('비 오는 날: 자라는 꽃만 +1, 핀 꽃은 그대로', r?.ok && r.n === 1 && r.plots[0].pts === 1 && r.plots[0].rain === rainDay && r.plots[1].pts === 6);
ck('비는 하루 한 번, 맑은 날엔 없음', planRain({ garden: { plots: r.plots } }, rainDay).error === 'none' && planRain(base, T).error === 'dry');

// 수확·화분·교배
const bloom = (seed, k = clean) => plot(seed, { k, pts: 20 });
r = planHarvest({ coins: 0, garden: { plots: [bloom('rose'), bloom('tulip'), null, null, null, null] } }, 0, 0.9, { today: T });
ck('교배: 장미 옆 튤립이 피어 있으면 하트블룸 씨앗', r.ok && r.got.some((x) => x.id === 'heartbloom' && x.hybrid) && r.garden.seeds.heartbloom === 1 && hybridOf('tulip', 'rose') === 'heartbloom');
ck('수확 코인 = 씨앗값×1.6, 도감 기록, 칸 비움', r.coin === harvestCoinOf('rose') && r.garden.bloomed.rose === 1 && r.garden.plots[0] === null);
r = planHarvest({ coins: 0, garden: { plots: [bloom('rose'), null, null, bloom('tulip'), null, null] } }, 0, 0.9, { today: T });
ck('위아래로 붙어도 이웃', r.got.some((x) => x.id === 'heartbloom'));
r = planHarvest({ coins: 0, garden: { plots: [bloom('rose'), null, bloom('tulip'), null, null, null] } }, 0, 0.9, { today: T });
ck('떨어져 있으면 교배 안 됨', !r.got.length);
r = planHarvest({ ownedItems: [], garden: { plots: [{ ...bloom('monster'), mut: 'giant' }] } }, 0, 0.9, { pot: true, today: T });
ck('화분 만들기: 코인 0, 소유품에 pot_monster, 거대꽃 기록', r.ok && r.coin === 0 && r.ownedItems.includes('pot_monster') && r.garden.mut.giant === 1 && potId('monster') === 'pot_monster');
ck('같은 꽃 화분은 하나만', planHarvest({ ownedItems: ['pot_monster'], garden: { plots: [bloom('monster')] } }, 0, 0.9, { pot: true, today: T }).error === 'pot_have');
ck('네잎클로버 행운 25%: 코인 두 배', planHarvest({ garden: { plots: [bloom('clover')] } }, 0, 0.1, { today: T }).coin === harvestCoinOf('clover') * 2);
ck('덜 자란 꽃·죽은 꽃 수확 불가', planHarvest({ garden: { plots: [plot('rose')] } }, 0).error === 'not_yet' && planHarvest({ garden: { plots: [{ ...bp, pts: 20 }] } }, 0, 0.9, { today: addDays(T, 4) }).error === 'dead');

// 밸런스(2026-12-16): 교배 품종 수확은 씨앗값 그대로(×1), 꽃 코인 하루 80까지
ck('교배 품종 수확 = 씨앗값(하트꽃 45·바나몬 60), 기본 꽃은 ×1.6 그대로', harvestCoinOf('heartbloom') === 45 && harvestCoinOf('bananamon') === 60 && harvestCoinOf('rose') === 40 && harvestCoinOf('rainbow') === 80);
r = planHarvest({ garden: { plots: [bloom('rose')], hc: { day: T, n: 60 } } }, 0, 0.9, { today: T });
ck('하루 상한: 이미 60 받았으면 장미 40 중 20만, 칸은 비고 기록은 남음', r.ok && r.coin === 20 && r.capped && r.garden.hc.n === 80 && r.garden.plots[0] === null && r.garden.bloomed.rose === 1);
r = planHarvest({ garden: { plots: [bloom('rose')], hc: { day: T, n: 80 } } }, 0, 0.9, { today: T });
ck('상한을 채운 뒤엔 0코인으로 수확만(씨앗·경험치는 그대로)', r.ok && r.coin === 0 && r.capped && r.garden.xp > 0);
r = planHarvest({ garden: { plots: [{ ...bloom('rainbow'), mut: 'gold' }], hc: { day: addDays(T, -1), n: 80 } } }, 0, 0.9, { today: T });
ck('날이 바뀌면 다시 80(황금 무지개 240 → 80)', r.coin === 80 && r.garden.hc.day === T);
ck('상한 기록은 gardenOf가 정리', gardenOf({ garden: { hc: { day: 'x', n: -3 } } }).hc.n === 0);

// 손님
r = planGuest({ coins: 0 }, 'butterfly', T);
ck('손님: 나비 +2, 꿀벌 +1, 달팽이 = 씨앗', r.ok && r.coin === 2 && planGuest({}, 'bee', T).coin === 1 && SEED_IDS.includes(planGuest({}, 'snail', T, 0.3).seed));
ck('손님 선물 하루 3번', planGuest({ garden: { gst: { day: T, n: 3 } } }, 'bee', T).error === 'cap' && planGuest({ garden: { gst: { day: addDays(T, -1), n: 3 } } }, 'bee', T).ok);

// 화분 = 미니룸 가구
const pots = SHOP_ITEMS.filter((i) => i.gardenOnly);
ck('화분 13종: 상점에 안 팔고, 그림 크기 = DIM, 기본 칸·동작 있음', pots.length === 13 && POT_ITEM_IDS.length === 13 && pots.every((i) => !onSale(i) && DIM[i.id] && OBJ_SIZE[i.id] && DIM[i.id][0] === Math.round(OBJ_SIZE[i.id][0] * 1.5) && DEFAULT_CELL[i.id] != null && OBJ_ACTIONS[i.id]));
ck('변이 종류 2개', Object.keys(MUTS).join() === 'gold,giant');
// ── 정원사 ──
{
  let h = planHireGardener({ coins: 39 }, T); ck('정원사 1번째 40코인 — 모자라면 거부', h.error === 'coins');
  h = planHireGardener({ coins: 40 }, T); ck('정원사 고용 → hands 1명(from 오늘)', h.ok && h.price === 40 && h.garden.hands.length === 1 && h.garden.hands[0].from === T);
  const three = { garden: { hands: [{}, {}, {}] }, coins: 999 };
  ck('정원사 최대 3명(9칸)', planHireGardener(three, T).error === 'max' && GARDENER.hire.join() === '40,90,150,220,300' && gCovered(gardenOf(three), 8) && !gCovered(gardenOf({ garden: { hands: [{}] } }), 3));
  const T2 = addDays(T, 2), d0 = addDays(T, -1);
  const u = { coins: 100, garden: { hands: [{ days: 0, from: d0 }], plots: [plot('rainbow', { k: clean, at: d0, last: d0 }), plot('rainbow', { k: clean, at: d0, last: d0 }), null, plot('rose', { k: clean, at: d0, last: d0 })] } };
  let t = planTendGarden(u, T2);
  ck('정원사 정산: 맡은 줄(0~2)만 날마다 물 — 3일 × 2칸, 3번 칸은 그대로', t.ok && t.plots[0].pts === 4 && t.plots[1].pts === 4 && t.plots[0].gw === T2 && t.plots[3].pts === 0 && t.waters === 8);
  ck('정원사 일당: 일한 날 하루 2코인 × 4일, 레벨 일수', t.wage === 8 && t.hands[0].days === 4 && t.hands[0].paid === T2);
  const again = planTendGarden({ ...u, garden: { ...u.garden, plots: t.plots, hands: t.hands } }, T2);
  ck('같은 날 다시 열면 일 없음(두 번 물·두 번 일당 없음)', again.error === 'idle');
  const poor = planTendGarden({ ...u, coins: 3 }, T2);
  ck('코인 모자라면 그날부터 쉼', poor.ok && poor.wage === 2 && poor.broke && poor.plots[0].pts === 1);
  const bugU = { coins: 50, garden: { hands: [{ from: T }], plots: [plot('rainbow', { k: bugK })] } };
  t = planTendGarden(bugU, T1);
  ck('정원사가 벌레를 잡고 물', t.ok && t.bugs === 1 && t.plots[0].clr === T1 && !pestOf(t.plots[0], T1));
  ck('사람 물주기와 별개(같은 날 주인도 물 가능)', planWater({ garden: { plots: t.plots } }, 0, '지수', T1).ok);
}
console.log(`\n${bad ? `${bad} FAIL` : 'ALL PASS'}`);
process.exit(bad ? 1 : 0);
