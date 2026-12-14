// 미션 순수 테스트: node mission-test.mjs
import { CHAINS, MISSION_ITEM_IDS, planMission, readyChains, chainState, streakNow, missionOf, fxOfOutfit } from './src/lib/missions.js';
import { SHOP_ITEMS, onSale, planPurchase, itemOf, planWear } from './src/lib/hamsterEconomy.js';
import { WEAR_ART_IDS, dressedSprite } from './src/lib/pixelSprites.js';
import { dexList } from './src/lib/dex.js';
import { PRICE_ROWS } from './src/lib/priceOverride.js';
import { planStats, togetherDue } from './src/lib/missionStat.js';

let fail = 0, n = 0;
const ck = (name, ok) => { n++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`); };
const T = '2026-12-14';
ck('보상 45종 전부 상점 목록에 missionOnly 옷으로 있고 그림이 있다', MISSION_ITEM_IDS.length === 45 && MISSION_ITEM_IDS.every((id) => itemOf(id)?.missionOnly && itemOf(id).cat === 'wear' && WEAR_ART_IDS.has(id)));
ck('보상 아이템은 계열끼리 겹치지 않는다', new Set(MISSION_ITEM_IDS).size === CHAINS.reduce((a, c) => a + c.steps.length, 0));
ck('단계는 목표·등급이 오름차순', CHAINS.every((c) => c.steps.every((s, i) => i === 0 || (s.n > c.steps[i - 1].n && s.tier >= c.steps[i - 1].tier))));
ck('작물 수확 목표 30/50/100/200/300, 출석 7/30/100/365', CHAINS.find((c) => c.id === 'harvest').steps.map((s) => s.n).join() === '30,50,100,200,300' && CHAINS.find((c) => c.id === 'streak').steps.map((s) => s.n).join() === '7,30,100,365');
ck('상점에서 안 판다(구매 거부)', MISSION_ITEM_IDS.every((id) => !onSale(itemOf(id))) && planPurchase({ coins: 999, ownedItems: [] }, 'w_m_clock', '', T).ok === false);
ck('도감 옷장·관리자 가격표에서 빠진다', !dexList('wear').some((id) => MISSION_ITEM_IDS.includes(id)) && !PRICE_ROWS?.some?.((r) => MISSION_ITEM_IDS.some((id) => r.key === `shop:${id}`)));
// 연속 출석
ck('연속 출석: 어제·오늘 센 것만 인정, 그 전이면 끊김 = 0', streakNow({ streak: 9, streakDate: T }, T) === 9 && streakNow({ streak: 9, streakDate: '2026-12-13' }, T) === 9 && streakNow({ streak: 9, streakDate: '2026-12-12' }, T) === 0 && streakNow({ streak: 9 }, T) === 0);
const u0 = { ownedItems: ['w_cap'], streak: 7, streakDate: T, farm: { got: { carrot: 80, potato: 45 } }, dex: { eggs: ['pout', 'flop'] } };
ck('이미 쌓인 기록 반영: 수확 125 → 수확 계열 받을 수 있음, 출석 7 → 받을 수 있음, 이스터에그 2 → 아직', readyChains(u0, T).join() === 'streak,harvest');
const p1 = planMission(u0, 'harvest', T);
ck('받기: 1단계 보상이 소유품에, 단계 +1', p1.ok && p1.reward.item === 'w_m_carrothat' && p1.ownedItems.includes('w_m_carrothat') && p1.ownedItems.includes('w_cap') && p1.mission.step.harvest === 1);
const u1 = { ...u0, mission: p1.mission, ownedItems: p1.ownedItems };
const p2 = planMission(u1, 'harvest', T);
ck('한 번에 한 단계: 다음 단계(50)가 열리고 125라 또 받을 수 있음', p2.ok && p2.reward.item === 'w_m_bunny' && p2.step === 1);
const u2 = { ...u1, mission: p2.mission, ownedItems: p2.ownedItems }, u3 = { ...u2, ...(() => { const p = planMission(u2, 'harvest', T); return { mission: p.mission, ownedItems: p.ownedItems }; })() };
ck('125번이면 3단계(100)까지, 4단계(200)는 아직', missionOf(u3).step.harvest === 3 && planMission(u3, 'harvest', T).error === 'not_yet' && chainState(CHAINS[1], u3, T).cur.n === 200);
ck('연속 출석이 끊겨도 깬 단계는 그대로, 일수만 0', (() => { const p = planMission(u0, 'streak', T), v = { ...u0, mission: p.mission, streakDate: '2026-12-01' }; const s = chainState(CHAINS[0], v, T); return s.i === 1 && s.have === 0 && !s.ready; })());
ck('다 깬 계열은 done', planMission({ mission: { step: { egg: 4 } }, dex: { eggs: [] } }, 'egg', T).error === 'done');
ck('받은 옷은 입을 수 있다(planWear)', planWear(u1, { head: 'w_m_carrothat' }).ok && !planWear(u0, { head: 'w_m_carrothat' }).ok);
ck('농장 넓히기: 땅·창고·닭장/외양간(기본 1층 제외) 합', CHAINS.find((c) => c.id === 'build').count({ farm: { land: 2, store: 1 }, garden: { land: 1 }, ranch: { land: 0, coop: 2, barn: 1 } }) === 5);
ck('등급 장식: 입은 옷 중 가장 높은 등급', fxOfOutfit({ head: 'w_m_clock', back: 'w_m_ghost', top: 'w_tee' }).tier === 4 && fxOfOutfit({ head: 'w_cap' }).tier === 0);
ck('횟수 동기화: 서버에서 센 값이 더 클 때만 쓴다(못 센 null은 무시)', JSON.stringify(planStats({ stat: { ilchon: 5, photo: 9 } }, { ilchon: 3, guest: 2, photo: null, sched: 12, gift: 0 })) === JSON.stringify({ guest: 2, sched: 12 }));
ck('같은 날 출석: 둘 다 오늘 했고 오늘 아직 안 셌을 때만', togetherDue({ streakDate: T }, { streakDate: T }, T) && !togetherDue({ streakDate: T, stat: { togetherDay: T } }, { streakDate: T }, T) && !togetherDue({ streakDate: T }, { streakDate: '2026-12-13' }, T));
ck('미니홈피·커플 계열: 일촌평 3개면 깃털 펜, 선물은 목소리+요리 합', planMission({ stat: { ilchon: 3 } }, 'ilchon', T).reward?.item === 'w_m_quill' && planMission({ stat: { gift: 1, dishGift: 2 } }, 'gift', T).ok);
ck('모르는 계열', planMission(u0, 'nope', T).error === 'unknown');
console.log(`\n${n - fail}/${n} ${fail ? 'FAIL' : 'ALL PASS'}`);
process.exit(fail ? 1 : 0);
