// 얼굴 끼우기(포토존) 프레임 — 부리부리 몸통 그림판에 얼굴 자리를 원형으로 뚫어, 사진 "위에" 얹는다.
// 순서: 사진(칸 전체) → 이 그림판(구멍은 투명) → 구멍 테두리. 촬영 화면의 오버레이·가이드 원과 저장 합성이 **같은 함수·같은 값**을 쓴다.
// 좌표는 전부 칸(cell) 픽셀(cw×ch) 기준. 미리보기/저장은 composeStrip의 scale로만 줄어들고, 촬영 화면은 같은 비율 박스에 100%로 깔아 맞춘다
// (transform: scale에 의존하지 않음). 그림은 다른 프레임처럼 이미지 에셋 없이 canvas로 그린다.
//
// 프레임 데이터: face: { art: 'basic'|'bath'|'santa'|'flower'|'hg_party'|'hg_angry'|'hg_love'|'hg_lucky' | [칸마다 art…], hole?: { strip: {cx, cy, r}, grid: {cx, cy, r} } }
//   art 함수는 { rim, front }를 돌려줄 수 있다: rim = 구멍 테두리 색, front = 구멍을 뚫은 뒤 위에 얹는 소품(얼굴 일부를 덮어도 됨).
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

// ── 한교동(오늘의 기록 기분 캐릭터) — 민트 몸 + 파란 볏·옆지느러미 + 분홍 큰 입술, 진한 남색 선 ──
const HG = '#86CFD0', HG_D = '#6BBCC0', HG_FIN = '#5EA2DA', HG_FIN_D = '#4A86C2', HG_LIP = '#F4B4CC', HG_LIP_D = '#E28FB0', HG_LINE = '#22313A';
function hgOut(ctx, path, fill, lw) { ctx.fillStyle = fill; path(); ctx.fill(); ctx.lineWidth = lw; ctx.strokeStyle = HG_LINE; ctx.stroke(); }
// 머리 위 볏(물결 지느러미 3봉우리)
function hgCrest(ctx, h, lw) {
  const y0 = h.y - h.r * 1.16, w = h.r * 1.0;
  hgOut(ctx, () => { ctx.beginPath(); ctx.moveTo(h.x - w * 0.62, y0 + h.r * 0.12);
    ctx.bezierCurveTo(h.x - w * 0.7, y0 - h.r * 0.38, h.x - w * 0.2, y0 - h.r * 0.5, h.x - w * 0.12, y0 - h.r * 0.22);
    ctx.bezierCurveTo(h.x - w * 0.05, y0 - h.r * 0.62, h.x + w * 0.45, y0 - h.r * 0.6, h.x + w * 0.35, y0 - h.r * 0.22);
    ctx.bezierCurveTo(h.x + w * 0.62, y0 - h.r * 0.42, h.x + w * 0.85, y0 - h.r * 0.15, h.x + w * 0.62, y0 + h.r * 0.12); ctx.closePath(); }, HG_FIN, lw);
  ctx.strokeStyle = HG_FIN_D; ctx.lineWidth = lw * 0.7;
  for (const dx of [-0.3, 0.1]) { ctx.beginPath(); ctx.moveTo(h.x + dx * w, y0 + h.r * 0.05); ctx.lineTo(h.x + (dx + 0.08) * w, y0 - h.r * 0.25); ctx.stroke(); }
}
// 옆 지느러미(귀 자리)
function hgFins(ctx, h, lw) {
  for (const s of [-1, 1]) {
    const x = h.x + s * h.r * 1.36, y = h.y + h.r * 0.02;
    hgOut(ctx, () => { ctx.beginPath(); ctx.moveTo(x - s * h.r * 0.05, y - h.r * 0.36);
      ctx.quadraticCurveTo(x + s * h.r * 0.42, y - h.r * 0.42, x + s * h.r * 0.34, y - h.r * 0.1);
      ctx.quadraticCurveTo(x + s * h.r * 0.46, y + h.r * 0.1, x + s * h.r * 0.3, y + h.r * 0.2);
      ctx.quadraticCurveTo(x + s * h.r * 0.36, y + h.r * 0.42, x - s * h.r * 0.05, y + h.r * 0.34); ctx.closePath(); }, HG_FIN, lw);
    ctx.strokeStyle = HG_FIN_D; ctx.lineWidth = lw * 0.6;
    for (const dy of [-0.16, 0.06]) { ctx.beginPath(); ctx.moveTo(x + s * h.r * 0.02, y + dy * h.r); ctx.lineTo(x + s * h.r * 0.24, y + (dy - 0.03) * h.r); ctx.stroke(); }
  }
}
const hgHead = (ctx, h, lw) => hgOut(ctx, () => { ctx.beginPath(); ctx.ellipse(h.x, h.y + h.r * 0.04, h.r * 1.4, h.r * 1.3, 0, 0, Math.PI * 2); }, HG, lw);
// 몸통 + 배의 'w' 비늘
function hgBody(ctx, h, ch, lw) {
  const top = h.y + h.r * 0.9;
  hgOut(ctx, () => { ctx.beginPath(); ctx.moveTo(h.x - h.r * 1.05, top); ctx.bezierCurveTo(h.x - h.r * 1.7, top + h.r * 0.4, h.x - h.r * 1.75, ch, h.x - h.r * 1.75, ch + 10); ctx.lineTo(h.x + h.r * 1.75, ch + 10); ctx.bezierCurveTo(h.x + h.r * 1.75, ch, h.x + h.r * 1.7, top + h.r * 0.4, h.x + h.r * 1.05, top); ctx.closePath(); }, HG, lw);
  ctx.strokeStyle = HG_LINE; ctx.lineWidth = lw * 0.75; ctx.lineCap = 'round';
  const sy = h.y + h.r * 1.75, sr = h.r * 0.13;
  for (const [dx, dy] of [[-0.55, 0], [-0.18, 0.05], [0.18, 0.05], [0.55, 0], [-0.36, 0.42], [0, 0.46], [0.36, 0.42]]) { ctx.beginPath(); ctx.arc(h.x + dx * h.r, sy + dy * h.r, sr, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); }
  ctx.lineCap = 'butt';
}
const hgHand = (ctx, x, y, r, lw) => hgOut(ctx, () => { ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.88, 0, 0, Math.PI * 2); }, HG, lw);
// 큰 분홍 입술(부리) — 넓적한 위·아래 입술
function hgLips(ctx, x, y, w, lw) {
  const hgt = w * 0.3;
  hgOut(ctx, () => { ctx.beginPath(); ctx.moveTo(x - w, y - hgt * 0.1);
    ctx.bezierCurveTo(x - w * 0.95, y - hgt * 1.0, x + w * 0.95, y - hgt * 1.0, x + w, y - hgt * 0.1);
    ctx.bezierCurveTo(x + w * 1.02, y + hgt * 0.9, x - w * 1.02, y + hgt * 0.9, x - w, y - hgt * 0.1); ctx.closePath(); }, HG_LIP, lw);
  ctx.strokeStyle = HG_LINE; ctx.lineWidth = lw * 0.9; ctx.beginPath(); ctx.moveTo(x - w * 0.9, y - hgt * 0.05); ctx.bezierCurveTo(x - w * 0.4, y + hgt * 0.22, x + w * 0.4, y + hgt * 0.22, x + w * 0.9, y - hgt * 0.05); ctx.stroke();
  ctx.fillStyle = HG_LIP_D; ctx.beginPath(); ctx.ellipse(x, y + hgt * 0.42, w * 0.55, hgt * 0.16, 0, 0, Math.PI * 2); ctx.fill();
}
const heart = (ctx, x, y, s, fill, lw) => hgOut(ctx, () => { ctx.beginPath(); ctx.moveTo(x, y + s * 0.9); ctx.bezierCurveTo(x - s * 1.3, y + s * 0.05, x - s * 0.75, y - s * 0.95, x, y - s * 0.35); ctx.bezierCurveTo(x + s * 0.75, y - s * 0.95, x + s * 1.3, y + s * 0.05, x, y + s * 0.9); ctx.closePath(); }, fill, lw);
function clover(ctx, x, y, s, lw) {
  ctx.strokeStyle = '#2E7D32'; ctx.lineWidth = lw * 1.1; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + s * 0.3, y + s * 1.0, x + s * 0.1, y + s * 1.6); ctx.stroke();
  for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + (k * Math.PI) / 2; ctx.save(); ctx.translate(x + Math.cos(a) * s * 0.45, y + Math.sin(a) * s * 0.45); ctx.rotate(a + Math.PI / 2); heart(ctx, 0, 0, s * 0.5, '#43A047', lw * 0.8); ctx.restore(); }
}
function flame(ctx, x, y, w, hgt, lw) {
  const pts = (k) => { ctx.beginPath(); ctx.moveTo(x - w, y); ctx.bezierCurveTo(x - w * 1.1, y - hgt * 0.5 * k, x - w * 0.3, y - hgt * 0.6 * k, x - w * 0.35, y - hgt * k); ctx.bezierCurveTo(x, y - hgt * 0.7 * k, x + w * 0.1, y - hgt * 0.85 * k, x + w * 0.35, y - hgt * 1.05 * k); ctx.bezierCurveTo(x + w * 0.4, y - hgt * 0.6 * k, x + w * 1.1, y - hgt * 0.5 * k, x + w, y); ctx.closePath(); };
  ctx.fillStyle = '#FF8A1F'; pts(1); ctx.fill(); ctx.lineWidth = lw; ctx.strokeStyle = '#D9480F'; ctx.stroke();
  ctx.fillStyle = '#FFC93C'; ctx.save(); ctx.translate(x, y); ctx.scale(0.62, 0.62); ctx.translate(-x, -y); pts(1); ctx.fill(); ctx.restore();
}
function confetti(ctx, cw, ch, h) {
  const cols = ['#FF6B8A', '#FFC93C', '#5EA2DA', '#7BD389', '#B38DF0']; let s = 7;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  for (let k = 0; k < 46; k++) { ctx.save(); ctx.translate(rnd() * cw, rnd() * ch); ctx.rotate(rnd() * Math.PI); ctx.fillStyle = cols[k % cols.length]; ctx.fillRect(-h.r * 0.07, -h.r * 0.03, h.r * 0.14, h.r * 0.06); ctx.restore(); }
}
// 입술(부리)은 구멍을 뚫은 "뒤" 얼굴 아래쪽(입·턱)을 덮어 얹는다 → 사람 눈·코가 한교동 얼굴이 되고 입은 한교동 부리.
// (입술을 턱 밑으로 빼면 접시·목깃처럼 보이고, 아예 없애면 한교동인지 안 보여서 이 방식을 택함)
const hgMask = (ctx, h, lw) => hgLips(ctx, h.x, h.y + h.r * 0.68, h.r * 1.3, lw * 1.15);
function hgBase(ctx, cw, ch, h, lw) { hgBody(ctx, h, ch, lw); hgFins(ctx, h, lw); hgHead(ctx, h, lw); hgCrest(ctx, h, lw); }
const hgArt = (draw) => (ctx, cw, ch, h, lw) => { const r = draw(ctx, cw, ch, h, lw) || {}; return { rim: HG_LINE, front: (c) => { hgMask(c, h, lw); r.front?.(c); } }; };
const HG_ARTS = {
  // 신남: 파티 모자 + 꽃가루 + 장미 꽃다발
  hg_party: hgArt((ctx, cw, ch, h, lw) => {
    const g = ctx.createLinearGradient(0, 0, 0, ch); g.addColorStop(0, '#FFF3D6'); g.addColorStop(1, '#FFE0EC'); ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
    confetti(ctx, cw, ch, h);
    hgBase(ctx, cw, ch, h, lw);
    // 파티 모자(왼쪽으로 기울어짐) — 볏 옆
    ctx.save(); ctx.translate(h.x - h.r * 0.7, h.y - h.r * 1.12); ctx.rotate(-0.38);
    hgOut(ctx, () => { ctx.beginPath(); ctx.moveTo(-h.r * 0.36, 0); ctx.lineTo(0, -h.r * 0.95); ctx.lineTo(h.r * 0.36, 0); ctx.closePath(); }, '#FFFFFF', lw);
    ctx.save(); ctx.beginPath(); ctx.moveTo(-h.r * 0.36, 0); ctx.lineTo(0, -h.r * 0.95); ctx.lineTo(h.r * 0.36, 0); ctx.closePath(); ctx.clip();
    ctx.fillStyle = '#F0524F'; for (let k = -3; k < 4; k++) { ctx.save(); ctx.translate(k * h.r * 0.22, -h.r * 0.4); ctx.rotate(0.6); ctx.fillRect(-h.r * 0.05, -h.r, h.r * 0.1, h.r * 2); ctx.restore(); }
    ctx.restore(); ctx.lineWidth = lw; ctx.strokeStyle = HG_LINE; ctx.beginPath(); ctx.moveTo(-h.r * 0.36, 0); ctx.lineTo(0, -h.r * 0.95); ctx.lineTo(h.r * 0.36, 0); ctx.closePath(); ctx.stroke();
    hgOut(ctx, () => { ctx.beginPath(); ctx.arc(0, -h.r * 0.98, h.r * 0.11, 0, Math.PI * 2); }, '#FFC93C', lw * 0.8);
    ctx.restore();
    return { front: (c) => { const bx = h.x - Math.min(h.r * 1.45, cw / 2 - h.r * 0.5), by = h.y + h.r * 1.5;
      c.fillStyle = '#4CAF50'; for (const a of [-0.9, -0.3, 0.4]) { c.save(); c.translate(bx, by); c.rotate(a); c.beginPath(); c.ellipse(0, -h.r * 0.42, h.r * 0.1, h.r * 0.2, 0, 0, Math.PI * 2); c.fill(); c.restore(); }
      for (const [dx, dy] of [[-0.22, -0.3], [0.2, -0.34], [0, -0.06], [-0.32, 0.02], [0.3, 0]]) { const rx = bx + dx * h.r, ry = by + dy * h.r; hgOut(c, () => { c.beginPath(); c.arc(rx, ry, h.r * 0.17, 0, Math.PI * 2); }, '#E5383B', lw * 0.8); c.strokeStyle = '#A4161A'; c.lineWidth = lw * 0.6; c.beginPath(); c.arc(rx, ry, h.r * 0.08, 0, Math.PI * 1.5); c.stroke(); }
      hgHand(c, bx + h.r * 0.15, by + h.r * 0.3, h.r * 0.24, lw); hgHand(c, h.x + Math.min(h.r * 1.4, cw / 2 - h.r * 0.45), h.y + h.r * 1.45, h.r * 0.27, lw); } };
  }),
  // 화남: 등 뒤 불꽃 + 팔짱
  hg_angry: hgArt((ctx, cw, ch, h, lw) => {
    const g = ctx.createLinearGradient(0, 0, 0, ch); g.addColorStop(0, '#FFE3D1'); g.addColorStop(1, '#FFB997'); ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
    for (const [dx, k, w] of [[-1.55, 1.25, 0.55], [1.55, 1.25, 0.55], [-0.9, 1.75, 0.6], [0.9, 1.75, 0.6], [0, 2.1, 0.75]]) flame(ctx, h.x + dx * h.r, ch, w * h.r, k * h.r * (ch / (h.r * 2.6)) * 0.62 + h.r * 0.4, lw);
    hgBase(ctx, cw, ch, h, lw);
    return { front: (c) => { const y = h.y + h.r * 1.62;   // 팔짱(두 팔이 X로 겹침)
      for (const s of [-1, 1]) hgOut(c, () => { c.beginPath(); c.ellipse(h.x + s * h.r * 0.25, y, h.r * 0.95, h.r * 0.26, s * 0.18, 0, Math.PI * 2); }, HG, lw);
      c.strokeStyle = '#D9480F'; c.lineWidth = lw * 1.2; c.lineCap = 'round';   // 화남 표시(이마 옆 핏줄)
      const vx = h.x + h.r * 1.0, vy = h.y - h.r * 0.95; for (const [a, b, d, e] of [[-1, -0.2, -0.3, -1], [1, -0.2, 0.3, -1], [-1, 0.2, -0.3, 1], [1, 0.2, 0.3, 1]]) { c.beginPath(); c.moveTo(vx + a * h.r * 0.05, vy + b * h.r * 0.5); c.quadraticCurveTo(vx + d * h.r * 0.05, vy + e * h.r * 0.05, vx + a * h.r * 0.17, vy + e * h.r * 0.12); c.stroke(); }
      c.lineCap = 'butt'; } };
  }),
  // 설렘: 하트 배경 + 양손에 큰 하트
  hg_love: hgArt((ctx, cw, ch, h, lw) => {
    const g = ctx.createLinearGradient(0, 0, 0, ch); g.addColorStop(0, '#FFE8F1'); g.addColorStop(1, '#FFC6DC'); ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
    ctx.globalAlpha = 0.55; for (let y = h.r * 0.3, k = 0; y < ch; y += h.r * 0.7, k++) for (let x = (k % 2 ? h.r * 0.35 : h.r * 0.7); x < cw; x += h.r * 0.75) heart(ctx, x, y, h.r * 0.1, '#FFFFFF', 0.01);
    ctx.globalAlpha = 1;
    hgBase(ctx, cw, ch, h, lw);
    return { front: (c) => { for (const s of [-1, 1]) { const x = h.x + s * Math.min(h.r * 1.6, cw / 2 - h.r * 0.5), y = h.y + h.r * 1.2; heart(c, x, y, h.r * 0.42, '#FF7BAC', lw); c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.ellipse(x - h.r * 0.15, y - h.r * 0.12, h.r * 0.08, h.r * 0.05, -0.6, 0, Math.PI * 2); c.fill(); hgHand(c, x - s * h.r * 0.05, y + h.r * 0.42, h.r * 0.22, lw); } } };
  }),
  // 최고: 네잎클로버 들고 + 초록 체크 배경
  hg_lucky: hgArt((ctx, cw, ch, h, lw) => {
    ctx.fillStyle = '#E9F7E4'; ctx.fillRect(0, 0, cw, ch);
    ctx.fillStyle = 'rgba(126,200,120,.22)'; const t = h.r * 0.55; for (let y = 0; y < ch; y += t * 2) ctx.fillRect(0, y, cw, t); for (let x = 0; x < cw; x += t * 2) ctx.fillRect(x, 0, t, ch);
    hgBase(ctx, cw, ch, h, lw);
    return { front: (c) => { const x = h.x - Math.min(h.r * 1.5, cw / 2 - h.r * 0.5), y = h.y + h.r * 0.85; clover(c, x, y, h.r * 0.5, lw); hgHand(c, x + h.r * 0.12, y + h.r * 0.85, h.r * 0.26, lw); hgHand(c, h.x + Math.min(h.r * 1.4, cw / 2 - h.r * 0.45), h.y + h.r * 1.5, h.r * 0.27, lw);
      // 반짝이
      c.fillStyle = '#FFD43B'; for (const [dx, dy, s] of [[1.5, -1.1, 0.14], [-1.6, -1.0, 0.1], [1.75, -0.4, 0.08]]) { const px = h.x + dx * h.r, py = h.y + dy * h.r, r = s * h.r; c.beginPath(); c.moveTo(px, py - r * 2); c.quadraticCurveTo(px, py, px + r * 2, py); c.quadraticCurveTo(px, py, px, py + r * 2); c.quadraticCurveTo(px, py, px - r * 2, py); c.quadraticCurveTo(px, py, px, py - r * 2); c.fill(); } } };
  }),
};
Object.assign(ARTS, HG_ARTS);
export const FACE_ART_IDS = Object.keys(ARTS);

