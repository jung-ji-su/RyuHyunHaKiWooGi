// 햄찌 정원(2026-12-09) — 상점에서 씨앗을 사서 정원 화단(9칸, 3×3 — 1.0.253)에 심고, 물을 주면 며칠에 걸쳐 씨앗 → 싹 → 봉오리 → 꽃으로 자란다.
// 물주기: 한 칸에 하루 한 번씩, 사람마다(지수·현하) 따로. 둘이 같은 날 주면 그날 두 배로 자란다(+1, +1). 상대 정원에도 물을 줄 수 있다.
// 이틀 넘게 물을 못 받으면 시든다(그림만 — 자란 만큼은 그대로, 물을 주면 다시 살아난다). 다 핀 꽃은 시들지 않는다.
// 수확(주인만): 씨앗값 × 1.6 코인(네잎클로버는 25% 확률로 두 배) 또는 화분(미니룸 가구) + 꽃 도감 기록(bloomed). 화단은 다시 빈 칸.
// 저장 <유저>.garden = { plots: [칸 6개, 빈 칸 null], seeds, bloomed, mut: { gold, giant }, deco: [], pc, gst, fairy } — MONEY_KEYS.
//   칸 = { seed, k(칸 고유값), at(심은 날), pts, last(마지막 물), w: { day, by }, clr(벌레 잡은 날), rain(비 맞은 날), mut('gold'|'giant'|''), vis: { who, at, what }(상대가 해 준 일) }
// 코인·씨앗은 전부 트랜잭션. 상대 정원에 물을 주거나 벌레를 잡을 때 상대 문서는 <상대>.garden.plots(요정은 .fairy까지)만 쓴다.
//
// 2차(2026-12-09, 1.0.249):
// - 벌레·잡초: 날마다 칸마다 정해진 확률로(칸 고유값+날짜 해시, 순수 계산 → 두 기기·서버가 같은 답) 생긴다. 있으면 물을 줘도 안 자라고,
//   하루 지날 때마다 꽃 기운(♥ 3)이 하나씩 줄어 사흘 방치하면 죽는다. 누르면 잡는다(누구나, 잡은 사람 코인 +1 하루 3번까지). 허수아비가 있으면 벌레가 덜 온다.
// - 날씨: 날짜 해시로 비(자동으로 물 한 번) · 무지개(비 + 변이꽃 확률 두 배 + 심을 때 가끔 무지개꽃으로 변신) · 맑음.
// - 변이꽃: 꽃이 피는 순간 낮은 확률로 황금꽃(코인 ×3)·거대꽃(×2). 도감 '특별한 꽃'에 따로 기록(garden.mut).
// - 교배: 이웃한 두 칸이 둘 다 꽃이면, 수확할 때 짝이 맞는 품종 씨앗이 생긴다(장미+튤립 = 하트꽃 등). 짝이 아니어도 가끔 이웃 꽃 씨앗.
// - 정원 손님(나비·벌·달팽이): 화면 연출, 잡으면 코인·씨앗(하루 3번). 요정: 둘이 같은 날 물을 주면 가끔 나타나 다른 꽃들을 한 번씩 더 키운다(하루 한 번).
import { runTransaction, increment } from 'firebase/firestore';
import { handLevel, handRate, lvOf, seedXp, landOf, planLand } from './farm.js';
import { basePrice } from './priceBase.js';

