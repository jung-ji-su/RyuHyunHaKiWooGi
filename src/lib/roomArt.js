// 미니룸 도트 그림(2026-12-07) — 벽지·바닥·문 무늬와 방 한 장 그리기.
// 무늬는 전부 "좌표 → 색" 순수 함수다. 방은 저해상도 캔버스(한 점 = 화면 P px)에 한 점씩 칠하고 CSS로 키운다(image-rendering: pixelated, transform 없음).
//   벽 좌표 (u, h): u = 가운데 모서리에서 옆으로 떨어진 거리, h = 바닥에서의 높이 → 세로줄은 u 고정, 가로줄은 h 고정이라 벽을 따라 비스듬히 보인다.
//   바닥 좌표 (a, b): a = 0이 왼쪽 벽 밑선, b = 0이 오른쪽 벽 밑선. 바닥 무늬는 방 바닥 전체를 덮는다.
// 기본(공짜)은 "낡은" 벽지·마루·문 — 상점에서 새것을 사는 재미가 있게(사용자 요청).

export const PX = 2;   // 도트 한 점의 화면 크기(px). 2026-12-22 방을 멀리서 본 크기로: 3 → 2(문·창·벽지·마루 무늬가 같이 작아진다)

const hash = (x, y, k = 0) => { const n = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453; return n - Math.floor(n); };
const vnoise = (x, y, k = 0) => {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, sx = xf * xf * (3 - 2 * xf), sy = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi, k), b = hash(xi + 1, yi, k), c = hash(xi, yi + 1, k), d = hash(xi + 1, yi + 1, k);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
};
const mod = (a, n) => ((a % n) + n) % n;
const C = (hex) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
const shade = (c, f) => [Math.min(255, c[0] * f), Math.min(255, c[1] * f), Math.min(255, c[2] * f)];
const mix = (a, b, t) => { t = Math.max(0, Math.min(1, t)); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
const pal = (...hs) => hs.map(C);

const HEART = ['0101010', '1111111', '1111111', '0111110', '0011100', '0001000'];
const HEART_S = ['01010', '11111', '01110', '00100'];
const bit = (bm, x, y) => y >= 0 && y < bm.length && x >= 0 && x < bm[0].length && bm[y][x] !== '0';

// ── 벽지 (u, h) → 색 ──
const W_ = {
  worn: pal('#D6CAB0', '#DFD4BD', '#C4B48F', '#EEE8DA', '#B3A37F', '#A39372'),
  cream: pal('#FBF1DA', '#F2DCAE', '#E8CD97'),
  mint: pal('#EEF9F3', '#C7EBD8', '#9FD6BB'),
  pink: pal('#FFDCE8', '#FFC9DC', '#F2789F', '#FFF0F5'),
  rose: pal('#FDEFF3', '#E65A7D', '#C43C62', '#7DBA6E', '#F7DCE5'),
  sky: pal('#A9D8F6', '#D8EFFC', '#FFFFFF', '#EAF6FF'),
  brick: pal('#CFC3B4', '#B5523B', '#A4472F', '#C26248', '#8F3D28'),
  concrete: pal('#BDBCB6', '#A6A59F', '#6F6E69', '#C9C8C2'),
  log: pal('#5A3A1F', '#8B5A30', '#B07A45', '#C38C55', '#9C6838', '#6E4423'),
  navy: pal('#26315F', '#2D3A6E', '#FFE9A3', '#FFF6C8'),
  lace: pal('#EFE4FB', '#E2D2F6', '#FFFFFF', '#CBB4EC'),
};
export const WALLS = {
  worn: (u, h) => {
    const p = W_.worn;
    let c = mod(u, 8) < 3 ? p[1] : p[0];
    const st = vnoise(u / 12, h / 10, 1);
    if (st > 0.68) c = mix(c, p[2], (st - 0.68) * 2);   // 누런 얼룩
    const pe = vnoise(u / 5 + 30, h / 5, 7);
    if (pe > 0.84) c = pe > 0.86 ? p[3] : p[4];            // 벗겨진 자리(회벽)와 가장자리
    if (h < 12) c = shade(c, 0.88 + h * 0.01);             // 아래쪽 때
    if (hash(u, h, 2) > 0.984) c = p[5];
    return c;
  },
  wall_cream: (u) => { const p = W_.cream, m = mod(u, 10); return m < 4 ? p[1] : m === 4 ? p[2] : p[0]; },
  wall_mint: (u, h) => { const p = W_.mint, a = mod(u, 8) < 4, b = mod(h, 8) < 4; return a && b ? p[2] : a || b ? p[1] : p[0]; },
  wall_pink: (u, h) => {
    const p = W_.pink, row = Math.floor(h / 9), cu = mod(u + (row % 2) * 5, 10), ch = mod(h, 9);
    if (bit(HEART_S, cu - 2, 6 - ch)) return p[2];
    return mod(u + h, 4) === 0 && hash(u, h, 3) > 0.7 ? p[3] : mod(u, 10) < 5 ? p[0] : p[1];
  },
  wall_rose: (u, h) => {
    const p = W_.rose, row = Math.floor(h / 10), cu = mod(u + (row % 2) * 6, 12), ch = mod(h, 10);
    const dx = cu - 5.5, dy = ch - 5.5, r = dx * dx + dy * dy;
    if (r < 3) return p[2];
    if (r < 6.5) return p[1];
    if ((cu === 2 && ch === 3) || (cu === 9 && ch === 8) || (cu === 3 && ch === 2)) return p[3];
    return mod(u, 12) === 0 ? p[4] : p[0];
  },
  wall_sky: (u, h) => {
    const p = W_.sky; let c = mix(p[0], p[1], h / 80);
    const n = vnoise(u / 13, h / 5, 4);
    if (n > 0.66) c = p[2]; else if (n > 0.6) c = p[3];
    return c;
  },
  wall_brick: (u, h) => {
    const p = W_.brick, row = Math.floor(h / 4), off = (row % 2) * 5;
    if (mod(h, 4) === 0 || mod(u + off, 10) === 0) return p[0];
    const v = hash(Math.floor((u + off) / 10), row, 5);
    let c = v < 0.33 ? p[1] : v < 0.66 ? p[2] : p[3];
    if (hash(u, h, 6) > 0.9) c = p[4];
    return c;
  },
  wall_concrete: (u, h) => {
    const p = W_.concrete;
    if (mod(h, 20) === 0 || mod(u, 28) === 0) return p[1];
    if (mod(u, 14) === 7 && mod(h, 10) === 5) return p[2];
    return shade(vnoise(u / 7, h / 7, 8) > 0.6 ? p[3] : p[0], 0.96 + hash(u, h, 9) * 0.06);
  },
  wall_log: (u, h) => {
    const p = W_.log, row = Math.floor(h / 6), y = mod(h, 6);
    if (hash(Math.floor((u + row * 3) / 3), row, 12) > 0.94 && y > 1 && y < 5) return p[5];
    return [p[0], p[1], p[2], p[2], p[3], p[4]][y];
  },
  wall_navy: (u, h) => {
    const p = W_.navy, cu = mod(u, 11), ch = mod(h, 9), cell = hash(Math.floor(u / 11), Math.floor(h / 9), 13);
    if (cell > 0.45 && ((cu === 5 && ch >= 3 && ch <= 5) || (ch === 4 && cu >= 4 && cu <= 6))) return cu === 5 && ch === 4 ? p[3] : p[2];
    if (hash(u, h, 14) > 0.985) return p[2];
    return vnoise(u / 9, h / 9, 15) > 0.6 ? p[1] : p[0];
  },
  wall_lace: (u, h) => {
    const p = W_.lace, m = mod(u, 9);
    if (m === 0) return p[3];
    if (m === 4 && mod(h, 3) === 0) return p[2];
    if ((m === 3 || m === 5) && mod(h, 3) === 1) return p[2];
    return m < 2 || m > 7 ? p[1] : p[0];
  },
};

// ── 바닥 (a, b) → 색. 판자는 a 방향으로 길게 ──
const plank = (a, b, tones, gap, len = 22, wid = 5) => {
  const row = Math.floor(b / wid), aa = a + row * 9, seg = Math.floor(aa / len);
  if (mod(b, wid) === 0 || mod(aa, len) === 0) return gap;
  let c = tones[Math.floor(hash(row, seg, 5) * tones.length)];
  if (hash(Math.floor(aa / 4), row, 6) > 0.86) c = shade(c, 0.95);
  return c;
};
const F_ = {
  worn: pal('#A88C6B', '#A08463', '#AE9272', '#76604A', '#B9A88E', '#C7B79C'),
  honey: pal('#E0A65B', '#D79A4E', '#E8B46C', '#A8692E', '#F2C989'),
  sawdust: pal('#E8CFA0', '#C9A46A', '#F5E3BF', '#D9B983'),
  white: pal('#F6EFE2', '#E2D6BF', '#FFFFFF'),
  hay: pal('#EFD27A', '#D4B04E', '#F7E3A0'),
  grass: pal('#8FCF6A', '#78BB55', '#A6DC80', '#6AA84A'),
  petal: pal('#FBE6EE', '#F6A9C4', '#F28DB0', '#FFF5F8'),
  checker: pal('#F3EFE6', '#2F2C33', '#DCD7CC', '#46424B'),
  pink: pal('#F7B8CF', '#F3A5C1', '#FBD0DF', '#EE7FA7'),
  gym: pal('#2C2F33', '#1B1D20', '#4A4E54', '#E2574C', '#3D8BD9'),
  marble: pal('#F4F2EE', '#C9C6C0', '#E4E1DB', '#B5B1AA'),
};
export const FLOORS = {
  worn: (a, b) => {
    const p = F_.worn; let c = plank(a, b, [p[0], p[1], p[2]], p[3], 26, 6);
    if (c === p[3]) return c;
    const w = vnoise(a / 14, b / 14, 9);
    if (w > 0.7) c = mix(c, p[4], (w - 0.7) * 2.5);            // 닳아서 바랜 자리
    if (vnoise(a / 16 + 50, b / 16, 11) > 0.8) c = shade(c, 0.88);   // 얼룩
    if (hash(a, b, 3) > 0.985) c = p[5];                       // 긁힌 자국
    return c;
  },
  floor_honey: (a, b) => { const p = F_.honey, c = plank(a, b, [p[0], p[1], p[2]], p[3], 26, 5); return c !== p[3] && mod(a + b * 2, 23) === 0 ? p[4] : c; },
  floor_sawdust: (a, b) => { const p = F_.sawdust, n = hash(a, b, 1); return n > 0.9 ? p[1] : n > 0.8 ? p[2] : n > 0.7 ? p[3] : p[0]; },
  floor_white: (a, b) => { const p = F_.white, n = hash(a, b, 2); return n > 0.88 ? p[1] : n > 0.8 ? p[2] : p[0]; },
  floor_hay: (a, b) => { const p = F_.hay, k = Math.floor(b + vnoise(a / 4, b / 2, 3) * 3); return mod(k, 3) === 0 ? p[1] : hash(a, b, 4) > 0.9 ? p[2] : p[0]; },
  floor_grass: (a, b) => { const p = F_.grass, n = hash(a, b, 5); if (n > 0.9) return p[2]; if (n > 0.8) return p[1]; return vnoise(a / 6, b / 6, 6) > 0.62 ? p[3] : p[0]; },
  floor_petal: (a, b) => {
    const p = F_.petal, ca = mod(a, 7), cb = mod(b, 7), on = hash(Math.floor(a / 7), Math.floor(b / 7), 7) > 0.35;
    if (on && ((ca === 3 && cb >= 2 && cb <= 4) || (cb === 3 && ca >= 2 && ca <= 4))) return ca === 3 && cb === 3 ? p[2] : p[1];
    return hash(a, b, 8) > 0.92 ? p[3] : p[0];
  },
  floor_checker: (a, b) => { const p = F_.checker, d = mod(Math.floor(a / 6) + Math.floor(b / 6), 2) === 0; return hash(a, b, 9) > 0.93 ? (d ? p[2] : p[3]) : d ? p[0] : p[1]; },
  floor_pink: (a, b) => {
    const p = F_.pink, ra = Math.floor(b / 12), ca = mod(a + (ra % 2) * 7, 14), cb = mod(b, 12);
    if (bit(HEART_S, ca - 4, cb - 4)) return p[3];
    const n = hash(a, b, 10); return n > 0.8 ? p[1] : n > 0.7 ? p[2] : p[0];
  },
  floor_gym: (a, b) => {
    const p = F_.gym;
    if (mod(a, 12) === 0 || mod(b, 12) === 0) return p[1];
    const n = hash(a, b, 11); return n > 0.99 ? p[3] : n > 0.98 ? p[4] : n > 0.85 ? p[2] : p[0];
  },
  floor_marble: (a, b) => {
    const p = F_.marble;
    if (mod(a, 16) === 0 || mod(b, 16) === 0) return p[3];
    const v = Math.abs(Math.sin((a + b) * 0.18 + vnoise(a / 9, b / 9, 12) * 7));
    return v < 0.07 ? p[1] : v < 0.16 ? p[2] : p[0];
  },
};

// ── 문 (x, y, w, h) → 색 | null(벽이 보임). y = 0이 위 ──
const D_ = {
  worn: pal('#9C7B5A', '#8A6A4C', '#6E5238', '#C9B496', '#7F7F75', '#5C432D'),
  white: pal('#F5F2EC', '#E3DDD2', '#CFC6B6', '#E0B33C'),
  pink: pal('#F8B4CB', '#F39BBB', '#E07AA0', '#E2557F', '#F2C94C', '#FFE0EA'),
  iron: pal('#737A82', '#5C626A', '#4A5058', '#3A3F45', '#8F969E', '#C0C4C8'),
  arch: pal('#9A6538', '#7C4F2A', '#6B4423', '#3E3A36', '#D9B45A'),
  royal: pal('#F3E6FF', '#E6D3FA', '#E5B73B', '#C99A22', '#E8578A', '#FFFFFF'),
};
const panels = (x, y, w, h) => {
  const mid = Math.floor(h * 0.42);
  const inX = x >= 2 && x <= w - 3, top = y >= 2 && y <= mid - 1, bot = y >= mid + 1 && y <= h - 3;
  if (!inX || !(top || bot)) return 0;
  const edge = x === 2 || x === w - 3 || y === 2 || y === mid - 1 || y === mid + 1 || y === h - 3;
  return edge ? 2 : 1;
};
// 아치: 0 밖, 1 테두리, 2 안
const archAt = (x, y, w) => {
  const r = (w - 1) / 2, cx = r, dy = y - r;
  if (dy >= 0) return x === 0 || x === w - 1 ? 1 : 2;
  const d = Math.hypot(x - cx, dy);
  return d > r + 0.5 ? 0 : d > r - 0.7 ? 1 : 2;
};
export const DOORS = {
  worn: (x, y, w, h) => {
    const p = D_.worn;
    if (x === 0 || x === w - 1 || y === 0) return p[2];
    const pn = panels(x, y, w, h);
    let c = pn === 2 ? p[1] : p[0];
    if (vnoise(x / 3, y / 3, 13) > 0.8) c = p[3];               // 칠이 벗겨진 자리
    if (hash(x, y, 14) > 0.96) c = p[5];
    if (x === w - 3 && y === Math.floor(h * 0.5)) return p[4];   // 녹슨 손잡이
    return c;
  },
  door_white: (x, y, w, h) => {
    const p = D_.white;
    if (x === 0 || x === w - 1 || y === 0) return p[2];
    if (x === w - 3 && y === Math.floor(h * 0.5)) return p[3];
    return panels(x, y, w, h) === 2 ? p[1] : p[0];
  },
  door_pink: (x, y, w, h) => {
    const p = D_.pink;
    if (x === 0 || x === w - 1 || y === 0) return p[2];
    const hx = Math.floor((w - 7) / 2), hy = Math.floor(h * 0.18);
    if (bit(HEART, x - hx, y - hy)) return y - hy === 1 && x - hx === 1 ? p[5] : p[3];
    if (x === w - 3 && y === Math.floor(h * 0.55)) return p[4];
    return y > h * 0.55 && panels(x, y, w, h) === 2 ? p[1] : p[0];
  },
  door_iron: (x, y, w, h) => {
    const p = D_.iron;
    if (x === 0 || x === w - 1 || y === 0) return p[2];
    if ((x === 2 || x === w - 3) && mod(y, 4) === 2) return p[3];
    const b1 = Math.floor(h * 0.25), b2 = Math.floor(h * 0.7);
    if (y === b1 || y === b1 + 1 || y === b2 || y === b2 + 1) return p[1];
    if (x === 1) return p[4];
    if (x === w - 4 && y === Math.floor(h * 0.5)) return p[5];
    return hash(x, y, 15) > 0.92 ? p[1] : p[0];
  },
  door_arch: (x, y, w) => {
    const p = D_.arch, a = archAt(x, y, w);
    if (!a) return null;
    if (a === 1) return p[2];
    const hy = [Math.floor(w * 0.9), Math.floor(w * 2)];
    if (hy.includes(y) && x < w * 0.6) return p[3];               // 경첩 띠
    if (x === w - 3 && y === Math.floor(w * 1.45)) return p[4];
    return mod(x, 4) === 0 ? p[1] : p[0];
  },
  door_royal: (x, y, w, h) => {
    const p = D_.royal, a = archAt(x, y, w);
    if (!a) return null;
    if (a === 1) return p[2];
    const cx = Math.floor((w - 1) / 2);
    if (x === cx && y === Math.floor(w * 0.45)) return p[4];      // 보석
    if (Math.abs(x - cx) === 1 && y === Math.floor(w * 0.45)) return p[3];
    if (x === cx && y > w * 0.7) return p[3];                     // 가운데 금줄(양문)
    if ((x === cx - 2 || x === cx + 2) && y === Math.floor(h * 0.6)) return p[2];
    if (hash(x, y, 16) > 0.95) return p[5];
    return x === 1 || x === w - 2 ? p[1] : p[0];
  },
};

const pick = (table, id) => table[id] || table.worn;

// 방 기하(저해상도 점 단위). 장면 W×H(px)와 L.room{cy, s}에서 계산 — 창문 위치는 VillageRoom이 하늘 그림을 뒤에 깔 때도 쓴다.
// frameRight = 사진 액자를 오른쪽 벽(창문 옆)에 걸었나 → 창이 모서리 쪽을 비켜 조금 좁아진다
// zoom = 꾸미기 확대 배율(W·H·room도 이미 그만큼 커진 값) — 도트 수는 그대로, 한 점만 커진다(px)
export function roomGeometry(W, H, room, frameRight = false, zoom = 1) {
  const px = PX * zoom, w = Math.ceil(W / px - 1e-6), h = Math.ceil(H / px - 1e-6), M = W / 2 / px, cy = room.cy / px, s = room.s;
  // 문: 왼쪽 벽, 집(왼쪽 끝)에 안 가리게 집과 모서리 사이. 창: 오른쪽 벽 대부분(산 배경이 잘 보이게).
  const door = { x0: Math.round(w * 0.405), x1: Math.round(w * 0.48),   // 2026-12-08: 커진 액자 자리를 비키려고 모서리 쪽으로
    h: Math.round(Math.min(cy * 0.76, 44)) };
  // 농장 문(2026-12-09): 오른쪽 벽, 가운데 모서리 바로 옆(맨 끝은 쳇바퀴에 가려서) — 창은 그 너머부터. 액자를 오른쪽 벽에 걸면 액자는 문과 창 사이
  const farm = { u0: Math.round(w * 0.02), u1: Math.round(w * 0.1), h: Math.round(Math.min(cy * 0.76, 44)) };
  const win = { u0: Math.round(w * (frameRight ? 0.32 : 0.14)), u1: Math.round(w * (frameRight ? 0.47 : 0.42)), h0: Math.round(cy * 0.2), h1: Math.round(Math.max(cy * 0.2 + 14, cy - 3)) };
  const pic = { x0: Math.round(w * 0.08), x1: Math.round(w * 0.2), h0: Math.round(cy * 0.62), h1: Math.round(cy * 0.88) };
  return { w, h, M, cy, s, door, win, pic, farm, px };
}
// 창문 유리 영역의 화면 박스(px) — 이 뒤에 하늘(SkyArt)을 깐다
export function windowBox(g) {
  const { M, cy, s, win, px } = g, yAt = (u, lev) => cy - lev + u * s;
  const left = (M + win.u0) * px, right = (M + win.u1) * px, top = yAt(win.u0, win.h1) * px, bottom = yAt(win.u1, win.h0) * px;
  return { left, top, width: right - left, height: bottom - top };
}

const PIC = pal('#8A5A33', '#BFE3FB', '#7DBA6E', '#F2C94C', '#5E9E4E');
const WIN = pal('#F4EFE6', '#CFC6B6', '#B8AE9C');
const BASE = pal('#7D5F43', '#97775A', '#5E4631');
// 농장 문 — 초록 칠 나무문, 위쪽 반달 창, 새싹 그림, 놋쇠 손잡이
const FD = pal('#5e9e4e', '#4a8040', '#a6e08a', '#3b2a1c', '#e7c35a', '#cfeafb');
function farmDoorAt(x, y, w, h) {
  if (x === 0 || x === w - 1 || y === 0) return FD[3];
  const cx = (w - 1) / 2, top = Math.floor(h * 0.24), mx = Math.round(cx);
  if (y <= top && Math.hypot(x - cx, y - top) < w * 0.34) return y === top || Math.abs(x - cx) < 0.6 ? FD[3] : FD[5];
  if (y === Math.floor(h * 0.56) && x === 2) return FD[4];
  const sy = Math.floor(h * 0.38);
  if ((x === mx && y >= sy && y <= sy + 4) || (y === sy + 1 && (x === mx - 1 || x === mx - 2)) || (y === sy && x === mx + 1) || (y === sy - 1 && x === mx + 2)) return FD[2];
  if (y === Math.floor(h * 0.5) || y === Math.floor(h * 0.8)) return FD[1];
  return (x + Math.floor(y / 7)) % 4 === 0 ? FD[1] : FD[0];
}
const FENCE = pal('#E9D6B0', '#CDB48A', '#D8C096');

// 창빛이 바닥에 닿는 자리(도트 좌표, 2026-12-22). 예전엔 빛 색을 방 위에 덧칠해서 핑크 바닥처럼 빛과 색·밝기가 비슷하면 묻혔고, 앞에 선 햄찌·가구 위에도 겹쳤다
// → 바닥 도트 자체를 밝게 칠한다: 창 모양 네 칸(가운데 십자 창살 그림자) + 둘레 한 줄 그늘. 어떤 바닥색이든 밝기 차이로 보인다.
// 돌려주는 함수(x, y) → 0 빛 없음 · 1 빛 · 0.5 번진 가장자리 · -1 창살·테두리 그늘
export function floorBeam(g, beam) {
  const { M, cy, s, win } = g, drop = win.h1 - win.h0, d = drop * beam.len, LU = win.u1 - win.u0, E = drop * 0.7;
  const fx = M + win.u0 - d, fy = cy + win.u0 * s + d * s;   // 창 아래 벽 밑선에서 방 안쪽(왼쪽 아래)으로 d만큼
  return (x, y) => {
    const dx = x - fx, dy = (y - fy) / s, u = (dx + dy) / 2, v = (dx - dy) / 2;   // u = 벽과 나란한 쪽, v = 벽에서 멀어지는 반대쪽
    if (u < -1.5 || v < -1.5 || u > LU + 1.5 || v > E + 1.5) return 0;
    if (u < 0 || v < 0 || u > LU || v > E || Math.abs(u - LU / 2) < 1.1 || Math.abs(v - E / 2) < 1.1) return -1;
    return Math.min(u, v, LU - u, E - v) < 1 ? 0.5 : 1;
  };
}
// 빛을 받은 바닥 색. lit = floorBeam 값, beam = daylight LIGHTING[시간대].beam
export function litFloor(c, lit, beam) {
  if (lit > 0) { const t = beam.mix * lit; return [0, 1, 2].map((k) => Math.round(c[k] + (beam.floor[k] - c[k]) * t)); }
  const lum = (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11) / 255;   // 밝은 바닥(대리석·흰 카펫)일수록 빛 밖을 조금 가라앉혀야 빛이 보인다
  return shade(c, (1 - 0.2 * beam.mix * lum) * (lit < 0 ? 1 - 0.36 * beam.mix : 1));
}

// 방 전체를 ImageData에 칠한다. look = { wall, floor, door }, fence = 울타리를 샀나, beam = 창빛(없으면 null)
export function paintRoom(img, g, look, fence = false, beam = null) {
  const litAt = beam ? floorBeam(g, beam) : null;
  const { w, h, M, cy, s, door, win, pic, farm } = g, d = img.data;
  const wallF = pick(WALLS, look.wall), floorF = pick(FLOORS, look.floor), doorF = pick(DOORS, look.door);
  const dw = door.x1 - door.x0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const cx = x + 0.5, cyy = y + 0.5, dx = cx - M, bottom = cy + Math.abs(dx) * s;
      let c, alpha = 255;
      if (cyy < bottom) {
        const left = dx < 0, u = Math.floor(Math.abs(dx)), lev = Math.floor(bottom - cyy);
        c = null;
        if (left && x >= door.x0 && x < door.x1 && lev < door.h) c = doorF(x - door.x0, door.h - 1 - lev, dw, door.h);
        if (!c && left && !look.noPic && x >= pic.x0 && x < pic.x1 && lev >= pic.h0 && lev < pic.h1) {   // 작은 그림(액자를 사면 그 자리에 큰 사진 액자가 걸려서 안 그림)
          const px = x - pic.x0, py = pic.h1 - 1 - lev, pw = pic.x1 - pic.x0, ph = pic.h1 - pic.h0;
          if (px === 0 || px === pw - 1 || py === 0 || py === ph - 1) c = PIC[0];
          else if (px === pw - 3 && py === 2) c = PIC[3];
          else c = py > ph * 0.6 + (px % 5 < 2 ? -1 : 0) ? (py > ph * 0.75 ? PIC[4] : PIC[2]) : PIC[1];
        }
        if (!c && !left && farm && u >= farm.u0 && u < farm.u1 && lev < farm.h) c = farmDoorAt(u - farm.u0, farm.h - 1 - lev, farm.u1 - farm.u0, farm.h);
        if (!c && !left && u >= win.u0 && u < win.u1 && lev >= win.h0 - 2 && lev < win.h1) {
          const fu = u - win.u0, fl = lev - win.h0, mu = Math.floor((win.u0 + win.u1) / 2) - win.u0, ml = Math.floor((win.h1 - win.h0) / 2);
          if (fl < 0) c = WIN[2];                                                 // 창턱
          else if (fu < 2 || u >= win.u1 - 2 || lev >= win.h1 - 2 || fl < 1) c = fu < 1 || lev >= win.h1 - 1 ? WIN[1] : WIN[0];
          else if (fu === mu || fl === ml) c = WIN[0];                             // 창살
          else { c = [255, 255, 255]; alpha = mod(fu + fl, 13) < 2 ? 60 : 0; }     // 유리(뒤의 하늘이 보인다) + 반사광
        }
        if (!c && fence && lev < 8 && !(left && x >= door.x0 - 1 && x <= door.x1) && !(!left && farm && u >= farm.u0 - 1 && u <= farm.u1)) {
          const m = mod(u, 5);
          if (lev === 3) c = FENCE[2];
          else if (m < 2 && (lev < 7 || m === 0)) c = m === 1 ? FENCE[1] : FENCE[0];
        }
        if (!c && lev < 2) c = lev === 1 ? BASE[1] : BASE[0];                     // 걸레받이
        if (!c) { c = wallF(u, lev); if (left) c = shade(c, 0.9); }
        if (u === 0 && lev >= 2) c = shade(c, 0.82);                              // 가운데 모서리
      } else {
        const a = Math.floor(((cyy - cy) / s + dx) / 2), b = Math.floor(((cyy - cy) / s - dx) / 2);
        c = floorF(a, b);
        if (litAt) c = litFloor(c, litAt(cx, cyy), beam);
        const e = Math.min(a, b);
        if (e < 2) c = shade(c, 0.8); else if (e < 4) c = shade(c, 0.9);          // 벽 밑 그늘
      }
      const i = (y * w + x) * 4;
      d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = alpha;
    }
  }
}

