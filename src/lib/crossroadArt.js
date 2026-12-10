// 농장 갈림길 도트 그림(2026-12-10, 1.0.265) — 배경 한 장(하늘·먼 산·언덕 풍차·나무줄·풀밭·세 갈래 길·길 끝 목적지)과
// 움직이는 작은 그림들(구름·풍차 날개·새·나비·풀포기·표지판·깃발·우체통·허수아비·상인 수레·줍는 물건·길손).
// 배경은 화면을 3배로 줄인 도트 캔버스에 그려 pixelated로 키운다. 길·목적지 자리는 GEO(화면 비율)로 화면 코드와 같이 쓴다.
import { PixCanvas as S, pixUrl } from './pixelSprites.js';

// 화면 비율 좌표(x = W 비율, y = H 비율). 갈림길 가운데 = C
export const GEO = {
  C: { x: 0.5, y: 0.645 },
  paths: {
    flower: [[0.5, 0.645], [0.32, 0.635], [0.14, 0.605], [-0.12, 0.59]],
    veg: [[0.5, 0.645], [0.66, 0.56], [0.8, 0.48], [1.12, 0.41]],
    ranch: [[0.5, 0.645], [0.6, 0.73], [0.72, 0.8], [0.88, 0.85]],
  },
  hz: 0.3,
};
const pathW = (y) => 0.035 + Math.max(0, Math.min(1, (y - 0.38) / 0.56)) * 0.1;   // 길 폭(W 비율) — 멀수록(위로) 좁게

