// 도감·업적 순수 테스트: node dex-test.mjs
import { dexList, dexFound, dexProgress, claimable, planClaim, planEgg, titlesOf, shownTitle, DEX_CATS, EGG_IDS, MASTER } from './src/lib/dex.js';
import { SHOP_ITEMS, onSale, planPurchase } from './src/lib/hamsterEconomy.js';
import { OBJ_SIZE } from './src/lib/pixelSprites.js';
import { DIM } from './src/components/villageDecorData.js';

let fail = 0, n = 0;
const ck = (name, ok) => { n++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`); };
const wear = dexList('wear'), deco = dexList('deco');
ck('옷장 목록 = 판매 중이거나 시즌 옷 전부', wear.length === SHOP_ITEMS.filter((i) => i.cat === 'wear' && !i.missionOnly).length && wear.length > 40);
ck('꾸미기 목록: 판매 끝·황금열쇠·트로피·기본(무료) 제외', !deco.includes('lamp') && !deco.includes('gold_key') && !deco.includes('dex_trophy') && deco.includes('sofa') && deco.includes('house_log') && deco.includes('snowman'));
ck('털색 9종(크림 제외)·도장 6·이스터에그 20', dexList('fur').length === 9 && !dexList('fur').includes('크림') && dexList('walk').length === 6 && dexList('egg').length === 20);
const half = Math.ceil(wear.length / 2);
const u = { stage: 2, coins: 0, ownedItems: wear.slice(0, half), walk: { n: { park: 1, cafe: 2 } }, dex: { eggs: ['pout', 'flop', 'zzz'] }, pets: [{ id: 'b', name: 'a', born: true, fur: { c: '#a9a29b' } }] };
const pu = { pets: [{ id: 'c', name: 'b', born: true, fur: { c: '#e89a4e' } }, { id: 'd', name: 'c', fur: { c: '#8a6248' } }] };
ck('찾은 것: 옷은 산 것, 털색은 두 집 아기(입양 포함), 모르는 이스터에그 무시', dexFound('wear', u).length === half && dexFound('fur', u, pu).sort().join() === ['갈색', '주황', '회색'].sort().join() && dexFound('egg', u).join() === 'pout,flop');
const cl = claimable(u, pu);
ck('보상: 옷장 절반만 받을 수 있음(다른 분야는 아직)', cl.map((c) => c.key).join() === 'wear:half');
const p1 = planClaim(u, pu, 'wear:half');
ck('받기: 칭호 기록 + 10코인 + 첫 칭호 자동 선택', p1.ok && p1.claim.coin === 10 && p1.dex.got['wear:half'] === 1 && p1.dex.title === '멋쟁이 햄찌' && !p1.ownedItems);
const u2 = { ...u, dex: p1.dex };
ck('같은 보상 두 번 불가', planClaim(u2, pu, 'wear:half').error === 'done' && planClaim(u2, pu, 'wear:full').error === 'not_yet');
ck('칭호 목록·표시 칭호(얻지 않은 칭호는 표시 안 함)', titlesOf(u2).join() === '멋쟁이 햄찌' && shownTitle(u2) === '멋쟁이 햄찌' && shownTitle({ ...u2, dex: { ...p1.dex, title: '비밀 탐정' } }) === '');
// 전부 채우기
const full = { stage: 3, ownedItems: [...wear, ...deco], garden: { bloomed: Object.fromEntries([...dexList('flower'), ...dexList('rare').filter((k) => !k.startsWith('mut:'))].map((k) => [k, 1])), mut: { gold: 1, giant: 2 } }, walk: { n: Object.fromEntries(dexList('walk').map((k) => [k, 1])) }, dex: { eggs: [...EGG_IDS], got: {} },
  farm: { got: Object.fromEntries(dexList('veg').map((k) => [k, 1])) }, ranch: { got: Object.fromEntries(dexList('animal').map((k) => [k, 1])) }, kitchen: { cooked: Object.fromEntries(dexList('dish').map((k) => [k, 1])) }, road: { met: dexList('visitor') },
  pets: ['#a9a29b', '#e89a4e', '#f3c88c', '#8a6248', '#9a6ac4', '#f2f0ea', '#6f6a66', '#c9b8a6', '#d9a06a'].map((c, i) => ({ id: 'p' + i, name: 'x', fur: { c } })) };
ck('다 채우면 분야마다 절반·전부 + 마스터 = 23개(꽃·특별한 꽃·채소·동물·요리·방문객 포함)', DEX_CATS.every((c) => dexProgress(c.id, full).ratio === 1) && claimable(full).length === 23 && dexList('rare').length === 6 && dexList('flower').length === 9);
const pm = planClaim(full, null, 'master');
ck('마스터: 트로피가 소유품에 + 100코인', pm.ok && pm.ownedItems.includes(MASTER.item) && pm.claim.coin === 100);
ck('트로피는 상점에서 못 산다, 그림 크기 = DIM', !onSale(SHOP_ITEMS.find((i) => i.id === 'dex_trophy')) && !planPurchase({ coins: 999, ownedItems: [] }, 'dex_trophy', '', '2026-12-09').ok && DIM.dex_trophy[0] === OBJ_SIZE.dex_trophy[0] * 2 && DIM.dex_trophy[1] === OBJ_SIZE.dex_trophy[1] * 2);
ck('이스터에그 기록: 새로 찾을 때만', planEgg(u, 'window').join() === 'pout,flop,window' && planEgg(u, 'pout') === null && planEgg(u, 'nope') === null);
// 2026-12-12 이스터에그 20개: 예전 10개로 '비밀 탐정'을 받은 사람 — 새 보상 없음, 마스터 판정은 그대로
const OLD10 = EGG_IDS.slice(0, 10);
const vet = { ...full, dex: { eggs: OLD10, got: Object.fromEntries(DEX_CATS.flatMap((c) => [[c.id + ':half', 1], [c.id + ':full', 1]])) } };
ck('이스터에그 10/20 + 비밀 탐정 보유: 이스터에그 보상 다시 없음, 마스터는 받을 수 있음', dexProgress('egg', vet).n === 10 && dexProgress('egg', vet).total === 20 && !claimable(vet).some((c) => c.cat === 'egg') && claimable(vet).some((c) => c.key === 'master'));
const newbie = { ...full, dex: { eggs: OLD10, got: {} } };
ck('비밀 탐정 없이 10/20: 절반만, 전부·마스터는 20개 다 찾아야', claimable(newbie).some((c) => c.key === 'egg:half') && !claimable(newbie).some((c) => c.key === 'egg:full' || c.key === 'master'));
ck('예전 10개 id 그대로(기록 호환)', OLD10.join() === 'pout,flop,stink,window,fix,broke,snug,bob,yawn,strike');
console.log(`\n${fail ? `${fail} FAIL` : 'ALL PASS'} (${n})`);
process.exit(fail ? 1 : 0);