export const SEEDS = [
  { id: 'sunflower', lv: 1, name: '해바라기', emoji: '🌻', price: 15, need: 4, desc: '햇볕을 좋아하는 키다리 꽃. 해바라기씨는 덤!' },
  { id: 'tulip', lv: 1, name: '튤립', emoji: '🌷', price: 15, need: 4, desc: '동그란 컵 모양 분홍 꽃. 금방 피어요.' },
  { id: 'clover', lv: 2, name: '네잎클로버', emoji: '🍀', price: 20, need: 5, desc: '행운의 풀. 수확할 때 가끔 코인이 두 배!' },
  { id: 'cactus', lv: 2, name: '선인장', emoji: '🌵', price: 20, need: 6, desc: '가시투성이지만 꼭대기에 분홍 꽃이 피어요.' },
  { id: 'rose', lv: 3, name: '장미', emoji: '🌹', price: 25, need: 6, desc: '빨간 장미 한 송이. 가시 조심!' },
  { id: 'strawberry', lv: 3, name: '딸기', emoji: '🍓', price: 25, need: 6, desc: '하얀 꽃이 지면 빨간 딸기가 주렁주렁.' },
  { id: 'banana', lv: 4, name: '바나나', emoji: '🍌', price: 35, need: 8, desc: '커다란 잎 아래 바나나 송이가 열려요.' },
  { id: 'monster', lv: 4, name: '식인괴물꽃', emoji: '👾', price: 40, need: 8, desc: '물 주다가 깨물릴지도… 가끔 햄찌를 놀래켜요.' },
  { id: 'rainbow', lv: 5, name: '무지개꽃', emoji: '🌈', price: 50, need: 10, desc: '꽃잎마다 색이 다른 전설의 꽃. 오래 걸려요.' },
  // 교배 품종 — 상점에서 안 판다. 이웃한 두 꽃(from)을 같이 피워 수확하면 씨앗이 생긴다
  { id: 'heartbloom', name: '하트꽃', emoji: '💗', price: 45, need: 7, hybrid: true, from: ['rose', 'tulip'], desc: '장미와 튤립 사이에서 태어난 하트 모양 꽃.' },
  { id: 'sunspike', name: '햇살선인장', emoji: '🌞', price: 45, need: 8, hybrid: true, from: ['sunflower', 'cactus'], desc: '꼭대기에 해바라기가 핀 선인장. 가시가 따끈해요.' },
  { id: 'luckyberry', name: '행운딸기', emoji: '🍀', price: 45, need: 7, hybrid: true, from: ['clover', 'strawberry'], desc: '네잎클로버 모양으로 열린 딸기. 행운 두 배!' },
  { id: 'bananamon', name: '바나몬', emoji: '🙀', price: 60, need: 9, hybrid: true, from: ['banana', 'monster'], desc: '눈 달린 바나나 송이. 가끔 혼자 꿈틀거려요.' },
];
export const SEED_IDS = SEEDS.filter((s) => !s.hybrid).map((s) => s.id);   // 상점에서 파는 기본 9종(꽃 도감)
export const HYBRID_IDS = SEEDS.filter((s) => s.hybrid).map((s) => s.id);
export const ALL_SEED_IDS = SEEDS.map((s) => s.id);
export const GARDEN = { plots: 9, cols: 3, seedMax: 30, dryDays: 2, harvestMul: 1.6, hybridMul: 1, coinCap: 80, luck: 0.25, hp: 3, catchCap: 3, guestCap: 3 };
export const seedOf = (id) => SEEDS.find((s) => s.id === id) ?? null;
export const MUTS = { gold: { name: '황금', emoji: '✨', mul: 3, p: 0.05 }, giant: { name: '거대', emoji: '🔎', mul: 2, p: 0.08 } };
// 수확 코인 = 씨앗값 ×1.6(교배 품종은 씨앗이 공짜라 ×1) × 변이. 하루에 꽃으로 받는 코인은 coinCap까지(2026-12-16 밸런스 — 텃밭 판매 상한 80과 같은 값)
export const harvestCoinOf = (id, mut = '') => { const s = seedOf(id); return s ? Math.round(basePrice(s) * (s.hybrid ? GARDEN.hybridMul : GARDEN.harvestMul)) * (MUTS[mut]?.mul ?? 1) : 0; };
export const harvestCoinLeft = (g, today) => Math.max(0, GARDEN.coinCap - (g?.hc?.day === today ? g.hc.n : 0));
export const hybridOf = (a, b) => (a && b && a !== b ? SEEDS.find((s) => s.hybrid && s.from.includes(a) && s.from.includes(b))?.id ?? null : null);
export const potId = (seed) => `pot_${seed}`;
// 정원 꾸미기(정원 안에만 놓인다 — 미니룸 물건이 아님)
export const GDECO = [
  { id: 'scarecrow', name: '허수아비', emoji: '🧑‍🌾', price: 40, desc: '벌레가 덜 와요(절반쯤). 계절마다 모자가 바뀌어요.' },
  { id: 'sign', name: '정원 팻말', emoji: '🪧', price: 30, desc: '"OO의 정원" 나무 팻말을 세워요.' },
  { id: 'pinwheel', name: '바람개비', emoji: '🎐', price: 25, desc: '바람 불 때마다 뱅글뱅글 돌아요.' },
];
export const GUESTS = {
  butterfly: { name: '나비', emoji: '🦋', coin: 2 },
  bee: { name: '꿀벌', emoji: '🐝', coin: 1 },
  snail: { name: '달팽이', emoji: '🐌', coin: 0, seed: true },   // 달팽이는 씨앗을 하나 업고 온다
};

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const nat = (v) => Math.max(0, Math.floor(Number(v) || 0));
const dayNum = (d) => (DAY.test(d) ? Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 86400000 : NaN);
export const dayDiff = (a, b) => dayNum(b) - dayNum(a);
export const addDays = (d, n) => new Date((dayNum(d) + n) * 86400000).toISOString().slice(0, 10);
// 문자열 → 0~1(결정적). 벌레·날씨가 기기·서버마다 같도록
export const hash01 = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15; return (h >>> 0) / 4294967296; };

