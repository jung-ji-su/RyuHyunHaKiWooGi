// 얼굴 끼우기(포토존) 프레임 — 부리부리 몸통 그림판에 얼굴 자리를 원형으로 뚫어, 사진 "위에" 얹는다.
// 순서: 사진(칸 전체) → 이 그림판(구멍은 투명) → 구멍 테두리. 촬영 화면의 오버레이·가이드 원과 저장 합성이 **같은 함수·같은 값**을 쓴다.
// 좌표는 전부 칸(cell) 픽셀(cw×ch) 기준. 미리보기/저장은 composeStrip의 scale로만 줄어들고, 촬영 화면은 같은 비율 박스에 100%로 깔아 맞춘다
// (transform: scale에 의존하지 않음). 그림은 다른 프레임처럼 이미지 에셋 없이 canvas로 그린다.
//
// 프레임 데이터: face: { art: 'basic'|'bath'|'santa'|'flower' | [칸마다 art…], hole?: { strip: {cx, cy, r}, grid: {cx, cy, r} } }
//   cx·cy = 칸 너비·높이에 대한 비율, r = min(cw, ch)에 대한 비율.

export const FACE_HOLES = {
  strip: { cx: 0.5, cy: 0.45, r: 0.25 },   // 640×480 가로 칸
  grid: { cx: 0.5, cy: 0.38, r: 0.3 },     // 480×640 세로 칸
};

export const faceHole = (F, layoutId, cw, ch) => {
  const h = F?.face?.hole?.[layoutId] || FACE_HOLES[layoutId] || FACE_HOLES.strip;
  return { x: h.cx * cw, y: h.cy * ch, r: h.r * Math.min(cw, ch) };
};
export const faceArtAt = (F, i) => { const a = F?.face?.art; return Array.isArray(a) ? a[((i % a.length) + a.length) % a.length] : a || 'basic'; };

const SKIN = '#F4A88E', SKIN_D = '#E58B71', SKIN_L = '#FBC8B4', LINE = '#5A3326';

function outlined(ctx, path, fill, lw) { ctx.fillStyle = fill; path(); ctx.fill(); ctx.lineWidth = lw; ctx.strokeStyle = LINE; ctx.stroke(); }
const ell = (ctx, x, y, rx, ry, rot = 0) => () => { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); };

