// 관리자 가격 수정(lib/priceOverride.js) 전의 원래 가격. 판매가·수확 코인·요리 값·갈림길 상인 가격은 이걸로 계산한다(구매가만 바뀌게, 2026-12-10).
const BASE = new WeakMap();
export const basePrice = (o) => (BASE.has(o) ? BASE.get(o) : o.price);
export const keepBase = (o) => { if (!BASE.has(o)) BASE.set(o, o.price); };
