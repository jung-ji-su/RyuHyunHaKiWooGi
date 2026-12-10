// 3×3 밭(텃밭·꽃밭 공용, 1.0.253) — 배치와 "길로만 걷기" 경로. 전부 장면 폭 W에 대한 비율(px로 바꿔 쓴다).
// 두둑 사이 세로 길 AX 두 줄 + 양 끝 세로 길, 맨 위 가로 길 TOPY + 두둑 줄 사이 가로 길. 햄찌·농부·정원사는 이 길 그물 위로만 다닌다.
export const FIELD = { COLS: [0.195, 0.5, 0.805], ROWS: [0.57, 0.91, 1.25], AX: [0.3475, 0.6525], TOPY: 0.3, HR: 1.42, BEDW: 0.26, STEP: 0.34 };
// 땅 넓히기(1.0.264): 줄 수(3~5)만큼 같은 간격으로 아래에 붙는다. 장면 높이 = W × fieldHR(줄 수)
export const rowsOf = (n) => Array.from({ length: n }, (_, r) => FIELD.ROWS[0] + r * FIELD.STEP);
export const fieldHR = (n) => FIELD.HR + (n - 3) * FIELD.STEP;

export function makeField(W, bedTopH = 0, nRows = 3) {
  const { COLS, AX, TOPY } = FIELD, ROWS = rowsOf(nRows);
  const spot = (i) => ({ cx: COLS[i % 3] * W, cy: ROWS[Math.floor(i / 3)] * W });
  // 칸 i 옆에 서는 자리: 왼쪽·가운데 칸은 오른쪽 길에서 왼쪽을 보고, 오른쪽 칸은 가운데 오른쪽 길에서 오른쪽을 본다
  const standOf = (i) => { const c = i % 3, { cy } = spot(i); return { x: W * (c === 0 ? AX[0] : AX[1]), y: cy + bedTopH * 0.55, left: c !== 2 }; };
  const VL = [0.045, AX[0], AX[1], 0.955].map((f) => W * f), HL = [TOPY, ...ROWS.map((r, k) => r + (k === ROWS.length - 1 ? 0.13 : 0.17))].map((f) => W * f);
  const onV = (x) => VL.some((v) => Math.abs(v - x) < 2), onH = (y) => HL.some((h) => Math.abs(h - y) < 2), near = (a, b) => Math.abs(a - b) < 2;
  const routeTo = (from, to) => {
    if (!from || (near(from.y, to.y) && onH(from.y)) || (near(from.x, to.x) && onV(from.x))) return [to];
    const pts = [];
    let cur = from;
    if (!onV(cur.x)) {   // 가로 길 위: 목적지 쪽 세로 길로 먼저
      const v = onV(to.x) ? to.x : VL.reduce((a, b) => (Math.abs(b - to.x) < Math.abs(a - to.x) ? b : a));
      cur = { x: v, y: cur.y }; pts.push(cur);
      if (near(v, to.x)) { pts.push(to); return pts; }
    }
    const h = onH(to.y) ? to.y : HL.reduce((a, b) => (Math.abs(cur.y - b) + Math.abs(to.y - b) < Math.abs(cur.y - a) + Math.abs(to.y - a) ? b : a));
    if (!near(cur.y, h)) pts.push({ x: cur.x, y: h });
    if (!near(cur.x, to.x)) pts.push({ x: to.x, y: h });
    if (!near(h, to.y)) pts.push(to);
    return pts.length ? pts : [to];
  };
  const wanderSpot = () => (Math.random() < 0.5
    ? { x: VL[Math.floor(Math.random() * VL.length)], y: HL[0] + Math.random() * (HL[nRows] - HL[0]) }
    : { x: W * (0.06 + Math.random() * 0.88), y: HL[1 + Math.floor(Math.random() * nRows)] });
  return { spot, standOf, routeTo, wanderSpot, VL, HL };
}