const rng = (seed) => { let h = 2166136261; for (const ch of String(seed)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; };
const INK = '#3a2618';

// 시간대·계절 팔레트(2·3단계에서 밤·눈을 더한다)
export const PALS = {
  day: {
    sky: ['#6ec1f0', '#8fd0f5', '#b4e0f8', '#d6f0fb'], mtn: '#9cc5dc', mtnL: '#c2dceb', snowcap: '#f4f9fd',
    hill: '#86c76c', hillD: '#6fb35a', hillL: '#a3d986', tree: '#4f9a4a', treeD: '#3b7d3c', treeL: '#68b45a',
    grass: '#8fd06c', grassD: '#7cc15c', grassL: '#a8de83', grassDD: '#66a94e',
    path: '#e3c592', pathD: '#cfa96f', pathE: '#b88f58', pebble: '#a99a86', pebbleL: '#d8cdbd',
    fl: ['#ff8fb0', '#ffd84a', '#ffffff', '#b98cf0', '#ff6b6b'], soil: '#8a5a3b', soilD: '#6b4429', sprout: '#5cb85c',
    barn: '#d8574a', barnD: '#a83b31', barnL: '#ee8270', roof: '#7a4a3a', roofD: '#5a3428', white: '#fff6e6', fence: '#f0e2c4', fenceD: '#b08a5a',
    mill: '#efe3cf', millD: '#c9b89a', millR: '#b85a3a',
    pond: '#6fb7e0', pondD: '#5aa3d0', pondL: '#bfe6fa', lily: '#5cb85c',
  },
};
export const palOf = (tod = 'day') => PALS[tod] ?? PALS.day;

// ── 배경 ──
export const roadBg = (gw, gh, tod = 'day', season = null) => pixUrl(`road:${gw}:${gh}:${tod}:${season ?? ''}`, () => {   // season = seasonEvent id(3단계: 크리스마스 눈 · 봄 벚나무)
  const snow = season === 'christmas';
  const P = palOf(tod), s = new S(gw, gh), r = rng(`road${gw}x${gh}`);
  const X = (fx) => Math.round(fx * gw), Y = (fy) => Math.round(fy * gh), hz = Y(GEO.hz);
  // 하늘(위 → 아래 네 띠, 띠 사이는 체크 무늬로 섞음)
  const bands = P.sky.length, bh = hz / bands;
  for (let y = 0; y < hz + 4; y++) {
    const b = Math.min(bands - 1, Math.floor(y / bh)), edge = y - b * bh;
    for (let x = 0; x < gw; x++) s.set(x, y, b < bands - 1 && edge > bh - 2 && (x + y) % 2 ? P.sky[b + 1] : P.sky[b]);
  }
  // 먼 산(눈 모자)
  const peaks = [[0.08, 0.205], [0.3, 0.19], [0.52, 0.215], [0.7, 0.18], [0.93, 0.2]];
  for (let x = 0; x < gw; x++) {
    let top = 99;
    for (const [px, py] of peaks) top = Math.min(top, Y(py) + Math.abs(x - X(px)) * 0.62);
    for (let y = Math.floor(top); y < hz + 6; y++) s.set(x, y, (x + y) % 7 === 0 ? P.mtnL : P.mtn);
    for (const [px, py] of peaks) if (Math.abs(x - X(px)) < 4) for (let y = Y(py); y < Y(py) + 3 - Math.abs(x - X(px)) * 0.5; y++) s.set(x, y, P.snowcap);
  }
  // 언덕 두 겹(왼쪽 언덕 꼭대기에 풍차 탑)
  const hill = (cx, cy, rx, ry, c, cl) => { for (let y = Y(cy) - ry; y < gh; y++) for (let x = X(cx) - rx; x <= X(cx) + rx; x++) { const dx = (x - X(cx)) / rx, dy = (y - Y(cy)) / ry; if (dx * dx + dy * dy <= 1 || y > Y(cy)) s.set(x, y, (dy < -0.75 && r() < 0.5) ? cl : c); } };
  hill(0.17, 0.3, Math.round(gw * 0.32), Math.round(gh * 0.05), P.hillD, P.hillL);
  hill(0.78, 0.315, Math.round(gw * 0.38), Math.round(gh * 0.04), P.hill, P.hillL);
  // 풍차 탑(날개는 따로 돈다)
  const mx = X(0.17), my = Y(0.255);
  for (let y = 0; y < 16; y++) { const hw = 2 + Math.floor(y / 5); s.rect(mx - hw, my + y, hw * 2 + 1, 1, P.mill).set(mx + hw, my + y, P.millD).set(mx - hw, my + y, P.millD); }
  s.rect(mx - 3, my - 3, 7, 3, P.millR).rect(mx - 2, my - 4, 5, 1, P.millR).rect(mx - 1, my + 10, 3, 6, P.roof).set(mx, my + 5, P.roof);
  // 나무줄(동글동글)
  for (let x = -2; x < gw + 4; x += 3 + Math.floor(r() * 3)) { const ty = Y(0.335) + Math.floor(r() * 3), rr = 2 + r() * 2.5; s.ell(x, ty, rr + 0.5, rr, P.tree); s.ell(x - 0.6, ty - 0.8, rr * 0.5, rr * 0.45, P.treeL); s.set(x, ty + rr - 1, P.treeD); }
  // 풀밭(앞으로 올수록 진한 줄무늬 + 잔풀)
  const gtop = Y(0.345);
  for (let y = gtop; y < gh; y++) for (let x = 0; x < gw; x++) { const n = r(); s.set(x, y, n < 0.06 ? P.grassD : n < 0.09 ? P.grassL : ((y - gtop) % 9 === 0 && n < 0.5) ? P.grassD : P.grass); }
  for (let k = 0; k < gw * gh * 0.012; k++) { const x = Math.floor(r() * gw), y = gtop + 3 + Math.floor(r() * (gh - gtop - 3)); s.set(x, y, P.grassDD).set(x, y - 1, P.grassD); if (r() < 0.4) s.set(x + 1, y - 1, P.grassL); }
  // 길(세 갈래 — 가장자리 진하게, 바퀴 자국·자갈)
  const onPath = new Set();
  for (const pts of Object.values(GEO.paths)) {
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], steps = Math.ceil(Math.hypot((x1 - x0) * gw, (y1 - y0) * gh));
      for (let k = 0; k <= steps; k++) { const t = k / steps, fx = x0 + (x1 - x0) * t, fy = y0 + (y1 - y0) * t, rw = (pathW(fy) * gw) / 2, ry = rw * 0.55; for (let dy = -Math.ceil(ry); dy <= ry; dy++) for (let dx = -Math.ceil(rw); dx <= rw; dx++) if ((dx * dx) / (rw * rw) + (dy * dy) / (ry * ry) <= 1) onPath.add(`${Math.round(fx * gw + dx)},${Math.round(fy * gh + dy)}`); }
    }
  }
  const has = (x, y) => onPath.has(`${x},${y}`);
  for (const key of onPath) {
    const [x, y] = key.split(',').map(Number); if (y < gtop) continue;
    const edge = !has(x - 1, y) || !has(x + 1, y) || !has(x, y - 1) || !has(x, y + 1), n = r();
    s.set(x, y, edge ? (n < 0.5 ? P.pathE : P.pathD) : n < 0.08 ? P.pathD : P.path);
  }
  for (let k = 0; k < 70; k++) { const pts = Object.values(GEO.paths)[k % 3], i = Math.floor(r() * (pts.length - 1)), t = r(), fx = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, fy = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t, off = (r() - 0.5) * pathW(fy) * gw * 0.8, x = Math.round(fx * gw + off), y = Math.round(fy * gh + off * 0.3); if (has(x, y) && has(x + 1, y)) { s.set(x, y, P.pebble).set(x + 1, y, P.pebbleL); if (r() < 0.4) s.set(x, y - 1, P.pebbleL); } }
  // 길가 꽃(점 두세 개 + 잎)
  for (let k = 0; k < 46; k++) { const x = Math.floor(r() * gw), y = gtop + 6 + Math.floor(r() * (gh - gtop - 8)); if (has(x, y) || has(x, y + 2)) continue; const c = P.fl[Math.floor(r() * P.fl.length)]; s.set(x, y + 1, P.grassDD).set(x, y, c).set(x - 1, y, c).set(x + 1, y, c).set(x, y - 1, c).set(x, y, '#ffe27a'); }
  // ── 길 끝 목적지 ──
  // 왼쪽: 꽃밭(울타리 + 꽃 무더기)
  const fy0 = Y(0.505), fy1 = Y(0.575);
  for (let y = fy0; y < fy1; y++) for (let x = 0; x < X(0.16) - (y - fy0) * 0.2; x++) { const n = r(); s.set(x, y, n < 0.35 ? P.fl[Math.floor(r() * 5)] : n < 0.5 ? P.grassDD : P.grassD); }
  for (let x = 0; x < X(0.17); x += 3) { s.rect(x, fy0 - 4, 1, 5, P.fence).set(x, fy0 - 5, P.fenceD); }
  s.rect(0, fy0 - 3, X(0.17), 1, P.fence);
  // 오른쪽 위: 밭이랑(멀리)
  const vx0 = X(0.79), vy0 = Y(0.375), vy1 = Y(0.44);
  for (let y = vy0; y < vy1; y++) for (let x = vx0 + Math.floor((vy1 - y) * 0.6); x < gw; x++) { const row = (y - vy0) % 3; s.set(x, y, row === 0 ? P.soilD : P.soil); if (row === 1 && (x + y) % 4 === 0) s.set(x, y, P.sprout); }
  for (let x = vx0 + 2; x < gw; x += 4) s.rect(x, vy0 - 3, 1, 3, P.fenceD);
  // 오른쪽 아래: 외양간 + 목초지 울타리 + 소 한 마리(가까이)
  const bx = X(0.79), by = Y(0.765), bw = Math.round(gw * 0.21), bhh = Math.round(gh * 0.07);
  s.rect(bx, by, bw, bhh, P.barn); for (let x = bx; x < bx + bw; x += 3) s.rect(x, by, 1, bhh, P.barnD);
  for (let k = 0; k < 6; k++) s.rect(bx - 2 + k, by - 1 - k, bw + 4 - k * 2, 1, k % 2 ? P.roofD : P.roof);
  const dx0 = bx + Math.round(bw / 2) - 4, dy0 = by + bhh - 9;
  s.rect(dx0, dy0, 8, 9, P.roofD).rect(dx0, dy0, 8, 1, P.white).line(dx0, dy0, dx0 + 7, dy0 + 8, P.white).line(dx0 + 7, dy0, dx0, dy0 + 8, P.white);
  s.rect(bx + 3, by + 3, 4, 3, P.white).rect(bx + bw - 7, by + 3, 4, 3, P.white);
  const fyR = Y(0.875);
  for (let x = X(0.76); x < gw; x += 4) s.rect(x, fyR - 5, 2, 6, P.fence).set(x + 1, fyR - 5, P.fenceD);
  s.rect(X(0.76), fyR - 4, gw, 1, P.fence).rect(X(0.76), fyR - 2, gw, 1, P.fenceD);
  const cx = X(0.9), cy = Y(0.93);
  s.ell(cx, cy + 4, 5, 1.2, P.grassDD).rect(cx - 4, cy - 3, 8, 5, P.white).px([[cx - 2, cy - 2], [cx - 1, cy - 2], [cx + 2, cy], [cx + 3, cy - 1]], '#2a2220');
  s.rect(cx - 7, cy - 4, 4, 4, P.white).rect(cx - 8, cy - 1, 3, 2, '#f7b5c4').set(cx - 6, cy - 3, '#2a2220');
  for (const lx of [cx - 3, cx - 1, cx + 2, cx + 3]) s.rect(lx, cy + 2, 1, 2, '#6b4429');
  // 왼쪽 아래: 연못(물결 · 연잎 · 갈대 · 돌)
  const px0 = X(0.19), py0 = Y(0.855), prx = Math.round(gw * 0.17), pry = Math.round(gh * 0.042);
  s.ell(px0, py0 + 1, prx + 2, pry + 2, P.pebble).ell(px0, py0, prx + 1, pry + 1, P.pebbleL).ell(px0, py0, prx, pry, P.pond).ell(px0 + 2, py0 + 1, prx - 4, pry - 2, P.pondD);
  for (let k = 0; k < 7; k++) { const x = px0 - prx + 5 + Math.floor(r() * (prx * 2 - 10)), y = py0 - pry + 3 + Math.floor(r() * (pry * 2 - 5)); s.rect(x, y, 3, 1, P.pondL); }
  for (const [lx, ly] of [[-0.5, -0.2], [0.35, 0.3], [0.1, -0.45]]) { const x = px0 + Math.round(lx * prx), y = py0 + Math.round(ly * pry); s.ell(x, y, 2.4, 1.3, P.lily).set(x + 1, y, P.pondD); }
  s.set(px0 + Math.round(0.35 * prx) - 1, py0 + Math.round(0.3 * pry) - 1, '#ff8fb0').set(px0 + Math.round(0.35 * prx), py0 + Math.round(0.3 * pry) - 2, '#ffd6e2');
  for (const rx0 of [px0 + prx - 3, px0 + prx, px0 - prx + 1]) for (let h = 0; h < 6; h++) s.set(rx0 + (h > 3 ? 1 : 0), py0 - h, P.treeD).set(rx0 + 1, py0 - 5, '#8a5a3b');
  // 왼쪽 큰 나무(가까이)
  const tx = X(0.06), ty = Y(0.705);
  s.rect(tx - 2, ty, 4, 12, P.roof).rect(tx - 2, ty, 1, 12, P.roofD).ell(tx, ty + 12, 6, 1.6, P.grassDD);
  const [cD, cM, cL] = season === 'spring' ? ['#e58fb0', '#f6b6cc', '#ffdbe7'] : [P.treeD, P.tree, P.treeL];
  s.ell(tx, ty - 6, 11, 9, cD).ell(tx - 1, ty - 8, 10, 8, cM).ell(tx - 4, ty - 11, 4.5, 3.5, cL).ell(tx + 4, ty - 5, 3, 2.5, cL);
  if (season !== 'spring') for (const [ax, ay] of [[-4, -4], [3, -10], [6, -2]]) s.set(tx + ax, ty + ay, P.fl[4]);
  // 앞쪽 덤불
  for (const [fx, fy, rr] of [[0.5, 0.995, 6], [0.62, 1.0, 4.5], [0.06, 1.0, 5]]) { s.ell(X(fx), Y(fy), rr + 1, rr * 0.7, P.treeD).ell(X(fx) - 1, Y(fy) - 1, rr, rr * 0.6, P.tree).ell(X(fx) - 2, Y(fy) - 2, rr * 0.4, rr * 0.3, P.treeL); }
  if (snow) {   // 눈: 풀밭에 쌓인 눈 무더기 · 지붕·나무·울타리 위 · 길가 · 연못 얼음 가장자리
    const SN = '#f6fbff', SND = '#d8e6f3', GR = [P.grass, P.grassD, P.grassL, P.grassDD], isGrass = (x, y) => y > gtop && GR.includes(s.get(x, y)) && GR.includes(s.get(x, y + 1)) && !has(x, y + 1);
    for (let k = 0; k < gw * gh * 0.0045; k++) { const x = Math.floor(r() * gw), y = gtop + 2 + Math.floor(r() * (gh - gtop - 2)), w = 3 + Math.floor(r() * 5); for (let i = 0; i < w; i++) if (isGrass(x + i, y)) { s.set(x + i, y, i && i < w - 1 ? SN : SND).set(x + i, y + 1, SN); if (i > 1 && i < w - 2 && isGrass(x + i, y - 1)) s.set(x + i, y - 1, SND); } }
    for (const key of onPath) { const [x, y] = key.split(',').map(Number); if (y > gtop && (!has(x, y - 1) || !has(x, y + 1)) && r() < 0.55) s.set(x, y, SN); }
    for (let k = 0; k < 6; k++) s.rect(bx - 2 + k, by - 1 - k, bw + 4 - k * 2, 1, k % 2 ? SND : SN);
    s.ell(tx - 1, ty - 13, 8, 3, SN).ell(tx + 2, ty - 12, 4, 1.6, SND);
    s.rect(X(0.76), fyR - 5, gw, 1, SN).rect(0, fy0 - 4, X(0.17), 1, SN);
    for (let x = vx0 + 2; x < gw; x += 4) s.set(x, vy0 - 4, SN);
    s.rect(mx - 3, my - 4, 7, 1, SN);
    for (let a = 0; a < Math.PI * 2; a += 0.05) { const x = Math.round(px0 + Math.cos(a) * (prx - 1)), y = Math.round(py0 + Math.sin(a) * (pry - 1)); s.set(x, y, '#e6f4ff'); }
  }
  return s;
});

