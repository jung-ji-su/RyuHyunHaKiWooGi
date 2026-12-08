// 햄찌 오락실(2026-12-08) — 미니룸 오락기를 누르면 미니게임. 게임 화면은 components/ArcadeDialog.jsx.
//
// 코인: 게임 점수 → 코인(한 판 최대 perPlay), 모든 게임 합쳐 하루 cap(=10, 같이 놀기 코인과 같은 기준)까지. 꼭 트랜잭션.
// 저장(커플 문서 couple_tamagotchi/jisu_hyunha, 전부 MONEY_KEYS라 통째 저장에서 빠진다 — 내 문서의 이 필드들만 쓴다):
//  - <나>.gameCoin  = { day, n }            오늘 게임으로 받은 코인 합
//  - <나>.arcadeBest = { [게임]: 최고 점수 }
//  - <나>.duel      = { day, score }        오늘 씨앗 먹기 대결 기록(하루 한 판). 상대 기록은 상대 문서의 duel을 읽기만 한다
//  - <나>.duelWin   = day                   오늘 대결 승리 보너스를 받았나(이긴 사람이 자기 문서에만 쓴다)
// 점수는 기기에서 계산해 보낸다(둘뿐인 앱이라 허용). 대신 게임별 최대 점수로 잘라서 코인이 부풀지 않게 한다.
import { runTransaction, increment } from 'firebase/firestore';
import { coinsOf } from './hamsterEconomy.js';

export const ARCADE = { cap: 10, duelWin: 2, duelMin: 15, duelSecs: 10 };
export const GAMES = [
  { id: 'seed', emoji: '🌻', name: '해바라기씨 받기', desc: '떨어지는 씨앗을 받아요. 황금씨는 +30, 똥은 피하세요!', secs: 30, coinPer: 150, perPlay: 3, maxScore: 2000 },
  { id: 'run', emoji: '🏃', name: '쳇바퀴 달리기', desc: '화면을 톡 눌러 점프! 돌과 똥을 넘으며 멀리 달려요.', secs: 0, coinPer: 250, perPlay: 3, maxScore: 5000 },
  { id: 'memory', emoji: '🃏', name: '햄찌 짝꿍 카드', desc: '같은 그림 두 장을 찾아요. 빠를수록, 덜 틀릴수록 점수가 높아요.', secs: 0, coinPer: 300, perPlay: 3, maxScore: 1000 },
  { id: 'duel', emoji: '🥜', name: '씨앗 먹기 대결', desc: '10초 동안 연타해서 씨앗을 먹어요. 하루 한 판, 상대 기록과 겨뤄요!', secs: 10, coinPer: 0, perPlay: 1, maxScore: 200, duo: true },
];
export const GAME = Object.fromEntries(GAMES.map((g) => [g.id, g]));

export const gameCoinToday = (u, today) => (u?.gameCoin?.day === today && Number.isFinite(u.gameCoin.n) ? Math.max(0, u.gameCoin.n) : 0);
export const bestOf = (u, id) => (Number.isFinite(u?.arcadeBest?.[id]) ? u.arcadeBest[id] : 0);
export const duelOf = (u, today) => (u?.duel?.day === today && Number.isFinite(u.duel.score) ? u.duel.score : null);
export const cleanScore = (id, score) => {
  const g = GAME[id]; if (!g) return null;
  const n = Math.floor(Number(score));
  return Number.isFinite(n) ? Math.min(Math.max(n, 0), g.maxScore) : null;
};
// 한 판 점수 → 코인(하루 cap까지). 대결은 기준 이상(duelMin) 먹으면 참가 코인 1.
export function coinForScore(id, score) {
  const g = GAME[id]; if (!g) return 0;
  if (id === 'duel') return score >= ARCADE.duelMin ? 1 : 0;
  return Math.min(Math.floor(score / g.coinPer), g.perPlay);
}

// 한 판 기록 — 코인·최고 점수(대결이면 오늘 기록도). 순수 함수(테스트용)
export function planGame(u, today, id, rawScore) {
  if (!u) return { ok: false, error: 'nodata' };
  const g = GAME[id]; if (!g) return { ok: false, error: 'game' };
  const score = cleanScore(id, rawScore); if (score == null) return { ok: false, error: 'score' };
  if (id === 'duel' && duelOf(u, today) != null) return { ok: false, error: 'done' };
  const n = gameCoinToday(u, today);
  const coin = Math.max(0, Math.min(coinForScore(id, score), ARCADE.cap - n));
  const best = Math.max(bestOf(u, id), score);
  const patch = { [`arcadeBest.${id}`]: best };
  if (coin > 0) { patch.coins = coin; patch.gameCoin = { day: today, n: n + coin }; }
  if (id === 'duel') patch.duel = { day: today, score };
  return { ok: true, score, coin, best, newBest: score > bestOf(u, id), capped: n + coin >= ARCADE.cap, gameCoin: coin > 0 ? patch.gameCoin : u.gameCoin ?? null, patch };
}
export async function recordGame(db, docRef, me, today, id, score) {
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(docRef);
    const u = snap.exists() ? snap.data()?.[me] : null;
    const p = planGame(u, today, id, score);
    if (!p.ok) return p;
    const up = { [`${me}.arcadeBest.${id}`]: p.best };
    if (p.coin > 0) { up[`${me}.coins`] = increment(p.coin); up[`${me}.gameCoin`] = p.patch.gameCoin; }
    if (id === 'duel') up[`${me}.duel`] = p.patch.duel;
    tx.update(docRef, up);
    return { ...p, coins: coinsOf(u) + p.coin, arcadeBest: { ...(u.arcadeBest ?? {}), [id]: p.best } };
  });
}

// 대결 결과 — 둘 다 오늘 기록이 있을 때만. 'win' | 'lose' | 'tie' | 'wait'(상대 아직) | 'none'(나 아직)
export function duelResult(me, other, today) {
  const a = duelOf(me, today), b = duelOf(other, today);
  if (a == null) return 'none';
  if (b == null) return 'wait';
  return a > b ? 'win' : a < b ? 'lose' : 'tie';
}
// 이긴 사람이 보너스를 가져간다(내 문서만, 하루 한 번, 하루 cap 안에서). 상대 기록은 트랜잭션 안에서 다시 읽어 판정한다.
export function planDuelWin(u, o, today) {
  if (!u) return { ok: false, error: 'nodata' };
  if (u.duelWin === today) return { ok: false, error: 'done' };
  if (duelResult(u, o, today) !== 'win') return { ok: false, error: 'notwin' };
  const n = gameCoinToday(u, today);
  const coin = Math.max(0, Math.min(ARCADE.duelWin, ARCADE.cap - n));
  return { ok: true, coin, gameCoin: { day: today, n: n + coin } };
}
export async function claimDuelWin(db, docRef, me, other, today) {
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(docRef);
    const d = snap.exists() ? snap.data() : {};
    const u = d[me] ?? null;
    const p = planDuelWin(u, d[other] ?? null, today);
    if (!p.ok) return p;
    const up = { [`${me}.duelWin`]: today };
    if (p.coin > 0) { up[`${me}.coins`] = increment(p.coin); up[`${me}.gameCoin`] = p.gameCoin; }
    tx.update(docRef, up);
    return { ...p, coins: coinsOf(u) + p.coin };
  });
}
