// 미니룸 도트 스프라이트(2026-12-07) — 진화 단계 햄찌·알·집·쳇바퀴.
// 작은 도트 엔진 S: 색 칸 배열에 도형을 찍고 바깥 테두리(outline)와 아래쪽 그림자(rim)를 자동으로 넣는다. 샘플 아티팩트 "미니룸 도트 샘플"과 같은 그림.
// 화면에는 data URL(1점 = 1px) <img>로 내고 CSS 크기 + image-rendering: pixelated로 키운다(transform으로 크기를 잡지 않는다).
// 진화 단계 그림은 기존 사진(1~5.hamzzi.webp)을 보고 따라 그렸다 — 마을(미니룸)에서만 쓰고 햄찌 탭 카드는 사진 그대로(사용자 결정).

class S {
  constructor(w, h) { this.w = w; this.h = h; this.p = new Array(w * h).fill(0); }
  set(x, y, c) { x = Math.floor(x); y = Math.floor(y); if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.p[y * this.w + x] = c; return this; }
  get(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : this.p[y * this.w + x]; }
  ell(cx, cy, rx, ry, c) { for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry; if (dx * dx + dy * dy <= 1) this.set(x, y, c); } return this; }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); return this; }
  line(x0, y0, x1, y1, c) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
    for (;;) { this.set(x0, y0, c); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
    return this;
  }
  px(list, c) { for (const [x, y] of list) this.set(x, y, c); return this; }
  only(c, fn, to) { for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (this.get(x, y) === c && fn(x, y)) this.set(x, y, to); return this; }
  outline(c) { const q = this.p.slice(); for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { if (this.get(x, y)) continue; if (this.get(x + 1, y) || this.get(x - 1, y) || this.get(x, y + 1) || this.get(x, y - 1)) q[y * this.w + x] = c; } this.p = q; return this; }
  rim(c, dark, dx = 1, dy = 1) { const q = this.p.slice(); for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { if (this.get(x, y) !== c) continue; const n = this.get(x + dx, y + dy); if (n === 0 || RIMSAFE.has(n)) q[y * this.w + x] = dark; } this.p = q; return this; }
}

const C = {
  ink: '#3a2618', k: '#1b1412', w: '#ffffff', pink: '#f29aa8', pinkD: '#d9768a', red: '#c8463c',
  or: '#e89a4e', orD: '#c77a33', orL: '#f6c38b', cream: '#fbe8cc', creamD: '#ecd2ad',
  gray: '#a9a29b', grayD: '#857e77', grayL: '#d9d4cf',
  pea: '#7cc46a', peaD: '#4f9a45', peaL: '#d4ee9c',
  hny: '#f3c88c', hnyD: '#d8a868',
  skin: '#f7d7bf', skinD: '#e5b89a', hair: '#231a1c', hairL: '#3b2d31', pj: '#e7ebe2', pjD: '#9fb39a',
  pur: '#7b3fa6', purD: '#5a2b80', purL: '#b27ad6', grn: '#3f9b54', grnL: '#6cc47a',
  ylw: '#f5d63a', ylwD: '#cfa91b', mesh: '#fde9e4', meshL: '#e05b52', steel: '#9aa3ad', steelD: '#6b737c',
  wood: '#c9925a', woodD: '#9c6a3c', woodL: '#e2b37c', roof: '#d8574a', roofD: '#a83b31', roofL: '#ee8270', hole: '#4a2e1c',
  egg: '#fbf0d2', eggD: '#e6cf98', eggS: '#d9b25e', blue: '#7fb6e6',
};
const RIMSAFE = new Set([C.ink, C.k]);
const eye2 = (s, x, y) => s.px([[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]], C.k).set(x, y, C.w);