function ears(ctx, h, lw, inner = true) {
  for (const s of [-1, 1]) {
    const bx = h.x + s * h.r * 0.62, by = h.y - h.r * 0.78;
    const tip = [h.x + s * h.r * 1.12, h.y - h.r * 1.55];
    outlined(ctx, () => { ctx.beginPath(); ctx.moveTo(bx - s * h.r * 0.34, by + h.r * 0.12); ctx.quadraticCurveTo(tip[0] - s * h.r * 0.35, tip[1] - h.r * 0.05, tip[0], tip[1]); ctx.quadraticCurveTo(bx + s * h.r * 0.55, by - h.r * 0.05, bx + s * h.r * 0.38, by + h.r * 0.38); ctx.closePath(); }, SKIN, lw);
    if (inner) { ctx.fillStyle = SKIN_D; ctx.beginPath(); ctx.moveTo(bx - s * h.r * 0.12, by + h.r * 0.05); ctx.quadraticCurveTo(tip[0] - s * h.r * 0.3, tip[1] + h.r * 0.12, tip[0] - s * h.r * 0.08, tip[1] + h.r * 0.14); ctx.quadraticCurveTo(bx + s * h.r * 0.36, by, bx + s * h.r * 0.22, by + h.r * 0.24); ctx.closePath(); ctx.fill(); }
  }
}
const headRing = (ctx, h, lw, color = SKIN) => outlined(ctx, ell(ctx, h.x, h.y, h.r * 1.2, h.r * 1.16), color, lw);
function torso(ctx, h, ch, lw, color = SKIN, belly = SKIN_L) {
  const top = h.y + h.r * 0.95;
  outlined(ctx, () => { ctx.beginPath(); ctx.moveTo(h.x - h.r * 1.0, top); ctx.bezierCurveTo(h.x - h.r * 1.75, top + h.r * 0.3, h.x - h.r * 1.9, ch, h.x - h.r * 1.9, ch + 10); ctx.lineTo(h.x + h.r * 1.9, ch + 10); ctx.bezierCurveTo(h.x + h.r * 1.9, ch, h.x + h.r * 1.75, top + h.r * 0.3, h.x + h.r * 1.0, top); ctx.closePath(); }, color, lw);
  if (belly) { ctx.fillStyle = belly; ctx.beginPath(); ctx.ellipse(h.x, top + h.r * 1.25, h.r * 0.95, h.r * 0.9, 0, 0, Math.PI * 2); ctx.fill(); }
}
const hand = (ctx, x, y, r, lw, color = SKIN) => { outlined(ctx, ell(ctx, x, y, r, r * 0.86), color, lw); ctx.strokeStyle = LINE; ctx.lineWidth = lw * 0.7; ctx.beginPath(); ctx.moveTo(x - r * 0.25, y - r * 0.55); ctx.lineTo(x - r * 0.25, y - r * 0.1); ctx.moveTo(x + r * 0.25, y - r * 0.55); ctx.lineTo(x + r * 0.25, y - r * 0.1); ctx.stroke(); };
const sideX = (h, cw) => Math.min(h.r * 1.75, cw / 2 - h.r * 0.42);   // 손 위치: 좁은(세로) 칸에서도 잘리지 않게
function snout(ctx, x, y, r, lw) { outlined(ctx, ell(ctx, x, y, r, r * 0.72), SKIN_D, lw); ctx.fillStyle = LINE; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(x + s * r * 0.36, y, r * 0.14, r * 0.24, 0, 0, Math.PI * 2); ctx.fill(); } }
function dots(ctx, cw, ch, color, step, rad) { ctx.fillStyle = color; for (let y = step / 2, k = 0; y < ch + step; y += step, k++) for (let x = (k % 2 ? step : step / 2); x < cw + step; x += step) { ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fill(); } }
function cheeks(ctx, h) { ctx.fillStyle = 'rgba(255,120,130,.35)'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(h.x + s * h.r * 1.05, h.y + h.r * 0.45, h.r * 0.16, h.r * 0.1, 0, 0, Math.PI * 2); ctx.fill(); } }

