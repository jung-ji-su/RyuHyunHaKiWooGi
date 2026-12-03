// 실행: node --test src/lib/thermoLevels.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, levelOf, fillOf, MAX_TEMP, tempColor, isWarm } from './thermoLevels.js';

test('경계값: 각 구간 시작은 그 단계, 바로 아래는 이전 단계', () => {
  for (let i = 1; i < LEVELS.length; i++) {
    assert.equal(levelOf(LEVELS[i].min).level, i + 1, `${LEVELS[i].min}°`);
    assert.equal(levelOf(LEVELS[i].min - 0.1).level, i, `${LEVELS[i].min - 0.1}°`);
  }
});

test('특수 값: 0°=1단계, 36.5°=3단계, 365°=10단계, 범위 밖은 끝 단계', () => {
  assert.equal(levelOf(0).level, 1);
  assert.equal(levelOf(0.5).level, 1);
  assert.equal(levelOf(14.9).level, 1);
  assert.equal(levelOf(34.5).level, 2);        // 하루 빠지면 덜덜
  assert.equal(levelOf(36.5).level, 3);
  assert.equal(levelOf(37.5).level, 3);
  assert.equal(levelOf(MAX_TEMP).level, 10);
  assert.equal(levelOf(364.9).level, 10);
  assert.equal(levelOf(-5).level, 1);
  assert.equal(levelOf(1000).level, 10);
  assert.equal(levelOf(undefined).level, 3);
  assert.equal(levelOf(NaN).level, 3);
});

test('구간 설계: 10개, 오름차순, 3단계가 36.5 포함, 하루 +1°로 가장 긴 구간 60일 이하', () => {
  assert.equal(LEVELS.length, 10);
  assert.equal(MAX_TEMP, 365);
  for (let i = 1; i < LEVELS.length; i++) assert.ok(LEVELS[i].min > LEVELS[i - 1].min);
  assert.equal(LEVELS[2].min, 36.5);
  for (let i = 2; i < LEVELS.length - 1; i++) assert.ok(LEVELS[i + 1].min - LEVELS[i].min <= 60, `${i + 1}단계 ${LEVELS[i + 1].min - LEVELS[i].min}일`);
  assert.ok(LEVELS[9].min < MAX_TEMP);
});

test('수은 높이: 0→0.04, 36.5→0.3, 365→1, 단조 증가', () => {
  assert.equal(fillOf(0), 0.04);
  assert.ok(Math.abs(fillOf(36.5) - 0.3) < 1e-9);
  assert.equal(fillOf(365), 1);
  assert.equal(fillOf(2000), 1);
  let prev = -1;
  for (let t = 0; t <= 365; t += 0.5) { const f = fillOf(t); assert.ok(f >= prev); prev = f; }
});

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const blue = (h) => { const [r, , b] = rgb(h); return b > r; };
const red = (h) => { const [r, , b] = rgb(h); return r > b; };

test('수은 색: 36.5 미만 파랑, 이상 빨강, 높을수록 진한 빨강, 이어지는 색', () => {
  for (const t of [0, 10, 20, 30, 34.5, 35.5, 36.4, 36.49]) assert.ok(blue(tempColor(t)), `${t}° ${tempColor(t)}`);
  for (const t of [36.5, 37.5, 50, 120, 300, 365]) assert.ok(red(tempColor(t)), `${t}° ${tempColor(t)}`);
  assert.equal(isWarm(36.4), false); assert.equal(isWarm(36.5), true);
  // 빨강은 온도가 오를수록 어두워진다(밝기 단조 감소)
  const lum = (h) => rgb(h).reduce((a, b) => a + b, 0);
  let prev = Infinity;
  for (let t = 36.5; t <= 365; t += 5) { const l = lum(tempColor(t)); assert.ok(l <= prev, `${t}°`); prev = l; }
  // 0.5° 차이에서 채널이 크게 튀지 않음(전환 구간 제외)
  for (let t = 0; t < 365; t += 0.5) {
    if (t === 36) continue;   // 36→36.5: 파랑→빨강 경계
    const a = rgb(tempColor(t)), b = rgb(tempColor(t + 0.5));
    assert.ok(a.every((v, i) => Math.abs(v - b[i]) <= 12), `${t}°`);
  }
  assert.equal(tempColor(-3), tempColor(0)); assert.equal(tempColor(999), tempColor(365));
});
