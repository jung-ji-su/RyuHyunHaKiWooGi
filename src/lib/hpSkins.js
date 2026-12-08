// 홈피 스킨(2026-12-09) — 싸이월드처럼 홈피 전체(배경 무늬·창 테두리·글자 색)를 한 벌로 바꾼다.
// 상품은 hamsterEconomy SHOP_ITEMS의 cat 'hp'(LOOK_KINDS라 하나만 적용, 저장은 <유저>.village.hp).
// 색은 index.css의 .cy-home/.cy-pop가 --hpl-*(밝은 화면)·--hpd-*(어두운 화면)를 읽는다 → 이 파일이 그 값을 만든다(hpVars).
// '계절 따라'(hp_season)는 지금 계절 이벤트(seasonEvent.js)의 색으로 저절로 바뀐다.

export const HP_KEYS = ['bg', 'dot', 'line', 'panel', 'title', 'sub', 'text', 'bar', 'reply', 'muted', 'tab', 'on'];   // on = 제목색 버튼 위 글자(대부분 흰색)
const lum = (h) => { const v = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
// 버튼 글자(on)를 안 적으면 제목색 위에서 더 잘 보이는 쪽(흰색 / 배경색)을 고른다 — 어두운 화면은 제목이 밝아서 보통 배경색
const pal = (s) => { const o = Object.fromEntries(s.trim().split(/\s+/).map((c, i) => [HP_KEYS[i], c])); if (!o.on) o.on = contrast('#ffffff', o.title) >= contrast(o.bg, o.title) ? '#ffffff' : o.bg; return o; };

// 배경 무늬 — var(--cy-dot)·var(--cy-bg)·var(--cy-line)은 그 요소의 색으로 풀린다
export const PATTERNS = {
  dots: ['radial-gradient(var(--cy-dot) 1.2px, transparent 1.3px)', '10px 10px'],
  bigdots: ['radial-gradient(var(--cy-dot) 2.4px, transparent 2.6px), radial-gradient(var(--cy-dot) 2.4px, transparent 2.6px)', '22px 22px', '0 0, 11px 11px'],
  chips: ['radial-gradient(var(--cy-dot) 1.6px, transparent 1.8px), radial-gradient(var(--cy-line) 1.3px, transparent 1.5px)', '16px 16px', '0 0, 8px 9px'],
  stripe: ['repeating-linear-gradient(135deg, var(--cy-dot) 0 6px, transparent 6px 14px)', 'auto'],
  check: ['linear-gradient(45deg, var(--cy-dot) 25%, transparent 25%, transparent 75%, var(--cy-dot) 75%), linear-gradient(45deg, var(--cy-dot) 25%, transparent 25%, transparent 75%, var(--cy-dot) 75%)', '16px 16px', '0 0, 8px 8px'],
  gingham: ['linear-gradient(90deg, var(--cy-dot) 50%, transparent 50%), linear-gradient(0deg, var(--cy-dot) 50%, transparent 50%)', '18px 18px'],
  grid: ['linear-gradient(var(--cy-dot) 1px, transparent 1px), linear-gradient(90deg, var(--cy-dot) 1px, transparent 1px)', '12px 12px'],
  stars: ['radial-gradient(1.4px 1.4px at 20% 30%, var(--cy-dot) 98%, transparent), radial-gradient(1px 1px at 70% 60%, var(--cy-line) 98%, transparent), radial-gradient(1.8px 1.8px at 45% 85%, var(--cy-dot) 98%, transparent)', '46px 46px'],
};

// light / dark: bg dot line panel title sub text bar reply muted tab
export const HP_SKINS = {
  basic: { name: '하늘 도트 (기본)', pat: 'dots', inner: 'dotted',
    light: pal('#dfe9f3 #b9cde3 #9bb5d1 #ffffff #3f7fcf #e07b16 #4a5a6a #eef3f9 #f6f8fb #8a99a8 #5b93d6'),
    dark: pal('#19212b #2a3644 #44607e #222c37 #8fbcf0 #f0a75a #b9c7d6 #2a3542 #1d2630 #7d8c9b #3a6497') },
  hp_strawberry: { name: '딸기우유', pat: 'bigdots', inner: 'dashed',
    light: pal('#fde8ee #f8c6d4 #ee9fb6 #fffafb #e0587f #f08a4b #6a4a55 #fdf0f4 #fff6f8 #b08a96 #ee7a9c'),
    dark: pal('#2b1c22 #45293a #7a4560 #35232b #f59bb8 #f4a86e #e0c6cf #432b36 #2e1f26 #a0808c #8e4664') },
  hp_mint: { name: '민트초코', pat: 'chips', inner: 'dotted',
    light: pal('#dcf3ea #8a5a3c #8ccfb6 #ffffff #2f9e7c #8a5a3c #3f564d #eaf8f2 #f4fbf8 #7f9a90 #43b08e'),
    dark: pal('#16241f #5c3e2b #3c7a64 #1f2e28 #7fdcbb #d6a07a #b6d2c6 #26392f #1b2a24 #7a9188 #2f7a62') },
  hp_lemon: { name: '레몬 소다', pat: 'stripe', inner: 'dashed',
    light: pal('#fff7cf #ffe98a #e8c94a #fffef6 #a87200 #39a0d8 #5a5236 #fffbe2 #fffdf0 #a49a70 #e5b21c'),
    dark: pal('#26230f #3d3816 #8a7a2a #2e2b16 #ffd95a #7cc8f0 #d8d0a8 #3a3618 #2a2712 #9a9070 #8a7414') },
  hp_lavender: { name: '라벤더 꿈', pat: 'check', inner: 'dotted',
    light: pal('#ece6f8 #ddd2f3 #b8a6e0 #fdfcff #7d5fc4 #e46fa8 #554a68 #f4f0fb #faf8fe #988cae #9479d6'),
    dark: pal('#1f1b2b #2c2640 #5c4c8a #282338 #c0aaf4 #f29bc6 #cbc2dd #322b47 #221e30 #8f86a4 #5a479a') },
  hp_cherry: { name: '체리 체크', pat: 'gingham', inner: 'dashed',
    light: pal('#fff4f2 #f7d2cf #e38b86 #ffffff #d2393f #2e8b57 #5a3a3a #fdecea #fff8f7 #a88a88 #dd5157'),
    dark: pal('#2a1818 #3d2324 #8a3c40 #331f20 #ff8a8f #74d19e #e2c6c6 #44292a #2e1b1c #a08484 #94363b') },
  hp_retro: { name: '도토리 레트로', pat: 'grid', inner: 'double',
    light: pal('#f6ead6 #e6d3b3 #c29a6a #fffaf1 #b5651d #4f7f3a #5b4632 #fbf2e3 #fffaf2 #a08c74 #c9803e'),
    dark: pal('#241c13 #3a2d1e #7a5a36 #2d241a #f0b070 #9cc77e #dccab0 #3d3022 #281f16 #9a8a74 #8a5a2a') },
  hp_night: { name: '별밤', pat: 'stars', inner: 'dotted',
    light: pal('#1d2547 #f7e08a #5a6aa8 #27305a #ffd76a #9fb8ff #dfe4f5 #313b6a #222a50 #98a2c8 #46549a #1d2547'),
    dark: pal('#121734 #e8cf74 #46548e #1b2145 #ffd76a #9fb8ff #d4daf0 #262e58 #161c3e #8a94bc #3a4788 #121734') },
  hp_season: { name: '계절 따라', pat: 'dots', inner: 'dotted', season: true },
};

// '계절 따라'가 고르는 색(계절 이벤트가 없으면 연두)
export const SEASON_SKINS = {
  none: { pat: 'dots', inner: 'dotted',
    light: pal('#e9f5df #c9e4b4 #9fc884 #fcfff8 #4e9a2e #e48a3a #4c5a40 #f1f9ea #f8fcf4 #8ea080 #69b04a'),
    dark: pal('#1a2416 #2a3a22 #4f7a3c #222e1d #a8de88 #f0aa6a #c4d4b6 #2c3b25 #1e2a19 #849478 #3f7a2a') },
  christmas: { pat: 'stars', inner: 'dashed',
    light: pal('#f3efe6 #e3b9b2 #b9504f #fffdf8 #c0303a #2f7d4a #4d3a33 #f8efe6 #fffaf4 #a08e84 #2f8a52'),
    dark: pal('#1a2019 #5a2a2c #8a3a3c #232a22 #ff8a8a #8ed6a4 #dcd2c6 #2f382d #1e251d #948a80 #2f6a42') },
  seollal: { pat: 'stripe', inner: 'double',
    light: pal('#fbf1e4 #f2d2b8 #d9845a #fffaf3 #c0392b #2e86c1 #5a4334 #fcefe2 #fff9f2 #a48c78 #d35a3a'),
    dark: pal('#26180f #3e2a1c #8a4a2e #2f2117 #ffa07a #7fbbe8 #e2cdb8 #3f2c1e #2a1c12 #a08a74 #8e3e26') },
  valentine: { pat: 'bigdots', inner: 'dashed',
    light: pal('#fdecef #f6bccb #e07a96 #fffafb #c8325a #8a4b2e #5c3842 #fdf1f4 #fff7f9 #b08894 #e0577c'),
    dark: pal('#2a161c #4a2230 #8e3a58 #341d25 #ff8fb0 #d6a07a #e6c8d2 #46262f #2e1920 #a4808c #92304e') },
  whiteday: { pat: 'check', inner: 'dotted',
    light: pal('#eef6fb #d4e8f6 #a8cbe6 #ffffff #4b8fc7 #e86fa0 #4a5866 #f3f9fd #f9fcfe #8a9eae #6aa8d8'),
    dark: pal('#18212a #26384a #4c7698 #202b36 #9cccf2 #f49cc0 #c4d2de #2a3a4a #1c2630 #84949f #3a6a92') },
  spring: { pat: 'bigdots', inner: 'dotted',
    light: pal('#fdf0f3 #f9d0dc #ecaabf #fffbfc #d9668c #7ab060 #5d4650 #fdf4f6 #fffafb #b0929c #e88aa8'),
    dark: pal('#2a1c21 #452b35 #8a5068 #33232a #ffadc6 #a6d88c #e2ccd4 #44303a #2e2026 #a68a94 #934a66') },
  halloween: { pat: 'stars', inner: 'dashed',
    light: pal('#2b2238 #f39a3a #7a5aa8 #352a46 #ff9a3a #b78cf0 #e8dcf2 #3e3152 #2f253e #a898ba #7a4ec0 #2b2238'),
    dark: pal('#1d1726 #d88030 #5e4486 #261e32 #ff9a3a #b78cf0 #ddd0ea #322742 #211a2c #9a8aac #5e3a96 #1d1726') },
  chuseok: { pat: 'grid', inner: 'double',
    light: pal('#f5efdf #e4d6b0 #b89a58 #fffcf2 #9a6a1c #b8452f #54482f #faf4e4 #fffbf2 #a29878 #c49a3a'),
    dark: pal('#1d1b28 #e6c870 #6a5c8e #26233a #ffd98a #f09a7e #d8d0b8 #302c48 #201d30 #969078 #8a7430') },
};

// 계절 이벤트마다 제목 옆 반짝이 두 개(스킨과 무관하게 계절 장식과 어울리게)
export const SEASON_MARKS = { christmas: ['❄', '🎄'], seollal: ['🧧', '🎍'], valentine: ['💝', '♡'], whiteday: ['🍬', '✧'], spring: ['🌸', '✿'], halloween: ['🎃', '🦇'], chuseok: ['🌕', '🍂'] };
export const marksOf = (seasonId) => SEASON_MARKS[seasonId] ?? ['✦', '✧'];

export const HP_DEFAULT = 'basic';
// 실제로 그릴 색 한 벌(계절 따라는 지금 계절의 색, 모르는 id는 기본)
export function skinPalette(id, seasonId) {
  const s = HP_SKINS[id] ?? HP_SKINS[HP_DEFAULT];
  return s.season ? (SEASON_SKINS[seasonId] ?? SEASON_SKINS.none) : s;
}
// CSS 변수 묶음 — 루트(html)나 미리보기 상자의 style에 그대로 넣는다
export function hpVars(id, seasonId) {
  const p = skinPalette(id, seasonId), [img, size, pos] = PATTERNS[p.pat] ?? PATTERNS.dots, out = {};
  for (const k of HP_KEYS) { out[`--hpl-${k}`] = p.light[k]; out[`--hpd-${k}`] = p.dark[k]; }
  out['--hp-pat'] = img; out['--hp-pat-size'] = size; out['--hp-pat-pos'] = pos ?? '0 0'; out['--hp-inner'] = p.inner ?? 'dotted';
  return out;
}