function stage1() {   // 완두콩 옷 입은 회색 아기햄찌
  const s = new S(32, 32);
  s.ell(16, 18, 9, 12.5, C.pea);
  s.ell(16, 4.5, 4.5, 2, C.peaD).px([[16, 7], [16, 6]], C.peaD);
  s.ell(10.5, 10, 2.2, 2.2, C.gray).ell(21.5, 10, 2.2, 2.2, C.gray).px([[10, 10], [21, 10]], C.pink);
  s.ell(16, 16, 6.5, 7.5, C.gray).ell(16, 21, 5, 5, C.grayL);
  s.ell(17, 21.5, 3.6, 3, C.peaL).px([[16, 21], [18, 22], [17, 20]], C.pea);
  eye2(s, 12, 14); eye2(s, 19, 14);
  s.px([[15, 17], [16, 17]], C.pink).set(13, 25, C.grayL).set(20, 25, C.grayL);
  s.px([[12, 20], [13, 21], [21, 20], [20, 21]], C.gray);
  return s.outline(C.ink).rim(C.pea, C.peaD).rim(C.gray, C.grayD);
}
function stage2() {   // 손 흔드는 주황 햄찌
  const s = new S(32, 32);
  s.ell(9, 8.5, 3, 3, C.or).ell(23, 8.5, 3, 3, C.or).ell(9, 8.5, 1.4, 1.4, C.pink).ell(23, 8.5, 1.4, 1.4, C.pink);
  s.ell(16, 18, 10.5, 11, C.or).ell(16, 22, 6.5, 7, C.cream).ell(16, 16.2, 4.3, 2.7, C.cream);
  eye2(s, 11, 12); eye2(s, 20, 12);
  s.px([[15, 15], [16, 15]], C.pink).px([[15, 17], [17, 17]], C.orD).set(16, 16, C.orD);
  s.ell(6, 15, 2.4, 2.8, C.orL).px([[5, 12], [7, 12]], C.orL);
  s.ell(21, 21, 2.2, 1.6, C.orL);
  s.ell(12, 29, 2.6, 1.4, C.pink).ell(20, 29, 2.6, 1.4, C.pink);
  s.px([[10, 16], [22, 16]], C.pink);
  return s.outline(C.ink).rim(C.or, C.orD).rim(C.cream, C.creamD);
}
function stage3() {   // 머리띠 두르고 혀 내민 통통햄찌
  const s = new S(32, 32);
  s.ell(9.5, 8, 2.8, 2.8, C.hny).ell(22.5, 8, 2.8, 2.8, C.hny).ell(9.5, 8, 1.3, 1.3, C.pink).ell(22.5, 8, 1.3, 1.3, C.pink);
  s.ell(16, 18.5, 11.5, 11, C.hny).ell(16, 22, 7.5, 7, C.cream);
  s.rect(6, 9, 20, 2, C.w).px([[26, 8], [27, 7], [27, 11], [28, 12], [26, 10]], C.w);
  eye2(s, 11, 12); eye2(s, 20, 12);
  s.ell(16, 17.5, 2.6, 2.2, C.red).ell(16, 18.6, 1.6, 1.1, C.pink).px([[15, 15], [16, 15]], C.pinkD);
  s.ell(4.5, 10, 2.4, 2.4, C.cream).line(6, 15, 5, 12, C.hny);
  s.ell(27, 18, 2, 2, C.cream);
  s.ell(12, 29.5, 2.6, 1.3, C.pink).ell(20, 29.5, 2.6, 1.3, C.pink);
  s.px([[10, 15], [22, 15]], C.pink);
  return s.outline(C.ink).rim(C.hny, C.hnyD).rim(C.cream, C.creamD);
}
function stage4() {   // 젓가락 든 사람(왕햄찌 단계 그림을 따라)
  const s = new S(32, 32);
  s.ell(16, 12, 9.5, 9.5, C.hair).rect(6.5, 12, 4, 15, C.hair).rect(21.5, 12, 4, 15, C.hair);
  s.ell(16, 27.5, 8, 6, C.pj);
  for (let x = 9; x < 24; x += 2) s.only(C.pj, (xx, yy) => xx === x && yy > 22, C.pjD);
  s.ell(16, 14.5, 6.5, 6.6, C.skin).rect(9, 5, 14, 5, C.hair).px([[10, 10], [13, 10], [17, 10], [21, 10]], C.hair);
  s.px([[12, 15], [13, 15], [19, 15], [20, 15]], C.k).px([[11, 17], [21, 17]], C.pink).set(16, 18, C.pinkD);
  s.ell(7, 21, 1.9, 1.9, C.skin).ell(25, 20, 1.9, 1.9, C.skin);
  s.line(6, 21, 3, 12, C.pinkD).line(26, 20, 29, 11, C.blue);
  s.ell(16, 30, 4.2, 1.8, C.w).px([[14, 29], [15, 29], [17, 29], [18, 29]], C.woodD);
  return s.outline('#2b1d22').rim(C.skin, C.skinD).rim(C.hair, C.hairL, -1, -1);
}
function stage5() {   // 가지 모자 쓴 아기(전설 단계 그림을 따라)
  const s = new S(32, 32);
  s.ell(16, 12.5, 10.5, 10.5, C.pur);
  [[10, 6], [14, 4], [20, 7], [23, 11], [8, 13], [12, 9], [18, 5], [24, 15], [7, 17]].forEach(([x, y]) => s.set(x, y, C.purL));
  s.ell(16, 3, 5, 1.8, C.grnL).px([[11, 3], [21, 3], [13, 1], [19, 1], [16, 1]], C.grnL).px([[16, 0], [16, 1]], C.grn);
  s.ell(16, 18, 6.8, 6.2, C.skin);
  s.px([[13, 17], [19, 17]], C.k).px([[12, 17], [18, 17]], C.hair).px([[11, 20], [12, 20], [20, 20], [21, 20]], C.pink).px([[15, 21], [16, 21]], C.pinkD);
  s.ell(16, 26, 10, 3, C.grn);
  [[6, 26], [9, 28], [13, 29], [19, 29], [23, 28], [26, 26]].forEach(([x, y]) => s.set(x, y, C.grnL));
  s.rect(8, 28, 16, 4, C.pur).set(11, 30, C.purL).set(20, 29, C.purL);
  return s.outline('#2b1d22').rim(C.pur, C.purD).rim(C.skin, C.skinD).rim(C.grn, '#2c7a3d');
}
function egg(crack) {
  const s = new S(22, 26);
  s.ell(11, 14, 8.5, 11, C.egg);
  s.px([[7, 9], [8, 9], [7, 10], [14, 15], [15, 15], [9, 19], [13, 7]], C.eggS);
  s.px([[7, 6], [8, 5]], C.w);
  if (crack) s.px([[4, 13], [5, 12], [6, 13], [7, 12], [8, 13], [9, 12], [10, 13], [11, 12], [12, 13]], C.ink);
  return s.outline(C.ink).rim(C.egg, C.eggD);
}
function house() {   // 나무 햄찌집(32×30, 기존 사진 비율 400:375)
  const s = new S(32, 30);
  s.rect(4, 13, 24, 15, C.wood);
  for (let y = 16; y < 28; y += 3) s.only(C.wood, (xx, yy) => yy === y, C.woodD);
  s.line(1, 14, 16, 2, C.roof).line(30, 14, 16, 2, C.roof);
  for (let y = 3; y < 15; y++) { const half = Math.round((y - 2) * 15 / 12); s.rect(16 - half, y, half * 2, 1, C.roof); }
  s.line(2, 14, 16, 3, C.roofL);
  s.ell(16, 24, 4.6, 5.4, C.hole).rect(11.5, 24, 9, 4, C.hole);
  s.ell(16, 9.5, 2.2, 2.2, C.ylw).px([[16, 8], [15, 9]], C.w);
  s.rect(3, 27, 26, 1, C.woodD);
  return s.outline(C.ink).rim(C.roof, C.roofD).rim(C.wood, C.woodD);
}
function wheel(f) {   // 쳇바퀴(31×40, 기존 사진 비율 310:400), f = 바퀴살 회전 프레임
  const s = new S(31, 40);
  s.line(15, 17, 6, 38, C.steelD).line(15, 17, 24, 38, C.steelD).line(16, 17, 7, 38, C.steel).rect(3, 38, 25, 1, C.steelD);
  s.ell(15.5, 16, 14, 14, C.ylw).ell(15.5, 16, 11.5, 11.5, C.mesh);
  for (let k = 0; k < 8; k++) { const a = ((k * 45 + f * 11.25) * Math.PI) / 180; s.line(15.5, 16, 15.5 + Math.cos(a) * 11.5, 16 + Math.sin(a) * 11.5, C.meshL); }
  s.ell(15.5, 16, 1.6, 1.6, C.steelD);
  return s.outline(C.ink).rim(C.ylw, C.ylwD);
}