// ── 날씨 ── 'rain'(비 — 자동으로 물 한 번) · 'rainbow'(비 갠 뒤 무지개 — 비 효과 + 변이 두 배 + 심을 때 무지개꽃 변신) · 'sun'
export const WEATHER = { rain: { name: '비', emoji: '🌧️' }, rainbow: { name: '무지개', emoji: '🌈' }, sun: { name: '맑음', emoji: '☀️' } };
export const weatherOf = (day) => { if (!DAY.test(day)) return 'sun'; const r = hash01(`sky|${day}`); return r < 0.15 ? 'rain' : r < 0.22 ? 'rainbow' : 'sun'; };
const wet = (day) => weatherOf(day) !== 'sun';

const cleanPlot = (p) => {
  if (!p || !seedOf(p.seed)) return null;
  const by = Array.isArray(p.w?.by) ? [...new Set(p.w.by.filter((x) => typeof x === 'string' && x))].slice(0, 2) : [];
  const vis = p.vis && typeof p.vis.who === 'string' && Number.isFinite(p.vis.at) ? { who: p.vis.who, at: p.vis.at, what: p.vis.what === 'bug' ? 'bug' : 'water' } : null;
  return {
    seed: p.seed, k: typeof p.k === 'string' ? p.k.slice(0, 12) : '', at: DAY.test(p.at) ? p.at : '', pts: nat(p.pts), last: DAY.test(p.last) ? p.last : '',
    w: { day: DAY.test(p.w?.day) ? p.w.day : '', by }, gw: DAY.test(p.gw) ? p.gw : '', clr: DAY.test(p.clr) ? p.clr : '', rain: DAY.test(p.rain) ? p.rain : '', mut: MUTS[p.mut] ? p.mut : '', ...(vis ? { vis } : {}),
  };
};
const counts = (o, ids = ALL_SEED_IDS) => { const out = {}; for (const id of ids) { const n = nat(o?.[id]); if (n > 0) out[id] = n; } return out; };
const dayCount = (o) => ({ day: DAY.test(o?.day) ? o.day : '', n: nat(o?.n) });

// 땅 넓히기(1.0.264): garden.land 0~2 → 한 줄(3칸)씩 늘어난다
const plotsN = (u) => GARDEN.plots + landOf(u?.garden?.land, 'garden') * GARDEN.cols;
export const gardenOf = (u) => {
  const g = u?.garden ?? {};
  return {
    plots: Array.from({ length: plotsN(u) }, (_, i) => cleanPlot(Array.isArray(g.plots) ? g.plots[i] : null)),
    land: landOf(g.land, 'garden'),
    seeds: counts(g.seeds),
    bloomed: counts(g.bloomed),
    // 농장 레벨(1.0.262): 수확할 때 자란 날 수(need)만큼. 옛 저장은 지금까지 피운 꽃만큼으로 시작(가진 씨앗이 열리는 만큼은 보장)
    xp: g.xp !== undefined && g.xp !== null ? seedXp(g.xp, []) : Math.max(Object.entries(counts(g.bloomed)).reduce((a, [id, n]) => a + seedOf(id).need * n, 0), seedXp(null, Object.keys(counts(g.seeds)).map((id) => seedOf(id).lv))),
    mut: counts(g.mut, Object.keys(MUTS)),
    deco: Array.isArray(g.deco) ? GDECO.map((d) => d.id).filter((id) => g.deco.includes(id)) : [],
    pc: dayCount(g.pc), gst: dayCount(g.gst), hc: dayCount(g.hc),
    fairy: DAY.test(g.fairy) ? g.fairy : '',
    hands: (Array.isArray(g.hands) ? g.hands : []).slice(0, plotsN(u) / GARDENER.perHand).filter((h) => h && typeof h === 'object').map((h) => ({ days: nat(h.days), from: DAY.test(h.from) ? h.from : '', ...(DAY.test(h.paid) ? { paid: h.paid } : {}) })),
  };
};
export const scareOf = (g) => g.deco.includes('scarecrow');

// ── 벌레·잡초 ── 심은 날(또는 마지막으로 잡은 날) 다음 날부터 하루에 한 번씩 굴린다. 처음 걸린 날부터 계속 붙어 있다(잡을 때까지).
// → { kind: 'bug'|'weed', day, age(붙은 지 며칠) } | null. age 3 이상이면 꽃이 죽는다.
export const PEST = { bug: 0.13, weed: 0.11, bugScare: 0.05, maxScan: 400 };
export function pestOf(p, today, scare = false) {
  if (!p || !p.at || !DAY.test(today)) return null;
  const from = p.clr && dayDiff(p.at, p.clr) > 0 ? p.clr : p.at, n = dayDiff(from, today);
  if (!(n >= 1)) return null;
  const bugP = scare ? PEST.bugScare : PEST.bug;
  for (let k = Math.max(1, n - PEST.maxScan); k <= n; k++) {
    const d = addDays(from, k), r = hash01(`pest|${p.k}|${p.at}|${p.seed}|${d}`);
    if (r < bugP) return { kind: 'bug', day: d, age: n - k };
    if (r < bugP + PEST.weed) return { kind: 'weed', day: d, age: n - k };
  }
  return null;
}
export const hpOf = (p, today, scare = false) => { const x = pestOf(p, today, scare); return x ? Math.max(0, GARDEN.hp - x.age) : GARDEN.hp; };
export const isDead = (p, today, scare = false) => !!p && hpOf(p, today, scare) <= 0;

