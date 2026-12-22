// 햄찌 도감·업적(2026-12-09) — 모은 옷·가구, 아기 털색, 산책 도장, 이스터에그가 도감을 채운다.
// "찾음"은 대부분 지금 데이터에서 계산한다(산 것 = ownedItems, 털색 = 두 집의 아기, 도장 = walk.n). 이스터에그만 따로 기록(<유저>.dex.eggs).
// 보상: 분야마다 절반 → 칭호 + 10코인, 전부 → 칭호 + 50코인. 다섯 분야를 다 채우면 '전설의 수집가' + 황금 햄찌 트로피(상점에 없는 물건).
// 받기는 claimDex 트랜잭션이 서버 문서로 진행도를 다시 계산해서 판정한다(같은 보상 두 번 불가, 동시 안전).
// 저장 <유저>.dex = { eggs: [], got: { 'wear:half': 1, ... }, title: '' } — MONEY_KEYS.
import { runTransaction, increment } from 'firebase/firestore';
import { SHOP_ITEMS } from './hamsterEconomy.js';
import { furOf, furName, FUR_DEX } from './hamsterFur.js';
import { PLACES } from './hamsterWalk.js';
import { SEED_IDS, HYBRID_IDS } from './garden.js';
import { VEG_IDS } from './farm.js';
import { ANIMALS } from './ranch.js';
import { RECIPES } from './kitchen.js';
import { VISITORS } from './crossroad.js';
const RECIPE_IDS = RECIPES.map((r) => r.id);
const ANIMAL_PROD = Object.fromEntries(ANIMALS.map((a) => [a.id, [a.prod, a.meat]]));   // 다 키워야 나오는 것
const ANIMAL_GROW = Object.fromEntries(ANIMALS.map((a) => [a.id, a.grow]));

export const EGGS = [
  { id: 'pout', emoji: '💢', name: '삐짐', how: '내 햄찌를 빠르게 세 번 톡톡톡' },
  { id: 'flop', emoji: '🫠', name: '철퍼덕', how: '햄찌를 꾹 누르고 있기' },
  { id: 'stink', emoji: '🤢', name: '으윽 냄새', how: '똥이 잔뜩 쌓였을 때' },
  { id: 'window', emoji: '✨', name: '창밖 구경', how: '창문을 톡' },
  { id: 'fix', emoji: '🖼️', name: '영차 액자', how: '액자를 톡 — 삐뚤어지면 햄찌가 고쳐요' },
  { id: 'broke', emoji: '👛', name: '텅 빈 지갑', how: '코인이 0개일 때' },
  { id: 'snug', emoji: '💗', name: '꽁냥꽁냥', how: '햄찌끼리 가까이 있을 때' },
  { id: 'bob', emoji: '🎵', name: '고개 까딱', how: 'BGM을 틀어 두기' },
  { id: 'yawn', emoji: '🥱', name: '안 자?', how: '밤 12시~새벽 3시에 놀러 오기' },
  { id: 'strike', emoji: '✊', name: '청소부 파업', how: '청소부를 다섯 번 연달아 톡' },
  // 2차(2026-12-12) — 이미 '비밀 탐정'(전부)을 받은 사람은 그대로, 새 것은 도감만 채운다(추가 보상 없음)
  { id: 'dizzy', emoji: '💫', name: '어지러워', how: '폰을 세게 흔들기' },
  { id: 'owl', emoji: '🦉', name: '올빼미', how: '새벽 3~5시에 놀러 오기' },
  { id: 'full', emoji: '🍚', name: '배불뚝이', how: '밥·간식 버튼을 연달아 다섯 번' },
  { id: 'tired', emoji: '🥵', name: '쳇바퀴 마라톤', how: '쳇바퀴 타는 햄찌를 계속 톡톡' },
  { id: 'sleeptalk', emoji: '💤', name: '잠꼬대', how: '잠든 햄찌를 톡' },
  { id: 'snow', emoji: '❄️', name: '눈 구경', how: '크리스마스에 벽 모서리 리스를 톡' },
  { id: 'ignore', emoji: '🙈', name: '똥 부자', how: '똥을 다섯 개 넘게 쌓아 두기' },
  { id: 'five', emoji: '✋', name: '하이파이브', how: '두 햄찌를 동시에 누르기' },
  { id: 'party', emoji: '🎉', name: '기념일 축하', how: '기념일에 놀러 오기' },
  { id: 'knock', emoji: '🚪', name: '똑똑 누구세요', how: '햄찌가 집에 들어가 있을 때 집을 톡톡톡' },
];
export const EGG_IDS = EGGS.map((e) => e.id);