// data URL 캐시(브라우저에서만). 실패하면 null → 부르는 쪽이 예전 그림으로 물러난다.
const cache = new Map();
function toUrl(key, make) {
  if (cache.has(key)) return cache.get(key);
  let url = null;
  try {
    if (typeof document !== 'undefined') {
      const s = make(), cv = document.createElement('canvas'); cv.width = s.w; cv.height = s.h;
      const g = cv.getContext('2d');
      if (g) { for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { const c = s.get(x, y); if (c) { g.fillStyle = c; g.fillRect(x, y, 1, 1); } } url = cv.toDataURL('image/png'); }
    }
  } catch { url = null; }
  cache.set(key, url);
  return url;
}
const STAGE_FN = { 아기햄찌: stage1, 햄찌: stage2, 통통햄찌: stage3, 왕햄찌: stage4, 전설햄찌: stage5 };
export const stageSprite = (name) => (STAGE_FN[name] ? toUrl(`st:${name}`, STAGE_FN[name]) : null);
export const eggSprite = (crack = false) => toUrl(`egg:${crack ? 1 : 0}`, () => egg(crack));
export const houseSprite = () => toUrl('house', house);
export const wheelSprite = (f = 0) => toUrl(`wheel:${f % 4}`, () => wheel(f % 4));
export const PIXEL_IMG = { display: 'block', imageRendering: 'pixelated', userSelect: 'none', pointerEvents: 'none' };