// 상점 미리보기(작은 칸) — kind: 'wall' | 'floor' | 'door'
export function paintSwatch(img, kind, id) {
  const { width: w, height: h, data: d } = img;
  const dw = 12, dh = h - 4, dx0 = Math.floor((w - dw) / 2);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let c;
      if (kind === 'floor') c = pick(FLOORS, id)(Math.floor(y + x / 2), Math.floor(y - x / 2 + w / 2));
      else if (kind === 'wall') c = y >= h - 2 ? (y === h - 2 ? BASE[1] : BASE[0]) : pick(WALLS, id)(x, h - 1 - y);
      else {
        c = y >= h - 2 ? BASE[0] : shade(WALLS.worn(x, h - 1 - y), 0.95);
        if (x >= dx0 && x < dx0 + dw && y >= h - 2 - dh && y < h - 2) c = pick(DOORS, id)(x - dx0, y - (h - 2 - dh), dw, dh) || c;
      }
      const i = (y * w + x) * 4;
      d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
    }
  }
}

// 창문 유리의 네 꼭짓점(px) — 오른쪽 벽이라 벽 기울기대로 비스듬하다. 창으로 들어오는 햇빛(LightLayer)이 쓴다.
// 돌려주는 값: top0·top1(위 모서리, 모서리 쪽→바깥쪽), bot0·bot1(아래 모서리), base0·base1(창 아래 벽 밑선 = 바닥이 시작하는 곳), drop(창 높이)
export function windowQuad(g) {
  const { M, cy, s, win, px } = g, P = (u, lev) => [(M + u) * px, (cy - lev + u * s) * px];
  return { top0: P(win.u0, win.h1), top1: P(win.u1, win.h1), bot0: P(win.u0, win.h0), bot1: P(win.u1, win.h0), base0: P(win.u0, 0), base1: P(win.u1, 0), drop: (win.h1 - win.h0) * px, s };
}