// 단계: 0 씨앗 · 1 싹 · 2 봉오리 · 3 꽃(빈 칸 -1)
export const stageOf = (p) => {
  const s = p && seedOf(p.seed); if (!s) return -1;
  return p.pts >= s.need ? 3 : p.pts >= Math.ceil(s.need * 0.55) ? 2 : p.pts >= 1 ? 1 : 0;
};
export const STAGE_NAMES = ['씨앗', '싹', '봉오리', '꽃'];
export const isDry = (p, today) => !!p && stageOf(p) < 3 && dayDiff(p.last || p.at, today) >= GARDEN.dryDays;
export const wateredBy = (p, today, who) => !!p && p.w.day === today && p.w.by.includes(who);
export const waterersToday = (p, today) => (p && p.w.day === today ? p.w.by : []);
// 이웃 칸(3열 × 2줄)
export const neighborsOf = (i, n = GARDEN.plots) => { const c = GARDEN.cols, r = Math.floor(i / c), x = i % c, out = []; if (x > 0) out.push(i - 1); if (x < c - 1) out.push(i + 1); if (r > 0) out.push(i - c); if (i + c < n) out.push(i + c); return out; };

// 꽃이 피는 순간 변이 판정(무지개 날은 두 배)
export const rollMut = (rnd, rainbow = false) => { const m = rainbow ? 2 : 1; return rnd < MUTS.gold.p * m ? 'gold' : rnd < (MUTS.gold.p + MUTS.giant.p) * m ? 'giant' : ''; };
// 점수 1 올리기(피면 변이 판정)
const grow = (p, today, rnd, extra = {}) => { const np = { ...p, pts: p.pts + 1, last: today, ...extra }; if (stageOf(np) === 3 && stageOf(p) < 3) np.mut = rollMut(rnd, weatherOf(today) === 'rainbow'); return np; };
const growable = (p, today, scare) => !!p && stageOf(p) < 3 && !pestOf(p, today, scare);

// ── 순수 판정 ──
export function planBuySeed(u, id, n = 1) {
  const s = seedOf(id); n = Math.floor(Number(n) || 0);
  if (!s || s.hybrid || n < 1 || n > 10) return { ok: false, error: 'seed' };
  if (!u) return { ok: false, error: 'nodata' };
  if (u.isDead) return { ok: false, error: 'dead' };
  if (lvOf(gardenOf(u).xp) < s.lv) return { ok: false, error: 'locked' };
  const g = gardenOf(u), have = g.seeds[id] ?? 0, price = s.price * n;
  if (have + n > GARDEN.seedMax) return { ok: false, error: 'full' };
  if ((Number(u.coins) || 0) < price) return { ok: false, error: 'coins' };
  return { ok: true, price, garden: { ...g, seeds: { ...g.seeds, [id]: have + n } } };
}

export function planBuyDeco(u, id) {
  const d = GDECO.find((x) => x.id === id);
  if (!d) return { ok: false, error: 'item' };
  if (!u) return { ok: false, error: 'nodata' };
  if (u.isDead) return { ok: false, error: 'dead' };
  const g = gardenOf(u);
  if (g.deco.includes(id)) return { ok: false, error: 'owned' };
  if ((Number(u.coins) || 0) < d.price) return { ok: false, error: 'coins' };
  return { ok: true, price: d.price, garden: { ...g, deco: [...g.deco, id] } };
}

// rnd: 무지개 날 변신 판정용(심는 씨앗이 20% 확률로 무지개꽃이 된다)
export function planPlant(u, i, id, today, rnd = Math.random(), key = Math.random().toString(36).slice(2, 10)) {
  if (!Number.isInteger(i) || i < 0 || i >= plotsN(u)) return { ok: false, error: 'plot' };
  if (!seedOf(id)) return { ok: false, error: 'seed' };
  const g = gardenOf(u);
  if (g.plots[i]) return { ok: false, error: 'taken' };
  if (!(g.seeds[id] > 0)) return { ok: false, error: 'noseed' };
  const seeds = { ...g.seeds, [id]: g.seeds[id] - 1 }; if (!seeds[id]) delete seeds[id];
  const morph = weatherOf(today) === 'rainbow' && id !== 'rainbow' && rnd < 0.2;
  const plots = g.plots.slice(); plots[i] = { seed: morph ? 'rainbow' : id, k: key, at: today, pts: 0, last: today, w: { day: '', by: [] }, clr: '', rain: '', mut: '' };
  return { ok: true, morph, garden: { ...g, plots, seeds } };
}

