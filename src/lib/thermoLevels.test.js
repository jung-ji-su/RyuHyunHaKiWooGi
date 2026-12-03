// 실행: node --test src/lib/thermoLevels.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, levelOf, fillOf, MAX_TEMP } from './thermoLevels.js';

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
