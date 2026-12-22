// 둥근 등대 방 좌표(2026-12-22) — 원통 방을 정면에서 들여다보는 투시. X = 좌우, Y = 높이(0 바닥), Z = 깊이(가운데 0, 안쪽 벽 +R, 앞쪽 −).
// 화면 = (180 + X·k, HY + (E − Y)·k), k = F / (Z + C). 벽 위의 자리는 각도 th(도, 0 = 정면 안쪽, + = 오른쪽)로 잡는다.
// 크기·위치는 SVG 좌표로 직접(HTML 요소에 transform: scale을 쓰지 않음 — iOS 전례).
import { shade } from '../horror/iso';

export { shade };
export const R = 150;
export const CAM = { E: 150, HY: 168, F: 412, C: 330, H: 276 };
export const CAM_UP = { E: 138, HY: 240, F: 412, C: 330, H: 276 };   // 뒤집힌 방: 위아래가 같은 높이로 보이게
export const rad = (d) => (d * Math.PI) / 180;
export const P = (cam, X, Y, Z) => { const k = cam.F / (Z + cam.C); return [180 + X * k, cam.HY + (cam.E - Y) * k, k]; };
export const onWall = (th, r = R) => [r * Math.sin(rad(th)), r * Math.cos(rad(th))];
const n1 = (v) => Math.round(v * 10) / 10;
export const path = (...p) => `M${p.map(([x, y]) => `${n1(x)} ${n1(y)}`).join('L')}z`;