// owner = 정원 주인의 데이터, who = 물 주는 사람 이름. ownerName이 who와 다르면 "상대가 해 준 일"로 남긴다(주인이 열 때 팝업).
// rnd = [변이, 요정] 난수. 둘이 같은 날 다 주면 35% 확률로 요정(하루 한 번): 다른 자라는 꽃들도 한 번씩 더 자란다.
export function planWater(owner, i, who, today, { ownerName = '', now = Date.now(), rnd = [Math.random(), Math.random()] } = {}) {
  if (!Number.isInteger(i) || i < 0 || i >= plotsN(owner)) return { ok: false, error: 'plot' };
  if (!who || !DAY.test(today)) return { ok: false, error: 'who' };
  const g = gardenOf(owner), p = g.plots[i], scare = scareOf(g);
  if (!p) return { ok: false, error: 'empty' };
  if (isDead(p, today, scare)) return { ok: false, error: 'dead' };
  if (stageOf(p) >= 3) return { ok: false, error: 'bloomed' };
  if (pestOf(p, today, scare)) return { ok: false, error: 'pest' };
  if (wateredBy(p, today, who)) return { ok: false, error: 'done' };
  const before = stageOf(p), wasDry = isDry(p, today);
  const by = p.w.day === today ? [...p.w.by, who] : [who];
  const np = grow(p, today, rnd[0], { w: { day: today, by }, ...(ownerName && who !== ownerName ? { vis: { who, at: now, what: 'water' } } : {}) });
  const plots = g.plots.slice(); plots[i] = np;
  const both = by.length >= 2;
  let fairy = false, fairyGrew = 0;
  if (both && g.fairy !== today && rnd[1] < 0.35) {
    fairy = true;
    plots.forEach((q, j) => { if (j !== i && growable(q, today, scare)) { plots[j] = grow(q, today, (rnd[0] + 0.173 * j) % 1); fairyGrew++; } });
  }
  return { ok: true, plots, plot: np, grew: stageOf(np) > before, bloom: stageOf(np) === 3, mut: np.mut || '', both, revived: wasDry, fairy, fairyGrew };
}

// 비 오는 날: 자라는 꽃(벌레 없는)마다 물 한 번(하루 한 번, 칸의 rain 표시로). 누가 열어도 되고 두 번 와도 한 번만.
export function planRain(owner, today, rnd = Math.random()) {
  if (!wet(today)) return { ok: false, error: 'dry' };
  const g = gardenOf(owner), scare = scareOf(g);
  let n = 0, bloom = 0;
  const plots = g.plots.map((p, j) => {
    if (!growable(p, today, scare) || p.rain === today) return p;
    n++; const np = grow(p, today, (rnd + j * 0.137) % 1, { rain: today }); if (stageOf(np) === 3) bloom++;
    return np;
  });
  return n ? { ok: true, plots, n, bloom } : { ok: false, error: 'none' };
}

// 벌레·잡초 잡기 — 누구나(상대 정원도). 잡은 사람 코인 +1(하루 3번까지). catcher = 잡는 사람의 데이터
export function planCatch(owner, i, who, today, catcher, { ownerName = '', now = Date.now() } = {}) {
  if (!Number.isInteger(i) || i < 0 || i >= plotsN(owner)) return { ok: false, error: 'plot' };
  if (!who || !DAY.test(today)) return { ok: false, error: 'who' };
  const g = gardenOf(owner), p = g.plots[i], scare = scareOf(g);
  if (!p) return { ok: false, error: 'empty' };
  const pest = pestOf(p, today, scare);
  if (!pest) return { ok: false, error: 'none' };
  if (pest.age >= GARDEN.hp) return { ok: false, error: 'dead' };
  const plots = g.plots.slice(); plots[i] = { ...p, clr: today, ...(ownerName && who !== ownerName ? { vis: { who, at: now, what: 'bug' } } : {}) };
  const cg = gardenOf(catcher), pc = cg.pc.day === today ? cg.pc : { day: today, n: 0 };
  const coin = pc.n < GARDEN.catchCap ? 1 : 0;
  return { ok: true, kind: pest.kind, plots, coin, pc: coin ? { day: today, n: pc.n + 1 } : null };
}

// 죽은 꽃 뽑기(주인만)
export function planPull(u, i, today) {
  if (!Number.isInteger(i) || i < 0 || i >= plotsN(u)) return { ok: false, error: 'plot' };
  const g = gardenOf(u), p = g.plots[i];
  if (!p) return { ok: false, error: 'empty' };
  if (!isDead(p, today, scareOf(g))) return { ok: false, error: 'alive' };
  const plots = g.plots.slice(); plots[i] = null;
  return { ok: true, seed: p.seed, garden: { ...g, plots } };
}

