// 미션 → 보상 아이템(2026-12-14). 상점에서 안 파는 옷(missionOnly)을 미션을 깨면 받는다.
// 계열(chain)마다 한 번에 한 단계만 열린다: 지금 단계를 깨면 그 보상을 받고 다음 단계가 열린다.
// 목표 숫자는 아래 CHAINS의 goal만 고치면 된다. 진행도는 지금 데이터에서 계산(이미 쌓인 기록도 처음 열 때 반영).
// 연속 출석이 끊기면 단계는 그대로이고 연속 일수만 0부터 다시 센다.
// 저장 <유저>.mission = { step: { streak: 2, harvest: 1, ... } } · <유저>.stat = { ilchon, guest, photo, sched, gift, dishGift, together, togetherDay } — 둘 다 MONEY_KEYS. 받기는 claimMission 트랜잭션(서버 문서로 다시 판정, 같은 단계 두 번 불가).
import { runTransaction } from 'firebase/firestore';
import { addDays } from './farm.js';
import { dexOf } from './dex.js';
import { itemOf } from './hamsterEconomy.js';

// 등급: 1 일반 · 2 고급 · 3 희귀 · 4 전설 (오를수록 화려하고 움직임이 많다 — components/MissionFx.jsx)
export const TIERS = [
  null,
  { name: '일반', c: '#9c8b7a', glow: null },
  { name: '고급', c: '#3fa7e0', glow: '#bfe8ff' },
  { name: '희귀', c: '#a35cf0', glow: '#e2c8ff' },
  { name: '전설', c: '#f0a91c', glow: '#fff1b8' },
];

const sum = (o) => Object.values(o && typeof o === 'object' ? o : {}).reduce((a, n) => a + (Number(n) > 0 ? Math.floor(Number(n)) : 0), 0);
const nat = (v) => (Number(v) > 0 ? Math.floor(Number(v)) : 0);
const stat = (u, k) => nat(u?.stat?.[k]);   // <유저>.stat — 미니홈피·커플 미션 횟수(lib/missionStat.js)
// 연속 출석: 마지막으로 센 날(streakDate)이 어제보다 이전이면 끊긴 것 = 0
export const streakNow = (u, today) => (u?.streakDate && today && u.streakDate >= addDays(today, -1) ? nat(u.streak) : 0);

export const FAMILIES = [
  { id: 'attend', name: '출석', emoji: '📅' },
  { id: 'farm', name: '농장', emoji: '🌾' },
  { id: 'egg', name: '이스터에그', emoji: '🥚' },
  { id: 'home', name: '미니홈피', emoji: '📝' },
  { id: 'couple', name: '커플', emoji: '💞' },
];

