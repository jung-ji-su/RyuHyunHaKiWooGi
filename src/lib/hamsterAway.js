// 햄찌 놀러 보내기(2026-12-08) — 내 메인 햄찌를 상대 미니홈피에 보내 두고, 데려올 때까지 거기서 지낸다. 실시간 동기화는 없다(열 때 읽은 값).
//
// 저장(커플 문서 couple_tamagotchi/jisu_hyunha, 둘 다 MONEY_KEYS라 통째 저장에서 빠진다):
//  - <나>.away = { to, at } | null    내 햄찌가 놀러 간 곳(상대 이름)과 보낸 시각. 내 문서의 이 한 필드만 쓴다(상대 문서는 안 건드림).
//  - <나>.playCoin = { day }          오늘 손님 햄찌와 같이 놀아서 코인을 받았는지(하루 1번, 트랜잭션)
// 놀러 간 동안: 내 미니룸에선 메인 햄찌가 안 보이고(입양 햄찌는 집에 남음) 돌봄 버튼 대신 [데려오기]. 상대 미니룸엔 손님으로 돌아다닌다.
// 같이 놀기(뽀뽀·춤·술래잡기)는 화면 연출 + 하루 첫 번에 노는 사람에게 코인 PLAY.coin.
import { runTransaction, increment } from 'firebase/firestore';
import { coinsOf } from './hamsterEconomy.js';

// 같이 놀기 코인(2026-12-08 개편): 뽀뽀·춤·술래잡기 한 번마다 chance 확률로 1~max코인, 하루 cap까지(예전 '하루 첫 놀이 3코인'은 없앴다)
export const PLAY = { chance: 0.1, max: 3, cap: 10 };
export const DUO = [
  { k: 'kiss', emoji: '💕', label: '뽀뽀하기' },
  { k: 'dance', emoji: '🎶', label: '같이 춤추기' },
  { k: 'tag', emoji: '🏃', label: '술래잡기' },
];
export const DUO_KEYS = DUO.map((d) => d.k);

// 놀러 가 있는 곳(없으면 null). users에 없는 이름·자기 자신은 무시(깨진 값이면 집에 있는 것으로 본다)
export function awayTo(u, me, users) {
  const to = u?.away?.to;
  return typeof to === 'string' && to !== me && (!users || users.includes(to)) ? to : null;
}

// 보낼 수 있나 — 알(0단계)·죽은 햄찌는 못 간다. 이미 가 있으면 그대로 성공(멱등)
export function planSend(u, me, to, now, users) {
  if (!u) return { ok: false, error: 'nodata' };
  if (!to || to === me || (users && !users.includes(to))) return { ok: false, error: 'who' };
  if (u.isDead || (Number(u.health) || 0) <= 0) return { ok: false, error: 'dead' };
  if (!(Number(u.stage) > 0)) return { ok: false, error: 'egg' };
  if (awayTo(u, me, users) === to) return { ok: true, away: u.away, same: true };
  return { ok: true, away: { to, at: now } };
}

export async function sendHamster(db, docRef, me, to, users, now = Date.now()) {
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(docRef);
    const u = snap.exists() ? snap.data()?.[me] : null;
    const p = planSend(u, me, to, now, users);
    if (!p.ok) return p;
    if (!p.same) tx.update(docRef, { [`${me}.away`]: p.away });
    return p;
  });
}

// 데려오기 — 내 필드 하나만 비운다(이미 집이면 아무것도 안 씀)
export async function bringHome(db, docRef, me) {
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(docRef);
    const u = snap.exists() ? snap.data()?.[me] : null;
    if (!u?.away) return { ok: true, same: true };
    tx.update(docRef, { [`${me}.away`]: null });
    return { ok: true };
  });
}

// 같이 놀기 코인(노는 사람 각자). roll = 0~1 난수 하나: roll < chance면 당첨, 코인 = 1 + floor(roll/chance × max)(1~max), 하루 cap을 넘지 않게 자른다.
// playCoin = { day, n }(오늘 받은 놀이 코인 합). 예전 값 { day }만 있으면 n = 0으로 본다. 꽝이면 아무것도 쓰지 않는다.
export const playCoinToday = (u, today) => (u?.playCoin?.day === today && Number.isFinite(u.playCoin.n) ? Math.max(0, u.playCoin.n) : 0);
export function planPlayCoin(u, today, roll) {
  if (!u) return { ok: false, error: 'nodata' };
  const n = playCoinToday(u, today);
  if (n >= PLAY.cap) return { ok: false, error: 'cap' };
  const r = Number.isFinite(roll) ? Math.min(Math.max(roll, 0), 0.999999) : 1;
  if (r >= PLAY.chance) return { ok: true, coin: 0 };
  const coin = Math.min(1 + Math.floor((r / PLAY.chance) * PLAY.max), PLAY.max, PLAY.cap - n);
  return { ok: true, coin, playCoin: { day: today, n: n + coin } };
}
export async function rewardPlay(db, docRef, me, today, roll = Math.random()) {
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(docRef);
    const u = snap.exists() ? snap.data()?.[me] : null;
    const p = planPlayCoin(u, today, roll);
    if (!p.ok || !p.coin) return p;
    tx.update(docRef, { [`${me}.coins`]: increment(p.coin), [`${me}.playCoin`]: p.playCoin });
    return { ok: true, coin: p.coin, playCoin: p.playCoin, coins: coinsOf(u) + p.coin };
  });
}