// 칸 하나 크기(cw×ch)의 그림판 canvas(얼굴 구멍은 투명). 같은 (프레임, 레이아웃, art)은 한 번만 그린다.
const cache = new Map();
export function faceOverlay(F, layoutId, cw, ch, i = 0) {
  const art = faceArtAt(F, i), key = `${F.id}|${layoutId}|${art}|${cw}x${ch}`;
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas'); c.width = cw; c.height = ch;
  const ctx = c.getContext('2d'), h = faceHole(F, layoutId, cw, ch), lw = Math.max(3, h.r * 0.045);
  ctx.lineJoin = 'round';
  const extra = (ARTS[art] || ARTS.basic)(ctx, cw, ch, h, lw) || {};
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = '#000'; ctx.globalAlpha = 1;   // 불투명으로 지워야 구멍이 완전히 뚫린다(마지막에 쓴 반투명 색이 남아 있으면 덜 뚫림)
  ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2); ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  ctx.strokeStyle = extra.rim || LINE; ctx.lineWidth = lw * 1.3; ctx.beginPath(); ctx.arc(h.x, h.y, h.r + lw * 0.4, 0, Math.PI * 2); ctx.stroke();   // 판에 뚫린 구멍 테두리
  extra.front?.(ctx);   // 구멍을 뚫은 뒤 얹는 앞쪽 소품(얼굴 위로 겹칠 수 있음 — 한교동 입술·손)
  cache.set(key, c);
  return c;
}
