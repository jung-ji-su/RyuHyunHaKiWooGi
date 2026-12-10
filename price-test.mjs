// 관리자 가격 덮어쓰기(lib/priceOverride.js) 테스트: node price-test.mjs
import assert from 'node:assert/strict';
import { applyPrices, cleanPrices, okPrice, PRICE_ROWS } from './src/lib/priceOverride.js';
import { planPurchase, priceOf } from './src/lib/hamsterEconomy.js';
import { valueOf, sellOf, vegOf, planBuyVeg } from './src/lib/farm.js';
import { harvestCoinOf, seedOf } from './src/lib/garden.js';
import { dishValue } from './src/lib/kitchen.js';
import { RANCH } from './src/lib/ranch.js';
import { BGM } from './src/lib/minihome.js';

for (const bad of [0, -1, 1.5, NaN, 10000, '5', null, undefined]) assert.equal(okPrice(bad), false, String(bad));
for (const good of [1, 30, 9999]) assert.equal(okPrice(good), true);

const before = { sell: sellOf('carrot'), val: valueOf('carrot'), harvest: harvestCoinOf('rose'), dishes: PRICE_ROWS.length };
applyPrices({ 'shop:house': 999, 'veg:carrot': 50, 'flower:rose': 77, 'ranch:bag': 3, bgm: 20, 'shop:wheel': 0, 'veg:onion': -5 });
assert.equal(priceOf('house', 0), 999);
assert.equal(planPurchase({ coins: 1000, ownedItems: [] }, 'house', '', '2026-12-10').price, 999);
assert.equal(planPurchase({ coins: 500, ownedItems: [] }, 'house', '', '2026-12-10').error, 'coins');
assert.equal(vegOf('carrot').price, 50);
assert.equal(seedOf('rose').price, 77);
assert.equal(RANCH.bagPrice, 3);
assert.equal(BGM.price, 20);
assert.equal(priceOf('wheel', 0), 50, '0은 무시하고 원래 가격');
assert.equal(vegOf('onion').price, 8, '음수는 무시');
// 구매가만 바뀌고 파생 값은 원래 가격 기준
assert.equal(sellOf('carrot'), before.sell);
assert.equal(valueOf('carrot'), before.val);
assert.equal(harvestCoinOf('rose'), before.harvest);
// 저장용 정리: 틀린 값·원래 가격과 같은 값은 빠진다
assert.deepEqual(cleanPrices({ 'shop:house': 999, 'shop:wheel': 0, 'veg:carrot': 8, nope: 5, 'veg:onion': 12 }), { 'shop:house': 999, 'veg:onion': 12 });
applyPrices({});
assert.equal(priceOf('house', 0), 30);
assert.equal(vegOf('carrot').price, 8);
assert.equal(RANCH.bagPrice, 10);
void dishValue; void planBuyVeg;
console.log(`price-test ok (${PRICE_ROWS.length}개 항목)`);