// ── 움직이는 작은 그림 ──
export const cloudSprite = (v = 0) => pixUrl(`rcloud:${v}`, () => {
  const s = new S(30, 11), r = rng(`cl${v}`);
  for (const [x, y, rx, ry] of [[8, 7, 6, 3.6], [15, 5, 7, 4.6], [23, 7, 6, 3.4], [12 + r() * 6, 8, 9, 2.6]]) s.ell(x, y, rx, ry, '#ffffff');
  s.only('#ffffff', (x, y) => y >= 8, '#e4f2fb');
  return s;
});
export const sunSprite = () => pixUrl('rsun', () => { const s = new S(17, 17); s.ell(8.5, 8.5, 6.5, 6.5, '#ffd84a').ell(7.5, 7.5, 4.5, 4.5, '#ffe98a').set(6, 6, '#fff7cf'); for (const [x, y] of [[8, 0], [8, 16], [0, 8], [16, 8], [2, 2], [14, 2], [2, 14], [14, 14]]) s.set(x, y, '#ffd84a'); return s; });
export const bladesSprite = () => pixUrl('rblades', () => {
  const s = new S(25, 25), c = 12;
  const arm = (dx, dy) => { for (let k = 2; k <= 12; k++) { const x = c + dx * k, y = c + dy * k; s.set(x, y, '#8a5a3b'); if (k > 4) { s.set(x + dy, y - dx, '#fff6e6').set(x + dy * 2, y - dx * 2, '#efe3cf'); if (k % 2) s.set(x + dy * 2, y - dx * 2, '#c9b89a'); } } };
  arm(1, 0); arm(-1, 0); arm(0, 1); arm(0, -1);
  s.ell(c + 0.5, c + 0.5, 1.8, 1.8, '#5a3428');
  return s.outline(INK);
});
export const birdSprite = (f = 0) => pixUrl(`rbird:${f % 2}`, () => { const s = new S(9, 5); if (f % 2) s.px([[0, 0], [1, 1], [2, 2], [3, 2], [4, 3], [5, 2], [6, 2], [7, 1], [8, 0]], '#3a3a4a'); else s.px([[0, 3], [1, 2], [2, 2], [3, 2], [4, 3], [5, 2], [6, 2], [7, 2], [8, 3]], '#3a3a4a'); return s; });
const BFLY = [['#ff8fb0', '#d9608a'], ['#ffd84a', '#d9a81c'], ['#9fd8ff', '#5aa9d9'], ['#ffffff', '#cfcfe0']];
export const butterflySprite = (v = 0, f = 0) => pixUrl(`rbfly:${v % 4}:${f % 2}`, () => {
  const s = new S(9, 7), [a, b] = BFLY[v % 4];
  if (f % 2) { s.rect(1, 1, 3, 3, a).rect(5, 1, 3, 3, a).rect(2, 4, 2, 2, b).rect(5, 4, 2, 2, b); } else { s.rect(3, 1, 1, 3, a).rect(5, 1, 1, 3, a).rect(3, 4, 1, 2, b).rect(5, 4, 1, 2, b); }
  s.rect(4, 1, 1, 5, '#3a2618').set(3, 0, '#3a2618').set(5, 0, '#3a2618');
  return s;
});
export const tuftSprite = (v = 0) => pixUrl(`rtuft:${v % 3}`, () => {
  const s = new S(11, 9), c = ['#6fb35a', '#86c76c', '#5a9a48'];
  const blades = [[[5, 8], [5, 1]], [[5, 8], [2, 2]], [[5, 8], [8, 2]], [[4, 8], [0, 4]], [[6, 8], [10, 4]]];
  blades.forEach(([[x0, y0], [x1, y1]], i) => s.line(x0, y0, x1 + (v === 1 ? 1 : 0), y1 + (v === 2 ? 1 : 0), c[i % 3]));
  if (v === 2) s.set(5, 0, '#ffd84a').set(4, 1, '#ffd84a').set(6, 1, '#ffd84a');
  return s;
});

