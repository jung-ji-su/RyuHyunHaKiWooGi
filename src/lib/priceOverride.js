import { SHOP_ITEMS } from './hamsterEconomy.js';
import { VEGGIES } from './farm.js';
import { SEEDS, GDECO } from './garden.js';
import { ANIMALS, RANCH } from './ranch.js';
import { BGM } from './minihome.js';
import { keepBase } from './priceBase.js';

// 관리자 가격 수정(2026-12-10): 기본 가격은 코드, Firestore appConfig/prices.items = { 'kind:id': 가격 }엔 바꾼 것만.
// 구매가(price)만 덮어쓰고, 파생 값(판매가·수확·요리·상인)은 priceBase의 원래 가격으로 계산한다.
export const PRICE_MIN = 1, PRICE_MAX = 9999;
export const okPrice = (n) => Number.isInteger(n) && n >= PRICE_MIN && n <= PRICE_MAX;

export const PRICE_GROUPS = [['shop', '상점'], ['veg', '채소 씨앗'], ['flower', '꽃씨'], ['gdeco', '정원 꾸미기'], ['animal', '동물'], ['etc', '기타']];
const row = (group, key, name, obj, field = 'price') => ({ group, key, name, obj, field, base: obj[field] });
export const PRICE_ROWS = [
  ...SHOP_ITEMS.filter((i) => typeof i.price === 'number' && !i.retired && !i.dexOnly && !i.gardenOnly && !i.missionOnly && !i.escapeOnly && !i.builtin).map((i) => row('shop', `shop:${i.id}`, i.name, i)),
  ...VEGGIES.map((v) => row('veg', `veg:${v.id}`, `${v.emoji} ${v.name}`, v)),
  ...SEEDS.map((s) => row('flower', `flower:${s.id}`, `${s.emoji} ${s.name}`, s)),
  ...GDECO.map((d) => row('gdeco', `gdeco:${d.id}`, `${d.emoji} ${d.name}`, d)),
  ...ANIMALS.map((a) => row('animal', `animal:${a.id}`, `${a.emoji} ${a.name}`, a)),
  row('etc', 'ranch:bag', '사료 봉지', RANCH, 'bagPrice'),
  row('etc', 'bgm', '배경음악 한 곡', BGM),
];
for (const r of PRICE_ROWS) if (r.field === 'price') keepBase(r.obj);

export function applyPrices(items) {
  for (const r of PRICE_ROWS) { const n = items?.[r.key]; r.obj[r.field] = okPrice(n) ? n : r.base; }
}
// 저장용: 올바른 값이면서 원래 가격과 다른 것만 남긴다.
export const cleanPrices = (items) => Object.fromEntries(PRICE_ROWS.filter((r) => okPrice(items?.[r.key]) && items[r.key] !== r.base).map((r) => [r.key, items[r.key]]));
