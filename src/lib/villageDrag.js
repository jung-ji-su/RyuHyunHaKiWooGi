// 마을 햄찌 끌어서 옮기기의 좌표 계산 — 전부 순수 함수(DOM을 읽지 않는다). 단위 테스트: village-drag-test.mjs
//
// 좌표계(전부 px, 마을 컨테이너 왼쪽 위 기준): 햄찌의 위치 p = {x, y}
//   x = 몸통 왼쪽 끝, y = "발이 닿은 땅 높이". 화면에는 translate3d(x, y - SZ)로 그려진다(몸통 윗변 = y - SZ).
//   그래서 y는 항상 [yMin, yMax](= 땅 영역)에 있어야 하고, 하늘로 올라갈 수 없다. x는 [0, maxX]. 퍼센트는 쓰지 않는다.
// 걷는 중의 "지금 보이는 자리"는 DOM(getBoundingClientRect/getComputedStyle)을 읽지 않고 상태에서 계산한다:
//   이동은 CSS linear transition이므로 지금 = 출발점 + (목적지 - 출발점) × 경과/지속시간.

const fin = (n) => typeof n === 'number' && Number.isFinite(n);

// 땅 영역 안으로 가둔다. 숫자가 아니거나(NaN/undefined) 범위 밖이면 fallback(없으면 땅 왼쪽 위)을 쓴다 — 어떤 입력도 하늘로 못 간다.
export function clampGround(x, y, b, fallback = null) {
  const maxX = Math.max(0, b.maxX), lo = Math.min(b.yMin, b.yMax), hi = Math.max(b.yMin, b.yMax);
  const fx = fallback && fin(fallback.x) ? fallback.x : 0, fy = fallback && fin(fallback.y) ? fallback.y : lo;
  const cx = fin(x) ? x : fx, cy = fin(y) ? y : fy;
  return { x: Math.max(0, Math.min(maxX, cx)), y: Math.max(lo, Math.min(hi, cy)) };
}

// 지금 이 순간 화면에 보이는 자리. p = {x,y,fx,fy,t0,dur}: (fx,fy)에서 (x,y)로 t0(ms)에 출발, dur(초) 동안 걷는다. 안 걷는 중이면 (x,y) 그대로.
export function lerpPos(p, now) {
  if (!p) return null;
  const dur = Number(p.dur);
  if (!(dur > 0) || !fin(p.t0) || !fin(p.fx) || !fin(p.fy)) return { x: p.x, y: p.y };
  const k = Math.max(0, Math.min(1, (now - p.t0) / (dur * 1000)));
  return { x: p.fx + (p.x - p.fx) * k, y: p.fy + (p.y - p.fy) * k };
}

// 끄는 중의 위치 = 누른 순간의 자리(origin) + 포인터가 움직인 만큼. 땅 안으로 가둔다.
export function dragTarget(origin, start, cx, cy, b) {
  return clampGround(origin.x + (cx - start.x), origin.y + (cy - start.y), b, origin);
}

// 8px 미만의 움직임은 탭(손가락 떨림)으로 본다
export const DRAG_SLOP = 8;
export const isDrag = (start, cx, cy) => Math.hypot(cx - start.x, cy - start.y) >= DRAG_SLOP;
