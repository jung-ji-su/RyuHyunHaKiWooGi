// 햄찌 목장 순수 판정 테스트 — node ranch-test.mjs (1.0.254)
import { ANIMALS, RANCH, ranchOf, planBuyAnimal, planBuyFeed, planFeed, planButcher, planBury, planHireHerder, planTendRanch, planHelpFeed, ranchView, helpsSince, hungryDays, isStarved, isAdult, lifeLeft } from './src/lib/ranch.js';
import { GOODS, goodOf, farmOf, sellOf, planSell, addDays } from './src/lib/farm.js';
let bad = 0; const ck = (name, ok, info = '') => { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${ok ? '' : ' ' + info}`); if (!ok) bad++; };
const T = '2026-12-10';
const ani = (id, extra = {}) => ({ id, k: 'a1', at: T, fed: T, n: 0, ...extra });

ck('동물 6종, 생산물·고기가 창고 물건에 있음', ANIMALS.length === 6 && ANIMALS.every((a) => goodOf(a.prod) && goodOf(a.meat)?.meat) && GOODS.length === 12);
ck('빈 데이터 = 우리 6칸', ranchOf(null).pens.length === 6 && ranchOf(null).feed === 0);
let r = planBuyAnimal({ coins: 19 }, 'chicken', T); ck('코인 모자라면 못 삼', r.error === 'coins');
r = planBuyAnimal({ coins: 20 }, 'chicken', T); ck('병아리 사기: 첫 칸, 산 날 배부름', r.ok && r.i === 0 && r.ranch.pens[0].fed === T && r.price === 20);
const full = { coins: 999, ranch: { pens: Array.from({ length: 6 }, (_, i) => ani('pig', { k: 'p' + i })) } };
ck('우리 6칸이 다 차면 못 삼', planBuyAnimal(full, 'pig', T).error === 'full');
ck('농장 레벨: 새 목장은 Lv1(닭만), 이미 있는 돼지만큼 열림, 소는 Lv5', planBuyAnimal({ coins: 999 }, 'duck', T).error === 'locked' && ranchOf(full).xp === 50 && planBuyAnimal(full, 'cow', T).error === 'locked');
ck('사료 5개 10코인', planBuyFeed({ coins: 10 }).ranch?.feed === 5 && planBuyFeed({ coins: 9 }).error === 'coins');

// 굶기
const T1 = addDays(T, 1), T2 = addDays(T, 2), T3 = addDays(T, 3);
ck('굶은 날 0·1·2, 3일이면 죽음', hungryDays(ani('cow'), T) === 0 && hungryDays(ani('cow'), T2) === 2 && !isStarved(ani('cow'), T2) && isStarved(ani('cow'), T3) && lifeLeft(ani('cow'), T2) === 1);
// 먹이기
let u = { ranch: { pens: [ani('chicken')], feed: 2 }, farm: { inv: { carrot: 1 } } };
ck('오늘 산 동물은 오늘 이미 먹은 것', planFeed(u, 0, 'feed', T).error === 'done');
r = planFeed(u, 0, 'feed', T1); ck('사료로 먹이기: 사료 -1, 횟수 +1, 아기는 생산물 없음', r.ok && r.ranch.feed === 1 && r.animal.n === 1 && r.animal.fed === T1 && !r.prod);
r = planFeed(u, 0, 'carrot', T1); ck('창고 채소로 먹이기: 당근 -1', r.ok && !r.inv.carrot && r.ranch.feed === 2);
ck('먹이 없으면 거부', planFeed({ ranch: { pens: [ani('chicken')] } }, 0, 'feed', T1).error === 'nofood' && planFeed(u, 0, 'egg', T1).error === 'nofood');
ck('굶어 죽은 동물은 못 먹임', planFeed(u, 0, 'feed', T3).error === 'dead');
r = planFeed({ ranch: { pens: [ani('chicken', { n: 2 })], feed: 1 } }, 0, 'feed', T1);
ck('3번째 밥에 다 큼(grew), 다 큰 뒤부터 달걀', r.ok && r.grew && isAdult(r.animal) && !r.prod);
r = planFeed({ ranch: { pens: [ani('chicken', { n: 3 })], feed: 1 } }, 0, 'feed', T1); ck('다 큰 닭 밥 → 달걀 1', r.ok && r.prod === 'egg' && r.inv.egg === 1);
const sheep = (n) => planFeed({ ranch: { pens: [ani('sheep', { n })], feed: 1 } }, 0, 'feed', T1).prod;
ck('양은 이틀에 한 번 양털', sheep(4) === 'wool' && sheep(5) === null && sheep(6) === 'wool');
// 도축·묻기
ck('아기는 도축 불가', planButcher({ ranch: { pens: [ani('cow')] } }, 0, T).error === 'baby');
r = planButcher({ ranch: { pens: [ani('cow', { n: 5 })] }, farm: { inv: { beef: 1 } } }, 0, T); ck('소 도축 → 소고기 3, 칸 비움', r.ok && r.inv.beef === 4 && r.ranch.pens[0] === null);
ck('죽은 동물은 도축 대신 묻기', planButcher({ ranch: { pens: [ani('cow', { n: 5 })] } }, 0, T3).error === 'dead' && planBury({ ranch: { pens: [ani('cow')] } }, 0, T3).ok && planBury({ ranch: { pens: [ani('cow')] } }, 0, T).error === 'alive');
// 팔기(창고 공용)
ck('달걀·오리알: 사료 한 끼(2)+목동 몫(1)보다 확실히 남고, 우유보다는 적게', sellOf('egg') - 2 - 1 >= 3 && sellOf('duck_egg') > sellOf('egg') && sellOf('duck_egg') < sellOf('milk'));
ck('목장 물건도 창고에서 팔림(80%)', sellOf('beef') === Math.round(56 * 0.8) && planSell({ farm: { inv: { egg: 3 } } }, 'egg', 3, T).coin === 3 * sellOf('egg'));
ck('창고 정리: 목장 물건 유지, 모르는 것 버림', farmOf({ farm: { inv: { milk: 2, junk: 3 } } }).inv.milk === 2 && !farmOf({ farm: { inv: { junk: 3 } } }).inv.junk);
// 목동
ck('목동 60·130, 최대 2명', planHireHerder({ coins: 59 }, T).error === 'coins' && planHireHerder({ coins: 60 }, T).ok && planHireHerder({ coins: 999, ranch: { hands: [{}, {}] } }, T).error === 'max');
const D0 = addDays(T, -2);
u = { coins: 100, ranch: { feed: 3, hands: [{ from: D0 }], pens: [ani('chicken', { at: D0, fed: D0, n: 3 }), null, null, ani('cow', { k: 'c', at: D0, fed: D0 })] }, farm: { inv: { carrot: 5, cabbage: 5 } } };
let t = planTendRanch(u, T);
ck('목동: 맡은 줄만 날마다 밥(사료 먼저, 그다음 제일 싼 채소), 달걀', t.ok && t.pens[0].fed === T && t.pens[0].n === 5 && t.feed === 1 && t.inv.carrot === 5 && t.inv.egg === 2 && t.pens[3].fed === D0, JSON.stringify(t));
ck('목동 일당 하루 3 × 2일', t.wage === 6 && t.hands[0].days === 2);
ck('같은 날 다시 열면 일 없음', planTendRanch({ ...u, coins: 94, ranch: { ...u.ranch, pens: t.pens, hands: t.hands, feed: t.feed }, farm: { inv: t.inv } }, T).error === 'idle');
t = planTendRanch({ ...u, ranch: { ...u.ranch, feed: 0 } }, T); ck('사료 없으면 목동이 코인으로 한 봉지 사서 먹임(채소 그대로)', t.ok && t.bought === 1 && t.feed === 3 && t.feedCost === 10 && t.inv.carrot === 5 && t.wage === 6, JSON.stringify(t));
t = planTendRanch({ ...u, coins: 8, ranch: { ...u.ranch, feed: 0 } }, T); ck('코인이 사료값보다 모자라면 채소(당근)부터', t.ok && !t.bought && t.inv.carrot === 3 && t.inv.cabbage === 5 && t.wage === 6, JSON.stringify(t));
t = planTendRanch({ ...u, coins: 2, ranch: { ...u.ranch, feed: 0 } }, T); ck('일당도 모자라면 쉼(사료도 안 삼)', t.broke && !t.worked && !t.bought && !t.feedCost, JSON.stringify(t));
t = planTendRanch({ ...u, coins: 12, ranch: { ...u.ranch, feed: 0 }, farm: { inv: {} } }, T); ck('밥도 없고 사료 살 코인도 없으면 못 주고 일당도 없음', !t.ok && t.hungry > 0, JSON.stringify(t));
t = planTendRanch({ ...u, ranch: { ...u.ranch, pens: [ani('chicken', { at: addDays(T, -5), fed: addDays(T, -5) })] } }, T);
ck('이미 굶어 죽은 동물에겐 목동도 밥을 못 줌', !t.ok);
// 닭장·외양간 생산 보너스(Lv2 = 3번째마다, Lv3 = 2번째마다 하나 더)
const eggs = (coop, days) => { let pens = [ani('chicken', { n: 3, fed: D0 })], inv = {}; for (let k = 0; k < days; k++) { const d = addDays(D0, k + 1), x = planFeed({ ranch: { pens, feed: 9, coop }, farm: { inv } }, 0, 'feed', d); pens = x.ranch.pens; inv = x.inv; } return inv.egg; };
ck('닭장 Lv1 6일 = 달걀 6, Lv2 = 8, Lv3 = 9', eggs(1, 6) === 6 && eggs(2, 6) === 8 && eggs(3, 6) === 9, [eggs(1, 6), eggs(2, 6), eggs(3, 6)].join());
r = planFeed({ ranch: { pens: [ani('chicken', { n: 4 })], feed: 1, coop: 3 }, farm: { inv: {} } }, 0, 'feed', T1); ck('보너스 날엔 pn 2', r.prod === 'egg' && r.pn === 2 && r.inv.egg === 2);
r = planFeed({ ranch: { pens: [ani('chicken', { n: 4 })], feed: 1, coop: 3 }, farm: { inv: { egg: 98 } } }, 0, 'feed', T1); ck('창고 한도에서 멈춤(99)', r.pn === 1 && r.inv.egg === 99);
r = planFeed({ ranch: { pens: [ani('cow', { n: 6 })], feed: 1, coop: 3 }, farm: { inv: {} } }, 0, 'feed', T1); ck('닭장은 소에게 영향 없음', r.pn === 1);
r = planFeed({ ranch: { pens: [ani('cow', { n: 6 })], feed: 1, barn: 3 }, farm: { inv: {} } }, 0, 'feed', T1); ck('외양간 Lv3 소 2번째 우유 2', r.pn === 2);

// 상대 동물 밥 주기(무료, 2026-12-14)
{
  const D = '2026-12-14', Y = addDays(D, -1), D2 = addDays(D, -2), D4 = addDays(D, -4);
  const own = { coins: 5, ranch: { pens: [ani('chicken', { n: 3, fed: Y }), ani('cow', { k: 'c2', fed: D2 }), null], feed: 0, xp: 7 }, farm: { inv: { carrot: 2 } } };
  let h = planHelpFeed(own, 0, D, '지수', 111);
  ck('도와주기: 사료·채소·코인 안 씀, 다 큰 닭이면 달걀이 주인 창고로', h.ok && h.inv.carrot === 2 && h.inv.egg === 1 && h.pn === 1 && h.xp === 8 && !('feed' in h) && !('coins' in h));
  ck('도와주기: 먹은 날·횟수·누가 기록, 다른 칸 그대로', h.animal.fed === D && h.animal.n === 4 && h.animal.hb === '지수' && h.animal.hd === D && h.animal.ha === 111 && JSON.stringify(h.pens[1]) === JSON.stringify(ranchOf(own).pens[1]));
  const after = { ...own, ranch: { ...own.ranch, pens: h.pens, xp: h.xp }, farm: { inv: h.inv } };
  ck('같은 날 다시: 도와주기도 주인 밥도 done(이중 처리 없음)', planHelpFeed(after, 0, D, '지수').error === 'done' && planFeed({ ...after, ranch: { ...after.ranch, feed: 3 } }, 0, 'feed', D).error === 'done');
  ck('주인이 먼저 줬으면 도와주기 done', planHelpFeed({ ranch: { pens: [ani('chicken', { fed: D })] } }, 0, D, '지수').error === 'done');
  ck('2일 굶은 소 → 살림(남은 날 다시 3)', (() => { const x = planHelpFeed(own, 1, D, '지수'); return x.ok && lifeLeft(x.animal, D) === 3 && lifeLeft(x.animal, addDays(D, 2)) === 1; })());
  ck('이미 3일 굶은 동물·빈 칸은 못 줌', planHelpFeed({ ranch: { pens: [ani('cow', { fed: addDays(D, -3) })] } }, 0, D, '지수').error === 'dead' && planHelpFeed(own, 2, D, '지수').error === 'empty');
  ck('cleanPen이 누가 줬는지 기억, 주인이 다음 날 줘도 hd는 그날로 남음', ranchOf(after).pens[0].hb === '지수' && planFeed({ ...after, ranch: { ...after.ranch, feed: 1 } }, 0, 'feed', addDays(D, 1)).animal.hd === D);
  ck('helpsSince: 상대가 준 것만, seen 이후만', helpsSince(ranchOf(after), '현하', 0) === 1 && helpsSince(ranchOf(after), '현하', 111) === 0 && helpsSince(ranchOf(after), '지수', 0) === 0);
  // 목동이 있는데 주인이 며칠 안 열었음: 저장값은 4일 굶음(죽음)이지만 목동 정산을 반영하면 살아 있음
  const herd = { coins: 100, ranch: { pens: [ani('chicken', { at: D4, fed: D4 })], feed: 10, hands: [{ days: 0, from: D4, paid: D4 }] } };
  const v = ranchView(herd, D);
  ck('ranchView: 목동 정산 반영(오늘 먹음), 저장값은 그대로', fedToday0(v.pens[0], D) && isStarved(ranchOf(herd).pens[0], D));
  ck('목동이 오늘 줄 동물이면 도와주기 done', planHelpFeed(herd, 0, D, '지수').error === 'done');
  const herd2 = { coins: 0, ranch: { pens: [ani('chicken', { at: D4, fed: D2 })], feed: 0, hands: [{ days: 0, from: D4, paid: D4 }] } };
  ck('목동이 코인 없어 쉬면 도와주기 가능', planHelpFeed(herd2, 0, D, '지수').ok);
  // 도와준 뒤 주인이 열 때 목동 정산: 그 동물은 오늘 건너뜀(두 번 안 먹음)
  const hp = planHelpFeed(herd2, 0, D, '지수'), t = planTendRanch({ ...herd2, coins: 100, ranch: { ...herd2.ranch, pens: hp.pens } }, D);
  ck('도와준 뒤 목동 정산은 그 동물을 오늘 다시 안 먹임', t.ok ? t.pens[0].n === hp.animal.n : true);
}
function fedToday0(a, d) { return !!a && a.fed === d; }
console.log(`\n${bad ? `${bad} FAIL` : 'ALL PASS'}`);
process.exit(bad ? 1 : 0);
