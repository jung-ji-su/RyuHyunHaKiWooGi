// 방 입체 시점 도구(2026-12-15 2차) — 미니룸처럼 벽 두 면이 가운데 모서리에서 만나고 바닥이 비스듬히 보이는 방.
// 장면 viewBox 360×480. 바닥 좌표 (u, v): u = 오른쪽 벽을 따라(모서리→오른쪽 앞), v = 왼쪽 벽을 따라(모서리→왼쪽 앞), z = 높이.
// 화면 = (180 + u − v, CY + (u + v)/2 − z). 벽 기울기는 도트 2:1(0.5).
// 크기·위치는 전부 SVG 좌표로 직접(transform: scale 안 씀 — iOS 전례). 면 위의 무늬는 matrix로 기울여 그린다.
export const CY = 206;
export const P = (u, v, z = 0) => [180 + u - v, CY + (u + v) / 2 - z];
export const pts = (...a) => a.map(([u, v, z]) => P(u, v, z).join(',')).join(' ');
// 왼쪽 벽(u = 0)에 붙는 판: 화면 x0 ~ x0+w, 높이 zTop에서 아래로 h. 안쪽 좌표는 왼쪽 위 원점, 아래로 +
export const onLeft = (x0, zTop) => `matrix(1 -0.5 0 1 ${x0} ${CY + (180 - x0) / 2 - zTop})`;
// 오른쪽 벽(v = 0)
export const onRight = (x0, zTop) => `matrix(1 0.5 0 1 ${x0} ${CY + (x0 - 180) / 2 - zTop})`;
// 바닥(높이 z): 안쪽 좌표 = (u, v) 그대로
export const onFloor = (z = 0) => `matrix(1 0.5 -1 0.5 180 ${CY - z})`;
// 상자 앞면(u = u1, 왼쪽 아래를 보는 면이 아니라 오른쪽 아래를 보는 면): 안쪽 원점 = 면의 왼쪽 위, 폭 = v1 − v0
export const faceU = (u1, v1, h) => { const [x, y] = P(u1, v1, h); return `matrix(1 -0.5 0 1 ${x} ${y})`; };
// 상자 옆면(v = v1, 왼쪽 아래를 보는 면): 안쪽 원점 = 면의 왼쪽 위, 폭 = u1 − u0
export const faceV = (u0, v1, h) => { const [x, y] = P(u0, v1, h); return `matrix(1 0.5 0 1 ${x} ${y})`; };

// #rrggbb 밝기 바꾸기
export function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const f = (x) => Math.max(0, Math.min(255, Math.round(x * k)));
  return `#${((1 << 24) | (f(r) << 16) | (f(g) << 8) | f(b)).toString(16).slice(1)}`;
}


// 확대 화면 입체(zoomKit.jsx): 깊이 1당 화면 이동(오른쪽, 위), 색마다 원기둥·공 명암 그라데이션 id
export const DX = 0.62, DY = 0.46;
export const cylId = (c) => `zk-cyl-${c.replace('#', '')}`;
export const ballId = (c) => `zk-ball-${c.replace('#', '')}`;