const DECO_CATS = ['object', 'skin'];   // 가구(물건)와 집·쳇바퀴·침대 모양. 벽지·바닥·문·창밖은 '모으는 것'보다 '고르는 것'이라 뺐다
const DECO_SKIP = ['gold_key', 'dex_trophy', 'badge_horror', 'badge_park', 'badge_train', 'badge_osteria', 'badge_beacon'];
export const DEX_CATS = [
  { id: 'wear', name: '옷장', emoji: '👗', titles: ['멋쟁이 햄찌', '패션왕 햄찌'] },
  { id: 'deco', name: '가구', emoji: '🛋️', titles: ['꾸미기 새내기', '인테리어 장인'] },
  { id: 'fur', name: '아기 털색', emoji: '🎨', titles: ['털색 탐험가', '무지개 육아왕'] },
  { id: 'walk', name: '산책 도장', emoji: '🐾', titles: ['동네 산책러', '마을 여행가'] },
  { id: 'flower', name: '꽃', emoji: '🌷', titles: ['새싹 정원사', '꽃박사 햄찌'] },   // 2026-12-09 정원: 피워서 수확한 꽃(garden.bloomed)
  { id: 'rare', name: '특별한 꽃', emoji: '✨', titles: ['신기한 꽃 발견', '전설의 원예가'] },   // 2026-12-09 정원 2차: 교배 품종 4 + 황금꽃 + 거대꽃
  { id: 'veg', name: '채소', emoji: '🥕', titles: ['텃밭 새내기', '채소 박사'] },   // 1.0.264 농장: 수확한 채소(farm.got, 옛 기록 없으면 창고에 있는 것)
  { id: 'animal', name: '동물', emoji: '🐄', titles: ['꼬마 목동', '목장 주인'] },   // 다 키운 동물(ranch.got, 옛 기록 없으면 우리의 다 큰 동물·창고의 생산물·고기)
  { id: 'dish', name: '요리', emoji: '🍳', titles: ['꼬마 요리사', '햄찌 셰프'] },   // 만든 요리(kitchen.cooked)
  { id: 'visitor', name: '방문객', emoji: '🦊', titles: ['길손 친구', '숲속 인기쟁이'] },   // 1.0.266 농장 갈림길: 눌러서 만난 길손(road.met). 밤·아침에만 오는 손님도 있다
  { id: 'egg', name: '이스터에그', emoji: '🥚', titles: ['호기심 햄찌', '비밀 탐정'] },
];
export const DEX_TIERS = [{ key: 'half', at: 0.5, coin: 10 }, { key: 'full', at: 1, coin: 50 }];
export const MASTER = { title: '전설의 수집가', item: 'dex_trophy', coin: 100 };

// 분야별 전체 목록(id) — 판매 끝(retired)·특별 물건은 뺀다. 시즌 한정은 넣는다(철이 오면 살 수 있으니)
export const dexList = (cat) => {
  if (cat === 'wear') return SHOP_ITEMS.filter((i) => i.cat === 'wear' && !i.retired && !i.dexOnly && !i.missionOnly).map((i) => i.id);
  if (cat === 'deco') return SHOP_ITEMS.filter((i) => DECO_CATS.includes(i.cat) && !i.retired && !i.free && !i.builtin && !i.dexOnly && !i.gardenOnly && !DECO_SKIP.includes(i.id)).map((i) => i.id);
  if (cat === 'fur') return [...FUR_DEX];
  if (cat === 'walk') return PLACES.map((p) => p.id);
  if (cat === 'flower') return [...SEED_IDS];
  if (cat === 'rare') return [...HYBRID_IDS, 'mut:gold', 'mut:giant'];
  if (cat === 'veg') return [...VEG_IDS];
  if (cat === 'animal') return Object.keys(ANIMAL_PROD);
  if (cat === 'dish') return [...RECIPE_IDS];
  if (cat === 'visitor') return VISITORS.map((v) => v.id);
  if (cat === 'egg') return [...EGG_IDS];
  return [];
};

export const dexOf = (u) => {
  const d = u?.dex ?? {};
  return {
    eggs: Array.isArray(d.eggs) ? d.eggs.filter((e) => EGG_IDS.includes(e)) : [],
    got: d.got && typeof d.got === 'object' ? d.got : {},
    title: typeof d.title === 'string' ? d.title : '',
  };
};

// 두 집의 아기(태어난 아기 + 입양 아기) 털색 이름
export const furFound = (u, pu) => {
  const s = new Set();
  for (const p of [...(Array.isArray(u?.pets) ? u.pets : []), ...(Array.isArray(pu?.pets) ? pu.pets : [])]) { const f = furOf(p); const n = f && furName(f.c); if (n && FUR_DEX.includes(n)) s.add(n); }
  return [...s];
};

