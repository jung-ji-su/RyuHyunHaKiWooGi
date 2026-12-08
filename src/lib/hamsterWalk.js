// 햄찌 산책 마을(2026-12-09) — 작은 마을 지도에서 데이트 장소를 골라 햄찌를 데려가고, 그곳에서 기념사진을 찍어 사진첩에 남긴다.
// 코인: 하루 첫 산책 +3, 처음 가 보는 장소 +5(장소 도장). 판정·저장은 recordWalk 트랜잭션 하나(내 문서의 walk·coins만).
// 저장 <유저>.walk = { day, paid(오늘 산책 코인 받음), n: { [장소]: 간 횟수 }, photos(찍은 사진 수) } — MONEY_KEYS.
import { runTransaction, increment } from 'firebase/firestore';

// x·y = 지도 위 자리(비율). 집은 아래 가운데
export const PLACES = [
  { id: 'park', name: '공원', emoji: '🌳', x: 0.2, y: 0.34, line: '잔디밭에서 뒹굴뒹굴' },
  { id: 'cafe', name: '카페', emoji: '☕', x: 0.74, y: 0.3, line: '달달한 라떼 한 잔' },
  { id: 'fair', name: '놀이공원', emoji: '🎡', x: 0.5, y: 0.5, line: '관람차 꼭대기에서' },
  { id: 'sakura', name: '벚꽃길', emoji: '🌸', x: 0.2, y: 0.7, line: '꽃잎 맞으며 걷기' },
  { id: 'beach', name: '바닷가', emoji: '🏖️', x: 0.8, y: 0.72, line: '파도 소리 들으며' },
  { id: 'hill', name: '별빛 언덕', emoji: '🌙', x: 0.48, y: 0.13, line: '별 보러 가자' },
];
export const HOME = { x: 0.5, y: 0.9 };
export const WALK = { coin: 3, firstCoin: 5 };
export const placeOf = (id) => PLACES.find((p) => p.id === id) ?? null;

export const walkOf = (u) => {
  const w = u?.walk ?? {};
  const n = {};
  for (const p of PLACES) { const v = Math.floor(Number(w.n?.[p.id]) || 0); if (v > 0) n[p.id] = v; }
  return { day: typeof w.day === 'string' ? w.day : '', paid: !!w.paid, n, photos: Math.max(0, Math.floor(Number(w.photos) || 0)) };
};
export const visitedPlaces = (u) => Object.keys(walkOf(u).n);

// 산책 기록(순수). 사진 = 기념사진을 저장했을 때(횟수만 센다)
export function planWalk(u, placeId, today, photo = false) {
  if (!placeOf(placeId)) return { ok: false, error: 'place' };
  if (!u || u.isDead || !(Number(u.stage) > 0)) return { ok: false, error: 'pet' };
  const w = walkOf(u), first = !w.n[placeId] && !photo;
  const newDay = w.day !== today;
  const daily = !photo && (newDay || !w.paid);
  const coin = (daily ? WALK.coin : 0) + (first ? WALK.firstCoin : 0);
  const walk = {
    day: today, paid: daily ? true : newDay ? false : w.paid,
    n: photo ? w.n : { ...w.n, [placeId]: (w.n[placeId] ?? 0) + 1 },
    photos: w.photos + (photo ? 1 : 0),
  };
  return { ok: true, coin, first, daily, walk };
}

export async function recordWalk(db, docRef, me, placeId, today, photo = false) {
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(docRef);
    const u = snap.exists() ? snap.data()?.[me] : null;
    const p = planWalk(u, placeId, today, photo);
    if (!p.ok) return p;
    tx.update(docRef, { [`${me}.walk`]: p.walk, ...(p.coin ? { [`${me}.coins`]: increment(p.coin) } : {}) });
    return { ...p, coins: (Number(u?.coins) || 0) + p.coin };
  });
}

// 사진 한쪽 아래 날짜 도장 "2026.12.09"
export const stampDate = (today) => String(today || '').replace(/-/g, '.');
