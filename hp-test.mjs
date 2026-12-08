// 홈피 스킨 테스트(순수) — node hp-test.mjs
import { HP_SKINS, SEASON_SKINS, HP_KEYS, hpVars, skinPalette, marksOf, PATTERNS } from './src/lib/hpSkins.js';
import { SHOP_ITEMS, villageOf, planEquip, DEFAULT_LOOK, SHOP_TABS } from './src/lib/hamsterEconomy.js';
import { PRIORITY } from './src/lib/seasonEvent.js';
let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
const lum = (h) => { const v = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
const cr = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const items = SHOP_ITEMS.filter((i) => i.cat === 'hp');
ok(items.length === 8 && items.every((i) => HP_SKINS[i.id]), '상품 8개 모두 스킨 정의가 있다');
ok(SHOP_TABS.some((t) => t.id === 'hp') && DEFAULT_LOOK.hp === 'basic', '상점 탭·기본값');
const pals = [...Object.entries(HP_SKINS).filter(([, s]) => !s.season), ...Object.entries(SEASON_SKINS)];
let bad = [];
for (const [id, p] of pals) for (const m of ['light', 'dark']) {
  const c = p[m];
  if (!HP_KEYS.every((k) => /^#[0-9a-f]{6}$/i.test(c[k]))) bad.push(`${id}.${m} 색 누락`);
  if (cr(c.text, c.panel) < 4.5) bad.push(`${id}.${m} 본문 ${cr(c.text, c.panel).toFixed(2)}`);
  if (cr(c.title, c.panel) < 3) bad.push(`${id}.${m} 제목 ${cr(c.title, c.panel).toFixed(2)}`);
  if (cr(c.on, c.title) < 2.6) bad.push(`${id}.${m} 버튼 ${cr(c.on, c.title).toFixed(2)}`);
  if (!PATTERNS[p.pat]) bad.push(`${id} 무늬`);
}
ok(!bad.length, '모든 색 한 벌: 12색·본문 4.5:1·제목 3:1·버튼 글자 ' + bad.join(', '));
ok(PRIORITY.every((s) => SEASON_SKINS[s]) && skinPalette('hp_season', null) === SEASON_SKINS.none, '계절 따라: 모든 계절 + 계절 없을 때');
ok(skinPalette('hp_season', 'halloween') === SEASON_SKINS.halloween && skinPalette('nope', 'christmas') === HP_SKINS.basic, '계절 고르기·모르는 id는 기본');
const v = hpVars('hp_mint', null);
ok(v['--hpl-bg'] === HP_SKINS.hp_mint.light.bg && v['--hpd-on'] && v['--hp-pat'].includes('gradient') && v['--hp-inner'] === 'dotted', 'hpVars 변수 묶음');
ok(PRIORITY.every((s) => marksOf(s)[0] !== '✦') && marksOf(null)[0] === '✦', '계절 반짝이');
const u = { ownedItems: ['hp_night'], village: { hp: 'hp_night' } };
ok(villageOf(u).hp === 'hp_night' && villageOf({ village: { hp: 'hp_night' } }).hp === 'basic' && villageOf({ ownedItems: ['hp_mint'], village: { hp: 'bg_sea' } }).hp === 'basic', 'villageOf: 산 스킨만');
ok(planEquip(u, 'hp', 'basic').ok && !planEquip(u, 'hp', 'hp_mint').ok && planEquip(u, 'hp', 'hp_night').ok, 'planEquip: 기본·산 것만');
console.log(fail ? `${fail} FAIL` : 'ALL PASS'); process.exit(fail ? 1 : 0);