// 표지판 기둥(판자는 따로) — 12×46
export const postSprite = () => pixUrl('rpost', () => {
  const s = new S(12, 46);
  s.rect(4, 3, 4, 40, '#b07a48').rect(4, 3, 1, 40, '#d49b62').rect(7, 3, 1, 40, '#8a5a32');
  for (let y = 8; y < 42; y += 7) s.set(6, y, '#8a5a32').set(5, y + 1, '#8a5a32');
  s.rect(3, 1, 6, 3, '#7a4a2a').rect(4, 0, 4, 1, '#7a4a2a');
  s.ell(6, 44, 6, 2, '#8a6a4a').ell(3, 43, 2, 1.4, '#a99a86').ell(9, 44, 2, 1.4, '#a99a86');
  return s.outline(INK);
});
// 판자 — 화살표 끝이 한쪽(dir)으로 뾰족. 44×15. 아이콘 칸은 반대쪽 끝(글자는 화면이 얹는다)
const BOARD = { flower: ['#ffd6e2', '#f2a7bd', '#c9708e'], veg: ['#f6dfa9', '#e2b874', '#a9783e'], ranch: ['#e8cfae', '#c9a479', '#8a6440'] };
export const boardSprite = (kind, dir = 'right') => pixUrl(`rboard:${kind}:${dir}`, () => {
  const s = new S(44, 15), [L, M, D] = BOARD[kind] ?? BOARD.veg;
  for (let x = 0; x < 44; x++) { const tip = dir === 'right' ? Math.max(0, x - 36) : Math.max(0, 7 - x); for (let y = 1 + tip; y < 14 - tip; y++) s.set(x, y, y === 13 - tip ? D : y === 1 + tip ? L : (y === 5 || y === 9) && x % 5 ? M : L); }
  for (let y = 2; y < 13; y++) { const x = dir === 'right' ? 2 : 41; s.set(x, y, M); }
  s.set(dir === 'right' ? 4 : 39, 4, D).set(dir === 'right' ? 4 : 39, 10, D);   // 못
  return s.outline(INK);
});
// 판자 아이콘 13×13
export const iconSprite = (kind) => pixUrl(`ricon:${kind}`, () => {
  const s = new S(13, 13);
  if (kind === 'flower') { for (const [x, y] of [[6, 3], [3, 6], [9, 6], [6, 9], [4, 4], [8, 4], [4, 8], [8, 8]]) s.ell(x + 0.5, y + 0.5, 2, 2, '#ff6f96'); s.ell(6.5, 6.5, 2, 2, '#ffd84a').set(6, 6, '#fff3a0'); s.rect(6, 10, 1, 3, '#3e8e41').set(5, 11, '#5cb85c'); }
  else if (kind === 'veg') { s.ell(6.5, 8, 2.6, 4.6, '#f28a2e').px([[5, 7], [7, 9], [6, 11]], '#c9631a').set(5, 6, '#ffb070'); for (const [x0, x1] of [[6, 3], [6, 6], [7, 10]]) s.line(x0, 4, x1, 0, '#5cb85c'); s.set(6, 1, '#3e8e41'); }
  else { s.ell(6.5, 7.5, 5.5, 4.5, '#ffffff').ell(4, 6, 2, 1.6, '#2a2220').ell(9, 9, 1.6, 1.4, '#2a2220').ell(6.5, 10.5, 3, 1.8, '#f7b5c4').px([[5, 10], [8, 10]], '#c9708e').px([[1, 3], [2, 3], [11, 3], [10, 3]], '#d9c2a0').px([[4, 7], [9, 7]], '#1b1412'); }
  return s.outline(INK);
});
// 알림 깃발 7×12 — care 빨강 · ripe 노랑, frame 0/1(펄럭)
export const flagSprite = (kind = 'care', f = 0) => pixUrl(`rflag:${kind}:${f % 2}`, () => {
  const s = new S(8, 12), c = kind === 'care' ? ['#ff4d5e', '#c8263a'] : ['#ffd84a', '#d9a81c'];
  s.rect(0, 0, 1, 12, '#6b4429');
  if (f % 2) { s.rect(1, 1, 5, 4, c[0]).rect(6, 2, 1, 2, c[0]).rect(1, 4, 5, 1, c[1]); } else { s.rect(1, 1, 6, 3, c[0]).rect(1, 4, 4, 1, c[0]).rect(5, 4, 1, 1, c[1]); }
  s.set(2, 2, '#ffffff').set(2, 3, '#ffffff');
  return s.outline(INK);
});
// 우체통 14×22 — 깃발 올림(편지 있음) / 내림
export const mailboxSprite = (up = false) => pixUrl(`rmail:${up ? 1 : 0}`, () => {
  const s = new S(16, 22);
  s.rect(6, 9, 3, 13, '#8a5a32').rect(6, 9, 1, 13, '#b07a48');
  s.rect(1, 3, 12, 7, '#4f86c6').ell(7, 3.5, 6, 2.5, '#4f86c6').rect(1, 8, 12, 2, '#3a659c').rect(2, 3, 1, 5, '#7fb0e6');
  s.rect(1, 4, 2, 5, '#3a659c');
  if (up) s.rect(13, 0, 1, 7, '#6b4429').rect(14, 0, 2, 3, '#ff4d5e'); else s.rect(13, 5, 1, 4, '#6b4429').rect(13, 8, 3, 1, '#ff4d5e');
  return s.outline(INK);
});
export const letterSprite = () => pixUrl('rletter', () => { const s = new S(9, 7); s.rect(0, 0, 9, 7, '#fff6e6').line(0, 0, 4, 3, '#d9b48a').line(8, 0, 4, 3, '#d9b48a').set(4, 4, '#ff6f96'); return s.outline(INK); });
// 허수아비 18×28, frame 0 기본 · 1 팔 위로
export const scarecrowSprite = (f = 0, hat = 'straw') => pixUrl(`rscare:${f % 2}:${hat}`, () => {   // hat: straw · santa · witch · flower
  const s = new S(18, 28);
  s.rect(8, 9, 2, 19, '#8a5a32');
  if (f % 2) { s.line(9, 13, 2, 7, '#8a5a32').line(9, 13, 16, 7, '#8a5a32'); s.rect(1, 5, 2, 2, '#f0cf6a').rect(15, 5, 2, 2, '#f0cf6a'); } else { s.rect(1, 12, 16, 2, '#8a5a32'); s.rect(0, 11, 2, 3, '#f0cf6a').rect(16, 11, 2, 3, '#f0cf6a'); }
  s.rect(5, 12, 8, 8, '#5aa0d8').rect(5, 12, 8, 1, '#3f7fb8').set(7, 15, '#f28a2e').set(10, 17, '#f28a2e').rect(5, 19, 8, 1, '#f0cf6a');
  s.ell(9, 7.5, 3.6, 3.4, '#f6e0b0').px([[7, 7], [11, 7]], '#3a2618').px([[8, 9], [9, 9], [10, 9]], '#c9631a');
  if (hat === 'santa') s.rect(5, 3, 9, 2, '#ffffff').rect(6, 1, 7, 2, '#d8574a').rect(9, 0, 3, 1, '#d8574a').set(12, 0, '#ffffff').set(13, 1, '#ffffff');
  else if (hat === 'witch') s.rect(3, 4, 12, 1, '#4a3a6a').rect(6, 2, 6, 2, '#4a3a6a').rect(7, 0, 3, 2, '#4a3a6a').rect(6, 3, 6, 1, '#f0b91c');
  else { s.rect(4, 3, 10, 1, '#e0b04a').rect(6, 0, 6, 3, '#e0b04a').rect(6, 2, 6, 1, '#d8574a'); if (hat === 'flower') s.set(7, 1, '#ff8fb0').set(10, 1, '#ffd6e2').set(11, 2, '#ff8fb0'); }
  return s.outline(INK);
});
// 떠돌이 상인 수레 34×26(차양 줄무늬·바퀴·보따리)
export const cartSprite = () => pixUrl('rcart', () => {
  const s = new S(34, 26);
  s.rect(3, 11, 26, 8, '#b07a48').rect(3, 11, 26, 1, '#d49b62').rect(3, 18, 26, 1, '#8a5a32');
  for (let x = 3; x < 29; x += 4) s.rect(x, 12, 1, 6, '#8a5a32');
  s.rect(4, 2, 1, 9, '#6b4429').rect(27, 2, 1, 9, '#6b4429');
  for (let x = 1; x < 31; x++) for (let y = 0; y < 4; y++) s.set(x, y, Math.floor((x - 1) / 3) % 2 ? '#ffffff' : '#e8584a');
  for (let x = 1; x < 31; x += 3) s.set(x + 1, 4, Math.floor((x - 1) / 3) % 2 ? '#ffffff' : '#e8584a');
  s.ell(9, 9, 3.4, 2.6, '#f2d48a').ell(16, 8.5, 3, 2.6, '#9b4f8f').ell(22, 9, 3, 2.4, '#7cc46a').set(16, 6, '#ffd84a');
  s.ell(8, 21.5, 3.6, 3.6, '#6b4429').ell(8, 21.5, 1.4, 1.4, '#d49b62').ell(24, 21.5, 3.6, 3.6, '#6b4429').ell(24, 21.5, 1.4, 1.4, '#d49b62');
  s.rect(29, 14, 5, 1, '#8a5a32');
  return s.outline(INK);
});
// 상인 햄찌 22×24(회색 털 · 큰 밀짚모자 · 보따리), frame 0/1(손 흔들기)
export const merchantSprite = (f = 0) => pixUrl(`rmerch:${f % 2}`, () => {
  const s = new S(22, 24);
  s.ell(15, 14, 5, 5, '#9c6a3c').ell(15, 13, 3.5, 3.5, '#c9925a').set(15, 10, '#6b4429');   // 보따리
  s.ell(10, 15, 7, 7.5, '#a9a29b').ell(10, 18, 4.5, 4.5, '#e8e2dc');
  s.ell(5, 6.5, 1.8, 1.8, '#a9a29b').ell(15, 6.5, 1.8, 1.8, '#a9a29b');
  s.rect(1, 6, 19, 2, '#e0b04a').ell(10, 5, 5.5, 3, '#f0cf6a').rect(5, 6, 11, 1, '#d8574a');
  s.px([[7, 11], [12, 11]], '#1b1412').set(7, 10, '#ffffff').px([[9, 13], [10, 13]], '#f29aa8');
  s.px([[5, 13], [15, 13]], '#f29aa8');
  if (f % 2) s.ell(2.5, 10, 1.6, 1.8, '#c7c0b8'); else s.ell(3, 15, 1.6, 1.6, '#c7c0b8');
  s.ell(7, 22.5, 2, 1, '#f29aa8').ell(13, 22.5, 2, 1, '#f29aa8');
  return s.outline(INK);
});
// 줍는 물건 9×9
export const pickSprite = (kind) => pixUrl(`rpick:${kind}`, () => {
  const s = new S(9, 9);
  if (kind === 'coin') { s.ell(4.5, 4.5, 4, 4, '#ffd23f').ell(4.5, 4.5, 2.6, 2.6, '#f0b91c').rect(4, 2, 1, 5, '#fff3a0').set(3, 2, '#fff7cf'); }
  else if (kind === 'seed') { s.rect(1, 2, 7, 7, '#e9d3a2').rect(1, 2, 7, 1, '#c9a066').rect(2, 0, 5, 2, '#c9a066').ell(4.5, 5.5, 1.8, 2, '#5cb85c').set(4, 4, '#86d06a'); }
  else { s.ell(4.5, 5.5, 3, 3.3, '#b8742e').ell(3.6, 4.6, 1, 1, '#d89a52').rect(1, 1, 7, 3, '#7a4a2a').rect(2, 1, 5, 1, '#9c6a3c').set(4, 0, '#5a3428'); }
  return s.outline(INK);
});
// 길손 22×16, 옆모습 걷기 frame 0/1(왼쪽을 본다 — 오른쪽으로 갈 땐 뒤집는다)
const BEAST = {
  fox: { b: '#f08a3c', d: '#c0611a', l: '#fff3e6', ear: '#3a2618', tail: true },
  rabbit: { b: '#f4efe8', d: '#cfc6ba', l: '#ffffff', ear: '#f7b5c4', long: true },
  cat: { b: '#9a9aa6', d: '#6f6f7c', l: '#d6d6de', ear: '#f7b5c4', stripes: true },
  squirrel: { b: '#c9783a', d: '#8a4f22', l: '#f6dcb8', ear: '#8a4f22', bush: true },
  deer: { b: '#c08a5a', d: '#7a5232', l: '#f6e6cf', ear: '#7a5232', tall: true, spots: true },
  hedgehog: { b: '#b89a7a', d: '#6b5038', l: '#f3e4cf', ear: '#6b5038', spiky: true },
  raccoon: { b: '#8f8a86', d: '#3f3a38', l: '#d9d4cf', ear: '#3f3a38', mask: true, ringed: true },
};
export const visitorSprite = (id, f = 0) => pixUrl(`rvis:${id}:${f % 2}`, () => {
  const s = new S(22, 16), up = f % 2;
  if (id === 'owl') {   // 부엉이: 서서 뒤뚱(앞모습에 가깝게)
    const b = '#8a6440', d = '#5f4228', l = '#e9d6b0';
    s.ell(11, 9 - up * 0.5, 5.5, 6, b).ell(11, 11, 3.6, 3.6, l).px([[10, 10], [12, 11], [10, 12]], d);
    s.px([[6, 2], [7, 3], [16, 2], [15, 3]], b).ell(9, 6, 2, 2, '#fff6e6').ell(13, 6, 2, 2, '#fff6e6').set(9, 6, '#1b1412').set(13, 6, '#1b1412').set(11, 8, '#f0b91c');
    s.ell(5.5, 10, 1.6, 3.2, d).ell(16.5, 10, 1.6, 3.2, d);
    s.px(up ? [[9, 15], [10, 15], [13, 14], [14, 14]] : [[9, 14], [10, 14], [13, 15], [14, 15]], '#f0b91c');
    return s.outline(INK);
  }
  const c = BEAST[id] ?? BEAST.cat, ly = c.tall ? 2 : 0;   // tall = 다리가 긴 아기 사슴(몸을 위로 올림)
  s.ell(12, 10 - ly, 6.5, 3.6, c.b).ell(12, 11.5 - ly, 4.5, 1.8, c.l);
  if (c.bush) s.ell(19, 6, 3, 4.5, c.b).ell(19.5, 5, 1.6, 2.5, c.l);   // 다람쥐 꼬리(위로 둥글게)
  else if (c.ringed) { s.ell(19.5, 9, 3, 1.8, c.b); s.px([[18, 8], [18, 9], [20, 8], [20, 9]], c.d); }   // 너구리 줄무늬 꼬리
  else if (c.spiky) { for (let x = 7; x < 19; x += 2) s.set(x, 5, c.d).set(x + 1, 6, c.d); s.ell(12, 8, 6, 2.6, c.d); }   // 고슴도치 가시
  else if (c.tail) s.ell(19.5, 8, 3.2, 2.2, c.b).px([[21, 7], [21, 8], [20, 6]], c.l);
  else if (c.long) s.ell(19, 9, 1.8, 1.8, c.l);
  else if (c.tall) s.px([[18, 7], [19, 7]], c.l);
  else s.line(18, 10, 21, 5, c.b).set(21, 4, c.d);
  if (c.stripes) s.px([[10, 7], [10, 8], [13, 7], [13, 8], [16, 8]], c.d);
  if (c.spots) s.px([[10, 6], [13, 7], [15, 6], [11, 8]], c.l);
  const hy = 7 - ly;
  s.ell(5.5, hy, 3.8, 3.4, c.b).ell(4.2, hy + 1.6, 2.2, 1.4, c.l);
  if (c.mask) s.rect(3, hy - 1, 5, 2, c.d).set(4, hy - 1, '#ffffff');
  if (c.long) { s.rect(4, 0, 2, 5, c.b).rect(7, 0, 2, 5, c.b).set(4, 1, c.ear).set(7, 1, c.ear); }
  else { s.px([[3, hy - 4], [3, hy - 5], [4, hy - 4]], c.b).px([[7, hy - 4], [7, hy - 5], [8, hy - 4]], c.b).set(3, hy - 5, c.ear).set(7, hy - 5, c.ear); }
  s.set(4, hy - 1, '#1b1412').set(2, hy + 1, '#3a2618');
  const legs = up ? [[8, 13], [10, 14], [14, 14], [16, 13]] : [[7, 14], [10, 13], [14, 13], [17, 14]];
  for (const [x, y] of legs) s.rect(x, 12 - ly - (c.tall ? 1 : 0), 1, y - 11 + ly + (c.tall ? 1 : 0), c.d);
  return s.outline(INK);
});
export const heartSprite = () => pixUrl('rheart', () => { const s = new S(7, 6); s.px([[1, 0], [2, 0], [4, 0], [5, 0]], '#ff6f96').rect(0, 1, 7, 2, '#ff6f96').rect(1, 3, 5, 1, '#ff6f96').rect(2, 4, 3, 1, '#ff6f96').set(3, 5, '#ff6f96').set(1, 1, '#ffd0dc'); return s.outline(INK); });