const ARTS = {
  // 기본: 분홍 도트 판 + 귀·머리 테두리 + 통통한 몸통, 양손 번쩍
  basic(ctx, cw, ch, h, lw) {
    const g = ctx.createLinearGradient(0, 0, 0, ch); g.addColorStop(0, '#FFE6EE'); g.addColorStop(1, '#FFC9DA'); ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
    dots(ctx, cw, ch, 'rgba(255,255,255,.75)', h.r * 0.55, h.r * 0.07);
    torso(ctx, h, ch, lw);
    hand(ctx, h.x - sideX(h, cw), h.y + h.r * 0.75, h.r * 0.3, lw); hand(ctx, h.x + sideX(h, cw), h.y + h.r * 0.75, h.r * 0.3, lw);
    snout(ctx, h.x, h.y + h.r * 2.05, h.r * 0.32, lw);   // 배에 부리 코 배지
    ears(ctx, h, lw); headRing(ctx, h, lw); cheeks(ctx, h);
  },
  // 목욕통: 타일 벽 + 머리 위 수건 + 나무 통·물·김
  bath(ctx, cw, ch, h, lw) {
    ctx.fillStyle = '#DDF1FA'; ctx.fillRect(0, 0, cw, ch);
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = Math.max(2, lw * 0.6); const t = h.r * 0.5;
    for (let y = 0; y < ch; y += t) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(cw, y); ctx.stroke(); }
    for (let x = 0; x < cw; x += t) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, ch); ctx.stroke(); }
    torso(ctx, h, ch, lw, SKIN, null);
    ears(ctx, h, lw); headRing(ctx, h, lw); cheeks(ctx, h);
    // 수건(머리 위, 구멍 위쪽 테두리에 걸침)
    outlined(ctx, () => { ctx.beginPath(); ctx.ellipse(h.x + h.r * 0.05, h.y - h.r * 1.08, h.r * 0.72, h.r * 0.24, -0.08, 0, Math.PI * 2); }, '#FFFFFF', lw);
    ctx.strokeStyle = 'rgba(90,51,38,.35)'; ctx.lineWidth = lw * 0.6; ctx.beginPath(); ctx.moveTo(h.x - h.r * 0.4, h.y - h.r * 1.12); ctx.lineTo(h.x + h.r * 0.45, h.y - h.r * 1.18); ctx.stroke();
    // 나무 통
    const top = h.y + h.r * 1.32, L = h.x - h.r * 1.95, R = h.x + h.r * 1.95;
    outlined(ctx, () => { ctx.beginPath(); ctx.moveTo(L, top); ctx.lineTo(R, top); ctx.lineTo(R - h.r * 0.12, ch + 10); ctx.lineTo(L + h.r * 0.12, ch + 10); ctx.closePath(); }, '#C98A4B', lw);
    ctx.strokeStyle = 'rgba(90,51,38,.55)'; ctx.lineWidth = lw * 0.6;
    for (let x = L + h.r * 0.38; x < R - h.r * 0.2; x += h.r * 0.38) { ctx.beginPath(); ctx.moveTo(x, top + lw); ctx.lineTo(x, ch); ctx.stroke(); }
    for (const yy of [top + h.r * 0.38, top + h.r * 0.95]) { ctx.fillStyle = '#8E8E96'; ctx.fillRect(L, yy, R - L, h.r * 0.11); }
    // 물 + 거품
    outlined(ctx, ell(ctx, h.x, top, (R - L) / 2, h.r * 0.2), 'rgba(170,220,240,.95)', lw);
    ctx.fillStyle = '#FFFFFF'; [[-1.2, -0.02, 0.1], [-0.9, 0.05, 0.07], [1.1, 0, 0.09], [1.4, 0.04, 0.06], [0.7, 0.06, 0.05]].forEach(([dx, dy, rr]) => { ctx.beginPath(); ctx.arc(h.x + dx * h.r, top + dy * h.r, rr * h.r, 0, Math.PI * 2); ctx.fill(); });
    // 김
    ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = lw * 1.1; ctx.lineCap = 'round';
    for (const s of [-1, 1]) { const x = h.x + s * h.r * 1.55; ctx.beginPath(); ctx.moveTo(x, top - h.r * 0.1); ctx.bezierCurveTo(x - h.r * 0.2, top - h.r * 0.35, x + h.r * 0.2, top - h.r * 0.55, x, top - h.r * 0.85); ctx.stroke(); }
    ctx.lineCap = 'butt';
  },
  // 산타: 초록 눈 배경 + 산타 모자(귀가 삐죽) + 빨간 옷·흰 털·벨트
  santa(ctx, cw, ch, h, lw) {
    const g = ctx.createLinearGradient(0, 0, 0, ch); g.addColorStop(0, '#1F6B45'); g.addColorStop(1, '#13472E'); ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
    dots(ctx, cw, ch, 'rgba(255,255,255,.55)', h.r * 0.48, h.r * 0.05);
    torso(ctx, h, ch, lw, '#D33A3A', null);
    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(h.x - h.r * 0.2, h.y + h.r * 1.1, h.r * 0.4, ch);
    ctx.fillStyle = '#2A1A14'; ctx.fillRect(h.x - h.r * 1.9, h.y + h.r * 1.85, h.r * 3.8, h.r * 0.3);
    outlined(ctx, () => { ctx.beginPath(); ctx.rect(h.x - h.r * 0.22, h.y + h.r * 1.82, h.r * 0.44, h.r * 0.36); }, '#F2C94C', lw * 0.8);
    hand(ctx, h.x - sideX(h, cw), h.y + h.r * 1.45, h.r * 0.3, lw, '#FFFFFF'); hand(ctx, h.x + sideX(h, cw), h.y + h.r * 1.45, h.r * 0.3, lw, '#FFFFFF');
    ears(ctx, h, lw); headRing(ctx, h, lw); cheeks(ctx, h);
    outlined(ctx, ell(ctx, h.x, h.y + h.r * 1.08, h.r * 1.05, h.r * 0.24), '#FFFFFF', lw);   // 털 깃
    // 모자: 머리 위 → 오른쪽으로 늘어진 꼬리 + 방울
    outlined(ctx, () => { ctx.beginPath(); ctx.moveTo(h.x - h.r * 0.95, h.y - h.r * 0.72); ctx.quadraticCurveTo(h.x - h.r * 0.2, h.y - h.r * 2.0, h.x + h.r * 1.35, h.y - h.r * 1.05); ctx.quadraticCurveTo(h.x + h.r * 0.5, h.y - h.r * 1.25, h.x + h.r * 0.95, h.y - h.r * 0.72); ctx.closePath(); }, '#D33A3A', lw);
    outlined(ctx, ell(ctx, h.x, h.y - h.r * 0.86, h.r * 1.08, h.r * 0.22), '#FFFFFF', lw);
    outlined(ctx, ell(ctx, h.x + h.r * 1.42, h.y - h.r * 1.02, h.r * 0.2, h.r * 0.2), '#FFFFFF', lw);
  },
  // 꽃받침: 얼굴이 꽃 가운데 — 꽃잎 고리 + 턱 밑 양손 받침
  flower(ctx, cw, ch, h, lw) {
    const g = ctx.createLinearGradient(0, 0, 0, ch); g.addColorStop(0, '#FFF7D9'); g.addColorStop(1, '#FFE6A8'); ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
    dots(ctx, cw, ch, 'rgba(255,255,255,.8)', h.r * 0.6, h.r * 0.06);
    torso(ctx, h, ch, lw);
    ears(ctx, h, lw);
    const n = 12;
    for (let i = 0; i < n; i++) {
      const a = (Math.PI * 2 * i) / n, px = h.x + Math.cos(a) * h.r * 1.32, py = h.y + Math.sin(a) * h.r * 1.32;
      outlined(ctx, ell(ctx, px, py, h.r * 0.44, h.r * 0.27, a), i % 2 ? '#FFB3C9' : '#FF8FB0', lw * 0.85);
    }
    headRing(ctx, h, lw, '#FFE08A');
    // 받침 손(턱 밑)
    for (const s of [-1, 1]) {
      outlined(ctx, ell(ctx, h.x + s * h.r * 0.55, h.y + h.r * 1.12, h.r * 0.52, h.r * 0.3, s * 0.35), SKIN, lw);
      ctx.strokeStyle = LINE; ctx.lineWidth = lw * 0.6;
      for (let k = 0; k < 3; k++) { const fx = h.x + s * h.r * (0.25 + k * 0.22); ctx.beginPath(); ctx.moveTo(fx, h.y + h.r * 0.95); ctx.lineTo(fx + s * h.r * 0.04, h.y + h.r * 1.1); ctx.stroke(); }
    }
  },
};
export const FACE_ART_IDS = Object.keys(ARTS);

// 칸 하나 크기(cw×ch)의 그림판 canvas(얼굴 구멍은 투명). 같은 (프레임, 레이아웃, art)은 한 번만 그린다.
const cache = new Map();
export function faceOverlay(F, layoutId, cw, ch, i = 0) {
  const art = faceArtAt(F, i), key = `${F.id}|${layoutId}|${art}|${cw}x${ch}`;
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas'); c.width = cw; c.height = ch;
  const ctx = c.getContext('2d'), h = faceHole(F, layoutId, cw, ch), lw = Math.max(3, h.r * 0.045);
  ctx.lineJoin = 'round';
  (ARTS[art] || ARTS.basic)(ctx, cw, ch, h, lw);
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = '#000'; ctx.globalAlpha = 1;   // 불투명으로 지워야 구멍이 완전히 뚫린다(마지막에 쓴 반투명 색이 남아 있으면 덜 뚫림)
  ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2); ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  ctx.strokeStyle = LINE; ctx.lineWidth = lw * 1.3; ctx.beginPath(); ctx.arc(h.x, h.y, h.r + lw * 0.4, 0, Math.PI * 2); ctx.stroke();   // 판에 뚫린 구멍 테두리
  cache.set(key, c);
  return c;
}