// goal(n) = 목표 문구. item = 보상 옷 id(hamsterEconomy.js SHOP_ITEMS, missionOnly)
export const CHAINS = [
  { id: 'streak', fam: 'attend', name: '연속 출석', unit: '일', goal: (n) => `${n}일 연속 출석하기`, count: (u, t) => streakNow(u, t),
    steps: [{ n: 7, tier: 1, item: 'w_m_clock' }, { n: 30, tier: 2, item: 'w_m_moonpj' }, { n: 100, tier: 3, item: 'w_m_meteor' }, { n: 365, tier: 4, item: 'w_m_starcrown' }] },
  { id: 'harvest', fam: 'farm', name: '작물 수확', unit: '번', goal: (n) => `텃밭에서 작물 ${n}번 수확하기`, count: (u) => sum(u?.farm?.got),
    steps: [{ n: 30, tier: 1, item: 'w_m_carrothat' }, { n: 50, tier: 1, item: 'w_m_bunny' }, { n: 100, tier: 2, item: 'w_m_carrotsuit' }, { n: 200, tier: 3, item: 'w_m_goldstraw' }, { n: 300, tier: 4, item: 'w_m_harvestcrown' }] },
  { id: 'bloom', fam: 'farm', name: '꽃 피우기', unit: '송이', goal: (n) => `꽃밭에서 꽃 ${n}송이 수확하기`, count: (u) => sum(u?.garden?.bloomed),
    steps: [{ n: 20, tier: 1, item: 'w_m_sprout' }, { n: 50, tier: 2, item: 'w_m_petal' }, { n: 100, tier: 3, item: 'w_m_butterfly' }] },
  { id: 'raise', fam: 'farm', name: '동물 키우기', unit: '마리', goal: (n) => `목장 동물 ${n}마리 다 키우기`, count: (u) => sum(u?.ranch?.got),
    steps: [{ n: 3, tier: 1, item: 'w_m_chick' }, { n: 10, tier: 2, item: 'w_m_cow' }, { n: 25, tier: 3, item: 'w_m_fleece' }] },
  { id: 'cook', fam: 'farm', name: '요리', unit: '접시', goal: (n) => `주방에서 요리 ${n}접시 만들기`, count: (u) => sum(u?.kitchen?.cooked),
    steps: [{ n: 10, tier: 1, item: 'w_m_chef' }, { n: 30, tier: 2, item: 'w_m_apron' }, { n: 80, tier: 3, item: 'w_m_ladle' }] },
  // 땅 넓히기(텃밭·꽃밭·목장 각 2번) + 창고(2번) + 닭장·외양간(각 2번) = 최대 12
  { id: 'build', fam: 'farm', name: '농장 넓히기', unit: '번', goal: (n) => `땅 넓히기·건물 올리기 ${n}번 하기`,
    count: (u) => nat(u?.farm?.land) + nat(u?.garden?.land) + nat(u?.ranch?.land) + nat(u?.farm?.store) + Math.max(0, nat(u?.ranch?.coop) - 1) + Math.max(0, nat(u?.ranch?.barn) - 1),
    steps: [{ n: 1, tier: 1, item: 'w_m_hardhat' }, { n: 5, tier: 2, item: 'w_m_hammer' }, { n: 10, tier: 3, item: 'w_m_goldboots' }] },
  { id: 'egg', fam: 'egg', name: '이스터에그 찾기', unit: '개', goal: (n) => `이스터에그 ${n}개 찾기`, count: (u) => dexOf(u).eggs.length,
    steps: [{ n: 3, tier: 1, item: 'w_m_detective' }, { n: 8, tier: 2, item: 'w_m_magnifier' }, { n: 14, tier: 3, item: 'w_m_wizard' }, { n: 20, tier: 4, item: 'w_m_ghost' }] },
  // 2차(2026-12-14): 미니홈피·커플. 글·사진·일정·음성 선물 수는 서버에서 세어 stat에 담는다(lib/missionStat.js — 예전 기록도 반영)
  { id: 'ilchon', fam: 'home', name: '일촌평', unit: '개', goal: (n) => `일촌평 ${n}개 남기기`, count: (u) => stat(u, 'ilchon'),
    steps: [{ n: 3, tier: 1, item: 'w_m_quill' }, { n: 15, tier: 2, item: 'w_m_postcap' }, { n: 40, tier: 3, item: 'w_m_letterwings' }] },
  { id: 'guest', fam: 'home', name: '방명록', unit: '개', goal: (n) => `방명록 ${n}개 쓰기`, count: (u) => stat(u, 'guest'),
    steps: [{ n: 3, tier: 1, item: 'w_m_envelope' }, { n: 15, tier: 2, item: 'w_m_postman' }, { n: 40, tier: 3, item: 'w_m_mailbox' }] },
  { id: 'photo', fam: 'home', name: '사진 올리기', unit: '장', goal: (n) => `사진첩에 사진 ${n}장 올리기`, count: (u) => stat(u, 'photo'),
    steps: [{ n: 5, tier: 1, item: 'w_m_camera' }, { n: 20, tier: 2, item: 'w_m_filmglass' }, { n: 50, tier: 3, item: 'w_m_polaroid' }, { n: 100, tier: 4, item: 'w_m_aurora' }] },
  { id: 'sched', fam: 'couple', name: '캘린더 일정', unit: '개', goal: (n) => `캘린더에 일정 ${n}개 등록하기`, count: (u) => stat(u, 'sched'),
    steps: [{ n: 5, tier: 1, item: 'w_m_diary' }, { n: 20, tier: 2, item: 'w_m_ddayband' }, { n: 50, tier: 3, item: 'w_m_constellation' }] },
  { id: 'together', fam: 'couple', name: '같은 날 출석', unit: '일', goal: (n) => `둘 다 같은 날 출석하기 ${n}번`, count: (u) => stat(u, 'together'),
    steps: [{ n: 3, tier: 1, item: 'w_m_heartpin' }, { n: 14, tier: 2, item: 'w_m_coupletee' }, { n: 50, tier: 3, item: 'w_m_heartwings' }, { n: 100, tier: 4, item: 'w_m_veil' }] },
  { id: 'gift', fam: 'couple', name: '선물', unit: '번', goal: (n) => `목소리 선물·요리 선물 ${n}번 보내기`, count: (u) => stat(u, 'gift') + stat(u, 'dishGift'),
    steps: [{ n: 3, tier: 1, item: 'w_m_giftbox' }, { n: 10, tier: 2, item: 'w_m_ribbondress' }, { n: 30, tier: 3, item: 'w_m_cupid' }] },
];
export const chainOf = (id) => CHAINS.find((c) => c.id === id) ?? null;
// 보상 아이템 → { chain, step, tier }
export const REWARD_OF = Object.fromEntries(CHAINS.flatMap((c) => c.steps.map((s, i) => [s.item, { chain: c.id, i, tier: s.tier, n: s.n }])));
export const tierOfItem = (id) => REWARD_OF[id]?.tier ?? 0;
export const MISSION_ITEM_IDS = Object.keys(REWARD_OF);
// 입고 있는 옷 중 가장 높은 미션 등급과 그 옷 색(미니룸 햄찌 장식 — components/MissionFx.jsx)
export function fxOfOutfit(outfit) {
  let tier = 0, color = null;
  for (const id of Object.values(outfit ?? {})) { const t = tierOfItem(id); if (t > tier) { tier = t; color = itemOf(id)?.tone ?? null; } }
  return { tier, color };
}