// 이장님 22×28 — 흰 눈썹·수염, 둥근 안경, 중절모, 지팡이. frame 0/1(지팡이 톡톡)
export const chiefSprite = (f = 0) => pixUrl(`rchief:${f % 2}`, () => {
  const s = new S(22, 28), fur = '#e9c79a', furD = '#c9a070', belly = '#fff3e0';
  s.ell(10, 19, 7, 7.5, '#6b8f5a').rect(4, 19, 13, 1, '#5a7a4a').ell(10, 22, 4, 3.5, belly);   // 조끼
  s.ell(10, 11, 6.5, 5.6, fur).ell(10, 13.5, 4, 2.8, belly);
  s.ell(4.5, 7.5, 1.8, 1.8, furD).ell(15.5, 7.5, 1.8, 1.8, furD);
  s.rect(2, 6, 17, 1, '#4a3a5a').rect(5, 1, 11, 5, '#5a4a6a').rect(5, 4, 11, 1, '#d8574a');   // 모자
  s.ell(7.5, 11, 1.8, 1.8, '#3a2618').ell(12.5, 11, 1.8, 1.8, '#3a2618').set(7.5, 11, '#fff6e6').set(12.5, 11, '#fff6e6').set(10, 11, '#3a2618');   // 안경
  s.px([[6, 9], [7, 9], [8, 9], [12, 9], [13, 9], [14, 9]], '#ffffff');   // 흰 눈썹
  s.px([[8, 14], [9, 15], [10, 15], [11, 15], [12, 14], [7, 15], [13, 15]], '#ffffff').set(10, 13, '#f29aa8');   // 수염·코
  s.ell(7, 26.5, 2.2, 1, furD).ell(13, 26.5, 2.2, 1, furD);
  const cy = f % 2 ? 1 : 0;
  s.rect(19, 13 + cy, 1, 14 - cy, '#8a5a32').rect(17, 13 + cy, 3, 1, '#8a5a32').ell(17, 18, 1.6, 1.6, fur);   // 지팡이와 손
  return s.outline(INK);
});
// 말풍선 9×9 — '!'(부탁 있음) · 'box'(다 했음, 상자)
export const bubbleSprite = (kind = '!') => pixUrl(`rbub:${kind}`, () => {
  const s = new S(11, 11);
  s.rect(0, 0, 11, 8, '#ffffff').set(4, 8, '#ffffff').set(5, 8, '#ffffff').set(4, 9, '#ffffff');
  if (kind === '!') s.rect(5, 1, 1, 4, '#d8574a').set(5, 6, '#d8574a');
  else s.rect(2, 3, 7, 4, '#e8584a').rect(2, 2, 7, 1, '#ff8a7a').rect(5, 2, 1, 5, '#ffd84a');
  return s.outline(INK);
});
// 선물 상자 13×12, open = 뚜껑 열림
export const boxSprite = (open = false) => pixUrl(`rbox:${open ? 1 : 0}`, () => {
  const s = new S(13, 12);
  s.rect(1, 5, 11, 7, '#e8584a').rect(1, 5, 11, 1, '#c8263a').rect(6, 5, 1, 7, '#ffd84a');
  if (open) s.rect(0, 0, 13, 2, '#ff8a7a').rect(6, 0, 1, 2, '#ffd84a').line(2, 2, 4, 4, '#ffd84a');
  else s.rect(0, 2, 13, 3, '#ff8a7a').rect(6, 2, 1, 3, '#ffd84a').px([[4, 1], [5, 0], [7, 0], [8, 1]], '#ffd84a');
  return s.outline(INK);
});
// 달 15×15(초승달 느낌) · 별 3×3
export const moonSprite = () => pixUrl('rmoon', () => { const s = new S(15, 15); s.ell(7.5, 7.5, 6.5, 6.5, '#fff3b8').ell(7.5, 7.5, 6.5, 6.5, '#fff3b8'); s.ell(10.5, 5.5, 5, 5, 0); s.px([[5, 9], [4, 7], [6, 11]], '#efd98a'); return s; });