// rnd: 네잎클로버 행운·이웃 씨앗 판정. pot = true면 코인 대신 화분(미니룸 가구, 꽃마다 하나) — ownedItems에 넣는다.
export function planHarvest(u, i, rnd = Math.random(), { pot = false, today = '' } = {}) {
  if (!Number.isInteger(i) || i < 0 || i >= plotsN(u)) return { ok: false, error: 'plot' };
  const g = gardenOf(u), p = g.plots[i], scare = scareOf(g);
  if (!p) return { ok: false, error: 'empty' };
  if (stageOf(p) < 3) return { ok: false, error: 'not_yet' };
  if (today && isDead(p, today, scare)) return { ok: false, error: 'dead' };
  const owned = Array.isArray(u?.ownedItems) ? u.ownedItems : [];
  if (pot && owned.includes(potId(p.seed))) return { ok: false, error: 'pot_have' };
  const lucky = (p.seed === 'clover' || p.seed === 'luckyberry') && rnd < GARDEN.luck;
  const full = pot ? 0 : harvestCoinOf(p.seed, p.mut) * (lucky ? 2 : 1);
  const coin = DAY.test(today) ? Math.min(full, harvestCoinLeft(g, today)) : full;
  const hc = coin ? { day: today, n: (g.hc.day === today ? g.hc.n : 0) + coin } : g.hc;
  // 교배: 이웃한 핀 꽃과 짝이 맞으면 그 품종 씨앗, 아니면 30% 확률로 이웃 꽃 씨앗 하나
  const seeds = { ...g.seeds }, got = [];
  for (const j of neighborsOf(i, g.plots.length)) {
    const q = g.plots[j]; if (!q || stageOf(q) < 3 || q.seed === p.seed || (today && isDead(q, today, scare))) continue;
    const h = hybridOf(p.seed, q.seed);
    if (h) { if (!got.some((x) => x.id === h)) got.push({ id: h, hybrid: true }); }
    else if (hash01(`x|${rnd}|${j}`) < 0.3 && !got.some((x) => x.id === q.seed)) got.push({ id: q.seed, hybrid: false });
  }
  const gotOk = got.filter((x) => (seeds[x.id] ?? 0) < GARDEN.seedMax);
  for (const x of gotOk) seeds[x.id] = (seeds[x.id] ?? 0) + 1;
  const plots = g.plots.slice(); plots[i] = null;
  const mut = p.mut ? { ...g.mut, [p.mut]: (g.mut[p.mut] ?? 0) + 1 } : g.mut;
  return { ok: true, coin, capped: coin < full, lucky, seed: p.seed, mutKind: p.mut, pot: pot ? potId(p.seed) : null, got: gotOk, ownedItems: pot ? [...owned, potId(p.seed)] : null,
    garden: { ...g, plots, seeds, mut, hc, bloomed: { ...g.bloomed, [p.seed]: (g.bloomed[p.seed] ?? 0) + 1 }, xp: g.xp + seedOf(p.seed).need } };
}

// 정원 손님 잡기(내 코인·씨앗, 하루 3번). 달팽이는 아무 기본 씨앗 하나(가득이면 코인 1)
export function planGuest(u, kind, today, rnd = Math.random()) {
  const gk = GUESTS[kind];
  if (!gk) return { ok: false, error: 'kind' };
  if (!u || !DAY.test(today)) return { ok: false, error: 'nodata' };
  const g = gardenOf(u), gst = g.gst.day === today ? g.gst : { day: today, n: 0 };
  if (gst.n >= GARDEN.guestCap) return { ok: false, error: 'cap' };
  let coin = gk.coin, seed = null;
  if (gk.seed) { const id = SEED_IDS[Math.floor(rnd * SEED_IDS.length) % SEED_IDS.length]; if ((g.seeds[id] ?? 0) < GARDEN.seedMax) seed = id; else coin = 1; }
  const seeds = seed ? { ...g.seeds, [seed]: (g.seeds[seed] ?? 0) + 1 } : g.seeds;
  return { ok: true, coin, seed, garden: { ...g, seeds, gst: { day: today, n: gst.n + 1 } } };
}

// 상대가 내 정원에 해 준 일(at 이후) — 주인이 정원에 들어올 때 팝업
export const visitsSince = (g, who, since = 0) => g.plots.filter((p) => p?.vis && p.vis.who === who && p.vis.at > since).map((p) => p.vis);

