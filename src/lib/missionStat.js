// 미니홈피·커플 미션 횟수(2026-12-14) — <유저>.stat = { ilchon, guest, photo, sched, gift, dishGift, together, togetherDay } (MONEY_KEYS)
// 글·사진·일정·목소리 선물은 따로 세지 않고 서버에서 직접 센다(getCountFromServer, 필드 하나 조건이라 인덱스 불필요) — 예전에 쓴 것도 처음 열 때 반영된다.
// 센 값이 저장된 값보다 클 때만 그 필드를 쓴다(줄지 않음 — 글을 지워도 깬 미션은 그대로). 요리 선물은 giftDish 트랜잭션이 dishGift를 +1.
// 같은 날 출석(together): 둘 다 오늘 미니룸에서 뭐라도 한 날(streakDate === 오늘) 하루 1번 +1 — 그걸 본 사람이 자기 stat만 쓴다.
import { collection, query, where, getCountFromServer, updateDoc, increment } from 'firebase/firestore';
import { GIFT } from './voiceGift.js';

export const RECOUNT_EVENT = 'mission-recount';
export const askRecount = () => { try { window.dispatchEvent(new Event(RECOUNT_EVENT)); } catch { /* 서버 환경 */ } };

const cnt = (q) => getCountFromServer(q).then((s) => s.data().count).catch((e) => { console.error('미션 횟수 세기 오류:', e); return null; });
export async function countStats(db, me, other) {
  const [ilchon, guest, p1, p2, sched, gift] = await Promise.all([
    cnt(query(collection(db, 'minihome', other, 'ilchon'), where('from', '==', me))),
    cnt(query(collection(db, 'minihome', other, 'guestbook'), where('from', '==', me))),
    cnt(query(collection(db, 'minihome', me, 'photos'), where('by', '==', me))),
    cnt(query(collection(db, 'minihome', other, 'photos'), where('by', '==', me))),
    cnt(query(collection(db, 'schedules'), where('writer', '==', me))),
    cnt(query(collection(db, GIFT.coll), where('from', '==', me))),
  ]);
  return { ilchon, guest, photo: p1 == null || p2 == null ? null : p1 + p2, sched, gift };
}
// 저장할 것(순수): 센 값이 더 큰 필드만
export function planStats(u, counted) {
  const cur = u?.stat ?? {}, out = {};
  for (const [k, v] of Object.entries(counted)) if (Number.isInteger(v) && v > (Number(cur[k]) || 0)) out[k] = v;
  return out;
}
export async function syncStats(db, docRef, me, other, u) {
  const up = planStats(u, await countStats(db, me, other));
  if (!Object.keys(up).length) return null;
  await updateDoc(docRef, Object.fromEntries(Object.entries(up).map(([k, v]) => [`${me}.stat.${k}`, v])));
  return up;
}
// 같은 날 출석(순수): 둘 다 오늘 했고 아직 오늘 안 셌으면 true
export const togetherDue = (u, pu, today) => !!today && u?.streakDate === today && pu?.streakDate === today && u?.stat?.togetherDay !== today;
export async function markTogether(db, docRef, me, today) {
  await updateDoc(docRef, { [`${me}.stat.together`]: increment(1), [`${me}.stat.togetherDay`]: today });
}
