// 아기 햄찌 털색 유전 순수 테스트: node family-test.mjs
import { mixFur, furOf, parentFurOf, FUR_BASE, furName, mixHex, randomFur, PATTERNS } from './src/lib/hamsterFur.js';
import { planBreed, planPurchase } from './src/lib/hamsterEconomy.js';

let fail = 0, n = 0;
const ck = (name, ok) => { n++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`); };
const seq = (...v) => { let i = 0; return () => v[i++ % v.length]; };
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const between = (c, a, b) => rgb(c).every((v, i) => v >= Math.min(rgb(a)[i], rgb(b)[i]) - 24 && v <= Math.max(rgb(a)[i], rgb(b)[i]) + 24);

ck('부모 털색 = 단계 색', parentFurOf({ stage: 2 }) === FUR_BASE[2] && parentFurOf({ stage: 5 }) === FUR_BASE[5] && parentFurOf(null) === FUR_BASE[0]);
ck('저장된 털색이 있으면 그것', parentFurOf({ stage: 2, fur: '#123456' }) === '#123456');
let allBetween = true, pat = 0;
for (let k = 0; k < 400; k++) { const f = mixFur('#e89a4e', '#a9a29b'); if (!between(f.c, '#e89a4e', '#a9a29b')) allBetween = false; if (f.s) pat++; }
ck('섞은 색은 두 부모 색 사이(±밝기)', allBetween);
ck('무늬는 3마리 중 1마리꼴(20~50%)', pat > 80 && pat < 200);
ck('같은 색 부모면 무늬 없음', !mixFur('#e89a4e', '#e89a4e', seq(0.5, 0.5, 0.1, 0.1)).s);
const f1 = mixFur('#e89a4e', '#a9a29b', seq(0.0, 0.5, 0.1, 0.9));   // t=0.3(엄마 쪽) → 무늬는 아빠 색
ck('무늬 색 = 덜 닮은 쪽 부모', f1.s === '#a9a29b' && PATTERNS.includes(f1.p));
ck('from = [엄마, 아빠]', f1.from[0] === '#e89a4e' && f1.from[1] === '#a9a29b');
ck('furOf: 저장값 정리', furOf({ fur: { c: '#ABCDEF', s: 'x', p: 'patch' } }).c === '#abcdef' && !furOf({ fur: { c: '#abcdef', s: 'x', p: 'patch' } }).s);
ck('furOf: 예전 태어난 아기는 id로 정해지는 같은 색', furOf({ id: 'b1', born: true }).c === furOf({ id: 'b1', born: true }).c && furOf({ id: 'b1', born: true }).c !== furOf({ id: 'b2', born: true }).c);
ck('furOf: 예전 입양 햄찌는 null(예전 색조 그대로)', furOf({ id: 'p1', name: '콩' }) === null);
ck('털색 이름', furName('#e89a4e') === '주황' && furName(mixHex('#a9a29b', '#a9a29b', 0)) === '회색');
ck('입양 랜덤 털색', /^#[0-9a-f]{6}$/.test(randomFur().c));

// planBreed: 성공하면 아기에 털색(누른 사람 = 엄마 자리, 상대 = 아빠 자리)
const T = '2026-12-08', u = { stage: 2, health: 80, pets: [] }, pu = { stage: 1, health: 80 };
const r = planBreed(u, '지수', '현하', T, Date.now(), seq(0.0, 0.1, 0.5, 0.9, 0.2), 0, pu);
ck('섹수하기 성공 아기 털색: 주황 × 회색', r.success && r.baby.fur && r.baby.fur.from[0] === FUR_BASE[2] && r.baby.fur.from[1] === FUR_BASE[1] && between(r.baby.fur.c, FUR_BASE[2], FUR_BASE[1]));
const r2 = planBreed(u, '지수', '현하', T, Date.now(), seq(0.99), 0, pu);
ck('실패면 아기 없음', r2.ok && !r2.success && !r2.baby);
const ad = planPurchase({ coins: 999, ownedItems: [], pets: [] }, 'ticket', '콩이', T, Date.UTC(2026, 11, 8));
ck('입양 아기도 털색', ad.ok && /^#[0-9a-f]{6}$/.test(ad.patch.pets[0].fur.c));

console.log(fail ? `FAIL ${fail}/${n}` : `ALL PASS (${n})`);
process.exit(fail ? 1 : 0);