// 벽(돌): 줄 rows × 칸 — 색조 다섯 개로 모아 path 다섯 줄(요소 수를 줄이려고). seed로 방마다 다른 무늬
const hash = (a, b, s) => { let h = (a * 374761393 + b * 668265263 + s * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function stoneWall(cam, { rows = 13, cols = 26, seed = 1, y0 = 0, y1 = cam.H, gap = 1.1 } = {}) {
  const out = ['', '', '', '', ''], step = 200 / cols, rh = (y1 - y0) / rows;
  for (let r = 0; r < rows; r++) for (let c = -1; c < cols; c++) {
    const a0 = -100 + (c + (r % 2) / 2) * step, a1 = a0 + step, g = gap / R * 57.3 * 0.5;
    const [xa, za] = onWall(a0 + g), [xb, zb] = onWall(a1 - g), yb = y0 + r * rh + gap / 2, yt = yb + rh - gap;
    const j = hash(r, c, seed) * 1.4;
    out[Math.floor(hash(r, c + 50, seed) * 5)] += path(P(cam, xa, yt - j, za), P(cam, xb, yt, zb), P(cam, xb, yb, zb), P(cam, xa, yb + j, za));
  }
  return out;
}
// 바닥·천장 원판(반지름 r, 높이 Y) — 화면 앞쪽은 Z −150에서 자른다
export function disc(cam, Y, r = R) {
  const p = [];
  for (let a = -132; a <= 132; a += 6) { const [x, z] = onWall(a, r); p.push(P(cam, x, Y, z)); }
  return path(...p, P(cam, 170, Y, -150), P(cam, -170, Y, -150));
}
// 벽을 따라 도는 띠(걸레받이·몰딩): 높이 Y0~Y1
export function band(cam, Y0, Y1, a0 = -100, a1 = 100, r = R) {
  const t = [], b = [];
  for (let a = a0; a <= a1 + 0.01; a += 5) { const [x, z] = onWall(a, r); t.push(P(cam, x, Y1, z)); b.unshift(P(cam, x, Y0, z)); }
  return path(...t, ...b);
}
// 방사형 널바닥: 고리(반지름)와 조각(각도)으로 나눠 색조 셋
export function woodFloor(cam, Y, seed = 3) {
  const out = ['', '', ''], lines = [];
  for (let i = 0; i < 20; i++) {
    const x0 = -160 + i * 16, x1 = x0 + 15.2;
    let z = -150;
    for (let k = 0; k < 6; k++) {
      const len = 40 + hash(i, k, seed) * 50, z1 = Math.min(z + len, 150);
      const m = Math.max(Math.abs(x0), Math.abs(x1)), lim = m < R ? Math.sqrt(R * R - m * m) + 8 : 6;
      const e = Math.min(z1, lim);
      if (e > z) { out[Math.floor(hash(i, k + 9, seed) * 3)] += path(P(cam, x0, Y, e), P(cam, x1, Y, e), P(cam, x1, Y, z), P(cam, x0, Y, z)); lines.push([x0 + 3, e - 3], [x0 + 12, e - 3]); }
      z = z1 + 0.6; if (z >= lim) break;
    }
  }
  return { tones: out, nails: lines.map(([x, zz]) => P(cam, x, Y, zz)).filter((p) => p[1] < 480 && p[1] > 0) };
}

// 상자: 가운데 (x, z), 바닥 높이 y, 폭 w·높이 h·깊이 d, yaw(도). 보이는 면마다 { k, poly, m(면 안쪽 좌표 → 화면), w, h, lit }
export function boxFaces(cam, { x, z, y = 0, w, h, d, yaw = 0 }) {
  const a = rad(yaw), ux = Math.cos(a), uz = Math.sin(a), vx = -Math.sin(a), vz = Math.cos(a);
  const pt = (s, t, Y) => [x + ux * s * w / 2 + vx * t * d / 2, y + Y * h, z + uz * s * w / 2 + vz * t * d / 2];
  // 면: 왼쪽 위 → 오른쪽 위 → 오른쪽 아래 → 왼쪽 아래, 바깥 법선
  const F = {
    front: { c: [pt(-1, -1, 1), pt(1, -1, 1), pt(1, -1, 0), pt(-1, -1, 0)], n: [-vx, 0, -vz], w, h },
    right: { c: [pt(1, -1, 1), pt(1, 1, 1), pt(1, 1, 0), pt(1, -1, 0)], n: [ux, 0, uz], w: d, h },
    left: { c: [pt(-1, 1, 1), pt(-1, -1, 1), pt(-1, -1, 0), pt(-1, 1, 0)], n: [-ux, 0, -uz], w: d, h },
    top: { c: [pt(-1, 1, 1), pt(1, 1, 1), pt(1, -1, 1), pt(-1, -1, 1)], n: [0, 1, 0], w, h: d },
    bottom: { c: [pt(-1, -1, 0), pt(1, -1, 0), pt(1, 1, 0), pt(-1, 1, 0)], n: [0, -1, 0], w, h: d },
  };
  const out = [];
  for (const k of ['bottom', 'left', 'right', 'top', 'front']) {
    const { c, n, w: fw, h: fh } = F[k];
    const mx = (c[0][0] + c[2][0]) / 2, my = (c[0][1] + c[2][1]) / 2, mz = (c[0][2] + c[2][2]) / 2;
    if ((0 - mx) * n[0] + (cam.E - my) * n[1] + (-cam.C - mz) * n[2] <= 0) continue;
    const q = c.map((p) => P(cam, ...p));
    const ax = (q[1][0] + q[2][0] - q[0][0] - q[3][0]) / 2 / fw, ay = (q[1][1] + q[2][1] - q[0][1] - q[3][1]) / 2 / fw;
    const bx = (q[3][0] + q[2][0] - q[0][0] - q[1][0]) / 2 / fh, by = (q[3][1] + q[2][1] - q[0][1] - q[1][1]) / 2 / fh;
    const cx = (q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4, cy = (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4;
    // 빛: 가운데 위 등불(0, 230, −30)
    const lx = -mx, ly = 230 - my, lz = -30 - mz, L = Math.hypot(lx, ly, lz) || 1;
    const lit = 0.6 + 0.55 * Math.max(0, (lx * n[0] + ly * n[1] + lz * n[2]) / L);
    out.push({ k, poly: path(...q), w: fw, h: fh, lit, m: `matrix(${ax} ${ay} ${bx} ${by} ${cx - ax * fw / 2 - bx * fh / 2} ${cy - ay * fw / 2 - by * fh / 2})` });
  }
  return out;
}
// 벽에 붙은 상자의 자리(각도 th, 바닥에서 y, 두께 d)
export const atWall = (th, d = 4) => { const [x, z] = onWall(th, R - d / 2); return { x, z, yaw: -th, d }; };
