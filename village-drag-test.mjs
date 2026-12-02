// 햄찌 끌어서 옮기기 좌표 단위 테스트(순수 함수). 실행: node village-drag-test.mjs
import { clampGround, lerpPos, dragTarget, isDrag, DRAG_SLOP } from './src/lib/villageDrag.js';

const W = 402, SZ = 72, B = { maxX: W - SZ, yMin: 126, yMax: 600 };   // 땅: x 0~330, y(발) 126~600
const out = []; let bad = 0;
const check = (name, cond, extra = '') => { if (!cond) bad++; out.push(`${cond ? 'PASS' : 'FAIL'} ${name}${cond ? '' : ' → ' + extra}`); };
const eq = (a, b) => Math.abs(a - b) < 1e-9;
const same = (p, q) => eq(p.x, q.x) && eq(p.y, q.y);

// ── 탭(안 움직임): 서 있는 햄찌는 한 픽셀도 안 움직인다 — 땅 좌·우·상·하 끝과 중앙
const spots = { 왼쪽끝: { x: 0, y: 300 }, 오른쪽끝: { x: B.maxX, y: 300 }, 위쪽끝: { x: 160, y: B.yMin }, 아래쪽끝: { x: 160, y: B.yMax }, 중앙: { x: 165, y: 363 }, 왼쪽위모서리: { x: 0, y: B.yMin }, 오른쪽아래모서리: { x: B.maxX, y: B.yMax } };
for (const [name, p] of Object.entries(spots)) {
  const idle = lerpPos({ ...p, dur: 0 }, 123456);
  check(`탭 ${name}: 서 있으면 보이는 자리 = 저장 자리`, same(idle, p), JSON.stringify(idle));
  check(`탭 ${name}: 가둔 뒤에도 그대로`, same(clampGround(idle.x, idle.y, B, p), p));
  // 눌렀다 뗌(손가락 떨림 3px) → 탭
  check(`탭 ${name}: 3px 떨림은 드래그 아님`, !isDrag({ x: 100, y: 100 }, 102, 102));
  // 드래그 시작 직후(0 이동)도 제자리
  check(`드래그 시작 ${name}: 이동 0이면 점프 없음`, same(dragTarget(p, { x: 50, y: 50 }, 50, 50, B), p));
}

// ── 걷는 중 탭: 지금 보이는 자리는 출발점~목적지의 선형 보간(DOM 읽기 없음)
const walk = { x: 300, y: 500, fx: 100, fy: 200, t0: 1000, dur: 10 };
check('걷는 중 t=0 → 출발점', same(lerpPos(walk, 1000), { x: 100, y: 200 }));
check('걷는 중 t=절반 → 중간', same(lerpPos(walk, 6000), { x: 200, y: 350 }));
check('걷는 중 t=끝 → 목적지', same(lerpPos(walk, 11000), { x: 300, y: 500 }));
check('걷는 중 t>끝 → 목적지에서 멈춤(넘어가지 않음)', same(lerpPos(walk, 99999), { x: 300, y: 500 }));
check('걷는 중 t<출발(시계 어긋남) → 출발점', same(lerpPos(walk, 0), { x: 100, y: 200 }));
const mid = lerpPos(walk, 6000);
check('걷는 중 탭: 보이는 자리가 땅 안(가둬도 그대로)', same(clampGround(mid.x, mid.y, B, mid), mid));
check('보간 정보가 없거나 깨져도(NaN) 저장 좌표로', same(lerpPos({ x: 10, y: 200, dur: 3, t0: NaN, fx: 0, fy: 0 }, 5), { x: 10, y: 200 }) && same(lerpPos({ x: 10, y: 200, dur: NaN }, 5), { x: 10, y: 200 }));

// ── 드래그: 포인터를 따라가되 땅 밖으로 못 나감
const o = { x: 165, y: 363 }, s = { x: 200, y: 400 };
check('드래그 +(40,−20) → 그만큼 이동', same(dragTarget(o, s, 240, 380, B), { x: 205, y: 343 }));
check('드래그: 하늘 쪽으로 끌면 땅 윗선(yMin)에서 멈춤', dragTarget(o, s, 200, -5000, B).y === B.yMin);
check('드래그: 아래로 끌면 땅 아랫선(yMax)', dragTarget(o, s, 200, 9000, B).y === B.yMax);
check('드래그: 왼쪽으로 끌면 x=0', dragTarget(o, s, -9000, 400, B).x === 0);
check('드래그: 오른쪽으로 끌면 x=maxX', dragTarget(o, s, 9000, 400, B).x === B.maxX);
for (const [name, p] of Object.entries(spots)) {
  const t = dragTarget(p, { x: 0, y: 0 }, -123, -456, B);
  check(`드래그 ${name}에서 하늘 방향: 결과가 항상 땅 안`, t.x >= 0 && t.x <= B.maxX && t.y >= B.yMin && t.y <= B.yMax, JSON.stringify(t));
}

// ── 이상한 값(NaN/undefined/Infinity)이 와도 하늘·구석으로 가지 않고 직전 자리 유지
check('NaN x → 직전 x 유지', clampGround(NaN, 300, B, { x: 120, y: 300 }).x === 120);
check('undefined y → 직전 y 유지(하늘로 안 감)', clampGround(50, undefined, B, { x: 120, y: 300 }).y === 300);
check('Infinity → 가장자리로 가둠', clampGround(Infinity, -Infinity, B, { x: 1, y: 1 }).x === B.maxX || clampGround(Infinity, -Infinity, B, { x: 1, y: 1 }).x === 1);
check('fallback도 없으면 땅 왼쪽 위(하늘 아님)', (() => { const r = clampGround(NaN, NaN, B); return r.x === 0 && r.y === B.yMin; })());
check('음수 y(하늘) → yMin으로', clampGround(100, -50, B).y === B.yMin);
check('컨테이너가 아직 0폭이어도 x=0(음수 안 나옴)', clampGround(100, 300, { maxX: -50, yMin: 126, yMax: 400 }).x === 0);
check('DRAG_SLOP 8px', DRAG_SLOP === 8 && isDrag({ x: 0, y: 0 }, 8, 0) && !isDrag({ x: 0, y: 0 }, 7, 0));

console.log(out.join('\n'));
console.log(bad ? `\n${bad} FAIL` : `\n전부 통과 (${out.length})`);
process.exit(bad ? 1 : 0);