export const missionOf = (u) => {
  const st = u?.mission?.step ?? {};
  return { step: Object.fromEntries(CHAINS.map((c) => [c.id, Math.min(c.steps.length, nat(st[c.id]))])) };
};
// 계열 하나의 지금 상태: i = 지금 단계(다 깨면 steps.length), cur = 지금 단계, have = 진행 수
export function chainState(c, u, today) {
  const i = missionOf(u).step[c.id], have = c.count(u, today), cur = c.steps[i] ?? null;
  return { i, cur, have, done: !cur, ready: !!cur && have >= cur.n };
}
// 지금 받을 수 있는 계열들(CHAINS 순서)
export const readyChains = (u, today) => CHAINS.filter((c) => chainState(c, u, today).ready).map((c) => c.id);

// 받기(순수) — 계열 하나의 지금 단계
export function planMission(u, chainId, today) {
  const c = chainOf(chainId); if (!c) return { ok: false, error: 'unknown' };
  const s = chainState(c, u, today);
  if (s.done) return { ok: false, error: 'done' };
  if (!s.ready) return { ok: false, error: 'not_yet' };
  const owned = Array.isArray(u?.ownedItems) ? u.ownedItems : [];
  return { ok: true, chain: c.id, step: s.i, reward: s.cur, mission: { step: { ...missionOf(u).step, [c.id]: s.i + 1 } }, ownedItems: owned.includes(s.cur.item) ? owned : [...owned, s.cur.item] };
}
export async function claimMission(db, docRef, me, chainId, today) {
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(docRef), all = snap.exists() ? snap.data() : {};
    const p = planMission(all[me] ?? null, chainId, today);
    if (!p.ok) return p;
    tx.update(docRef, { [`${me}.mission`]: p.mission, [`${me}.ownedItems`]: p.ownedItems });
    return p;
  });
}