// 찾은 것(id 목록) — u = 나, pu = 상대(털색은 두 집 아기를 같이 센다)
export function dexFound(cat, u, pu = null) {
  const list = dexList(cat), owned = Array.isArray(u?.ownedItems) ? u.ownedItems : [];
  if (cat === 'wear' || cat === 'deco') return list.filter((id) => owned.includes(id));
  if (cat === 'fur') return furFound(u, pu);
  if (cat === 'walk') return list.filter((id) => Number(u?.walk?.n?.[id]) > 0);
  if (cat === 'flower') return list.filter((id) => Number(u?.garden?.bloomed?.[id]) > 0);
  if (cat === 'rare') return list.filter((id) => (id.startsWith('mut:') ? Number(u?.garden?.mut?.[id.slice(4)]) : Number(u?.garden?.bloomed?.[id])) > 0);
  const n = (o, id) => Number(o?.[id]) > 0, inv = u?.farm?.inv;
  if (cat === 'veg') return list.filter((id) => n(u?.farm?.got, id) || n(inv, id));
  if (cat === 'animal') {
    const pens = Array.isArray(u?.ranch?.pens) ? u.ranch.pens : [];
    return list.filter((id) => n(u?.ranch?.got, id) || ANIMAL_PROD[id].some((g) => n(inv, g)) || pens.some((a) => a?.id === id && Number(a.n) >= ANIMAL_GROW[id]));
  }
  if (cat === 'dish') return list.filter((id) => n(u?.kitchen?.cooked, id) || n(u?.kitchen?.dishes, id));
  if (cat === 'visitor') { const met = Array.isArray(u?.road?.met) ? u.road.met : []; return list.filter((id) => met.includes(id)); }
  if (cat === 'egg') return dexOf(u).eggs;
  return [];
}
export const dexProgress = (cat, u, pu = null) => { const total = dexList(cat).length, n = dexFound(cat, u, pu).length; return { n, total, ratio: total ? n / total : 0 }; };

// 받을 수 있는 보상 목록 [{ key: 'wear:half', cat, tier, title, coin }]
export function claimable(u, pu = null) {
  const got = dexOf(u).got, out = [];
  for (const c of DEX_CATS) {
    const pr = dexProgress(c.id, u, pu);
    DEX_TIERS.forEach((t, i) => { const key = `${c.id}:${t.key}`; if (!got[key] && pr.ratio >= t.at) out.push({ key, cat: c.id, tier: t.key, title: c.titles[i], coin: t.coin }); });
  }
  if (!got.master && DEX_CATS.every((c) => got[`${c.id}:full`] || dexProgress(c.id, u, pu).ratio >= 1)) out.push({ key: 'master', cat: 'master', tier: 'master', title: MASTER.title, coin: MASTER.coin, item: MASTER.item });
  return out;
}
// 얻은 칭호
export const titlesOf = (u) => {
  const got = dexOf(u).got, out = [];
  for (const c of DEX_CATS) DEX_TIERS.forEach((t, i) => { if (got[`${c.id}:${t.key}`]) out.push(c.titles[i]); });
  if (got.master) out.push(MASTER.title);
  return out;
};
export const shownTitle = (u) => { const t = dexOf(u).title; return t && titlesOf(u).includes(t) ? t : ''; };

// 보상 받기(순수) — key 하나
export function planClaim(u, pu, key) {
  const c = claimable(u, pu).find((x) => x.key === key);
  if (!c) return { ok: false, error: dexOf(u).got[key] ? 'done' : 'not_yet' };
  const d = dexOf(u), owned = Array.isArray(u?.ownedItems) ? u.ownedItems : [];
  const dex = { ...d, got: { ...d.got, [key]: 1 }, title: d.title || c.title };
  return { ok: true, claim: c, dex, ownedItems: c.item && !owned.includes(c.item) ? [...owned, c.item] : null };
}
export async function claimDex(db, docRef, me, partner, key) {
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(docRef), all = snap.exists() ? snap.data() : {};
    const u = all[me] ?? null, p = planClaim(u, all[partner] ?? null, key);
    if (!p.ok) return p;
    tx.update(docRef, { [`${me}.dex`]: p.dex, [`${me}.coins`]: increment(p.claim.coin), ...(p.ownedItems ? { [`${me}.ownedItems`]: p.ownedItems } : {}) });
    return { ...p, coins: (Number(u?.coins) || 0) + p.claim.coin };
  });
}

// 이스터에그 기록(순수) — 새로 찾았을 때만 eggs가 바뀐다
export const planEgg = (u, id) => (!EGG_IDS.includes(id) || dexOf(u).eggs.includes(id) ? null : [...dexOf(u).eggs, id]);
