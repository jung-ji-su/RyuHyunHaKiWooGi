// 계절 이벤트 순수 테스트: node season-test.mjs
import { seasonOf, seasonWindow, inSeason, leftLabel, SEASON_EVENTS, PRIORITY } from './src/lib/seasonEvent.js';
import { SHOP_ITEMS, onSale, planPurchase } from './src/lib/hamsterEconomy.js';
import { OBJ_SIZE } from './src/lib/pixelSprites.js';
import { DIM } from './src/components/villageDecorData.js';
import { DEFAULT_CELL } from './src/lib/villageGrid.js';
import { OBJ_ACTIONS } from './src/lib/villageActions.js';

let fail = 0, n = 0;
const ck = (name, ok) => { n++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`); };
// KST 그 날 0시 / 23:59 (UTC로 -9시간)
const k0 = (iso) => Date.parse(`${iso}T00:00:00+09:00`);
const k1 = (iso) => Date.parse(`${iso}T23:59:59+09:00`);
const id = (t) => seasonOf(t)?.id ?? null;

ck('오늘(2026-12-09) = 크리스마스, 22일 남음', id(k0('2026-12-09')) === 'christmas' && seasonOf(k0('2026-12-09')).daysLeft === 22);
ck('크리스마스 경계: 11/30 23:59 없음 · 12/1 0시 시작 · 12/31 23:59 오늘까지 · 1/1 0시 끝', id(k1('2026-11-30')) === null && id(k0('2026-12-01')) === 'christmas' && leftLabel(seasonOf(k1('2026-12-31'))) === '오늘까지' && id(k0('2027-01-01')) === null);
ck('UTC 기준으론 11/30이지만 KST 12/1 0시 → 크리스마스', id(Date.parse('2026-11-30T15:00:00Z')) === 'christmas' && id(Date.parse('2026-11-30T14:59:59Z')) === null);
ck('설날 2027: 연휴(2/6~2/9 대체 포함) 6일 전 1/31 시작, 2/9 끝', JSON.stringify(seasonWindow('seollal', 2027)) === '["2027-01-31","2027-02-09"]' && id(k1('2027-01-30')) === null && id(k0('2027-01-31')) === 'seollal' && id(k1('2027-02-09')) === 'seollal');
ck('2027 발렌타인: 설날이 끝난 2/10부터 2/14까지 발렌타인', id(k0('2027-02-10')) === 'valentine' && id(k1('2027-02-14')) === 'valentine' && id(k0('2027-02-15')) === null);
ck('2029 설날(2/12~14)이 발렌타인과 겹치면 장식은 설날, 한정 상품은 둘 다 판매', id(k0('2029-02-13')) === 'seollal' && inSeason('valentine', k0('2029-02-13')) && inSeason('seollal', k0('2029-02-13')));
ck('화이트데이 3/7~3/14 · 벚꽃 3/25~4/15 · 할로윈 10/24~10/31', id(k0('2027-03-07')) === 'whiteday' && id(k0('2027-03-15')) === null && id(k0('2027-03-25')) === 'spring' && id(k1('2027-04-15')) === 'spring' && id(k0('2027-04-16')) === null && id(k0('2027-10-24')) === 'halloween' && id(k0('2027-11-01')) === null);
ck('추석 2026: 9/24~26 → 9/19부터 9/26까지', JSON.stringify(seasonWindow('chuseok', 2026)) === '["2026-09-19","2026-09-26"]' && id(k0('2026-09-19')) === 'chuseok' && id(k0('2026-09-27')) === null);
ck('추석 2028(대체 10/5까지): 개천절 겹친 연휴도 잡힌다', JSON.stringify(seasonWindow('chuseok', 2028)) === '["2028-09-27","2028-10-05"]');
ck('표가 없는 해(2031)엔 설날·추석 없음, 다른 건 그대로', seasonWindow('seollal', 2031) === null && seasonWindow('chuseok', 2031) === null && id(k0('2031-12-05')) === 'christmas');
ck('모든 이벤트가 우선순위 목록에 있다', Object.keys(SEASON_EVENTS).every((e) => PRIORITY.includes(e)) && PRIORITY.length === Object.keys(SEASON_EVENTS).length);
ck('평범한 날(2027-06-10)엔 이벤트 없음', id(k0('2027-06-10')) === null);

// 한정 상품
const seasonal = SHOP_ITEMS.filter((i) => i.season);
ck('한정 상품: 모든 season 값이 실제 이벤트', seasonal.length >= 11 && seasonal.every((i) => SEASON_EVENTS[i.season]));
ck('이벤트마다 한정 물건이 하나 이상', Object.keys(SEASON_EVENTS).every((e) => seasonal.some((i) => i.season === e && i.cat === 'object')));
const newObjs = ['snowman', 'yut', 'choco_box', 'candy_jar', 'sakura_pot', 'jack_lantern', 'songpyeon'];
ck('새 한정 물건 7종: 그림 크기 = DIM, 기본 칸·동작 있음', newObjs.every((o) => OBJ_SIZE[o] && DIM[o] && DIM[o][0] === OBJ_SIZE[o][0] * 2 && DIM[o][1] === OBJ_SIZE[o][1] * 2 && o in DEFAULT_CELL && OBJ_ACTIONS[o]));
const rich = { coins: 9999, ownedItems: [] };
ck('크리스마스 상품: 12/9 판매, 1/1·11/30 판매 끝(season)', ['xmas_tree', 'snowman', 'w_santa', 'w_santa_suit', 'w_xmas_sweater'].every((x) => planPurchase(rich, x, '', '2026-12-09', k0('2026-12-09')).ok && planPurchase(rich, x, '', '2027-01-01', k0('2027-01-01')).error === 'season' && !onSale(SHOP_ITEMS.find((i) => i.id === x), k1('2026-11-30'))));
ck('설날 윷놀이 판: 12월엔 못 사고 2027-02-01엔 산다', planPurchase(rich, 'yut', '', '2026-12-09', k0('2026-12-09')).error === 'season' && planPurchase(rich, 'yut', '', '2027-02-01', k0('2027-02-01')).ok);
ck('호박등·송편·벚꽃·사탕·초콜릿: 자기 기간에만', onSale(SHOP_ITEMS.find((i) => i.id === 'jack_lantern'), k0('2027-10-30')) && !onSale(SHOP_ITEMS.find((i) => i.id === 'jack_lantern'), k0('2027-11-01'))
  && onSale(SHOP_ITEMS.find((i) => i.id === 'songpyeon'), k0('2026-09-25')) && onSale(SHOP_ITEMS.find((i) => i.id === 'sakura_pot'), k0('2027-04-01'))
  && onSale(SHOP_ITEMS.find((i) => i.id === 'candy_jar'), k0('2027-03-14')) && onSale(SHOP_ITEMS.find((i) => i.id === 'choco_box'), k0('2027-02-14')) && !onSale(SHOP_ITEMS.find((i) => i.id === 'choco_box'), k0('2027-02-15')));

console.log(`\n${fail ? `${fail} FAIL` : 'ALL PASS'} (${n})`);
process.exit(fail ? 1 : 0);
