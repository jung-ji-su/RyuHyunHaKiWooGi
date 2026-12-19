// 부리부리랜드 방 그림 좌표(2026-12-19) — 한 점 투시. 설명은 kit.jsx 맨 위.
import { shade } from '../horror/iso';

export { shade };
export const VX = 180, VY = 100, EYE = 150;
export const pr = (X, Y, D) => [VX + X / D, VY + (EYE - Y) / D];
export const pts = (...a) => a.map((p) => p.join(',')).join(' ');
export const poly = (...a) => `M${a.map((p) => p.join(' ')).join(' L')}z`;
// 앞면(깊이 D, 왼쪽 X0, 위 Y1)에 그리는 좌표계: 안쪽 (0,0) = 왼쪽 위, 1 = 세계 1(아래로 +)
export const front = (X0, Y1, D) => { const [x, y] = pr(X0, Y1, D); return `translate(${x} ${y}) scale(${1 / D})`; };
// 옆벽에 붙은 판(왼쪽 벽 X=−108 또는 오른쪽 X=108): 앞 깊이 Dn ~ 뒤 깊이 Df, 높이 Y0 ~ Y1 → 판 안쪽 좌표(폭 w, 높이 h, 왼쪽 위 원점)
export function wallPanel(side, Dn, Df, Y0, Y1, w, h) {
  const X = side === 'L' ? -108 : 108;
  const [a, b] = side === 'L' ? [Dn, Df] : [Df, Dn];   // 화면 왼쪽이 원점이 되게
  const tl = pr(X, Y1, a), tr = pr(X, Y1, b), bl = pr(X, Y0, a);
  return `matrix(${(tr[0] - tl[0]) / w} ${(tr[1] - tl[1]) / w} ${(bl[0] - tl[0]) / h} ${(bl[1] - tl[1]) / h} ${tl[0]} ${tl[1]})`;
}

