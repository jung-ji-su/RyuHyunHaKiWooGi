// 오락실 코인 규칙(lib/arcade.js) 순수 함수 테스트: node arcade-test.mjs
import assert from 'node:assert/strict';
import { planGame, planDuelWin, duelResult, coinForScore, cleanScore, ARCADE, GAME } from './src/lib/arcade.js';
let pass = 0; const t = (name, fn) => { fn(); pass++; console.log('PASS', name); };
const D = '2026-12-08';
t('점수 → 코인(한 판 최대 3)', () => { assert.equal(coinForScore('seed', 149), 0); assert.equal(coinForScore('seed', 300), 2); assert.equal(coinForScore('seed', 9999), 3); assert.equal(coinForScore('duel', 14), 0); assert.equal(coinForScore('duel', 15), 1); });
t('점수 정리: 음수·NaN·최대 넘음', () => { assert.equal(cleanScore('seed', -5), 0); assert.equal(cleanScore('seed', 'x'), null); assert.equal(cleanScore('run', 1e9), GAME.run.maxScore); assert.equal(cleanScore('nope', 10), null); });
t('하루 cap 10: 9까지 받았으면 1만', () => { const p = planGame({ gameCoin: { day: D, n: 9 } }, D, 'seed', 999); assert.equal(p.coin, 1); assert.deepEqual(p.patch.gameCoin, { day: D, n: 10 }); assert.equal(p.capped, true); });
t('cap 다 찼으면 0, 기록은 남김', () => { const p = planGame({ gameCoin: { day: D, n: 10 }, arcadeBest: { seed: 100 } }, D, 'seed', 500); assert.equal(p.coin, 0); assert.equal(p.best, 500); assert.equal(p.newBest, true); assert.equal(p.patch.coins, undefined); });
t('어제 기록은 오늘 cap에 안 셈', () => { const p = planGame({ gameCoin: { day: '2026-12-07', n: 10 } }, D, 'seed', 450); assert.equal(p.coin, 3); });
t('최고 점수는 내려가지 않음', () => { const p = planGame({ arcadeBest: { run: 800 } }, D, 'run', 300); assert.equal(p.best, 800); assert.equal(p.newBest, false); });
t('대결은 하루 한 판', () => { assert.equal(planGame({ duel: { day: D, score: 40 } }, D, 'duel', 50).error, 'done'); const p = planGame({ duel: { day: '2026-12-07', score: 40 } }, D, 'duel', 50); assert.equal(p.ok, true); assert.deepEqual(p.patch.duel, { day: D, score: 50 }); });
t('대결 결과', () => { const a = { duel: { day: D, score: 50 } }, b = { duel: { day: D, score: 40 } }; assert.equal(duelResult(a, b, D), 'win'); assert.equal(duelResult(b, a, D), 'lose'); assert.equal(duelResult(a, a, D), 'tie'); assert.equal(duelResult(a, {}, D), 'wait'); assert.equal(duelResult({}, a, D), 'none'); });
t('승리 보너스: 이겼을 때만·하루 한 번·cap 안', () => {
  const a = { duel: { day: D, score: 50 } }, b = { duel: { day: D, score: 40 } };
  assert.equal(planDuelWin(a, b, D).coin, ARCADE.duelWin);
  assert.equal(planDuelWin(b, a, D).error, 'notwin');
  assert.equal(planDuelWin({ ...a, duelWin: D }, b, D).error, 'done');
  assert.equal(planDuelWin({ ...a, gameCoin: { day: D, n: 9 } }, b, D).coin, 1);
  assert.equal(planDuelWin({ ...a, gameCoin: { day: D, n: 10 } }, b, D).coin, 0);
});
t('데이터 없으면 거부', () => { assert.equal(planGame(null, D, 'seed', 10).ok, false); assert.equal(planGame({}, D, 'zzz', 10).error, 'game'); });
console.log(`ALL PASS (${pass})`);