// ── 정원사(1.0.253) ── 꽃밭 3칸(한 줄)씩 맡아 날마다 물(+1, Lv4부터 +2)을 주고 벌레·잡초를 잡는다. 수확·심기·뽑기는 주인이.
// 사람이 주는 물(하루 한 번씩)과는 별개라 같은 날 둘 다 받을 수 있다. 앱을 열 때 tendGarden 트랜잭션이 고용한 날 이후·최근 30일을 하루씩 정산.
// 일당은 일한 날 하루 GARDENER.wage, 코인이 모자라면 그날부터 쉰다. 레벨은 농부와 같은 규칙(일한 날 4일마다).
export const GARDENER = { hire: [40, 90, 150, 220, 300], perHand: 3, wage: 2, maxScan: 30 };   // 한 줄에 한 명(땅을 넓히면 4·5번)
export const maxGardeners = (g) => g.plots.length / GARDENER.perHand;
export const GARDENER_LOOKS = ['', '새내기 정원사', '꽃모자 정원사', '초록 앞치마 정원사', '척척 정원사(하루 두 번 물)', '황금 정원사'];
export const gardenerOfPlot = (i) => Math.floor(i / GARDENER.perHand);
export const gCovered = (g, i) => gardenerOfPlot(i) < g.hands.length;
export function planTendGarden(u, today) {
  const g = gardenOf(u), scare = scareOf(g);
  if (!DAY.test(today) || !g.hands.length) return { ok: false, error: 'none' };
  let coins = Number(u?.coins) || 0, wage = 0, waters = 0, bugs = 0, worked = 0, bloom = 0;
  const plots = g.plots.map((p) => (p ? { ...p } : null)), hands = g.hands.map((h) => ({ ...h })), broke = new Set();
  const start = addDays(today, -(GARDENER.maxScan - 1));
  for (let k = 0; k < GARDENER.maxScan; k++) {
    const d = addDays(start, k);
    hands.forEach((h, hi) => {
      if (broke.has(hi) || (h.from && d < h.from)) return;
      const mine = [];
      for (let i = hi * GARDENER.perHand; i < Math.min(plots.length, (hi + 1) * GARDENER.perHand); i++) {
        const p = plots[i];
        if (!p || (p.gw && p.gw >= d) || p.at > d || stageOf(p) >= 3 || isDead(p, d, scare)) continue;
        mine.push(i);
      }
      if (!mine.length) return;
      const fresh = h.paid !== d;
      if (fresh && coins < GARDENER.wage) { broke.add(hi); return; }
      if (fresh) { coins -= GARDENER.wage; wage += GARDENER.wage; h.paid = d; h.days++; }
      worked++;
      const rate = handRate(handLevel(h));
      for (const i of mine) {
        let p = plots[i];
        if (pestOf(p, d, scare)) { p = { ...p, clr: d }; bugs++; }
        for (let r = 0; r < rate && stageOf(p) < 3; r++) { p = grow(p, d, hash01(`gw|${p.k}|${d}|${r}`), { gw: d }); if (stageOf(p) === 3) bloom++; }
        plots[i] = p; waters++;
      }
    });
  }
  if (!worked && !broke.size) return { ok: false, error: 'idle' };
  return { ok: true, plots, hands, wage, waters, bugs, bloom, broke: broke.size > 0, worked };
}
export const gardenerPrice = (u) => GARDENER.hire[gardenOf(u).hands.length] ?? null;
export function planHireGardener(u, today = '') {
  const g = gardenOf(u), price = GARDENER.hire[g.hands.length];
  if (!u) return { ok: false, error: 'nodata' };
  if (price === undefined || g.hands.length >= maxGardeners(g)) return { ok: false, error: 'max' };
  if ((Number(u.coins) || 0) < price) return { ok: false, error: 'coins' };
  return { ok: true, price, garden: { ...g, hands: [...g.hands, { days: 0, from: DAY.test(today) ? today : '' }] } };
}

export function planLandGarden(u) {
  const g = gardenOf(u), x = planLand(g, 'garden', u?.coins);
  if (!x.ok) return x;
  return { ...x, garden: { ...g, land: x.land, plots: [...g.plots, ...Array(GARDEN.cols).fill(null)] } };
}

// ── 트랜잭션 ──
const readAll = async (tx, docRef) => { const snap = await tx.get(docRef); return snap.exists() ? snap.data() ?? {} : {}; };
const readUser = async (tx, docRef, name) => (await readAll(tx, docRef))[name] ?? null;