// ── 3단계 계절 장식 ──
// 화환 12×12(표지판 기둥 꼭대기)
export const wreathSprite = () => pixUrl('rwreath', () => {
  const s = new S(12, 12);
  s.ell(6, 6, 5.5, 5.5, '#3f8a4a').ell(6, 6, 2.6, 2.6, 0).px([[2, 4], [9, 3], [10, 7], [4, 10], [7, 10]], '#d8574a').px([[3, 7], [8, 2]], '#ffd84a');
  s.rect(4, 9, 4, 2, '#d8574a').px([[3, 11], [8, 11]], '#d8574a');
  return s.outline(INK);
});
// 작은 크리스마스트리 16×24(별·장식)
export const xtreeSprite = () => pixUrl('rxtree', () => {
  const s = new S(16, 24);
  for (let y = 3; y < 20; y++) { const hw = Math.floor(((y - 3) % 6) * 0.9 + (y - 3) / 3.2); s.rect(8 - hw, y, hw * 2 + 1, 1, y % 6 === 2 ? '#2f7a3e' : '#3f9a4e'); }
  s.rect(7, 20, 3, 3, '#8a5a32').rect(5, 22, 7, 2, '#d8574a');
  s.px([[8, 1], [7, 2], [9, 2], [8, 2], [8, 3]], '#ffd84a');
  s.px([[6, 8], [10, 11], [5, 14], [11, 16], [8, 17], [7, 12]], '#ff6b6b').px([[9, 7], [5, 11], [10, 15], [4, 18]], '#9fd8ff');
  s.rect(4, 5, 1, 1, '#ffffff').set(12, 18, '#ffffff');
  return s.outline(INK);
});
// 호박 등 12×10(할로윈)
export const pumpkinSprite = () => pixUrl('rpumpkin', () => {
  const s = new S(12, 10);
  s.ell(6, 6, 5.5, 4, '#f08a2e').px([[3, 4], [3, 5], [3, 6], [3, 7], [8, 4], [8, 5], [8, 6], [8, 7]], '#c9631a').rect(5, 0, 2, 2, '#5a7a3a');
  s.px([[4, 5], [7, 5], [4, 8], [5, 8], [6, 8], [7, 8]], '#ffe27a');
  return s.outline(INK);
});
