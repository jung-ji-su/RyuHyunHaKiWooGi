// 아기 햄찌 털색 유전(2026-12-08) — 순수 함수(화면·저장 없음, node에서 테스트: family-test.mjs).
// 섹수하기로 태어난 아기는 엄마·아빠(두 메인 햄찌)의 털색을 섞어서 태어난다.
//  - 부모 털색 = 그 메인 햄찌의 지금 진화 단계 색(FUR_BASE). 왕햄찌(사람)는 머리색 대신 갈색, 전설은 보라.
//  - 섞기: 한쪽 비율 30~70% 랜덤 + 밝기 조금 흔들기. 3마리 중 1마리꼴로 다른 부모 색 무늬(얼룩·귀·줄무늬)가 생긴다.
//  - 저장: pets[i].fur = { c: '#rrggbb', s?: '#rrggbb'(무늬 색), p?: 'patch'|'ears'|'stripe', from: [엄마색, 아빠색] }
//    태어날 때 한 번 정해서 저장(트랜잭션 안) → 부모가 나중에 진화해도 아기 털색은 그대로.
//  - 예전에 태어난 아기(fur 없음)는 id로 정해지는 색(furOf의 대체값)으로 보인다 — 저장하지 않아도 늘 같은 색.
//  - 입양 아기는 부모가 없어서 입양할 때 FUR_PALETTE에서 랜덤(예전 입양 햄찌는 fur 없음 → 예전처럼 살짝 다른 색조).

export const FUR_BASE = ['#fbf0d2', '#a9a29b', '#e89a4e', '#f3c88c', '#8a6248', '#9a6ac4'];   // 단계 0 알 ~ 5 전설
export const FUR_PALETTE = ['#a9a29b', '#e89a4e', '#f3c88c', '#c9b8a6', '#8a6248', '#f2f0ea', '#d9a06a', '#6f6a66'];   // 입양 아기용
export const PATTERNS = ['patch', 'ears', 'stripe'];

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const okHex = (c) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);
const toRgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const toHex = (rgb) => '#' + rgb.map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
export const mixHex = (a, b, t) => { const A = toRgb(a), B = toRgb(b); return toHex(A.map((v, i) => v + (B[i] - v) * t)); };
export const shadeHex = (c, k) => (k >= 0 ? mixHex(c, '#ffffff', k) : mixHex(c, '#000000', -k));
// 털색 하나 → 그림에 쓰는 세 색(몸 b, 배·얼굴 l, 그늘 d) + 배 그늘 ld
export const furShades = (c) => ({ b: c, d: shadeHex(c, -0.22), l: mixHex(c, '#fff4e4', 0.62), ld: mixHex(c, '#ecd2ad', 0.45), hi: shadeHex(c, 0.3) });

// 부모(메인 햄찌) 털색: 저장된 털색이 있으면 그것, 아니면 지금 단계 색
export const parentFurOf = (u) => (okHex(u?.fur) ? u.fur : FUR_BASE[clamp(Math.floor(Number(u?.stage) || 0), 0, 5)]);

export function mixFur(mom, dad, rand = Math.random) {
  const a = okHex(mom) ? mom : FUR_BASE[2], b = okHex(dad) ? dad : FUR_BASE[2];
  const t = 0.3 + 0.4 * rand();
  let c = mixHex(a, b, t);
  const j = (rand() - 0.5) * 0.16;   // 밝기 ±8%
  c = shadeHex(c, j);
  const fur = { c, from: [a, b] };
  if (rand() < 0.34 && a !== b) {   // 무늬: 덜 닮은 쪽 부모 색
    fur.s = t < 0.5 ? b : a;
    fur.p = PATTERNS[Math.min(PATTERNS.length - 1, Math.floor(rand() * PATTERNS.length))];
  }
  return fur;
}
export const randomFur = (rand = Math.random) => ({ c: FUR_PALETTE[Math.min(FUR_PALETTE.length - 1, Math.floor(rand() * FUR_PALETTE.length))] });

// 저장된 털색을 안전하게 읽기. 태어난 아기인데 털색이 없으면(예전 아기) id로 정해지는 색.
const hashRand = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; };
export function furOf(p) {
  const f = p?.fur;
  if (f && okHex(f.c)) {
    const out = { c: f.c.toLowerCase() };
    if (okHex(f.s) && PATTERNS.includes(f.p)) { out.s = f.s.toLowerCase(); out.p = f.p; }
    if (Array.isArray(f.from) && f.from.length === 2 && f.from.every(okHex)) out.from = f.from.map((x) => x.toLowerCase());
    return out;
  }
  if (p?.born === true && typeof p.id === 'string') return mixFur(FUR_BASE[2], FUR_BASE[3], hashRand(p.id));
  return null;
}
export const furKey = (f) => (f ? `${f.c}${f.s ? f.s + f.p : ''}` : '');

// 털색 이름(가계도 표시용) — 가장 가까운 이름
const NAMES = [['#a9a29b', '회색'], ['#e89a4e', '주황'], ['#f3c88c', '꿀색'], ['#8a6248', '갈색'], ['#9a6ac4', '보라'], ['#f2f0ea', '하양'], ['#6f6a66', '먹색'], ['#c9b8a6', '베이지'], ['#d9a06a', '캐러멜'], ['#fbf0d2', '크림']];
const dist = (a, b) => { const A = toRgb(a), B = toRgb(b); return A.reduce((s, v, i) => s + (v - B[i]) ** 2, 0); };
export const furName = (c) => (okHex(c) ? NAMES.reduce((best, n) => (dist(c, n[0]) < dist(c, best[0]) ? n : best))[1] : '');
export const PATTERN_LABEL = { patch: '얼룩', ears: '귀 무늬', stripe: '줄무늬' };

// 성장 단계 이름(아기 햄찌, 점수 단계 1~5)
export const GROW_NAMES = ['', '갓난이', '꼬마', '어린이', '청소년', '어른'];

// 도감(lib/dex.js)에 오르는 아기 털색 — 크림은 알 색이라 아기에게 안 나온다
export const FUR_DEX = NAMES.map((n) => n[1]).filter((n) => n !== '크림');