export async function buySeed(db, docRef, me, id, n = 1) {
  return runTransaction(db, async (tx) => {
    const u = await readUser(tx, docRef, me), p = planBuySeed(u, id, n);
    if (!p.ok) return p;
    tx.update(docRef, { [`${me}.garden`]: p.garden, [`${me}.coins`]: increment(-p.price) });
    return { ...p, coins: (Number(u.coins) || 0) - p.price };
  });
}
export async function buyGardenDeco(db, docRef, me, id) {
  return runTransaction(db, async (tx) => {
    const u = await readUser(tx, docRef, me), p = planBuyDeco(u, id);
    if (!p.ok) return p;
    tx.update(docRef, { [`${me}.garden`]: p.garden, [`${me}.coins`]: increment(-p.price) });
    return { ...p, coins: (Number(u.coins) || 0) - p.price };
  });
}
export async function plantSeed(db, docRef, me, i, id, today) {
  return runTransaction(db, async (tx) => {
    const p = planPlant(await readUser(tx, docRef, me), i, id, today);
    if (p.ok) tx.update(docRef, { [`${me}.garden`]: p.garden });
    return p;
  });
}
// 내 정원이든 상대 정원이든 — 주인 문서의 garden.plots(요정이 나오면 garden.fairy까지)만 쓴다
export async function waterPlot(db, docRef, owner, who, i, today, opts = {}) {
  return runTransaction(db, async (tx) => {
    const p = planWater(await readUser(tx, docRef, owner), i, who, today, { ownerName: owner, ...opts });
    if (p.ok) tx.update(docRef, { [`${owner}.garden.plots`]: p.plots, ...(p.fairy ? { [`${owner}.garden.fairy`]: today } : {}) });
    return p;
  });
}
export async function rainGarden(db, docRef, owner, today) {
  return runTransaction(db, async (tx) => {
    const p = planRain(await readUser(tx, docRef, owner), today);
    if (p.ok) tx.update(docRef, { [`${owner}.garden.plots`]: p.plots });
    return p;
  });
}
// 벌레 잡기 — 주인 문서 plots + (코인 받으면) 잡은 사람의 garden.pc·coins
export async function catchPest(db, docRef, owner, who, i, today) {
  return runTransaction(db, async (tx) => {
    const all = await readAll(tx, docRef), p = planCatch(all[owner] ?? null, i, who, today, all[who] ?? null, { ownerName: owner });
    if (!p.ok) return p;
    tx.update(docRef, { [`${owner}.garden.plots`]: p.plots, ...(p.coin ? { [`${who}.garden.pc`]: p.pc, [`${who}.coins`]: increment(p.coin) } : {}) });
    return { ...p, coins: (Number(all[who]?.coins) || 0) + p.coin };
  });
}
export async function pullPlot(db, docRef, me, i, today) {
  return runTransaction(db, async (tx) => {
    const p = planPull(await readUser(tx, docRef, me), i, today);
    if (p.ok) tx.update(docRef, { [`${me}.garden`]: p.garden });
    return p;
  });
}
export async function harvestPlot(db, docRef, me, i, { pot = false, today = '', rnd = Math.random() } = {}) {
  return runTransaction(db, async (tx) => {
    const u = await readUser(tx, docRef, me), p = planHarvest(u, i, rnd, { pot, today });
    if (!p.ok) return p;
    tx.update(docRef, { [`${me}.garden`]: p.garden, ...(p.coin ? { [`${me}.coins`]: increment(p.coin) } : {}), ...(p.ownedItems ? { [`${me}.ownedItems`]: p.ownedItems } : {}) });
    return { ...p, coins: (Number(u.coins) || 0) + p.coin };
  });
}
export async function hireGardener(db, docRef, me, today) {
  return runTransaction(db, async (tx) => {
    const u = await readUser(tx, docRef, me), p = planHireGardener(u, today);
    if (!p.ok) return p;
    tx.update(docRef, { [`${me}.garden.hands`]: p.garden.hands, [`${me}.coins`]: increment(-p.price) });
    return { ...p, coins: (Number(u.coins) || 0) - p.price };
  });
}
// 주인이 정원에 들어올 때 — 내 문서의 garden.plots·garden.hands(+일당)만
export async function tendGarden(db, docRef, me, today) {
  return runTransaction(db, async (tx) => {
    const u = await readUser(tx, docRef, me), p = planTendGarden(u, today);
    if (!p.ok) return p;
    tx.update(docRef, { [`${me}.garden.plots`]: p.plots, [`${me}.garden.hands`]: p.hands, ...(p.wage ? { [`${me}.coins`]: increment(-p.wage) } : {}) });
    return { ...p, coins: (Number(u.coins) || 0) - p.wage };
  });
}
export async function catchGuest(db, docRef, me, kind, today) {
  return runTransaction(db, async (tx) => {
    const u = await readUser(tx, docRef, me), p = planGuest(u, kind, today);
    if (!p.ok) return p;
    tx.update(docRef, { [`${me}.garden`]: p.garden, ...(p.coin ? { [`${me}.coins`]: increment(p.coin) } : {}) });
    return { ...p, coins: (Number(u.coins) || 0) + p.coin };
  });
}
export async function buyGardenLand(db, docRef, me) {
  return runTransaction(db, async (tx) => {
    const u = await readUser(tx, docRef, me), p = planLandGarden(u);
    if (!p.ok) return p;
    tx.update(docRef, { [`${me}.garden`]: p.garden, [`${me}.coins`]: increment(-p.price) });
    return { ...p, coins: (Number(u.coins) || 0) - p.price };
  });
}
