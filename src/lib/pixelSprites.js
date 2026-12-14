// 미니룸 도트 스프라이트(2026-12-07) — 진화 단계 햄찌·알·집·쳇바퀴.
// 작은 도트 엔진 S: 색 칸 배열에 도형을 찍고 바깥 테두리(outline)와 아래쪽 그림자(rim)를 자동으로 넣는다. 샘플 아티팩트 "미니룸 도트 샘플"과 같은 그림.
// 화면에는 data URL(1점 = 1px) <img>로 내고 CSS 크기 + image-rendering: pixelated로 키운다(transform으로 크기를 잡지 않는다).
// 진화 단계 그림은 기존 사진(1~5.hamzzi.webp)을 보고 따라 그렸다 — 마을(미니룸)에서만 쓰고 햄찌 탭 카드는 사진 그대로(사용자 결정).

import { furShades, furKey } from './hamsterFur.js';
import { plantKit } from './plantArt.js';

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
  blit(o, ox = 0, oy = 0) { for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) { const c = o.get(x, y); if (c) this.set(ox + x, oy + y, c); } return this; }
  mir() { const o = new S(this.w, this.h); for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) o.p[y * this.w + (this.w - 1 - x)] = this.p[y * this.w + x]; return o; }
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
const PK = plantKit(S);   // 정원 화분(미니룸 가구) 그림 — 2026-12-09
// 가구를 쓰는 햄찌(소파·침대·벤치프레스·집·쳇바퀴 그림 속) 색 — 진화 단계 그림과 같은 색으로(b 몸, l 배·얼굴, d 그늘)
export const PAL = {
  알: { b: C.egg, l: C.w, d: C.eggD },
  아기햄찌: { b: C.gray, l: C.grayL, d: C.grayD },
  햄찌: { b: C.or, l: C.cream, d: C.orD },
  통통햄찌: { b: C.hny, l: C.cream, d: C.hnyD },
  왕햄찌: { b: C.pj, l: C.skin, d: C.pjD },   // 사람(잠옷) — 머리색으로 칠하면 까만 덩어리처럼 보여서 잠옷 색
  전설햄찌: { b: C.pur, l: C.skin, d: C.purD },
};
const palOf = (who) => PAL[who] ?? PAL.햄찌;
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
function stage4(o = {}) {   // 젓가락 든 사람(왕햄찌 단계 그림을 따라)
  const s = new S(32, 32);
  s.ell(16, 12, 9.5, 9.5, C.hair).rect(6.5, 12, 4, 15, C.hair).rect(21.5, 12, 4, 15, C.hair);
  s.ell(16, 27.5, 8, 6, C.pj);
  for (let x = 9; x < 24; x += 2) s.only(C.pj, (xx, yy) => xx === x && yy > 22, C.pjD);
  s.ell(16, 14.5, 6.5, 6.6, C.skin).rect(9, 5, 14, 5, C.hair).px([[10, 10], [13, 10], [17, 10], [21, 10]], C.hair);
  s.px([[12, 15], [13, 15], [19, 15], [20, 15]], C.k).px([[11, 17], [21, 17]], C.pink).set(16, 18, C.pinkD);
  s.ell(7, 21, 1.9, 1.9, C.skin).ell(25, 20, 1.9, 1.9, C.skin);
  s.line(6, 21, 3, 12, C.pinkD); if (!o.noStick) s.line(26, 20, 29, 11, C.blue);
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
function house(f = 0, busy = false, p = PAL.햄찌) {   // 나무 햄찌집(32×30, 기존 사진 비율 400:375). busy = 햄찌가 문간에서 쿨쿨(Zzz)
  const s = new S(32, 30);
  s.rect(4, 13, 24, 15, C.wood);
  for (let y = 16; y < 28; y += 3) s.only(C.wood, (xx, yy) => yy === y, C.woodD);
  s.line(1, 14, 16, 2, C.roof).line(30, 14, 16, 2, C.roof);
  for (let y = 3; y < 15; y++) { const half = Math.round((y - 2) * 15 / 12); s.rect(16 - half, y, half * 2, 1, C.roof); }
  s.line(2, 14, 16, 3, C.roofL);
  s.ell(16, 24, 4.6, 5.4, C.hole).rect(11.5, 24, 9, 4, C.hole);
  s.ell(16, 9.5, 2.2, 2.2, C.ylw).px([[16, 8], [15, 9]], C.w);
  s.rect(3, 27, 26, 1, C.woodD);
  s.outline(C.ink).rim(C.roof, C.roofD).rim(C.wood, C.woodD);
  if (busy) {   // 문 안에서 얼굴만 내밀고 자는 햄찌 + 지붕 옆으로 떠오르는 Z
    const pet = new S(32, 30), b = f % 2;
    pet.ell(12.6, 20.5, 1.3, 1.3, p.b).ell(19.4, 20.5, 1.3, 1.3, p.b).ell(16, 24.6 - b * 0.4, 4.1, 3.4, p.b).ell(16, 26, 2.6, 1.4, p.l);
    pet.px([[13, 24], [14, 24], [18, 24], [19, 24]], C.k).set(16, 25, C.pink); acc(pet, p, 16, 20 - b, [[13, 24], [14, 24], [18, 24], [19, 24]]);
    s.blit(pet.outline(C.ink).rim(p.b, p.d));
    [[23, 9], [26, 5], [28, 1]].forEach(([x, y], i) => { if (f % 3 >= i) Z4(s, x, y, '#5891c6'); });
  }
  return s;
}
function wheel(f = 0, busy = false, p = PAL.햄찌) {   // 쳇바퀴(31×40, 기존 사진 비율 310:400), f = 바퀴살 회전 프레임. busy = 햄찌가 안에서 달린다
  const s = new S(31, 40);
  s.line(15, 17, 6, 38, C.steelD).line(15, 17, 24, 38, C.steelD).line(16, 17, 7, 38, C.steel).rect(3, 38, 25, 1, C.steelD);
  s.ell(15.5, 16, 14, 14, C.ylw).ell(15.5, 16, 11.5, 11.5, C.mesh);
  for (let k = 0; k < 8; k++) { const a = ((k * 45 + f * 11.25) * Math.PI) / 180; s.line(15.5, 16, 15.5 + Math.cos(a) * 11.5, 16 + Math.sin(a) * 11.5, C.meshL); }
  s.ell(15.5, 16, 1.6, 1.6, C.steelD);
  s.outline(C.ink).rim(C.ylw, C.ylwD);
  if (busy) {   // 바퀴 안 바닥에서 앞으로 달리는 햄찌(옆모습) — 다리를 번갈아 내딛고 몸이 통통 튄다
    const pet = new S(31, 40), b = f % 2, y = 22.5 - b * 0.6;
    pet.ell(14, y, 5.6, 3.6, p.m?.c ?? p.b).ell(13.5, y + 1.4, 3.6, 1.6, p.m?.cl ?? p.l).ell(19.2, y - 1.2, 3, 2.7, p.b).ell(18, y - 3.6, 1.1, 1.1, p.b);
    pet.set(20, Math.round(y - 2), C.k).set(22, Math.round(y - 1), C.pink).set(8, Math.round(y - 1), p.b);
    const feet = b ? [[11, 26], [12, 27], [17, 25], [18, 25]] : [[10, 25], [11, 25], [16, 26], [17, 27]];
    pet.px(feet, p.d); acc(pet, p, 19, Math.round(y - 5), [[20, Math.round(y - 2)]]);
    s.blit(pet.outline(C.ink).rim(p.b, p.d).rim(p.m?.c ?? p.b, p.m?.cd ?? p.d));
    if (b) s.px([[3, 21], [2, 23], [4, 25]], C.w);   // 바람 선
  }
  return s;
}

// data URL 캐시(브라우저에서만). 실패하면 null → 부르는 쪽이 예전 그림으로 물러난다.
const cache = new Map();
function toUrl(key, make, flip = false) {
  key = flip ? key + ':f' : key;
  if (cache.has(key)) return cache.get(key);
  let url = null;
  try {
    if (typeof document !== 'undefined') {
      const s = make(), cv = document.createElement('canvas'); cv.width = s.w; cv.height = s.h;
      const g = cv.getContext('2d');
      if (g) { for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { const c = s.get(flip ? s.w - 1 - x : x, y); if (c) { g.fillStyle = c; g.fillRect(x, y, 1, 1); } } url = cv.toDataURL('image/png'); }
    }
  } catch { url = null; }
  cache.set(key, url);
  return url;
}
const STAGE_FN = { 아기햄찌: stage1, 햄찌: stage2, 통통햄찌: stage3, 왕햄찌: stage4, 전설햄찌: stage5 };
// 표정(2026-12-08): eyes = 'blink'(깜빡 — 눈을 감은 선) · 'sleepy'(졸려서 반쯤 감김). 눈 자리는 DRESS[단계].eye [y, 높이, 왼눈 x, 오른눈 x](눈 하나 2칸 폭).
// 눈 칸을 바로 위 얼굴색으로 덮고, 감은 눈은 아래 줄에 선, 반쯤 감은 눈은 위 줄만 눈꺼풀 색. ox/oy = 옷 입은 40×40 그림의 여백.
function eyesOf(s, name, mode, ox = 0, oy = 0) {
  const st = DRESS[name]; if (!st || !mode) return s;
  const [ey, eh, lx, rx] = st.eye;
  for (const ex of [lx, rx]) {
    const skin = s.get(ex + ox, ey + oy - 1) || s.get(ex + ox - 1, ey + oy);
    if (!skin) continue;
    const lid = dk(skin, 0.12);
    if (mode === 'blink') { for (let j = 0; j < eh; j++) s.rect(ex + ox, ey + oy + j, 2, 1, skin); s.rect(ex + ox, ey + oy + eh - 1, 2, 1, C.k); if (eh === 1) s.set(ex + ox - 1, ey + oy, C.k); }
    else if (mode === 'sleepy') { s.rect(ex + ox, ey + oy, 2, 1, eh > 1 ? lid : C.k); if (eh > 1) s.rect(ex + ox, ey + oy + eh - 1, 2, 1, C.k); }
  }
  return s;
}
// ── 털색(2026-12-08, hamsterFur.js) — 아기 햄찌는 엄마·아빠 털색을 섞은 색. 다 그린 그림에서 그 단계의 "털" 색만 바꿔 칠한다.
// 단계마다 털 색 → 바꿀 색(b 몸, d 그늘, l 배·얼굴, ld 배 그늘, hi 밝은 털). 무늬(patch 얼룩·ears 귀·stripe 줄무늬)는 바꾼 뒤 몸 색 칸 일부를 무늬 색으로.
const FUR_MAP = {
  아기햄찌: { [C.gray]: 'b', [C.grayD]: 'd', [C.grayL]: 'l' },
  햄찌: { [C.or]: 'b', [C.orD]: 'd', [C.orL]: 'hi', [C.cream]: 'l', [C.creamD]: 'ld' },
  통통햄찌: { [C.hny]: 'b', [C.hnyD]: 'd', [C.cream]: 'l', [C.creamD]: 'ld' },
  왕햄찌: { [C.hair]: 'd', [C.hairL]: 'b' },
  전설햄찌: { [C.pur]: 'b', [C.purD]: 'd', [C.purL]: 'hi' },
};
function furize(s, name, fur, ox = 0, oy = 0) {
  const m = FUR_MAP[name]; if (!m || !fur?.c) return s;
  const sh = furShades(fur.c), body = sh.b;
  for (let i = 0; i < s.p.length; i++) { const k = m[s.p[i]]; if (k) s.p[i] = sh[k]; }
  if (fur.s && fur.p) {
    const sd = furShades(fur.s);
    for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
      if (s.get(x, y) !== body) continue;
      const X = x - ox, Y = y - oy;
      const hit = fur.p === 'patch' ? ((X - 11) / 4.5) ** 2 + ((Y - 12) / 4) ** 2 <= 1 || ((X - 22) / 3) ** 2 + ((Y - 22) / 2.6) ** 2 <= 1
        : fur.p === 'ears' ? Y <= 11 && (X <= 12 || X >= 20)
        : Y >= 6 && Y <= 20 && Y % 4 < 2;
      if (hit) s.set(x, y, sd.b);
    }
  }
  return s;
}
const fk = (fur) => (fur?.c ? ':f' + furKey(fur) : '');
export const furPal = (fur) => { if (!fur?.c) return null; const sh = furShades(fur.c); return { b: sh.b, l: sh.l, d: sh.d }; };
export const stageSprite = (name, eyes = null, fur = null) => (STAGE_FN[name] ? toUrl(`st:${name}${eyes ? ':' + eyes : ''}${fk(fur)}`, () => furize(eyesOf(STAGE_FN[name](), name, eyes), name, fur)) : null);
export const eggSprite = (crack = false) => toUrl(`egg:${crack ? 1 : 0}`, () => egg(crack));
export const houseSprite = () => toUrl('house2', () => houseBase());
export const wheelSprite = (f = 0) => toUrl(`wheel2:${f % 4}`, () => wheelBase(f % 4));
// ── 걷기(2026-12-07) — 앞모습/뒷모습 × 발 내딛기 4프레임. 좌우는 화면에서 뒤집는다(scaleX). ──
// 뒷모습: 앞모습에서 얼굴·배를 몸 색으로 덮고(귀·발·소품은 남김) 그늘을 다시 넣는다. 단계마다 규칙이 다르다.
const BACK = {
  아기햄찌: (x, y, c) => (y <= 7 || (c === C.pink && y <= 11) || (c === C.gray && y <= 12 && (x < 12 || x > 20)) || (y >= 24 && c === C.grayL) ? c : C.pea),
  햄찌: (x, y, c) => (y <= 11 || y >= 28 || x <= 8 ? c : C.or),
  통통햄찌: (x, y, c) => (y <= 10 || y >= 28 || c === C.w || (x <= 7 && y <= 13) ? c : C.hny),
  왕햄찌: (x, y, c) => ((x <= 6 || x >= 26) && (c === C.pinkD || c === C.blue) ? c : (x <= 9 || x >= 23) && y >= 18 && y <= 23 && c === C.skin ? c : y >= 28 && (c === C.w || c === C.woodD) ? c : c === C.pj || c === C.pjD ? c : y < 22 ? C.hair : c === C.skin || c === C.skinD ? C.hair : c),
  전설햄찌: (x, y, c) => (y <= 1 || c === C.purL ? c : y < 23 ? C.pur : y <= 28 ? (c === C.grn || c === C.grnL ? c : C.pur) : c),
};
const BACK_RIM = { 아기햄찌: [C.pea, C.peaD], 햄찌: [C.or, C.orD], 통통햄찌: [C.hny, C.hnyD], 왕햄찌: [C.hair, C.hairL, -1, -1], 전설햄찌: [C.pur, C.purD] };
const OUTLINES = new Set([C.ink, '#2b1d22']);
function backOf(name, s) {
  const f = BACK[name]; if (!f) return s;
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { const c = s.get(x, y); if (c && !OUTLINES.has(c)) s.set(x, y, f(x, y, c)); }
  const r = BACK_RIM[name]; return r ? s.rim(...r) : s;
}
// 발 내딛기: 프레임 1·3에 왼발/오른발 쪽 아래 4줄을 2점 들어 올린다(0·2는 두 발 다 바닥). 몸은 그대로.
function stepOf(s, frame) {
  if (frame % 2 === 0) return s;
  const o = new S(s.w, s.h), footY = s.h - 5, half = s.w / 2, leftUp = frame === 1;
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { const c = s.get(x, y); if (!c) continue; if (y >= footY && (leftUp ? x < half : x >= half)) continue; o.set(x, y, c); }
  for (let y = footY; y < s.h; y++) for (let x = 0; x < s.w; x++) { const c = s.get(x, y); if (c && (leftUp ? x < half : x >= half)) o.set(x, y - 2, c); }
  return o;
}
export const walkSprite = (name, back = false, frame = 0, eyes = null, fur = null) => (STAGE_FN[name] ? toUrl(`w:${name}:${back ? 1 : 0}:${frame % 4}${eyes && !back ? ':' + eyes : ''}${fk(fur)}`, () => stepOf(furize(back ? backOf(name, STAGE_FN[name]()) : eyesOf(STAGE_FN[name](), name, eyes), name, fur), frame % 4)) : null);

// 청소부 햄찌(40×34) — 회색 햄찌 + 파란 앞치마 + 흰 마스크 + 머릿수건, 오른손에 빗자루. mode: walk(걸으며 빗자루를 좌우로) · sweep(제자리에서 빠르게 쓸기 + 먼지)
function cleaner(frame, mode, back) {
  const s = new S(40, 34), sweep = mode === 'sweep', sw = sweep ? frame % 2 : (frame >> 1) % 2;
  const body = new S(40, 34);
  body.ell(9.5, 9, 2.8, 2.8, C.grayL).ell(22.5, 9, 2.8, 2.8, C.grayL).ell(9.5, 9, 1.3, 1.3, C.pink).ell(22.5, 9, 1.3, 1.3, C.pink);
  body.ell(16, 19, 10.5, 10.5, C.grayL).ell(12, 30, 2.6, 1.3, C.pink).ell(20, 30, 2.6, 1.3, C.pink);
  if (!back) {
    body.ell(16, 22.5, 7, 6.5, C.w);
    body.rect(10, 18, 12, 10, C.blue).rect(9, 17, 2, 1, C.blue).rect(21, 17, 2, 1, C.blue).rect(13, 22, 6, 3, '#5891c6');   // 앞치마 + 주머니
    eye2(body, 11, 12); eye2(body, 19, 12);
    body.rect(12, 14, 8, 3, C.w).px([[11, 14], [20, 14]], C.grayD).px([[13, 15], [18, 15]], '#dfe6ee');   // 마스크
  } else {
    body.line(10, 17, 22, 27, C.blue).line(22, 17, 10, 27, C.blue).rect(15, 21, 3, 2, '#5891c6');        // 앞치마 끈(뒤)
    body.px([[10, 14], [21, 14]], C.w);
  }
  body.rect(8, 5, 16, 3, '#f29aa8').px([[24, 6], [25, 5], [25, 7]], '#f29aa8').px([[12, 6], [18, 6]], C.w);   // 머릿수건
  const strike = mode === 'strike';                                                                          // 파업(이스터에그): 빗자루 없이 팔짱
  if (strike) body.rect(9, 19, 14, 3, C.grayL).px([[9, 19], [22, 21]], C.gray);
  else body.ell(24.5, 19, 2, 2, C.grayL);                                                                  // 빗자루 잡은 손
  body.outline(C.ink).rim(C.grayL, C.gray).rim(C.blue, '#5891c6');
  // 빗자루: 손에서 아래로, 솔이 좌우로 쓴다
  const bx = sweep ? (sw ? 36 : 31) : (sw ? 34 : 30), br = new S(40, 34);
  br.line(25, 16, bx - 1, 28, O.stick).line(26, 16, bx, 28, O.stick).rect(bx - 4, 28, 9, 4, O.bristle).rect(bx - 4, 27, 9, 1, O.band);
  br.outline(C.ink);
  if (!strike) s.blit(br);
  s.blit(body);
  if (sweep) s.px(sw ? [[39, 31], [38, 29], [37, 33]] : [[28, 32], [27, 30], [29, 33]], '#cdb48a');   // 먼지
  return mode === 'walk' ? stepOf(s, frame % 4) : s;
}
// 던진 빗자루(파업 이스터에그) — 14×18
export const broomSprite = () => toUrl('broom', () => { const s = new S(14, 18); s.line(3, 1, 7, 12, O.stick).line(4, 1, 8, 12, O.stick).rect(3, 12, 9, 4, O.bristle).rect(3, 11, 9, 1, O.band); return s.outline(C.ink); });
export const cleanerSprite = (mode = 'walk', frame = 0, back = false) => toUrl(`cl:${mode}:${frame % 4}:${back ? 1 : 0}`, () => cleaner(frame % 4, mode, back));

export const PIXEL_IMG = { display: 'block', imageRendering: 'pixelated', userSelect: 'none', pointerEvents: 'none' };

// ── 물건·가구(2026-12-07) — 크기는 villageDecorData의 DIM ÷ 2(한 점 = 기본 2px) ──
const O = {
  bowl: '#d9695a', bowlL: '#ec8e80', seed: '#c48b48', seedD: '#a06a2e',
  water: '#5fb4ea', glass: '#cfeafb', cap: '#e05b52', pot: '#c9724a', potL: '#de8a5e', leaf: '#5fae4e', leafL: '#7cc46a',
  lampG: '#59606e', lampB: '#454b57', bulb: '#ffe27a', tube: '#ef8a3c', tubeD: '#c96a24', holeD: '#5a2e14',
  plank: '#e05b52', plankD: '#b8433a', seat: '#f5d63a', fence: '#e9d6b0', fenceD: '#cdb48a', rail: '#d8c096',
  heart: '#f39bbb', heartD: '#d9769a', heartL: '#fbd0df', logA: '#8a5a33', logB: '#7c4f2a', fire: '#f5a623', fireL: '#f5d63a', fireR: '#e05b52', stone: '#9aa3ad',
  shelf: '#9c6a3c', shelfD: '#6e4423', iron: '#2c2f33', ironL: '#4a4e54', bag: '#c8463c', bagL: '#e0675b',
  gold: '#e5b73b', mirror: '#cfe6f5', vpink: '#f8d3e0', vpinkD: '#f0b6c9', sofa: '#ef8fa6', sofaL: '#f8b9c8', sofaD: '#cf6d87', blanket: '#7fb6e6', blanketD: '#5891c6',
  tent: '#4f9a45', tentL: '#7cc46a', tentD: '#2c5a2a', cab: '#5a2b80', cabL: '#7b3fa6', scr: '#1b1412', lace: '#ffffff', sheet: '#fff6f9',
  poop0: '#76461f', poop1: '#8a5428', poop2: '#9b6330', dpoop0: '#3b2410', dpoop1: '#4a2e14', dpoop2: '#55361a', stick: '#b8864b', bristle: '#e3b562', band: '#c0463c', gift: '#e86a8a', giftL: '#f28ba6', ribbon: '#ffe08a',
};
// zFlip: 그림 전체를 좌우로 뒤집어 낼 때 z 글자가 거꾸로(S처럼) 보이지 않게 미리 반대로 그린다(objSprite가 그리는 동안만 켠다)
let zFlip = false;
const Z4 = (s, x, y, c) => s.px([[x, y], [x + 1, y], [x + 2, y], zFlip ? [x, y + 1] : [x + 2, y + 1], [x + 1, y + 2], [x, y + 3], [x + 1, y + 3], [x + 2, y + 3]], c);
function heartAt(s, cx, top, r, c) { s.ell(cx - r * 0.55, top + r * 0.55, r * 0.6, r * 0.6, c).ell(cx + r * 0.55, top + r * 0.55, r * 0.6, r * 0.6, c); for (let y = Math.round(top + r * 0.6); y < top + r * 1.9; y++) { const half = (top + r * 1.9 - y) * 0.95; s.rect(Math.round(cx - half), y, Math.round(half * 2), 1, c); } }
// 누워 있는 햄찌(소파·침대 위), 눈 감고 숨쉬기
function sleeper(s, x, y, b, p) { s.ell(x + 9, y + 1 - b * 0.4, 8, 3.4, p.m?.c ?? p.b).ell(x + 9, y - 0.5 - b * 0.4, 5.5, 1.6, p.m?.cl ?? p.l).ell(x, y, 3.6, 3.2, p.b).ell(x - 1, y - 3, 1.3, 1.3, p.b).px([[x - 2, y], [x - 1, y]], C.k).set(x + 1, y + 1, C.pink); acc(s, p, x - 0.5, y - 4, [[x - 2, y], [x - 1, y]]); }

const OBJ = {
  bowl: () => { const s = new S(23, 13); s.rect(2, 6, 19, 4, O.bowl).ell(11.5, 9.5, 9.5, 3, O.bowl).ell(11.5, 5.5, 10, 2.2, O.bowlL).ell(11.5, 4.6, 7.5, 2, O.seed).px([[8, 4], [12, 3], [15, 5], [10, 5]], O.seedD); return s.outline(C.ink).rim(O.bowl, O.bowl === O.bowlL ? O.bowl : '#b9503f'); },
  bottle: () => { const s = new S(14, 28); s.rect(3, 4, 8, 18, O.glass).rect(3, 11, 8, 11, O.water).rect(4, 1, 6, 3, O.cap).line(7, 22, 7, 26, C.steel).set(7, 27, C.steelD); s.only(O.glass, (x) => x === 4, C.w); s.only(O.water, (x) => x === 4, '#9fd3f5'); return s.outline(C.ink); },
  plant: () => { const s = new S(18, 23); s.ell(9, 9, 6, 5, O.leaf).ell(4.5, 7, 3, 4, O.leafL).ell(13.5, 6, 3, 4, O.leafL).ell(9, 3, 2.5, 3, O.leafL).rect(4, 15, 10, 7, O.pot).rect(3, 14, 12, 2, O.potL); return s.outline(C.ink).rim(O.pot, '#a8583a').rim(O.leaf, '#3f8a3a'); },
  ball: () => { const s = new S(15, 15); s.ell(7.5, 7.5, 7, 7, O.seat); s.only(O.seat, (x) => x < 5, O.cap); s.only(O.seat, (x) => x > 10, C.blue); s.px([[5, 3], [6, 3], [5, 4]], C.w); return s.outline(C.ink); },
  lamp: () => { const s = new S(14, 42); s.rect(2, 2, 10, 8, O.lampG).rect(3, 3, 8, 6, O.bulb).rect(6, 10, 2, 29, O.lampG).rect(3, 39, 8, 3, O.lampB).set(4, 4, C.w); return s.outline(C.ink); },
  tunnel: () => { const s = new S(56, 27); s.rect(6, 6, 44, 18, O.tube); for (let x = 10; x < 50; x += 5) s.only(O.tube, (xx, yy) => xx === x && yy > 6, O.tubeD); s.ell(50, 15, 5, 9, O.tube).ell(6, 15, 5, 9, O.tube).ell(6, 15, 3.4, 7, O.holeD); s.rect(8, 7, 40, 1, '#f6a865'); return s.outline(C.ink).rim(O.tube, O.tubeD); },
  // 시소 — busy면 햄찌가 왼쪽 끝에 앉아 오르락내리락(판이 번갈아 기운다)
  seesaw: (f, busy, p) => {
    const s = new S(52, 23), up = busy ? f % 2 : -1;
    const [l, r] = up === 0 ? [14, 7] : up === 1 ? [9, 15] : [8, 14];
    for (let y = 14; y < 22; y++) { const half = (y - 13) * 0.8; s.rect(Math.round(26 - half), y, Math.round(half * 2), 1, C.blue); }
    s.line(3, l, 49, r, O.plank).line(3, l + 1, 49, r + 1, O.plank).line(3, l + 2, 49, r + 2, O.plankD);
    s.rect(5, l - 4, 2, 5, O.seat).rect(45, r - 4, 2, 5, O.seat);
    s.outline(C.ink);
    if (busy) { const pet = new S(52, 23); pet.ell(12, l - 3.5, 4.5, 3.6, p.b).ell(12, l - 2.6, 2.6, 2, p.l).ell(9.5, l - 7, 1.2, 1.2, p.b).ell(14.5, l - 7, 1.2, 1.2, p.b).px([[11, l - 5], [13, l - 5]], C.k).set(12, l - 4, C.pink); acc(pet, p, 12, l - 8, [[11, l - 5], [13, l - 5]]); s.blit(pet.outline(C.ink).rim(p.b, p.d)); if (up === 1) s.px([[18, l - 8], [20, l - 9]], C.ylw); }
    return s;
  },
  fence: () => { const s = new S(44, 15); s.rect(0, 5, 44, 2, O.rail).rect(0, 10, 44, 2, O.rail); for (let x = 1; x < 44; x += 5) s.rect(x, 2, 3, 13, O.fence).set(x + 1, 1, O.fence); s.only(O.fence, (x) => (x - 1) % 5 === 2, O.fenceD); return s.outline('#a07a52'); },
  cushion: () => { const s = new S(18, 14); heartAt(s, 9, 1, 7, O.heart); s.px([[5, 3], [6, 3], [5, 4]], O.heartL); return s.outline(C.ink).rim(O.heart, O.heartD); },
  campfire: (f) => { const s = new S(18, 17); s.ell(9, 14.5, 8, 2.3, O.stone); s.line(2, 15, 15, 11, O.logA).line(2, 14, 15, 10, O.logA).line(2, 11, 15, 15, O.logB).line(2, 10, 15, 14, O.logB); const t = f % 2; s.ell(9, 8 + t * 0.5, 4, 5.5 - t * 0.5, O.fire).ell(9, 9, 2.5, 3.6, O.fireL).set(8 + t * 2, 1 + t, O.fire).set(6 - t, 4, O.fireR); return s.outline(C.ink); },
  bookshelf: (f = 0) => { const s = new S(22, 32); s.rect(0, 0, 22, 32, O.shelf).rect(2, 2, 18, 28, O.shelfD); const cols = ['#e05b52', '#5891c6', '#f5d63a', '#7cc46a', '#b27ad6', '#f39bbb', '#e89a4e']; [10, 20, 30].forEach((y1, r) => { s.rect(2, y1 - 2, 18, 2, O.shelf); let x = 2; let i = r * 3; while (x < 19) { const w = 2 + ((i * 7) % 2), h = 6 + ((i * 5) % 3); s.rect(x, y1 - 2 - h, w, h, cols[i % cols.length]); x += w + ((i % 3) === 0 ? 1 : 0); i++; } }); if (f % 4 === 1) s.rect(9, 16, 2, 2, '#f5d63a').rect(9, 15, 2, 1, '#cfa91b'); if (f % 4 === 3) s.set(14, 4, '#ffffff').set(15, 3, '#fff6c8'); return s.outline(C.ink); },
  dumbbell: () => { const s = new S(26, 18); s.rect(2, 10, 22, 2, O.ironL).rect(3, 12, 2, 6, O.iron).rect(21, 12, 2, 6, O.iron); [[4, 7], [11, 7], [18, 7], [7, 2], [15, 2]].forEach(([x, y]) => s.rect(x + 1, y + 2, 4, 1, C.steel).rect(x, y, 2, 5, O.iron).rect(x + 5, y, 2, 5, O.iron)); return s.outline(C.ink); },
  punch: () => { const s = new S(15, 36); s.line(7, 0, 7, 4, C.steel); s.rect(2, 6, 11, 25, O.bag).ell(7.5, 6.5, 5.5, 2.2, O.bag).ell(7.5, 30.5, 5.5, 2.6, O.bag).rect(2, 12, 11, 2, O.iron).rect(2, 24, 11, 2, O.iron); s.only(O.bag, (x) => x === 4, O.bagL); return s.outline(C.ink).rim(O.bag, '#9c3229'); },
  vanity: (f) => { const s = new S(22, 32); const g = [[[7, 6], [8, 5], [7, 7]], [[9, 5], [10, 4], [9, 6]], [[12, 7], [13, 6], [12, 8]], [[14, 10], [13, 11], [14, 9]]][f % 4]; s.ell(11, 8, 7, 7.5, O.gold).ell(11, 8, 5.4, 6, O.mirror).px(g, C.w).rect(1, 16, 20, 4, O.vpink).rect(2, 20, 18, 8, O.vpinkD).rect(2, 28, 2, 4, O.gold).rect(18, 28, 2, 4, O.gold).set(10, 23, O.gold).set(11, 23, O.gold).px([[4, 14], [4, 15], [16, 15], [17, 15], [16, 14]], C.pink).set(4, 13, O.gold); s.rect(1, 16, 20, 1, '#fbe4ec'); return s.outline(C.ink); },
  house: (f, busy, p) => house(f, busy, p),
  wheel: (f, busy, p) => wheel(f, busy, p),
  sofa: (f, busy, p) => {
    const s = new S(42, 28), back = new S(42, 28), front = new S(42, 28);
    back.rect(5, 3, 32, 11, O.sofa).rect(3, 13, 36, 8, O.sofaL).rect(5, 21, 2, 4, C.woodD).rect(35, 21, 2, 4, C.woodD).px([[13, 6], [21, 6], [29, 6], [13, 10], [21, 10], [29, 10]], O.sofaD);
    back.outline(C.ink).rim(O.sofa, O.sofaD);
    front.ell(4, 15, 3.6, 6.5, O.sofa).ell(38, 15, 3.6, 6.5, O.sofa);
    if (busy) front.rect(14, 14, 16, 4, O.blanket).only(O.blanket, (x) => x % 3 === 0, O.blanketD);
    front.outline(C.ink).rim(O.sofa, O.sofaD);
    s.blit(back);
    if (busy) { const pet = new S(42, 28); sleeper(pet, 11, 12, f % 2, p); s.blit(pet.outline(C.ink).rim(p.b, p.d).rim(p.m?.c ?? p.b, p.m?.cd ?? p.d)); }
    s.blit(front);
    if (busy) [[16, 2], [20, 0], [24, -2]].forEach(([x, y], i) => { if (f % 3 >= i) Z4(s, x, y + 2, O.blanketD); });
    return s;
  },
  bed: (f, busy, p) => {
    const s = new S(42, 34), b = new S(42, 34), top = new S(42, 34);
    b.rect(2, 3, 3, 28, O.vpink).rect(37, 3, 3, 28, O.vpink).rect(4, 20, 34, 6, O.sheet).rect(4, 26, 34, 3, O.vpinkD).rect(3, 29, 2, 4, O.gold).rect(37, 29, 2, 4, O.gold).ell(10, 19.5, 4, 2, C.w);
    b.outline(C.ink);
    top.rect(1, 0, 40, 3, O.heart).rect(3, 3, 5, 15, O.heartL).rect(34, 3, 5, 15, O.heartL).rect(16, 19, 22, 7, O.heart);
    for (let x = 2; x < 41; x += 3) top.set(x, 3, O.lace);
    top.only(O.heart, (x, y) => y > 18 && (x + y) % 4 === 0, O.heartD);
    top.outline(C.ink);
    s.blit(b);
    if (busy) { const pet = new S(42, 34); pet.ell(12, 16, 3.6, 3.2, p.b).ell(11, 13, 1.3, 1.3, p.b).ell(14.5, 13.5, 1.3, 1.3, p.b).px([[10, 16], [11, 16]], C.k).set(13, 17, C.pink); acc(pet, p, 12.5, 12, [[10, 16], [11, 16]]); s.blit(pet.outline(C.ink).rim(p.b, p.d)); }
    s.blit(top);
    if (busy) [[16, 8], [20, 6], [24, 4]].forEach(([x, y], i) => { if (f % 3 >= i) Z4(s, x, y, O.blanketD); });
    return s;
  },
  bench: (f, busy, p) => {
    const bars = [17, 14, 10, 7, 10, 14], by = busy ? bars[f % bars.length] : 7;
    const s = new S(48, 42), rig = new S(48, 42), bar = new S(48, 42);
    rig.rect(5, 12, 2, 28, C.steel).rect(41, 12, 2, 28, C.steel).rect(3, 18, 6, 1, C.steelD).rect(39, 18, 6, 1, C.steelD).rect(3, 40, 42, 1, C.steelD);
    rig.rect(11, 27, 27, 3, O.iron).rect(13, 30, 2, 10, C.steelD).rect(34, 30, 2, 10, C.steelD).rect(11, 27, 27, 1, O.ironL).outline(C.ink);
    s.blit(rig);
    if (busy) {
      const pet = new S(48, 42);
      pet.ell(25, 24, 9, 4, p.m?.c ?? p.b).ell(25, 22, 6.8, 2.2, p.m?.cl ?? p.l).ell(14.5, 23, 4, 3.6, p.b).ell(13.5, 20, 1.4, 1.4, p.b).set(13, 23, C.k).set(11, 24, C.pink).px([[34, 20], [35, 19], [33, 20]], p.l);
      pet.line(20, 21, 20, by + 2, p.b).line(29, 21, 29, by + 2, p.b).ell(20, by + 1, 1.4, 1.4, p.l).ell(29, by + 1, 1.4, 1.4, p.l);
      acc(pet, p, 14, 19, [[13, 23]]);
      s.blit(pet.outline(C.ink).rim(p.b, p.d).rim(p.m?.c ?? p.b, p.m?.cd ?? p.d));
    }
    bar.rect(4, by, 40, 1, C.steel).rect(6, by - 4, 3, 9, O.iron).rect(39, by - 4, 3, 9, O.iron).rect(9, by - 3, 2, 7, O.ironL).rect(37, by - 3, 2, 7, O.ironL).outline(C.ink);
    s.blit(bar);
    if (busy && by <= 8) s.px([[10, 17], [10, 18], [9, 18]], '#8fd3ff');
    return s;
  },
  tent: (f, busy, p) => { const s = new S(40, 31); for (let y = 2; y < 29; y++) { const half = (y - 1) * 0.72; s.rect(Math.round(20 - half), y, Math.round(half * 2), 1, O.tent); } for (let y = 13; y < 29; y++) { const half = (y - 12) * 0.45; s.rect(Math.round(20 - half), y, Math.max(1, Math.round(half * 2)), 1, O.tentD); } s.line(20, 2, 20, 12, O.tentL).line(4, 28, 13, 15, O.tentL).set(20, 0, C.woodD).set(20, 1, C.woodD); s.rect(0, 29, 40, 1, C.woodD); s.outline(C.ink).rim(O.tent, '#3a7a33');
    if (busy) { const pet = new S(40, 31), b = f % 2; pet.ell(17.4, 22, 1.2, 1.2, p.b).ell(22.6, 22, 1.2, 1.2, p.b).ell(20, 25.4 - b * 0.4, 3.8, 3.1, p.b).ell(20, 26.8, 2.4, 1.3, p.l).px([[17, 25], [18, 25], [21, 25], [22, 25]], C.k).set(20, 26, C.pink); acc(pet, p, 20, 21 - b, [[17, 25], [18, 25], [21, 25], [22, 25]]); s.blit(pet.outline(C.ink).rim(p.b, p.d)); [[27, 10], [30, 6], [33, 2]].forEach(([x, y], i) => { if (f % 3 >= i) Z4(s, x, y, '#5891c6'); }); }
    return s; },
  arcade: (f) => { const s = new S(18, 33); s.rect(2, 2, 14, 30, O.cab).rect(2, 2, 14, 4, O.seat).rect(4, 8, 10, 8, O.scr).rect(1, 18, 16, 3, O.cabL).set(5, 17, O.cap).set(5, 16, C.k).set(10, 19, C.blue).set(13, 19, O.heart); const t = f % 2; s.px(t ? [[6, 10], [7, 10], [10, 13], [11, 12]] : [[8, 11], [9, 11], [6, 13], [12, 10]], '#6cc47a').set(9 + t, 14, O.heart); s.only(O.cab, (x) => x === 3, O.cabL); return s.outline(C.ink); },
  // 밥상 세트(2026-12-08) — 먹이통·물병을 합친 낮은 밥상
  table: (f = 0) => {
    const s = new S(30, 20);
    s.rect(4, 13, 2, 6, C.woodD).rect(24, 13, 2, 6, C.woodD).rect(1, 10, 28, 3, C.wood).rect(1, 13, 28, 1, C.woodD).rect(2, 10, 26, 1, C.woodL);
    s.rect(4, 6, 10, 3, O.bowl).ell(9, 8.6, 5, 1.6, O.bowl).ell(9, 5.6, 5.4, 1.4, O.bowlL).ell(9, 5, 3.8, 1.2, O.seed).px([[7, 5], [10, 4], [11, 5]], O.seedD);
    s.rect(19, 2, 6, 8, O.glass).rect(19, 5, 6, 5, O.water).rect(20, 0, 4, 2, O.cap);
    s.only(O.glass, (x) => x === 20, C.w); s.only(O.water, (x) => x === 20, '#9fd3f5');
    s.outline(C.ink).rim(C.wood, C.woodD);
    const t = f % 3; [[7, 3 - t], [8, 2 - t], [7, 1 - t], [11, 3 - ((t + 1) % 3)], [10, 2 - ((t + 1) % 3)], [11, 1 - ((t + 1) % 3)]].forEach(([x, y]) => { if (y >= 0 && y < 4) s.set(x, y, '#f4f7fb'); });
    return s;
  },
  // ??? 황금열쇠·자물쇠(2026-12-08) — 상점 미리보기와 미니룸 문 연출(칸에 놓이지 않음)
  gold_key: () => {
    const s = new S(22, 12), G = '#f5c542';
    s.ell(5.5, 6, 4.6, 4.6, G).ell(5.5, 6, 2, 2, 0).rect(10, 5, 11, 3, G).rect(15, 8, 2, 3, G).rect(19, 8, 2, 2, G);
    s.px([[3, 3], [4, 2], [12, 5], [13, 5], [14, 5]], '#fff3b0');
    return s.outline('#6b4a12').rim(G, '#c9921a');
  },
  padlock: () => {
    const s = new S(14, 16), G = '#f5c542';
    s.ell(7, 6, 5, 5.5, '#9aa3ad').ell(7, 6, 3, 3.5, 0); s.only('#9aa3ad', (x, y) => y > 6, 0);
    s.rect(1, 7, 12, 8, G).rect(6, 9, 2, 2, '#3a2a12').rect(6.5, 11, 1, 2, '#3a2a12').px([[2, 8], [3, 8]], '#fff3b0');
    return s.outline('#4a3410').rim(G, '#c9921a');
  },
  // 움직이는 새 아이템(2026-12-08, 1.0.231)
  // 어항: 금붕어가 왔다 갔다, 물풀이 흔들, 공기방울
  fishbowl: (f = 0) => {
    const s = new S(24, 28), GL = '#d8f1fd', WA = '#7cc6ef';
    s.ell(12, 13, 10.5, 10, GL).ell(12, 14, 9.5, 8.5, WA); s.only(WA, (x, y) => y < 8, GL); s.only(WA, (x, y) => y === 8, '#a6dcf6');
    s.rect(7, 2, 10, 2, '#eefaff').rect(5, 23, 14, 3, C.wood).rect(6, 26, 12, 2, C.woodD).rect(5, 23, 14, 1, C.woodL);
    s.px([[7, 20], [9, 21], [11, 20], [14, 21], [16, 20]], '#f5d6a0').px([[8, 21], [13, 20], [15, 21]], '#e9a3b8');
    const w = f % 2; s.px([[8, 19], [8 + w, 18], [8, 17], [8 + w, 16], [17, 19], [17 - w, 18], [17, 17]], '#4caf50');
    const fx = [6, 9, 12, 15, 12, 9][f % 6], right = f % 6 < 3, fy = 12 + (f % 2);
    s.rect(fx, fy, 3, 2, '#ff8a3d').set(right ? fx - 1 : fx + 3, fy, '#ffb06a').set(right ? fx - 1 : fx + 3, fy + 1, '#ffb06a').set(right ? fx + 2 : fx, fy, C.k);
    s.set(right ? fx + 4 : fx - 2, 10 - (f % 3), '#ffffff').set(right ? fx + 3 : fx - 1, 7 + (f % 2), '#eefaff');
    s.px([[4, 10], [4, 11], [5, 9]], '#ffffff');
    return s.outline(C.ink);
  },
  // 비눗방울 기계: 팬이 돌고 방울은 화면 위에 CSS로 날린다(PixelObject)
  bubbles: (f = 0) => {
    const s = new S(22, 18);
    s.rect(3, 7, 16, 9, '#f39bbb').rect(3, 6, 16, 1, '#fbc7d8').rect(4, 16, 2, 2, C.woodD).rect(16, 16, 2, 2, C.woodD);
    s.rect(13, 2, 4, 4, '#c8b5f0').rect(14, 1, 2, 1, '#8a5cf0').set(14, 3, '#ffffff');
    s.ell(9.5, 11, 3.6, 3.6, '#7fd1ff').ell(9.5, 11, 2.2, 2.2, '#e8f7ff');
    s.px(f % 2 ? [[9, 9], [9, 12], [7, 11], [11, 10]] : [[8, 10], [10, 12], [8, 12], [10, 10]], '#5891c6');
    s.set(15, 10, f % 2 ? '#ffe58a' : '#fff6c8').set(15, 12, f % 2 ? '#7cc46a' : '#c9f0be');
    s.only('#f39bbb', (x) => x === 4, '#f7b7cc');
    return s.outline(C.ink).rim('#f39bbb', '#d97096');
  },
  // 미러볼: 거울 조각이 돌면서 반짝(색 불빛은 PixelObject가 CSS로 흩뿌림)
  discoball: (f = 0) => {
    const s = new S(22, 40), M = ['#eef1f6', '#b6bdca', '#8f97a8', '#d7dce5'];
    s.ell(11, 38, 6, 1.8, C.steelD).rect(10, 16, 2, 22, C.steel).rect(10, 16, 1, 22, '#c3cad2').rect(10, 15, 2, 1, C.steelD);
    s.ell(11, 8.5, 7.6, 7.6, M[0]);
    for (let y = 0; y < 17; y++) for (let x = 2; x < 20; x++) if (s.get(x, y) === M[0]) s.set(x, y, M[(((x + f * 2) >> 1) + (y >> 1)) % 4]);
    const tw = [[[6, 4], [14, 11]], [[9, 3], [5, 10]], [[13, 5], [8, 13]], [[15, 8], [7, 7]]][f % 4];
    s.px(tw, '#ffffff').set(tw[0][0] + 1, tw[0][1], '#ff9ad5').set(tw[1][0], tw[1][1] + 1, '#8fe3ff');
    return s.outline(C.ink);
  },
  // 트램펄린: 햄찌가 통통 뛴다(쓰는 중), 착지할 때 매트가 푹 꺼진다
  trampoline: (f = 0, busy, p) => {
    const s = new S(32, 40), k = f % 6, h = busy ? [0, 5, 10, 13, 10, 5][k] : 0, dip = busy && k === 0 ? 1 : 0;
    s.rect(4, 33, 2, 6, C.steel).rect(26, 33, 2, 6, C.steel).rect(15, 34, 2, 5, C.steelD).rect(3, 39, 4, 1, C.steelD).rect(25, 39, 4, 1, C.steelD);
    s.ell(16, 31, 14, 3.6, '#3f8ef0').ell(16, 31 + dip * 0.6, 11.5, 2.4 + dip * 0.6, '#2b2b36');
    s.only('#3f8ef0', (x, y) => y < 30 && (x % 4 === 0), '#8fc3ff');
    s.outline(C.ink).rim('#3f8ef0', '#2a62b8');
    if (busy && p) {
      const pet = new S(32, 40), y0 = 27 - h, sq = k === 0;
      if (sq) pet.ell(16, 28.5, 5, 2.8, p.b).ell(16, 29, 3, 1.4, p.l).px([[14, 28], [18, 28]], C.k);
      else {
        pet.ell(16, y0, 4, 4.4, p.b).ell(16, y0 + 1.5, 2.4, 2, p.l).ell(13.5, y0 - 3.6, 1.3, 1.3, p.b).ell(18.5, y0 - 3.6, 1.3, 1.3, p.b);
        if (h >= 10) pet.px([[13, y0 - 1], [14, y0 - 2], [18, y0 - 2], [19, y0 - 1]], C.k).px([[11, y0 - 3], [21, y0 - 3]], p.l);
        else pet.px([[14, y0 - 1], [18, y0 - 1]], C.k).px([[11, y0 + 1], [21, y0 + 1]], p.l);
        pet.set(16, y0 + 0.5, C.pink);
      }
      acc(pet, p, 16, (sq ? 25 : y0 - 5), sq ? [[14, 28], [18, 28]] : [[14, y0 - 1], [18, y0 - 1]]);
      s.blit(pet.outline(C.ink).rim(p.b, p.d));
      if (h === 13) s.px([[9, 10], [23, 9], [8, 6]], '#ffe58a');
    }
    return s;
  },
  // 턴테이블(2026-12-08) — busy(BGM이 나오는 중·누가 춤추는 중)면 레코드가 돌고 음표가 올라간다
  turntable: (f, busy) => {
    const s = new S(26, 28);
    s.rect(1, 15, 24, 12, O.shelf).rect(3, 17, 9, 8, O.shelfD).rect(14, 17, 9, 8, O.shelfD).set(11, 21, O.gold).set(14, 21, O.gold);
    s.rect(0, 11, 26, 4, '#3b3f46').rect(0, 11, 26, 1, '#575c66');
    s.ell(11, 11.5, 8, 2.6, C.k).ell(11, 11.5, 2.4, 0.9, O.cap);
    const a = ((busy ? f : 0) % 4) * Math.PI / 2; s.set(11 + Math.round(Math.cos(a) * 5.5), 11 + Math.round(Math.sin(a) * 1.4), C.grayD);
    s.line(22, 8, 17, 12, C.steel).set(22, 8, C.steelD).set(23, 8, C.steelD).set(22, 13, '#e05b52').set(23, 13, '#7cc46a');
    s.outline(C.ink);
    if (busy) {
      const n = new S(26, 28), note = (x, y, c) => n.px([[x, y + 3], [x + 1, y + 3], [x, y + 4], [x + 1, y + 4], [x + 2, y], [x + 2, y + 1], [x + 2, y + 2], [x + 2, y + 3], [x + 3, y], [x + 4, y + 1]], c);
      const t = f % 4; note(4, 4 - (t % 2), '#ff6fa3'); note(17, 2 + (t >> 1) - (t % 2), '#5891c6');
      s.blit(n.outline(C.w));
    }
    return s;
  },
  // 욕조(2026-12-08) — busy면 햄찌가 거품 속에서 고개만 내밀고, 거품 방울이 올라간다
  bath: (f, busy, p) => {
    const s = new S(40, 30), tub = new S(40, 30), foam = new S(40, 30);
    tub.rect(32, 3, 2, 9, C.steel).rect(28, 3, 6, 2, C.steel).set(28, 5, C.steelD);
    tub.rect(3, 13, 34, 9, '#f4f7fb').ell(20, 21, 17, 5, '#f4f7fb').rect(1, 11, 38, 3, '#dfe7ef').rect(3, 26, 3, 3, O.gold).rect(34, 26, 3, 3, O.gold);
    tub.only('#f4f7fb', (x, y) => y > 22, '#dfe7ef');
    if (!busy) tub.rect(3, 11, 34, 1, O.water);
    tub.outline(C.ink);
    s.blit(tub);
    if (busy) {
      const pet = new S(40, 30), b = f % 2;
      const y = 7 - b; pet.ell(15, y, 4.8, 4, p.b).ell(15, y + 1.6, 3, 1.6, p.l).ell(11.2, y - 3.4, 1.4, 1.4, p.b).ell(18.8, y - 3.4, 1.4, 1.4, p.b).px([[12, y], [13, y], [17, y], [18, y]], C.k).set(15, y + 1, C.pink).px([[11, y + 1], [19, y + 1]], C.pink); acc(pet, p, 15, y - 5, [[12, y], [13, y], [17, y], [18, y]]);
      s.blit(pet.outline(C.ink).rim(p.b, p.d));
      [[5, 11.5, 3], [10, 12.5, 2.4], [21, 12, 3], [27, 12.5, 2.6], [32, 11.5, 3]].forEach(([x, y, rr]) => foam.ell(x, y, rr, rr * 0.8, C.w));
      const up = [[24, 6], [27, 3], [9, 5], [21, 1]];
      up.forEach(([x, y], i) => { if ((f + i) % 3 !== 0) foam.ell(x, y - (f % 3), 1.2, 1.2, '#e3f3fd'); });
      s.blit(foam.outline('#9fb3c8'));
    }
    return s;
  },
  // 크리스마스 트리(2026-12-08, 12월 한정 판매) — 전구가 번갈아 반짝인다(늘 조금 움직임)
  xmas_tree: (f) => {
    const s = new S(28, 42), t = f % 2;
    s.rect(12, 33, 4, 5, C.woodD);
    [[4, 13, 1, 8], [11, 23, 3, 10.5], [19, 34, 5, 13]].forEach(([y0, y1, w0, w1]) => { for (let y = y0; y < y1; y++) { const half = w0 + ((y - y0) / (y1 - y0)) * (w1 - w0); s.rect(Math.round(14 - half), y, Math.round(half * 2), 1, y % 3 === 0 ? C.grn : '#2f7d43'); } });
    s.px([[14, 0], [13, 1], [14, 1], [15, 1], [12, 2], [13, 2], [14, 2], [15, 2], [16, 2], [13, 3], [15, 3]], C.ylw);
    const balls = [[12, 9], [16, 11], [9, 17], [14, 18], [19, 16], [7, 26], [12, 28], [17, 25], [21, 29], [5, 31], [15, 31]], cols = ['#e05b52', '#f5d63a', '#5fb4ea', '#f39bbb'];
    balls.forEach(([x, y], i) => s.set(x, y, cols[(i + t) % cols.length]).set(x + 1, y, cols[(i + t) % cols.length]));
    s.rect(2, 35, 9, 6, O.gift).rect(6, 35, 2, 6, O.ribbon).rect(2, 37, 9, 1, O.ribbon).rect(18, 36, 8, 5, '#5fb4ea').rect(21, 36, 2, 5, C.ylw);
    return s.outline(C.ink);
  },
  // ── 계절 한정(2026-12-09, lib/seasonEvent.js) ──
  // 눈사람 — 목도리 끝이 바람에 살랑(2프레임)
  snowman: (f) => {
    const s = new S(24, 32), t = f % 2;
    s.ell(12, 23, 9, 7.5, '#f7fbff').ell(12, 12, 6.5, 6, '#f7fbff').ell(9, 20, 3, 2, '#e3eef8').ell(10, 9.5, 2, 1.6, '#ffffff');
    s.rect(5, 3, 14, 2, '#2c2c34').rect(8, 0, 8, 4, '#2c2c34').rect(8, 2, 8, 1, '#c8463c');
    s.px([[10, 11], [14, 11]], C.k).px([[12, 13], [13, 13], [14, 14]], '#f08a2c').px([[10, 15], [11, 16], [13, 16], [14, 15]], '#555');
    s.rect(6, 17, 12, 2, '#d33b3b').rect(15, 18, 3, 5 + t, '#d33b3b').rect(15, 19, 3, 1, '#f5d63a').rect(6 + t, 17, 1, 2, '#f5d63a');
    s.px([[12, 22], [12, 25], [12, 28]], '#2c2c34').line(3, 20, 0, 16 + t, O.shelfD).line(21, 20, 23, 16 - t, O.shelfD);
    return s.outline('#6a7a8c');
  },
  // 윷놀이 판 — 멍석 위 윷가락 넷이 번갈아 뒤집힌다(2프레임)
  yut: (f) => {
    const s = new S(30, 20), t = f % 2;
    s.ell(15, 13, 14, 6, '#c9a46a').ell(15, 13, 12, 4.8, '#dcbb82');
    for (let x = 4; x < 27; x += 3) s.rect(x, 9, 1, 8, '#c39a5c');
    const sticks = [[6, 9], [11, 6], [17, 8], [22, 5]];
    sticks.forEach(([x, y], i) => { const up = (i + t) % 2; s.rect(x, y, 3, 8, up ? '#f3e2bd' : '#a8743f').rect(x + 1, y + 1, 1, 6, up ? '#e1c995' : '#8a5a2c'); if (!up) s.px([[x + 1, y + 2], [x + 1, y + 5]], '#3a2618'); });
    return s.outline(C.ink);
  },
  // 하트 초콜릿 상자
  choco_box: () => {
    const s = new S(24, 18);
    heartAt(s, 12, 1, 9, '#d6335a'); heartAt(s, 12, 3, 7, '#7a3b26');
    [[8, 6], [12, 6], [16, 6], [10, 9], [14, 9], [12, 12]].forEach(([x, y], i) => s.ell(x, y, 1.6, 1.4, i % 2 ? '#5a2a18' : '#a8623a').set(x - 1, y - 1, '#f7d7c0'));
    s.rect(11, 0, 2, 3, '#ffd84a').px([[9, 0], [10, 1], [14, 0], [13, 1]], '#ffd84a');
    return s.outline(C.ink);
  },
  // 사탕 병 — 뚜껑 위 반짝(2프레임)
  candy_jar: (f) => {
    const s = new S(18, 24), t = f % 2;
    s.rect(3, 7, 12, 15, '#e6f4fb').rect(4, 21, 10, 1, '#cfe3ee').rect(4, 4, 10, 3, '#f39bbb').rect(6, 2, 6, 2, '#e0738f');
    const cols = ['#ff6b9d', '#ffd84a', '#7fd1ff', '#9dee7a', '#c39bff', '#ff9f5a'];
    [[5, 18], [8, 19], [11, 18], [6, 15], [9, 16], [12, 15], [5, 12], [8, 13], [11, 12], [7, 10], [10, 10]].forEach(([x, y], i) => s.ell(x + 0.5, y + 0.5, 1.5, 1.4, cols[i % cols.length]));
    s.rect(4, 8, 1, 10, '#ffffff');
    if (t) s.px([[15, 1], [14, 2], [15, 2], [16, 2], [15, 3]], '#ffe27a'); else s.px([[2, 3], [2, 4], [1, 4], [3, 4], [2, 5]], '#ffe27a');
    return s.outline(C.ink);
  },
  // 벚꽃 나무(화분) — 꽃잎이 떨어지는 자리가 프레임마다 내려간다(3프레임)
  sakura_pot: (f) => {
    const s = new S(30, 40), t = f % 3;
    s.rect(9, 32, 12, 7, O.pot).rect(8, 31, 14, 2, O.potL).rect(14, 18, 2, 14, '#7a4a2a').line(15, 24, 9, 18, '#7a4a2a').line(15, 22, 21, 16, '#7a4a2a');
    [[15, 9, 9, 7], [8, 14, 6, 5], [22, 13, 6, 5], [11, 6, 5, 4], [19, 6, 5, 4]].forEach(([x, y, rx, ry]) => s.ell(x, y, rx, ry, '#f8bcd0'));
    [[12, 7], [18, 9], [9, 13], [21, 12], [15, 4], [24, 14], [6, 15], [15, 12]].forEach(([x, y]) => s.set(x, y, '#ffe4ee').set(x + 1, y, '#ee8fb0'));
    [[4, 20], [25, 22], [7, 27], [23, 29]].forEach(([x, y], i) => s.set(x + ((i + t) % 2), y + t * 2, '#f8a8c4'));
    return s.outline(C.ink);
  },
  // 호박등 — 눈·입 불빛이 일렁(2프레임)
  jack_lantern: (f) => {
    const s = new S(22, 20), t = f % 2;
    s.ell(11, 12, 10, 7.5, '#f08a2c').ell(6, 12, 3, 6.5, '#e57a1e').ell(16, 12, 3, 6.5, '#e57a1e').ell(11, 12, 2.6, 7, '#f59a3c');
    s.rect(10, 2, 2, 4, '#4f7a2c').px([[12, 3], [13, 3], [14, 4]], '#5fae4e');
    const glow = t ? '#ffe27a' : '#ffc84a';
    s.px([[6, 9], [7, 9], [7, 10], [6, 10], [8, 10], [14, 9], [15, 9], [14, 10], [15, 10], [13, 10]], glow);
    s.rect(6, 14, 10, 2, glow).px([[7, 13], [10, 13], [13, 13], [8, 16], [11, 16], [14, 16]], glow).px([[9, 14], [12, 14]], '#e57a1e');
    return s.outline(C.ink);
  },
  // 황금 햄찌 트로피(도감 보상) — 반짝이가 돈다(3프레임)
  dex_trophy: (f) => {
    const s = new S(22, 30), t = f % 3;
    s.rect(5, 25, 12, 4, '#6b4a2b').rect(6, 22, 10, 3, '#8a6248').rect(9, 18, 4, 4, '#e5b73b');
    s.ell(11, 10, 8, 8, '#f5c93a').rect(3, 2, 16, 8, '#f5c93a').ell(2, 7, 2.6, 3.2, '#e5b73b').ell(20, 7, 2.6, 3.2, '#e5b73b').ell(2, 7, 1.2, 1.8, null);
    s.ell(8, 9, 2, 4, '#ffe98a');
    s.ell(11, 11, 4, 3.4, '#e89a4e').ell(8.2, 8.2, 1.3, 1.3, '#e89a4e').ell(13.8, 8.2, 1.3, 1.3, '#e89a4e').px([[10, 11], [12, 11]], C.k).set(11, 12, C.pink);
    s.rect(7, 26, 8, 1, '#f5c93a');
    [[19, 3], [2, 15], [17, 16]].forEach(([x, y], i) => { if (i === t) s.px([[x, y - 1], [x - 1, y], [x, y], [x + 1, y], [x, y + 1]], '#fffbe0'); });
    return s.outline(C.ink);
  },
  // 송편 접시
  songpyeon: () => {
    const s = new S(26, 14);
    s.ell(13, 10, 12, 3.4, '#ffffff').ell(13, 10, 10, 2.4, '#eef2f6').rect(8, 12, 10, 1, '#cfd8e0');
    const cols = ['#f7f3ea', '#f4b6c8', '#a8d58c', '#f7f3ea', '#e9d38a', '#f4b6c8'];
    [[7, 8], [11, 7], [15, 7], [19, 8], [10, 5], [16, 5]].forEach(([x, y], i) => s.ell(x, y, 2.6, 1.8, cols[i]).set(x - 1, y - 1, '#ffffff'));
    s.px([[21, 3], [22, 2], [23, 3], [22, 4]], '#5fae4e');
    return s.outline(C.ink);
  },
  // 사진 액자(상점 미리보기용 — 방에서는 왼쪽 벽에 진짜 사진이 들어간 액자로 그린다)
  frame: () => { const s = new S(24, 20); s.rect(0, 0, 24, 20, O.shelf).rect(2, 2, 20, 16, '#fff6e8').rect(4, 4, 16, 12, '#bfe3fb').ell(17, 7, 2, 2, '#f5d63a').rect(4, 12, 16, 4, '#7dba6e'); heartAt(s, 9, 7, 2.6, O.heart); return s.outline(C.ink).rim(O.shelf, O.shelfD); },
  // ── 조명(2026-12-08) — 저녁·밤이면 둘레가 환해진다(빛은 HamsterVillage의 LightLayer가 그림). 촛대 불꽃은 일렁(2프레임) ──
  lamp_stand: () => { const s = new S(18, 40); s.rect(3, 4, 12, 3, '#f7e0b0').rect(2, 7, 14, 6, '#f7e0b0').rect(1, 12, 16, 2, '#e8c890').rect(8, 14, 2, 22, '#8a6a4a').ell(9, 37.5, 6, 2, '#6b4a2b').rect(6, 8, 6, 3, '#fff3c8'); return s.outline(C.ink).rim('#f7e0b0', '#e3c48a'); },
  moodlight: (f) => { const s = new S(18, 22); const t = f % 2; s.ell(9, 9, 7, 7.5, t ? '#d9b8ff' : '#cfa8ff').ell(7, 6.5, 2.2, 2.2, '#f2e6ff').rect(3, 15, 12, 5, '#8a6ac9').rect(2, 19, 14, 2, '#6a4aa9'); s.set(11, 9, '#fff').set(6, 11, '#fff'); return s.outline(C.ink); },
  candles: (f) => {
    const s = new S(22, 22), t = f % 2;
    s.rect(2, 19, 18, 2, O.gold).rect(10, 12, 2, 7, '#e5b73b').rect(4, 16, 14, 2, '#e5b73b').rect(4, 14, 2, 2, '#e5b73b').rect(16, 14, 2, 2, '#e5b73b');
    for (const [x, y, h] of [[4, 6, 8], [10, 3, 9], [16, 6, 8]]) { s.rect(x, y, 2, h, '#fff6ea').set(x, y + 1, '#f0e0c8'); s.ell(x + 1 + (t ? 0.4 : -0.2), y - 2, 1.4, 2.4, O.fire).set(x + (t ? 1 : 0), y - 2, O.fireL); }
    return s.outline(C.ink);
  },
  // 별 전구(상점 미리보기용 — 방에서는 벽 위쪽을 따라 늘어진 줄로 그린다)
  fairy: () => { const s = new S(30, 14); const cols = ['#ffd84a', '#ff7aa8', '#7fd1ff', '#9dee7a', '#c39bff']; for (let x = 0; x < 30; x++) s.set(x, Math.round(3 + Math.sin((x / 29) * Math.PI * 2) * -1.6 + 1.6), '#4a5a4a'); [2, 8, 14, 20, 26].forEach((x, i) => { const y = Math.round(5 + Math.sin((x / 29) * Math.PI * 2) * -1.6 + 1.6); s.px([[x, y], [x - 1, y + 1], [x + 1, y + 1], [x, y + 1], [x, y + 2]], cols[i]).set(x, y + 3, cols[i]); }); return s.outline(C.ink); },
  // ── 아기 용품(2026-12-08) ──
  // 요람 — busy면 아기가 이불 덮고 자요(Zzz). p.mobile(모빌을 샀고 놓아 둠)이면 위에 모빌이 달려 빙글빙글(별 위치가 프레임마다 돈다)
  cradle: (f, busy, p) => {
    const s = new S(34, 36), base = new S(34, 36), top = new S(34, 36);
    for (let x = 3; x <= 30; x++) { const y = 34 - Math.round(Math.sqrt(Math.max(0, 1 - ((x - 16.5) / 14) ** 2)) * 3); base.set(x, y, C.woodD).set(x, y - 1, C.wood); }   // 흔들 받침
    base.rect(6, 27, 2, 5, C.woodD).rect(26, 27, 2, 5, C.woodD);
    base.rect(4, 17, 26, 11, '#fbe3ea').ell(17, 27, 13, 2.5, '#fbe3ea').rect(4, 17, 26, 2, '#f6c6d8');
    for (let x = 6; x < 29; x += 3) base.rect(x, 19, 1, 8, '#f2b8cb');
    base.outline(C.ink);
    s.blit(base);
    if (busy) { const pet = new S(34, 36), b = f % 2; pet.ell(12, 16 - b * 0.4, 3.6, 3, p.b).ell(9.8, 13, 1.2, 1.2, p.b).ell(14.2, 13, 1.2, 1.2, p.b).px([[10, 16], [11, 16], [13, 16], [14, 16]], C.k).set(12, 17, C.pink); acc(pet, p, 12, 12, [[10, 16], [11, 16], [13, 16], [14, 16]]); s.blit(pet.outline(C.ink).rim(p.b, p.d)); }
    top.rect(8, 17, 21, 4, '#bfe0f7').only('#bfe0f7', (x, y) => (x + y) % 4 === 0, '#9cccef').rect(8, 17, 21, 1, '#e6f3fc');   // 이불
    s.blit(top.outline(C.ink));
    if (busy) [[18, 9], [21, 6], [24, 3]].forEach(([x, y], i) => { if (f % 3 >= i) Z4(s, x, y, '#5891c6'); });
    if (p?.mobile) {
      const m = new S(34, 36);
      m.rect(29, 2, 1, 16, C.woodD).rect(17, 2, 13, 1, C.woodD).rect(16, 3, 1, 2, C.steelD);
      m.rect(11, 5, 12, 1, C.steelD);
      const cols = ['#f5d63a', '#f39bbb', '#7fb6e6'], sh = f % 3;
      [11, 16.5, 22].forEach((x, i) => { const c = cols[(i + sh) % 3], yy = 9 + ((i + sh) % 2); m.rect(Math.round(x), 6, 1, yy - 7, C.steelD); m.px([[Math.round(x), yy - 1], [Math.round(x) - 1, yy], [Math.round(x), yy], [Math.round(x) + 1, yy], [Math.round(x), yy + 1]], c); });
      s.blit(m);
    }
    return s;
  },
  // 젖병(상점 미리보기용 — 마을에는 놓이지 않고 [🍼 분유] 버튼이 생긴다)
  baby_bottle: () => { const s = new S(12, 24); s.ell(6, 3, 2, 2.4, '#f6c6d8').rect(3, 5, 6, 2, '#7fb6e6').rect(2, 7, 8, 15, '#eef7fd').rect(2, 12, 8, 10, '#fffaf0').ell(6, 21.5, 4, 1.5, '#fffaf0'); s.only('#eef7fd', (x) => x === 3, '#ffffff'); s.px([[8, 10], [8, 14], [8, 18]], '#9fb3c8'); return s.outline(C.ink); },
  // 모빌(상점 미리보기용 — 방에서는 요람 위에 달린다)
  mobile: (f) => { const s = new S(20, 18); s.rect(2, 2, 16, 1, C.woodD).rect(9, 0, 2, 2, C.woodD); const cols = ['#f5d63a', '#f39bbb', '#7fb6e6']; [4, 10, 16].forEach((x, i) => { const y = 9 + (i % 2) * 2; s.rect(x, 3, 1, y - 4, C.steelD); s.px([[x, y - 2], [x - 1, y - 1], [x, y - 1], [x + 1, y - 1], [x - 2, y], [x - 1, y], [x, y], [x + 1, y], [x + 2, y], [x - 1, y + 1], [x + 1, y + 1]], cols[(i + f) % 3]); }); return s.outline(C.ink); },
  // 유모차 — busy면 햄찌가 차양 밑에서 꾸벅꾸벅
  stroller: (f, busy, p) => {
    const s = new S(36, 34), body = new S(36, 34), hood = new S(36, 34);
    body.rect(30, 4, 2, 12, C.steel).rect(28, 4, 5, 2, C.steelD);                                   // 손잡이
    body.rect(5, 15, 25, 8, '#7fb6e6').ell(17.5, 22, 12.5, 4, '#7fb6e6').rect(5, 15, 25, 2, '#a9d0f0');
    body.line(9, 26, 26, 26, C.steelD);
    [[9, 30], [26, 30]].forEach(([x, y]) => body.ell(x, y, 3.2, 3.2, '#3b3f46').ell(x, y, 1.2, 1.2, C.grayL));
    body.outline(C.ink).rim('#7fb6e6', '#5891c6');
    s.blit(body);
    if (busy) { const pet = new S(36, 34), b = f % 2; pet.ell(19, 14 - b * 0.4, 3.8, 3.2, p.b).ell(16.6, 11, 1.2, 1.2, p.b).ell(21.4, 11, 1.2, 1.2, p.b).px([[17, 14], [18, 14], [20, 14], [21, 14]], C.k).set(19, 15, C.pink); acc(pet, p, 19, 10, [[17, 14], [18, 14], [20, 14], [21, 14]]); s.blit(pet.outline(C.ink).rim(p.b, p.d)); [[24, 7], [27, 4], [30, 1]].forEach(([x, y], i) => { if (f % 3 >= i) Z4(s, x, y, '#5891c6'); }); }
    for (let y = 4; y < 17; y++) { const w = Math.round(Math.sqrt(Math.max(0, 1 - ((y - 16) / 12) ** 2)) * 10); hood.rect(5, y, w, 1, '#f39bbb'); }   // 차양
    hood.only('#f39bbb', (x) => (x - 5) % 3 === 2, '#f6b6cc');
    s.blit(hood.outline(C.ink));
    return s;
  },
  // 놀이매트 — 퍼즐 매트(납작)
  playmat: (f = 0) => { const s = new S(40, 14), cols = ['#f39bbb', '#f5d63a', '#7fb6e6', '#7cc46a']; for (let y = 3; y < 13; y++) { const sh = Math.round((13 - y) * 0.6); for (let x = 2 + sh; x < 38 - sh; x++) s.set(x, y, cols[(Math.floor((x - sh) / 9) + (y < 8 ? 0 : 2)) % 4]); } s.rect(2, 12, 36, 1, '#d9c2a5'); s.outline(C.ink); const bx = [8, 12, 16, 20, 24, 28, 24, 20, 16, 12][f % 10]; s.ell(bx + 0.5, 6.5, 2, 2, '#e8384f').set(bx - 1 + (f % 2) * 2, 6, '#ffffff').set(bx, 5 + (f % 2), '#ffffff'); return s; },
  // 기저귀 갈이대 — 서랍장 위에 기저귀·파우더
  changer: (f = 0) => { const s = new S(26, 32); s.rect(1, 12, 24, 18, C.w).rect(1, 12, 24, 2, '#f6c6d8').rect(3, 16, 20, 5, '#fbe3ea').rect(3, 23, 20, 5, '#fbe3ea').set(12, 18, O.gold).set(13, 18, O.gold).set(12, 25, O.gold).set(13, 25, O.gold).rect(2, 30, 2, 2, C.woodD).rect(22, 30, 2, 2, C.woodD); s.rect(0, 10, 26, 2, '#bfe0f7'); s.rect(3, 5, 8, 5, C.w).rect(3, 7, 8, 1, '#f39bbb').rect(15, 3 - (f % 2), 5, 7, '#ffe58a').rect(16, 1 - (f % 2), 3, 2, '#7fb6e6'); return s.outline(C.ink); },
  poop: (f, dirty) => { const s = new S(12, 10), p = dirty ? [O.dpoop0, O.dpoop1, O.dpoop2] : [O.poop0, O.poop1, O.poop2]; s.ell(6, 8, 5.6, 2, p[0]).ell(6, 5.6, 4.2, 1.9, p[1]).ell(6, 3.2, 2.6, 1.6, p[2]).set(7, 1, p[2]); if (!dirty) s.px([[4, 5], [5, 5]], '#b58a5f'); return s.outline('#2a180a'); },
  broom: () => { const s = new S(22, 20); s.line(12, 0, 10, 13, O.stick).line(13, 0, 11, 13, O.stick).rect(4, 13, 13, 6, O.bristle).rect(3, 12, 15, 2, O.band); for (let x = 5; x < 17; x += 2) s.set(x, 18, '#c09040'); return s.outline(C.ink); },
  gift: () => { const s = new S(17, 16); s.rect(1, 7, 15, 9, O.gift).rect(0, 4, 17, 4, O.giftL).rect(7, 4, 3, 12, O.ribbon).ell(5.5, 2.5, 2.6, 2, O.ribbon).ell(11.5, 2.5, 2.6, 2, O.ribbon).set(5, 2, O.gift).set(11, 2, O.gift); return s.outline(C.ink).rim(O.gift, '#c4506e'); },
};
// 움직이는 것: frames(프레임 수), ms(간격), busyOnly(쓰는 중일 때만)
// ── 집·쳇바퀴·침대 모양(2026-12-08) ── 모양마다 크기·문 자리·바퀴 중심·베개 자리를 기본과 똑같이 맞춰서(집 32×30 문 (16,24) / 쳇바퀴 31×40 중심 (15.5,16) / 침대 42×34 베개 (12,16))
// 햄찌가 들어가 자고·달리고·눕는 그림(houseNap·wheelRun·bedNap)을 모두 같이 쓴다. 기본 모양도 이 함수들로 다시 그렸다(고퀄리티).
const H = {
  brick: '#b5523e', brickD: '#8a3a2c', brickL: '#d97a5e', smoke: '#e9e6ef', glow: '#ffe08a', glowD: '#f2b84b', frameW: '#f4dfb8', grass: '#6cc24a', grassD: '#3f8f2f',
  log: '#a8703e', logD: '#7d4f26', logL: '#c98f57', logEnd: '#e2b37c', shingle: '#6b4a32', shingleD: '#4e3423', shingleL: '#8a6446',
  cap: '#e04848', capD: '#a92f34', capL: '#f27a6e', dot: '#fff6ea', stem: '#f6e6c8', stemD: '#dcc49b',
  stone: '#b9b7c4', stoneD: '#8e8b9c', stoneL: '#d9d7e2', flag: '#ff6fa5', flagD: '#d24a80', wdoor: '#8b5a2b',
  rim: '#f5c518', rimD: '#c99a0e', rimL: '#ffe57a', mesh: '#fde9e4', meshL: '#e8a49e', oak: '#c9925a', oakD: '#94612f', oakL: '#e6b680',
  neon: '#2b2a40', neonD: '#1a1a2a', gold: '#f2c53d', goldD: '#b8860b', goldL: '#fff1a8',
  sheet: '#ffffff', sheetD: '#e3e8f0', check: '#5b8fd6', checkL: '#9cc0f0', cloud: '#ffffff', cloudD: '#d6e4f5', cloudS: '#b8cdea', pastel: '#ffd1e3', pastelD: '#f3a9c6',
  hred: '#e5394d', hredD: '#b02238', hredL: '#ff7f8f',
};
const RAIN = ['#ff5a5a', '#ffa53a', '#ffe14a', '#5fd35f', '#4ab0ff', '#a86bff'];
function houseNap(s, f, p) {   // 문간에서 얼굴만 내밀고 자는 햄찌(문 중심 16,24)
  const pet = new S(32, 30), b = f % 2;
  pet.ell(12.6, 20.5, 1.3, 1.3, p.b).ell(19.4, 20.5, 1.3, 1.3, p.b).ell(16, 24.6 - b * 0.4, 4.1, 3.4, p.b).ell(16, 26, 2.6, 1.4, p.l);
  pet.px([[13, 24], [14, 24], [18, 24], [19, 24]], C.k).set(16, 25, C.pink); acc(pet, p, 16, 20 - b, [[13, 24], [14, 24], [18, 24], [19, 24]]);
  s.blit(pet.outline(C.ink).rim(p.b, p.d));
}
const zzz = (s, f, pts, c = '#5891c6') => pts.forEach(([x, y], i) => { if (f % 3 >= i) Z4(s, x, y, c); });
function doorArch(s, frame) {   // 아치 문(가운데 16,24) + 문틀
  s.ell(16, 23.4, 5.6, 6.4, frame).rect(10.4, 23, 11.2, 5, frame);
  s.ell(16, 24, 4.6, 5.4, C.hole).rect(11.5, 24, 9, 4, C.hole);
}
function houseBase(f = 0, busy = false, p = PAL.햄찌, bk = false) {   // 빨간 지붕 나무집: 굴뚝·기와줄·창문 불빛·꽃상자
  const s = new S(32, 30), back = new S(32, 30);
  back.rect(21, 2, 4, 8, H.brick).rect(20, 1, 6, 2, H.brickD).px([[22, 4], [24, 6], [22, 8]], H.brickL);
  s.blit(back.outline(C.ink));
  s.rect(4, 13, 24, 15, C.wood);
  for (let x = 6; x < 28; x += 4) s.only(C.wood, (xx, yy) => xx === x && yy > 13, C.woodD);
  s.only(C.wood, (xx, yy) => yy === 14, C.woodL);
  for (let y = 3; y < 15; y++) { const half = Math.round((y - 2) * 15 / 12); s.rect(16 - half, y, half * 2, 1, C.roof); }
  s.line(1, 14, 16, 2, C.roof).line(30, 14, 16, 2, C.roof);
  for (const y of [6, 9, 12]) s.only(C.roof, (xx, yy) => yy === y && (xx + y) % 3 !== 0, C.roofD);
  s.line(2, 14, 16, 3, C.roofL);
  if (!bk) doorArch(s, H.frameW);
  if (!bk) for (const x of [5, 23]) { s.rect(x, 16, 4, 4, H.glow).rect(x + 2, 16, 1, 4, H.glowD).rect(x, 18, 4, 1, H.glowD).rect(x - 1, 20, 6, 1, C.woodD).px([[x, 21], [x + 2, 21], [x + 4, 21]], C.pink).px([[x + 1, 21], [x + 3, 21]], C.pea); }
  if (!bk) s.ell(16, 9.5, 2.2, 2.2, C.ylw).px([[16, 8], [15, 9]], C.w);
  else s.rect(14, 18, 4, 4, H.glow).rect(14, 20, 4, 1, H.glowD);
  s.rect(3, 27, 26, 1, C.woodD).rect(12, 28, 8, 1, C.gray);
  s.outline(C.ink).rim(C.roof, C.roofD).rim(C.wood, C.woodD);
  if (busy) { houseNap(s, f, p); zzz(s, f, [[24, 9], [27, 5], [28, 1]]); }
  return s;
}
function houseLog(f = 0, busy = false, p = PAL.햄찌, bk = false) {   // 통나무 오두막: 쌓은 통나무 + 나무 지붕 + 돌 굴뚝(연기)
  const s = new S(32, 30), back = new S(32, 30);
  back.rect(22, 3, 4, 8, H.stone).px([[23, 4], [24, 6], [23, 8]], H.stoneD);
  s.blit(back.outline(C.ink));
  if (busy || f >= 0) { const t = f % 3; [[24, 1 - t * 0], [26, -1]].forEach(([x, y], i) => { if (busy || i === 0) s.ell(x + (t === 1 ? 1 : 0), y + 0.5, 1.4, 1.1, H.smoke); }); }
  for (let y = 13; y < 28; y += 3) { s.rect(3, y, 26, 3, H.log).rect(3, y + 2, 26, 1, H.logD).rect(3, y, 26, 1, H.logL); s.ell(3, y + 1.5, 1.6, 1.5, H.logEnd).ell(28.5, y + 1.5, 1.6, 1.5, H.logEnd); }
  for (let y = 3; y < 15; y++) { const half = Math.round((y - 2) * 16 / 12); s.rect(16 - half, y, half * 2, 1, H.shingle); }
  for (const y of [5, 8, 11, 14]) s.only(H.shingle, (xx, yy) => yy === y, H.shingleD);
  s.only(H.shingle, (xx, yy) => yy % 3 === 0 && xx % 4 === 1, H.shingleL);
  if (!bk) doorArch(s, H.logD);
  else s.rect(14, 17, 4, 4, H.glow).rect(16, 17, 1, 4, H.logD);
  if (!bk) s.rect(5, 16, 4, 4, H.glow).rect(7, 16, 1, 4, H.logD).rect(5, 18, 4, 1, H.logD);
  if (!bk) s.rect(23, 16, 4, 4, H.glow).rect(25, 16, 1, 4, H.logD).rect(23, 18, 4, 1, H.logD);
  s.rect(2, 28, 28, 1, H.grassD).px([[4, 27], [9, 27], [24, 27], [28, 27]], H.grass);
  s.outline(C.ink).rim(H.shingle, H.shingleD);
  if (busy) { houseNap(s, f, p); zzz(s, f, [[6, 9], [3, 5], [1, 1]], '#7aa2d6'); }
  return s;
}
function houseMushroom(f = 0, busy = false, p = PAL.햄찌, bk = false) {   // 버섯집: 점박이 빨간 갓 + 크림 기둥 + 동그란 창
  const s = new S(32, 30);
  s.ell(16, 21, 10.5, 8, H.stem).rect(5.5, 20, 21, 8, H.stem);
  s.only(H.stem, (x) => x >= 23, H.stemD);
  s.ell(16, 10, 15.5, 9, H.cap).rect(0, 10, 32, 3, 0);
  s.ell(16, 12.2, 15.5, 1.6, H.capD);
  s.only(H.cap, (x, y) => y <= 4 && x < 14, H.capL);
  for (const [x, y, r] of [[9, 6, 2.2], [17, 3.5, 1.6], [23, 7, 2.4], [5, 9.5, 1.3], [14, 8.6, 1.4], [27, 10, 1.2]]) s.ell(x, y, r, r * 0.85, H.dot);
  if (!bk) doorArch(s, H.stemD);
  if (bk) s.ell(16, 20, 2, 2, H.glow).set(16, 19, C.w);
  else s.ell(8.5, 18.5, 2, 2, H.glow).ell(23.5, 18.5, 2, 2, H.glow).px([[8, 18], [23, 18]], C.w);
  s.rect(4, 28, 24, 1, H.grassD).px([[5, 27], [7, 26], [25, 27], [27, 26], [26, 27]], H.grass).px([[6, 26], [26, 25]], C.pink);
  s.outline(C.ink).rim(H.cap, H.capD);
  if (busy) { houseNap(s, f, p); const t = f % 3; [[3, 3], [29, 5], [27, 1], [5, 13]].forEach(([x, y], i) => { if ((i + t) % 2 === 0) s.px([[x, y - 1], [x - 1, y], [x + 1, y], [x, y + 1]], '#fff4a8').set(x, y, C.w); }); }
  return s;
}
function houseCastle(f = 0, busy = false, p = PAL.햄찌, bk = false) {   // 햄찌 성: 돌벽 + 양쪽 탑 + 성가퀴 + 깃발(자는 동안 펄럭)
  const s = new S(32, 30), flags = new S(32, 30);
  const w = busy ? f % 2 : 0;
  for (const x of [4, 27]) { flags.line(x, 0, x, 6, C.steelD); flags.rect(x + 1, 0, 4, 2 + w, H.flag).set(x + 4, 1 + w, H.flagD).set(x + 4, 0, 0); }
  s.blit(flags.outline(C.ink));
  s.rect(7, 12, 18, 16, H.stone);
  for (let x = 7; x < 25; x += 4) s.rect(x, 10, 2, 2, H.stone);
  s.rect(1, 7, 7, 21, H.stone).rect(24, 7, 7, 21, H.stone);
  for (const x0 of [1, 24]) for (let x = x0; x < x0 + 7; x += 3) s.rect(x, 5, 2, 2, H.stone);
  for (let y = 9; y < 28; y += 3) s.only(H.stone, (xx, yy) => yy === y, H.stoneD);
  for (let y = 9; y < 28; y += 3) for (let x = 2 + (y % 2) * 2; x < 31; x += 4) s.only(H.stone, (xx, yy) => xx === x && yy > y && yy < y + 3, H.stoneD);
  s.only(H.stone, (xx, yy) => (xx === 2 || xx === 25 || xx === 8) && yy > 8, H.stoneL);
  s.rect(3, 13, 3, 4, H.glow).rect(26, 13, 3, 4, H.glow).rect(3, 15, 3, 1, H.glowD).rect(26, 15, 3, 1, H.glowD);
  if (!bk) {
    s.ell(16, 23.4, 5.6, 6.4, H.wdoor).rect(10.4, 23, 11.2, 5, H.wdoor);
    s.ell(16, 24, 4.6, 5.4, C.hole).rect(11.5, 24, 9, 4, C.hole);
    s.ell(16, 15, 2, 2, H.flag).set(16, 14, C.w);
  } else s.rect(14, 17, 4, 5, H.glow).rect(14, 19, 4, 1, H.glowD);
  s.outline(C.ink).rim(H.stone, H.stoneD);
  if (busy) { houseNap(s, f, p); zzz(s, f, [[19, 8], [21, 4], [22, 0]], '#6a7fd0'); }
  return s;
}

function wheelRun(s, f, p) {   // 바퀴 안 바닥에서 달리는 햄찌(옆모습)
  const pet = new S(31, 40), b = f % 2, y = 22.5 - b * 0.6;
  pet.ell(14, y, 5.6, 3.6, p.m?.c ?? p.b).ell(13.5, y + 1.4, 3.6, 1.6, p.m?.cl ?? p.l).ell(19.2, y - 1.2, 3, 2.7, p.b).ell(18, y - 3.6, 1.1, 1.1, p.b);
  pet.set(20, Math.round(y - 2), C.k).set(22, Math.round(y - 1), C.pink).set(8, Math.round(y - 1), p.b);
  const feet = b ? [[11, 26], [12, 27], [17, 25], [18, 25]] : [[10, 25], [11, 25], [16, 26], [17, 27]];
  pet.px(feet, p.d); acc(pet, p, 19, Math.round(y - 5), [[20, Math.round(y - 2)]]);
  s.blit(pet.outline(C.ink).rim(p.b, p.d).rim(p.m?.c ?? p.b, p.m?.cd ?? p.d));
  if (b) s.px([[3, 21], [2, 23], [4, 25]], C.w);
}
// 바퀴 공통: 받침(색 a, b) → 테(rim) → 그물 → 바퀴살(회전 f) → 축. ring(k) = 테 둘레 점 k 색(LED용)
function wheelOf({ standA, standB, rim, rimD, rimL, mesh, spoke, hub, ring = null, spokes = 8 }, f, busy, p) {
  const s = new S(31, 40), st = new S(31, 40);
  st.line(15, 17, 6, 37, standA).line(16, 17, 7, 37, standA).line(15, 17, 24, 37, standB).line(16, 17, 25, 37, standB).rect(3, 37, 8, 2, standB).rect(21, 37, 8, 2, standB).rect(10, 30, 12, 1, standB);
  s.blit(st.outline(C.ink));
  s.ell(15.5, 16, 14, 14, rim).ell(15.5, 16, 11.5, 11.5, mesh);
  s.only(rim, (x, y) => (x - 15.5) * -0.7 + (y - 16) * -0.7 > 8, rimL);
  s.only(rim, (x, y) => (x - 15.5) * 0.7 + (y - 16) * 0.7 > 9, rimD);
  for (let r = 4; r < 11.5; r += 3) for (let k = 0; k < 24; k++) { const a = (k * 15 * Math.PI) / 180; s.set(15.5 + Math.cos(a) * r, 16 + Math.sin(a) * r, mesh === H.neonD ? '#3a3a5a' : H.meshL); }
  for (let k = 0; k < spokes; k++) { const a = ((k * (360 / spokes) + f * (360 / spokes / 4)) * Math.PI) / 180; s.line(15.5, 16, 15.5 + Math.cos(a) * 11.5, 16 + Math.sin(a) * 11.5, spoke); }
  if (ring) for (let k = 0; k < 18; k++) { const a = (k * 20 * Math.PI) / 180, c = ring(k); for (const r of [12.1, 13.1]) for (const da of [-0.06, 0.06]) s.set(15.5 + Math.cos(a + da) * r, 16 + Math.sin(a + da) * r, c); }
  s.ell(15.5, 16, 1.8, 1.8, hub).set(15, 15, C.w);
  s.outline(C.ink);
  if (busy) wheelRun(s, f, p);
  return s;
}
const wheelBase = (f = 0, busy = false, p = PAL.햄찌) => wheelOf({ standA: C.steel, standB: C.steelD, rim: H.rim, rimD: H.rimD, rimL: H.rimL, mesh: H.mesh, spoke: '#e05b52', hub: C.steelD }, f, busy, p);
const wheelWood = (f = 0, busy = false, p = PAL.햄찌) => wheelOf({ standA: H.oak, standB: H.oakD, rim: H.oak, rimD: H.oakD, rimL: H.oakL, mesh: '#fbf1df', spoke: H.oakD, hub: H.oakD, spokes: 6 }, f, busy, p);
const wheelNeon = (f = 0, busy = false, p = PAL.햄찌) => wheelOf({ standA: '#555a70', standB: '#3a3d52', rim: H.neon, rimD: H.neonD, rimL: '#45446a', mesh: H.neonD, spoke: '#7df9ff', hub: '#ff4fd8', ring: (k) => RAIN[(k + f) % RAIN.length] }, f, busy, p);
function wheelGold(f = 0, busy = false, p = PAL.햄찌) {
  const s = wheelOf({ standA: H.gold, standB: H.goldD, rim: H.gold, rimD: H.goldD, rimL: H.goldL, mesh: '#fff8e1', spoke: H.goldD, hub: '#e05b52', ring: (k) => (k % 3 === 0 ? H.goldL : H.gold) }, f, busy, p);
  if (busy) { const t = f % 2; [[2, 4], [28, 6], [27, 27], [3, 28], [15, 0]].forEach(([x, y], i) => { if ((i + t) % 2 === 0) s.px([[x, y - 1], [x - 1, y], [x + 1, y], [x, y + 1]], H.goldL).set(x, y, C.w); }); }
  return s;
}

// 베개 위에서 자는 햄찌(2026-12-09 개편): 머리를 베개 크기에 맞게 키우고(예전 반지름 3.6 → 5.2) 감은 눈·볼터치.
// 몸은 이불 속 — 이불 위층(bedBlanket)이 목까지 덮고 숨 쉬듯 오르내린다.
function bedNap(s, p) {
  const pet = new S(42, 34);
  pet.ell(8.4, 11.6, 1.9, 1.9, p.b).ell(15.8, 11.2, 1.9, 1.9, p.b).ell(12, 15.6, 5.2, 4.6, p.b).rim(p.b, p.d);   // 그늘은 눈·코 그리기 전에(눈 둘레에 얼룩이 안 생기게)
  pet.px([[8, 11], [16, 11]], C.pink).ell(12.2, 18, 2.6, 1.6, p.l)
    .px([[8, 15], [9, 16], [10, 16], [13, 16], [14, 16], [15, 15]], C.k)   // 감은 눈(아래로 휜 선)
    .px([[7, 17], [16, 17]], '#ff9fb4').set(12, 17, C.pink);
  acc(pet, p, 12, 11, [[8, 15], [9, 15], [10, 15], [13, 15], [14, 15], [15, 15]]);
  s.blit(pet.outline(C.ink));
}
// 자는 동안의 이불: 턱 밑까지 끌어올리고(왼쪽 x 13까지) 몸 자리가 볼록, 프레임마다 숨쉬기(0 → 1 → 0)
function bedBlanket(f, c, light, ink = C.ink, pattern = null) {   // 따로 그려 테두리까지 친 이불 조각(위층에 blit)
  const br = [0, 0.8, 0.3][f % 3], t = new S(42, 34);
  t.rect(13, 19, 5, 7, c).ell(25, 20, 10.5, 2.8 + br, c).rect(16, 20, 20, 6, c);
  pattern?.(t);
  t.rect(13, 19, 5, 1, light);
  for (let x = 18; x < 33; x++) { for (let y = 0; y < 34; y++) if (t.get(x, y)) { t.set(x, y, light); break; } }   // 이불 윗선 하이라이트
  return t.outline(ink);
}
// 크게 떠오르는 z(4·5·6칸, 흰 테두리로 어디서든 보이게)
function zzzBig(s, f, pts, c) {
  pts.forEach(([x, y], i) => {
    if (f % 3 < i) return;
    const n = 4 + i, z = new S(s.w, s.h);
    z.rect(x, y, n, 1, c).rect(x, y + n - 1, n, 1, c);
    for (let k = 1; k < n - 1; k++) z.set(zFlip ? x + k : x + n - 1 - k, y + k, c);
    s.blit(z.outline(C.w));
  });
}
function bedBase(f = 0, busy = false, p = PAL.햄찌) {   // 캐노피 침대(공주님): 레이스 커튼 주름 + 하트 이불 무늬 + 폭신한 베개
  const s = new S(42, 34), b = new S(42, 34), top = new S(42, 34);
  b.rect(2, 3, 3, 28, O.vpink).rect(37, 3, 3, 28, O.vpink).rect(4, 20, 34, 6, O.sheet).rect(4, 26, 34, 3, O.vpinkD).rect(3, 29, 2, 4, O.gold).rect(37, 29, 2, 4, O.gold);
  b.ell(10, 19.5, 4.5, 2.2, C.w).px([[7, 19], [8, 18]], H.sheetD).only(O.vpink, (x) => x === 3 || x === 38, '#f7c6d8');
  b.outline(C.ink);
  top.rect(1, 0, 40, 3, O.heart).rect(3, 3, 5, 15, O.heartL).rect(34, 3, 5, 15, O.heartL).rect(16, 19, 22, 7, O.heart);
  top.only(O.heartL, (x, y) => (x === 5 || x === 36) && y > 4, O.heart);
  for (let x = 2; x < 41; x += 3) top.set(x, 3, O.lace);
  top.rect(16, 19, 22, 1, '#ffd0e0');
  for (const [x, y] of [[21, 22], [28, 21], [34, 23]]) top.px([[x, y], [x + 2, y], [x, y + 1], [x + 1, y + 1], [x + 2, y + 1], [x + 1, y + 2]], C.w);
  top.only(O.heart, (x, y) => y > 18 && y === 25, O.heartD);
  top.outline(C.ink);
  s.blit(b);
  if (busy) { bedNap(s, p); top.blit(bedBlanket(f, O.heart, '#ffd0e0')); }
  s.blit(top);
  if (busy) zzzBig(s, f, [[19, 7], [24, 3], [30, 0]], '#6d5bd0');
  return s;
}
function bedWood(f = 0, busy = false, p = PAL.햄찌) {   // 원목 침대: 높은 머리판·발판 + 파란 체크 이불
  const s = new S(42, 34), b = new S(42, 34), top = new S(42, 34);
  b.rect(1, 8, 5, 25, H.oak).rect(2, 9, 3, 2, H.oakL).rect(36, 16, 5, 17, H.oak).rect(37, 17, 3, 1, H.oakL).rect(5, 20, 31, 6, H.sheet).rect(5, 26, 31, 3, H.oakD).rect(1, 6, 5, 2, H.oakD).rect(36, 14, 5, 2, H.oakD);
  b.only(H.oak, (x, y) => y % 4 === 0 && x % 2 === 0, H.oakD);
  b.ell(10.5, 19.5, 4.5, 2.2, C.w).px([[7, 19], [8, 18]], H.sheetD);
  b.outline(C.ink);
  top.rect(16, 19, 20, 7, H.check);
  top.only(H.check, (x, y) => (Math.floor((x - 16) / 2) + Math.floor((y - 19) / 2)) % 2 === 0, H.checkL);
  top.rect(16, 19, 20, 1, C.w);
  top.outline(C.ink);
  s.blit(b);
  if (busy) { bedNap(s, p); top.blit(bedBlanket(f, H.check, C.w, C.ink, (t) => t.only(H.check, (x, y) => (Math.floor((x - 16) / 2) + Math.floor((y - 19) / 2)) % 2 === 0, H.checkL))); }
  s.blit(top);
  if (busy) zzzBig(s, f, [[19, 7], [24, 3], [30, 0]], '#3f6fc0');
  return s;
}
function bedCloud(f = 0, busy = false, p = PAL.햄찌) {   // 구름 침대: 몽실 구름 위 베개·이불. 자는 동안 위아래로 둥실(한 칸)
  const s = new S(42, 34), b = new S(42, 34), top = new S(42, 34), oy = busy ? [0, -1, -1][f % 3] : 0;
  for (const [x, y, rx, ry] of [[8, 24, 7, 5], [18, 25, 8, 5.5], [29, 24.5, 8, 5], [36, 23, 5, 4], [13, 28, 7, 3.5], [26, 28.5, 8, 3.5]]) b.ell(x, y + oy, rx, ry, H.cloud);
  b.only(H.cloud, (x, y) => y > 28 + oy, H.cloudD);
  b.ell(10, 19.5 + oy, 4.5, 2.2, H.pastel).px([[8, 19 + oy]], C.w);
  b.outline('#8aa6cf');
  top.rect(16, 19 + oy, 21, 6, H.pastel).rect(16, 19 + oy, 21, 1, '#ffe6f0');
  top.only(H.pastel, (x, y) => (x + y) % 5 === 0, H.pastelD);
  top.outline('#b06a8a');
  s.ell(21, 32.5, 13, 1.3, '#dfe8f5');   // 바닥에 비친 옅은 그림자
  s.blit(b);
  if (busy) { const pet = new S(42, 34); bedNap(pet, p); s.blit(pet, 0, oy); top.blit(bedBlanket(f, H.pastel, '#ffe6f0', '#b06a8a'), 0, oy); }
  s.blit(top);
  for (const [x, y] of [[4, 9], [38, 12], [33, 4]]) s.px([[x, y - 1], [x - 1, y], [x + 1, y], [x, y + 1]], '#ffe57a').set(x, y, C.w);
  if (busy) zzzBig(s, f, [[19, 7], [24, 3], [30, 0]], '#6d86c0');
  return s;
}
function bedHeart(f = 0, busy = false, p = PAL.햄찌) {   // 하트 침대: 빨간 하트 머리판 + 하트 무늬 이불. 자는 동안 작은 하트가 퐁퐁
  const s = new S(42, 34), b = new S(42, 34), top = new S(42, 34);
  heartAt(b, 7, 4, 7, H.hred); b.px([[3, 7], [4, 6], [3, 8]], H.hredL);
  b.rect(4, 20, 34, 6, H.sheet).rect(4, 26, 34, 3, H.hredD).rect(37, 18, 3, 11, H.hred).rect(4, 29, 2, 4, O.gold).rect(36, 29, 2, 4, O.gold);
  b.ell(10.5, 19.5, 4.5, 2.2, '#ffe0e6').px([[8, 19]], C.w);
  b.outline(C.ink).rim(H.hred, H.hredD);
  top.rect(16, 19, 21, 7, H.hred).rect(16, 19, 21, 1, H.hredL);
  for (const [x, y] of [[19, 21], [25, 23], [31, 21]]) top.px([[x, y], [x + 2, y], [x, y + 1], [x + 1, y + 1], [x + 2, y + 1], [x + 1, y + 2]], '#ffd0d8');
  top.outline(C.ink);
  s.blit(b);
  if (busy) { bedNap(s, p); top.blit(bedBlanket(f, H.hred, H.hredL)); }
  s.blit(top);
  if (busy) zzzBig(s, f, [[19, 7], [24, 3], [30, 0]], '#c0305a');
  if (busy) { const t = f % 3; [[34, 12], [38, 8], [35, 4]].forEach(([x, y], i) => { if (t >= i) { const h = new S(42, 34); heartAt(h, x, y - 2, 2.2, H.hredL); s.blit(h.outline('#a02040')); } }); }
  return s;
}
const HOME_SKINS = { house: houseBase, wheel: wheelBase, bed: bedBase, house_log: houseLog, house_mushroom: houseMushroom, house_castle: houseCastle, wheel_wood: wheelWood, wheel_neon: wheelNeon, wheel_gold: wheelGold, bed_wood: bedWood, bed_cloud: bedCloud, bed_heart: bedHeart };
for (const [k, fn] of Object.entries(HOME_SKINS)) OBJ[k] = (f, busy, p) => fn(f, busy, p);
// 가족 액자(2026-12-08): 받침대에 세운 나무 액자 안에 가족 얼굴 — 윗줄 엄마·아빠(크게), 아랫줄 아기들(작게, 최대 4). p.family = 털색 목록.
function famHead(L, cx, cy, r, fur) {
  const sh = furShades(fur?.c ?? '#e89a4e');
  L.ell(cx - r * 0.72, cy - r * 0.78, r * 0.4, r * 0.4, sh.b).ell(cx + r * 0.72, cy - r * 0.78, r * 0.4, r * 0.4, sh.b);
  if (r > 3) L.set(cx - r * 0.72, cy - r * 0.78, C.pink).set(cx + r * 0.72, cy - r * 0.78, C.pink);
  L.ell(cx, cy, r, r * 0.92, sh.b);
  if (fur?.s) L.ell(cx - r * 0.45, cy - r * 0.3, r * 0.45, r * 0.4, furShades(fur.s).b);
  L.ell(cx, cy + r * 0.38, r * 0.56, r * 0.42, sh.l);
  const ey = Math.floor(cy - r * 0.12);
  L.set(Math.floor(cx - r * 0.42), ey, C.k).set(Math.floor(cx + r * 0.42), ey, C.k);
  if (r > 3) L.set(Math.floor(cx), Math.floor(cy + r * 0.3), C.pinkD);
}
OBJ.family_frame = (...args) => {   // (frame, busy, p) — 움직임 없음, p.family만 쓴다
  const p = args[2] ?? {};
  const s = new S(30, 30), fam = p.family?.length ? p.family : [{ c: '#e89a4e' }, { c: '#f3c88c' }, { c: '#d9a06a' }];
  s.line(8, 22, 5, 29, C.woodD).line(9, 22, 6, 29, C.woodD).line(21, 22, 24, 29, C.woodD).line(20, 22, 23, 29, C.woodD);
  s.rect(1, 1, 28, 23, C.wood).rect(1, 1, 28, 1, C.woodL).rect(1, 23, 28, 1, C.woodD);
  s.rect(3, 3, 24, 19, '#fde3ea').rect(3, 14, 24, 8, '#fbf0dc').rect(3, 13, 24, 1, '#f6d9c8');
  heartAt(s, 15, 3.4, 1.6, C.pink);
  const L = new S(30, 30), kids = fam.slice(2, 6), n = kids.length;
  famHead(L, 10.5, n ? 9 : 11, n ? 3.3 : 3.9, fam[0]); if (fam[1]) famHead(L, 19.5, n ? 9 : 11, n ? 3.3 : 3.9, fam[1]);
  kids.forEach((k, i) => famHead(L, 15 + (i - (n - 1) / 2) * (n > 3 ? 5.3 : 6), 17.8, n > 3 ? 2.4 : 2.8, k));
  s.blit(L.outline(C.ink));
  s.rect(1, 1, 2, 23, C.wood).rect(27, 1, 2, 23, C.wood).rect(1, 1, 28, 2, C.wood).rect(1, 22, 28, 2, C.wood).rect(1, 1, 28, 1, C.woodL).rect(2, 23, 27, 1, C.woodD);
  s.px([[2, 2], [27, 2], [2, 22], [27, 22]], C.ylw);
  return s.outline(C.ink);
};
// ── 4방향 회전(2026-12-09) ─────────────────────────────────────────────
// 방향이 티 나는 가구만 정면·오른쪽·뒷면·왼쪽(d 0~3)으로 돌린다. 왼쪽 = 오른쪽 그림을 좌우로 뒤집은 것.
// 기존 그림이 정면이면(base 'front') 옆·뒷면을, 옆모습이면(base 'side') 정면·뒷면을 새로 그렸다. 캔버스 크기는 기존과 같다(칸·DIM 그대로).
// 쓰는 중(busy) 그림: 햄찌가 보이는 방향이면 햄찌를 그리고, 가려지는 방향이면 귀·z만.
const petFace = (w, h, cx, cy, p, { closed = false, back = false, r = 3.8 } = {}) => {   // 정면/뒷모습 햄찌 머리(외곽선까지)
  const pet = new S(w, h), e = [[cx - 3, cy], [cx - 2, cy], [cx + 1, cy], [cx + 2, cy]].map(([x, y]) => [Math.round(x), Math.round(y)]);
  pet.ell(cx - r * 0.7, cy - r * 0.9, r * 0.33, r * 0.33, p.b).ell(cx + r * 0.7, cy - r * 0.9, r * 0.33, r * 0.33, p.b).ell(cx, cy, r, r * 0.84, p.b);
  if (!back) {
    pet.ell(cx, cy + r * 0.36, r * 0.62, r * 0.34, p.l);
    if (closed) pet.px(e, C.k); else pet.px([e[0], e[3]], C.k);
    pet.set(Math.round(cx), Math.round(cy + 1), C.pink);
    acc(pet, p, cx, Math.round(cy - r), e);
  } else { pet.only(p.b, (x, y) => y > cy + 1, p.d); acc(pet, p, cx, Math.round(cy - r), []); }
  return pet.outline(C.ink);
};
const earsOnly = (s, cx, y, p) => { const e = new S(s.w, s.h); e.ell(cx - 2.6, y, 1.4, 1.4, p.b).ell(cx + 2.6, y, 1.4, 1.4, p.b).ell(cx, y + 1.6, 3.6, 1.6, p.b); s.blit(e.outline(C.ink)); };

// 집: 뒷면 = 문·창 없이 그린 걸 좌우로(굴뚝이 반대편) · 옆 = 박공 지붕 옆판 + 벽 + 창 하나
const houseBack = (fn) => (f, busy, p) => { const s = fn(f, false, p, true).mir(); if (busy) zzz(s, f, [[22, 9], [25, 5], [26, 1]]); return s; };
function houseSideOf(k) {
  return (f = 0, busy = false) => {
    const s = new S(32, 30), b = new S(32, 30);
    if (k === 'mushroom') return houseBack(houseMushroom)(f, busy);
    if (k === 'castle') return houseBack(houseCastle)(f, busy);
    const wall = k === 'log' ? H.log : C.wood, wallD = k === 'log' ? H.logD : C.woodD, wallL = k === 'log' ? H.logL : C.woodL;
    const roof = k === 'log' ? H.shingle : C.roof, roofD = k === 'log' ? H.shingleD : C.roofD, roofL = k === 'log' ? H.shingleL : C.roofL;
    b.rect(20, 1, 4, 6, k === 'log' ? H.stone : H.brick).rect(19, 0, 6, 2, k === 'log' ? H.stoneD : H.brickD);
    s.blit(b.outline(C.ink));
    s.rect(7, 13, 18, 15, wall);
    if (k === 'log') for (let y = 13; y < 28; y += 3) s.rect(7, y + 2, 18, 1, wallD).rect(7, y, 18, 1, wallL);
    else { for (let x = 9; x < 25; x += 4) s.only(wall, (xx, yy) => xx === x && yy > 13, wallD); s.only(wall, (xx, yy) => yy === 14, wallL); }
    s.rect(4, 4, 24, 10, roof).rect(4, 4, 24, 1, roofL).rect(4, 13, 24, 1, roofD);
    for (const y of [7, 10]) s.only(roof, (xx, yy) => yy === y && (xx + y) % 3 !== 0, roofD);
    s.rect(13, 17, 6, 5, H.glow).rect(15, 17, 1, 5, wallD).rect(13, 19, 6, 1, wallD).rect(12, 22, 8, 1, wallD).px([[13, 23], [16, 23], [18, 23]], C.pink).px([[14, 23], [17, 23]], C.pea);
    s.rect(5, 28, 22, 1, k === 'log' ? H.grassD : C.woodD);
    s.outline(C.ink).rim(roof, roofD);
    if (busy) zzz(s, f, [[22, 9], [25, 5], [26, 1]]);
    return s;
  };
}

// 쳇바퀴 정면(바퀴 굴러가는 면을 마주 봄) — 원통이 세로로 길쭉, 가로대가 아래로 흐른다. 뒷면은 햄찌 뒷모습
function wheelFrontOf({ standA, standB, rim, rimD, mesh, rung, ring = null }) {
  return (f = 0, busy = false, p = PAL.햄찌, back = false) => {
    const s = new S(31, 40), st = new S(31, 40);
    st.line(10, 16, 5, 37, standA).line(11, 16, 6, 37, standA).line(21, 16, 26, 37, standB).line(20, 16, 25, 37, standB).rect(3, 37, 6, 2, standB).rect(23, 37, 6, 2, standB).rect(7, 30, 18, 1, standB);
    s.blit(st.outline(C.ink));
    const d = new S(31, 40);
    d.ell(15.5, 16, 7.5, 14, rim).ell(15.5, 16, 5.6, 12.2, mesh);
    for (let y = 4; y < 29; y++) if ((y + f) % 3 === 0) d.only(mesh, (x, yy) => yy === y, rung);
    d.only(rim, (x) => x >= 20, rimD);
    if (ring) for (let y = 2; y < 31; y++) for (const x of [8, 9, 22, 23]) if (d.get(x, y) === rim || d.get(x, y) === rimD) d.set(x, y, ring(y + f));
    s.blit(d.outline(C.ink));
    s.rect(9, 15, 2, 3, standA).rect(21, 15, 2, 3, standB);
    if (busy) {
      const b = f % 2, pet = new S(31, 40);
      pet.ell(15.5, 24.5 - b * 0.5, 4.2, 3.4, p.m?.c ?? p.b).px(b ? [[13, 28], [18, 27]] : [[13, 27], [18, 28]], p.d);
      s.blit(pet.outline(C.ink));
      s.blit(petFace(31, 40, 15.5, 20.5 - b * 0.4, p, { back, r: 3.4 }));
      if (!back && b) s.px([[10, 7], [21, 9]], C.w);
    }
    return s;
  };
}
const WF = {
  wheel: wheelFrontOf({ standA: C.steel, standB: C.steelD, rim: H.rim, rimD: H.rimD, mesh: H.mesh, rung: H.meshL }),
  wheel_wood: wheelFrontOf({ standA: H.oak, standB: H.oakD, rim: H.oak, rimD: H.oakD, mesh: '#fbf1df', rung: '#d8b98e' }),
  wheel_neon: wheelFrontOf({ standA: '#555a70', standB: '#3a3d52', rim: H.neon, rimD: H.neonD, mesh: H.neonD, rung: '#7df9ff', ring: (k) => RAIN[((k % RAIN.length) + RAIN.length) % RAIN.length] }),
  wheel_gold: wheelFrontOf({ standA: H.gold, standB: H.goldD, rim: H.gold, rimD: H.goldD, mesh: '#fff8e1', rung: H.goldD }),
};

// 침대 발치에서 본 정면(베개가 저 안쪽) / 머리맡에서 본 뒷면(머리판이 앞을 가림)
const BEDK = {
  bed: { fr: O.vpink, frD: O.vpinkD, bl: O.heart, blL: '#ffd0e0', pil: C.w, ink: C.ink, z: '#6d5bd0', canopy: true },
  bed_wood: { fr: H.oak, frD: H.oakD, bl: H.check, blL: H.checkL, pil: C.w, ink: C.ink, z: '#3f6fc0', check: true },
  bed_cloud: { fr: H.cloud, frD: H.cloudD, bl: H.pastel, blL: '#ffe6f0', pil: H.pastel, ink: '#8aa6cf', z: '#6d86c0', cloud: true },
  bed_heart: { fr: H.hred, frD: H.hredD, bl: H.hred, blL: H.hredL, pil: '#ffe0e6', ink: C.ink, z: '#c0305a', heart: true },
};
function bedFrontOf(k) {
  const t = BEDK[k];
  return (f = 0, busy = false, p = PAL.햄찌) => {
    const s = new S(42, 34), back = new S(42, 34), mid = new S(42, 34), front = new S(42, 34);
    if (t.canopy) back.rect(8, 0, 26, 3, O.heart).rect(9, 3, 3, 16, O.heartL).rect(30, 3, 3, 16, O.heartL);
    if (t.heart) heartAt(back, 21, 2, 9, H.hred);
    else if (!t.cloud) back.rect(9, 6, 24, 10, t.fr).rect(9, 6, 24, 1, lt(t.fr, 0.3));
    back.outline(t.ink);
    if (t.cloud) for (const [x, y, rx, ry] of [[10, 26, 6, 4], [21, 27, 9, 4.5], [32, 26, 6, 4], [15, 30, 7, 3], [27, 30, 7, 3]]) mid.ell(x, y, rx, ry, H.cloud);
    mid.rect(8, 15, 26, 9, H.sheet).ell(21, 16.5, 6, 2.2, t.pil);
    if (t.cloud) mid.only(H.cloud, (x, y) => y > 29, H.cloudD);
    mid.outline(t.ink);
    const br = busy ? [0, 0.8, 0.3][f % 3] : 0;
    front.rect(8, 19, 26, 7, t.bl).ell(21, 19.5, 9, busy ? 2.4 + br : 1.4, t.bl);
    if (t.check) front.only(t.bl, (x, y) => (Math.floor(x / 2) + Math.floor(y / 2)) % 2 === 0, t.blL);
    for (let x = 9; x < 34; x++) for (let y = 0; y < 34; y++) if (front.get(x, y)) { front.set(x, y, t.check ? C.w : t.blL); break; }
    if (!t.cloud) front.rect(7, 25, 28, 4, t.frD).rect(7, 25, 28, 1, t.fr).rect(8, 29, 2, 4, t.canopy || t.heart ? O.gold : t.frD).rect(32, 29, 2, 4, t.canopy || t.heart ? O.gold : t.frD);
    if (t.canopy) front.rect(6, 3, 3, 28, O.vpink).rect(33, 3, 3, 28, O.vpink);
    front.outline(t.ink);
    s.blit(back).blit(mid);
    if (busy) s.blit(petFace(42, 34, 21, 15.5, p, { closed: true, r: 4 }));
    s.blit(front);
    if (busy) zzzBig(s, f, [[27, 8], [31, 4], [35, 0]], t.z);
    return s;
  };
}
function bedBackOf(k) {
  const t = BEDK[k];
  return (f = 0, busy = false, p = PAL.햄찌) => {
    const s = new S(42, 34), far = new S(42, 34), hb = new S(42, 34);
    far.rect(9, 8, 24, 6, t.bl).ell(21, 8, 11, 2.5 + (busy ? [0, 0.8, 0.3][f % 3] : 0), t.bl);
    if (!t.cloud) far.rect(9, 4, 24, 4, t.frD);
    far.outline(t.ink);
    s.blit(far);
    if (busy) earsOnly(s, 21, 12, p);
    if (t.heart) { heartAt(hb, 21, 9, 12, H.hred); hb.rect(9, 26, 24, 3, H.hredD).rect(9, 29, 2, 4, O.gold).rect(31, 29, 2, 4, O.gold); }
    else if (t.cloud) for (const [x, y, rx, ry] of [[10, 22, 7, 6], [21, 21, 10, 7], [32, 22, 7, 6], [15, 28, 8, 4], [27, 28, 8, 4]]) hb.ell(x, y, rx, ry, H.cloud);
    else {
      hb.rect(7, 13, 28, 16, t.fr).rect(7, 13, 28, 1, lt(t.fr, 0.3)).rect(8, 29, 2, 4, t.canopy ? O.gold : t.frD).rect(32, 29, 2, 4, t.canopy ? O.gold : t.frD);
      hb.only(t.fr, (x, y) => y > 14 && (t.check ? x % 4 === 0 : (x + y) % 6 === 0), t.frD);
      if (t.canopy) hb.rect(5, 0, 32, 3, O.heart).rect(5, 3, 3, 28, O.vpink).rect(34, 3, 3, 28, O.vpink).px([[17, 18], [19, 18], [18, 19], [24, 20], [26, 20], [25, 21]], O.heart);
    }
    if (t.cloud) hb.only(H.cloud, (x, y) => y > 27, H.cloudD);
    hb.outline(t.ink);
    s.blit(hb);
    if (busy) zzzBig(s, f, [[27, 4], [31, 1], [35, 0]], t.z);
    return s;
  };
}

// 소파: 옆(팔걸이 옆모습) · 뒷면(등판)
function sofaSide(f = 0, busy = false, p = PAL.햄찌) {
  const s = new S(42, 28);
  s.rect(13, 3, 6, 18, O.sofa).ell(16, 3.5, 3, 2, O.sofa).rect(13, 12, 17, 9, O.sofaL).rect(17, 9, 13, 12, O.sofa).ell(23.5, 9.5, 6.5, 2.6, O.sofa).rect(14, 21, 2, 4, C.woodD).rect(27, 21, 2, 4, C.woodD);
  s.only(O.sofa, (x, y) => y === 14 && x > 18, O.sofaD);
  s.outline(C.ink).rim(O.sofa, O.sofaD);
  if (busy) { earsOnly(s, 21, 6, p); [[26, 3], [30, 0]].forEach(([x, y], i) => { if (f % 3 >= i) Z4(s, x, y, O.blanketD); }); }
  return s;
}
function sofaBack(f = 0, busy = false, p = PAL.햄찌) {
  const s = new S(42, 28);
  if (busy) earsOnly(s, 30, 3, p);
  const b = new S(42, 28);
  b.rect(5, 3, 32, 18, O.sofaD).rect(5, 3, 32, 2, O.sofa).ell(4, 15, 3.6, 6.5, O.sofa).ell(38, 15, 3.6, 6.5, O.sofa).rect(6, 21, 2, 4, C.woodD).rect(34, 21, 2, 4, C.woodD);
  b.only(O.sofaD, (x, y) => y > 6 && (x === 14 || x === 28), '#b85c76');
  b.outline(C.ink);
  s.blit(b);
  if (busy) [[16, 0], [20, -2]].forEach(([x, y], i) => { if (f % 3 >= i) Z4(s, x, y + 2, O.blanketD); });
  return s;
}

// 욕조: 정면(수도꼭지가 저 안쪽) · 뒷면(수도꼭지가 앞)
function bathEnd(near) {
  return (f = 0, busy = false, p = PAL.햄찌) => {
    const s = new S(40, 30), tub = new S(40, 30), tap = new S(40, 30), foam = new S(40, 30);
    tap.rect(19, near ? 4 : 3, 2, near ? 10 : 8, C.steel).rect(17, near ? 4 : 3, 6, 2, C.steel).set(17, near ? 6 : 5, C.steelD).outline(C.ink);
    if (!near) s.blit(tap);
    tub.rect(8, 11, 24, 3, '#dfe7ef').rect(10, 14, 20, 8, '#f4f7fb').ell(20, 21, 10, 5, '#f4f7fb').rect(10, 26, 3, 3, O.gold).rect(27, 26, 3, 3, O.gold);
    tub.only('#f4f7fb', (x, y) => y > 22, '#dfe7ef');
    if (!busy) tub.rect(10, 11, 20, 1, O.water);
    tub.outline(C.ink);
    s.blit(tub);
    if (busy) {
      const b = f % 2;
      s.blit(petFace(40, 30, 20, 8 - b, p, { back: near, r: 4.2 }));
      [[11, 11.5, 2.6], [16, 12.3, 2.2], [24, 12.3, 2.4], [29, 11.5, 2.6]].forEach(([x, y, rr]) => foam.ell(x, y, rr, rr * 0.8, C.w));
      [[27, 5], [12, 4], [24, 1]].forEach(([x, y], i) => { if ((f + i) % 3 !== 0) foam.ell(x, y - (f % 3), 1.2, 1.2, '#e3f3fd'); });
      s.blit(foam.outline('#9fb3c8'));
    }
    if (near) s.blit(tap);
    return s;
  };
}

// 벤치프레스 옆: 기둥 하나 + 벤치 끝 + 바벨 원판(둥근)이 위아래로. 햄찌는 머리 쪽에서 본 얼굴
function benchSide(f = 0, busy = false, p = PAL.햄찌) {
  const bars = [17, 14, 10, 7, 10, 14], by = busy ? bars[f % bars.length] : 7;
  const s = new S(48, 42), rig = new S(48, 42), bar = new S(48, 42);
  rig.rect(30, 12, 2, 28, C.steel).rect(28, 18, 6, 1, C.steelD).rect(16, 40, 22, 1, C.steelD).rect(15, 27, 12, 3, O.iron).rect(15, 27, 12, 1, O.ironL).rect(20, 30, 2, 10, C.steelD).outline(C.ink);
  s.blit(rig);
  if (busy) {
    const pet = new S(48, 42);
    pet.ell(21, 25, 5, 2.6, p.m?.c ?? p.b).line(22, 23, 30, by + 2, p.b).line(23, 23, 30, by + 3, p.b);
    s.blit(pet.outline(C.ink));
    s.blit(petFace(48, 42, 19, 22, p, { r: 3.4 }));
  }
  bar.ell(31, by, 5, 5, O.iron).ell(31, by, 2, 2, O.ironL).set(31, by, C.steel).outline(C.ink);
  s.blit(bar);
  if (busy && by <= 8) s.px([[13, 18], [13, 19], [12, 19]], '#8fd3ff');
  return s;
}

// 오락기·화장대·책장·기저귀 갈이대: 옆 = 얇은 옆판, 뒷면 = 뒤판
const arcadeSide = () => { const s = new S(18, 33); s.rect(5, 2, 9, 30, O.cab).rect(5, 2, 9, 4, O.seat).rect(4, 17, 12, 3, O.cabL).line(13, 7, 15, 16, O.scr).line(14, 7, 16, 16, O.scr); s.only(O.cab, (x) => x === 6, O.cabL); return s.outline(C.ink); };
const arcadeBack = () => { const s = new S(18, 33); s.rect(2, 2, 14, 30, '#43205f').rect(2, 2, 14, 4, O.seatD ?? '#cfa91b'); for (let y = 10; y < 16; y += 2) s.rect(5, y, 8, 1, '#2c1340'); s.rect(7, 24, 4, 3, '#2c1340').line(9, 27, 9, 31, C.k); return s.outline(C.ink); };
const vanitySide = () => { const s = new S(22, 32); s.rect(10, 1, 3, 15, O.gold).set(11, 2, '#fff1a8').rect(6, 16, 11, 4, O.vpink).rect(7, 20, 9, 8, O.vpinkD).rect(7, 28, 2, 4, O.gold).rect(14, 28, 2, 4, O.gold).rect(6, 16, 11, 1, '#fbe4ec'); return s.outline(C.ink); };
const vanityBack = () => { const s = new S(22, 32); s.ell(11, 8, 7, 7.5, O.gold).ell(11, 8, 5.4, 6, '#d9a92e').rect(1, 16, 20, 4, O.vpinkD).rect(2, 20, 18, 8, '#e9a9bd').rect(2, 28, 2, 4, O.gold).rect(18, 28, 2, 4, O.gold); return s.outline(C.ink); };
const shelfSide = () => { const s = new S(22, 32); s.rect(7, 0, 8, 32, O.shelf).rect(7, 0, 1, 32, '#b8834e'); for (const y of [9, 19, 29]) s.rect(8, y, 7, 1, O.shelfD); s.px([[13, 4], [13, 14], [13, 24]], '#e05b52'); return s.outline(C.ink); };
const shelfBack = () => { const s = new S(22, 32); s.rect(0, 0, 22, 32, O.shelfD); for (let x = 5; x < 22; x += 5) s.rect(x, 1, 1, 30, '#5a3519'); s.rect(0, 0, 22, 2, O.shelf).rect(0, 30, 22, 2, O.shelf); return s.outline(C.ink); };
const changerSide = (f = 0) => { const s = new S(26, 32); s.rect(8, 12, 10, 18, '#f1f1f4').rect(8, 12, 10, 2, '#f6c6d8').rect(7, 10, 12, 2, '#bfe0f7').rect(9, 30, 2, 2, C.woodD).rect(15, 30, 2, 2, C.woodD).rect(10, 3 - (f % 2), 4, 7, '#ffe58a').rect(11, 1 - (f % 2), 2, 2, '#7fb6e6'); return s.outline(C.ink); };
const changerBack = (f = 0) => { const s = new S(26, 32); s.rect(1, 12, 24, 18, '#eceef2').rect(1, 12, 24, 2, '#f6c6d8').rect(0, 10, 26, 2, '#bfe0f7').rect(2, 30, 2, 2, C.woodD).rect(22, 30, 2, 2, C.woodD); s.rect(15, 5, 8, 5, C.w).rect(15, 7, 8, 1, '#f39bbb').rect(6, 3 - (f % 2), 5, 7, '#ffe58a').rect(7, 1 - (f % 2), 3, 2, '#7fb6e6'); return s.outline(C.ink); };

// 텐트: 옆 = 길쭉한 지붕 옆판, 뒷면 = 문 없는 삼각형
function tentSide(f = 0, busy = false) {
  const s = new S(40, 31);
  for (let y = 2; y < 29; y++) { const sh = Math.round((y - 2) * 0.16); s.rect(6 - sh, y, 28 + sh * 2, 1, O.tent); }
  s.rect(6, 2, 28, 1, O.tentL).line(6, 2, 2, 28, O.tentD).line(34, 2, 38, 28, O.tentD);
  for (const x of [13, 20, 27]) s.line(x, 3, x, 28, '#46883e');
  s.rect(0, 29, 40, 1, C.woodD).set(3, 0, C.woodD).set(3, 1, C.woodD).set(37, 0, C.woodD).set(37, 1, C.woodD);
  s.outline(C.ink).rim(O.tent, '#3a7a33');
  if (busy) [[27, 10], [30, 6], [33, 2]].forEach(([x, y], i) => { if (f % 3 >= i) Z4(s, x, y, '#5891c6'); });
  return s;
}
function tentBack(f = 0, busy = false) {
  const s = new S(40, 31);
  for (let y = 2; y < 29; y++) { const half = (y - 1) * 0.72; s.rect(Math.round(20 - half), y, Math.round(half * 2), 1, O.tent); }
  s.line(20, 2, 20, 28, O.tentL).line(36, 28, 27, 15, O.tentL).set(20, 0, C.woodD).set(20, 1, C.woodD).rect(0, 29, 40, 1, C.woodD);
  s.outline(C.ink).rim(O.tent, '#3a7a33');
  if (busy) [[27, 10], [30, 6], [33, 2]].forEach(([x, y], i) => { if (f % 3 >= i) Z4(s, x, y, '#5891c6'); });
  return s;
}

// 유모차: 정면(아기 얼굴이 보임) · 뒷면(손잡이가 앞)
function strollerEnd(back) {
  return (f = 0, busy = false, p = PAL.햄찌) => {
    const s = new S(36, 34), body = new S(36, 34), hood = new S(36, 34);
    for (let y = 3; y < 15; y++) { const w = Math.round(Math.sqrt(Math.max(0, 1 - ((y - 14) / 11) ** 2)) * 11); hood.rect(18 - w, y, w * 2, 1, '#f39bbb'); }
    hood.only('#f39bbb', (x) => x % 3 === 0, '#f6b6cc');
    if (back) hood.rect(7, 13, 22, 2, '#d97a9c');
    s.blit(hood.outline(C.ink));
    if (busy && !back) s.blit(petFace(36, 34, 18, 13.5 - (f % 2) * 0.4, p, { closed: true, r: 3.6 }));
    body.rect(8, 15, 20, 8, '#7fb6e6').ell(18, 22, 10, 4, '#7fb6e6').rect(8, 15, 20, 2, '#a9d0f0');
    [[9, 30], [27, 30]].forEach(([x, y]) => body.ell(x, y, 2.4, 3.2, '#3b3f46').ell(x, y, 0.9, 1.2, C.grayL));
    body.line(9, 26, 27, 26, C.steelD);
    if (back) body.rect(10, 5, 2, 12, C.steel).rect(24, 5, 2, 12, C.steel).rect(9, 4, 18, 2, C.steelD);
    body.outline(C.ink).rim('#7fb6e6', '#5891c6');
    s.blit(body);
    if (busy) [[26, 7], [29, 4], [32, 1]].forEach(([x, y], i) => { if (f % 3 >= i) Z4(s, x, y, '#5891c6'); });
    return s;
  };
}

// 시소 정면: 받침 삼각형 + 널빤지 끝(가까운 쪽)이 오르내림, 햄찌 얼굴이 보임
function seesawFront(f = 0, busy = false, p = PAL.햄찌) {
  const s = new S(52, 23), up = busy ? f % 2 : -1, l = up === 0 ? 13 : up === 1 ? 8 : 11;
  for (let y = 14; y < 22; y++) { const half = (y - 13) * 0.8; s.rect(Math.round(26 - half), y, Math.round(half * 2), 1, C.blue); }
  s.rect(20, l, 12, 3, O.plank).rect(20, l + 2, 12, 1, O.plankD).rect(21, l - 4, 2, 5, O.seat).rect(29, l - 4, 2, 5, O.seat);
  s.outline(C.ink);
  if (busy) { s.blit(petFace(52, 23, 26, l - 3.5, p, { r: 3.6 })); if (up === 1) s.px([[33, l - 6], [35, l - 7]], C.ylw); }
  return s;
}

const VIEWS = {
  house: { base: 'front', side: houseSideOf('base'), back: houseBack(houseBase) },
  house_log: { base: 'front', side: houseSideOf('log'), back: houseBack(houseLog) },
  house_mushroom: { base: 'front', side: houseSideOf('mushroom'), back: houseBack(houseMushroom) },
  house_castle: { base: 'front', side: houseSideOf('castle'), back: houseBack(houseCastle) },
  ...Object.fromEntries(Object.entries(WF).map(([k, fn]) => [k, { base: 'side', front: (f, b, p) => fn(f, b, p, false), back: (f, b, p) => fn(f, b, p, true) }])),
  ...Object.fromEntries(Object.keys(BEDK).map((k) => [k, { base: 'side', front: bedFrontOf(k), back: bedBackOf(k) }])),
  sofa: { base: 'front', side: sofaSide, back: sofaBack },
  bath: { base: 'side', front: bathEnd(false), back: bathEnd(true) },
  bench: { base: 'front', side: benchSide, back: 'mirror' },
  arcade: { base: 'front', side: arcadeSide, back: arcadeBack },
  vanity: { base: 'front', side: vanitySide, back: vanityBack },
  bookshelf: { base: 'front', side: shelfSide, back: shelfBack },
  changer: { base: 'front', side: changerSide, back: changerBack },
  tent: { base: 'front', side: tentSide, back: tentBack },
  stroller: { base: 'side', front: strollerEnd(false), back: strollerEnd(true) },
  seesaw: { base: 'side', front: seesawFront, back: (f, b, p) => seesawFront(f, b, p).mir() },
};
// 방향 이름(꾸미기 버튼에 쓴다) · 방향 있는 물건 목록(보고·테스트용)
export const DIR_NAMES = ['정면', '오른쪽', '뒷면', '왼쪽'];
export const DIR_IDS = Object.keys(VIEWS);
export const hasDir = (id) => !!VIEWS[id];
// 저장된 방향이 없을 때의 지금 방향(예전 좌우 뒤집기 값과 이어지게): 정면 그림이면 0, 옆모습 그림이면 1(뒤집혀 있었으면 3)
export const baseDir = (id, flip = false) => (VIEWS[id]?.base === 'side' ? (flip ? 3 : 1) : 0);
// d → 그릴 함수와 뒤집기. d 0 정면 · 1 오른쪽(옆) · 2 뒷면 · 3 왼쪽(옆을 뒤집음)
function viewFn(id, d) {
  const v = VIEWS[id], base = OBJ[id];
  const pick = (k) => (k === v.base ? base : v[k] === 'mirror' ? (f, b, p) => base(f, b, p).mir() : v[k]);
  return d === 0 ? [pick('front'), false] : d === 1 ? [pick('side'), false] : d === 2 ? [pick('back'), false] : [pick('side'), true];
}
export const OBJ_ANIM = { fishbowl: { frames: 6, ms: 340 }, bubbles: { frames: 2, ms: 120 }, discoball: { frames: 4, ms: 170 }, trampoline: { frames: 6, ms: 140, busyOnly: true }, table: { frames: 3, ms: 420 }, vanity: { frames: 4, ms: 520 }, bookshelf: { frames: 4, ms: 1300 }, changer: { frames: 2, ms: 750 }, playmat: { frames: 10, ms: 260 }, candles: { frames: 2, ms: 300 }, moodlight: { frames: 2, ms: 1400 }, cradle: { frames: 3, ms: 520 }, stroller: { frames: 3, ms: 600, busyOnly: true }, turntable: { frames: 4, ms: 260, busyOnly: true }, bath: { frames: 6, ms: 380, busyOnly: true }, xmas_tree: { frames: 2, ms: 700 }, snowman: { frames: 2, ms: 650 }, yut: { frames: 2, ms: 900 }, candy_jar: { frames: 2, ms: 800 }, sakura_pot: { frames: 3, ms: 520 }, jack_lantern: { frames: 2, ms: 300 }, dex_trophy: { frames: 3, ms: 420 }, house: { frames: 3, ms: 600, busyOnly: true }, wheel: { frames: 4, ms: 80, busyOnly: true }, house_log: { frames: 3, ms: 600 }, house_mushroom: { frames: 3, ms: 600, busyOnly: true }, house_castle: { frames: 3, ms: 420, busyOnly: true }, wheel_wood: { frames: 4, ms: 110, busyOnly: true }, wheel_neon: { frames: 4, ms: 140 }, wheel_gold: { frames: 4, ms: 70, busyOnly: true }, bed_wood: { frames: 3, ms: 560, busyOnly: true }, bed_cloud: { frames: 3, ms: 700, busyOnly: true }, bed_heart: { frames: 3, ms: 480, busyOnly: true }, campfire: { frames: 2, ms: 320 }, arcade: { frames: 2, ms: 500 }, seesaw: { frames: 2, ms: 480, busyOnly: true }, tent: { frames: 3, ms: 600, busyOnly: true }, sofa: { frames: 3, ms: 520, busyOnly: true }, bed: { frames: 3, ms: 560, busyOnly: true }, bench: { frames: 6, ms: 230, busyOnly: true } };
// 정원 화분(2026-12-09) — 꽃마다 하나(pot_<씨앗>). 수확할 때 코인 대신 화분을 고르면 생긴다. 24×40을 0.75배(DIM 36×60)
for (const id of PK.POT_IDS) OBJ[`pot_${id}`] = (f) => PK.potArt(id, f);
Object.assign(OBJ_ANIM, { pot_monster: { frames: 8, ms: 260 }, pot_heartbloom: { frames: 2, ms: 600 }, pot_bananamon: { frames: 2, ms: 520 } });
// 집·쳇바퀴는 다른 물건보다 크게 그린다(한 점 = 2px × OBJ_MUL). 화면 크기 = OBJ_SIZE × 2 × OBJ_MUL = DIM
export const OBJ_MUL = { ...Object.fromEntries(PK.POT_IDS.map((id) => [`pot_${id}`, 0.75])), house: 1.45, wheel: 1.45, house_log: 1.45, house_mushroom: 1.45, house_castle: 1.45, wheel_wood: 1.45, wheel_neon: 1.45, wheel_gold: 1.45 };
export const OBJ_SIZE = Object.fromEntries(Object.keys(OBJ).map((k) => { const s = OBJ[k](0, false, PAL.햄찌); return [k, [s.w, s.h]]; }));
// who = 쓰는 햄찌의 진화 단계 이름(그림 속 햄찌 색)
// fur = 쓰는 아기 햄찌의 털색(가구 속 햄찌도 같은 색) · family = 가족 액자에 들어갈 털색 목록([엄마, 아빠, 아기…])
export const objSprite = (id, { flip = false, frame = 0, busy = false, who = '햄찌', outfit = null, mobile = false, fur = null, family = null, dir = null } = {}) => {
  if (!OBJ[id]) return null;
  const dv = VIEWS[id] && Number.isInteger(dir) && dir >= 0 && dir < 4 ? viewFn(id, dir) : null;   // 4방향 회전(방향을 정한 적 있을 때만, 아니면 예전처럼 그림 + 좌우 뒤집기)
  const m = busy ? miniOf(outfit) : null;   // 옷 입은 메인 햄찌가 쓰는 중이면 가구 속 햄찌도 모자·안경·옷 색을 따라간다
  const fp = busy ? furPal(fur) : null;
  const fam = Array.isArray(family) ? family.slice(0, 7) : null;
  return toUrl(`o:${id}${dv ? ':d' + dir : ''}:${frame}:${busy ? 1 : 0}:${busy ? who : ''}:${m ? okey(outfit) : ''}:${mobile ? 1 : 0}${fp ? ':f' + furKey(fur) : ''}${fam ? ':fam' + fam.map(furKey).join('|') : ''}`, () => { zFlip = dv ? dv[1] : !!flip; try { return (dv ? dv[0] : OBJ[id])(frame, busy, { ...palOf(who), ...(fp ?? {}), ...(m ? { m } : {}), mobile, family: fam }); } finally { zFlip = false; } }, dv ? dv[1] : flip);
};

// ── 햄찌 옷장(2026-12-08) — 진화 단계 그림(32×32) 위에 옷을 겹쳐 그린다. 결과는 40×40(위로 8, 좌우 4 여백: 모자·풍선·날개 자리).
// 상의·하의·컨셉복은 단계마다 정한 "몸 영역"(DRESS.top/bot)의 픽셀만 옷 무늬로 다시 칠해서 몸 모양을 그대로 따른다(새 외곽선 불필요).
// 모자·가발·신발·소품·날개는 따로 그린 뒤 외곽선을 둘러 겹친다. 뒷모습은 backOf 뒤에 같은 규칙(안경은 안 보임, 망토·날개는 앞으로).
// 걷기는 다 입힌 그림에 stepOf를 적용하므로 신발이 발과 같이 들린다. 좌표는 32×32 기준(그릴 때 +OX, +OY).
export const DRESS_PAD = { w: 40, h: 40, ox: 4, oy: 8 };
const OX = 4, OY = 8;
const hex2 = (n) => n.toString(16).padStart(2, '0');
const mixHex = (a, b, k) => { const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16); const ch = (s) => Math.round(((x >> s) & 255) * (1 - k) + ((y >> s) & 255) * k); return '#' + hex2(ch(16)) + hex2(ch(8)) + hex2(ch(0)); };
const dk = (c, k = 0.22) => mixHex(c, '#000000', k), lt = (c, k = 0.35) => mixHex(c, '#ffffff', k);
const isPj = (c) => c === C.pj || c === C.pjD;
const DRESS = {   // hat [cx, 챙 y, 반폭] · eye [y, 높이, 왼눈 x, 오른눈 x] · top/bot(x, y, 색) → 옷 영역 · feet/fr 신발 · hand 소품 잡는 점 · neck 목 · wig 가발
  아기햄찌: { hat: [16, 7, 5.5], eye: [14, 2, 12, 19], top: (x, y) => y >= 21 && y <= 26, bot: (x, y) => y >= 27, feet: [[12.5, 29.6], [19.5, 29.6]], fr: [2.6, 1.4], hand: [25, 21], neck: 20, wig: { b: 8, hw: 6.5, len: 10 } },
  햄찌: { hat: [16, 8, 6.5], eye: [12, 2, 11, 20], top: (x, y, c) => y >= 19 && y <= 24 && c !== C.orL, bot: (x, y, c) => y >= 25 && c !== C.pink, feet: [[12, 29], [20, 29]], fr: [2.8, 1.5], hand: [6, 14], neck: 17, wig: { b: 8, hw: 7, len: 10 } },
  통통햄찌: { hat: [16, 9, 7], eye: [12, 2, 11, 20], top: (x, y, c) => y >= 20 && y <= 25 && !(c === C.cream && x >= 25), bot: (x, y, c) => y >= 26 && c !== C.pink, feet: [[12, 29.5], [20, 29.5]], fr: [2.8, 1.4], hand: [4, 10], neck: 18, wig: { b: 8, hw: 7.5, len: 10 } },
  왕햄찌: { hat: [16, 5, 8], eye: [15, 1, 12, 19], top: (x, y, c) => isPj(c) && y <= 27, bot: (x, y, c) => isPj(c) && y >= 28, feet: [[13.5, 30.3], [18.5, 30.3]], fr: [2.4, 1.5], hand: [25, 20], neck: 22, hair: true },
  전설햄찌: { hat: [16, 6, 7.5], eye: [17, 1, 12, 18], top: (x, y, c) => c === C.grn || c === C.grnL || c === '#2c7a3d', bot: (x, y, c) => (c === C.pur || c === C.purL || c === C.purD) && y >= 28, feet: [[12.5, 30.6], [19.5, 30.6]], fr: [2.6, 1.3], hand: [25, 25], neck: 24, wig: { b: 13, hw: 7, len: 9, noDome: true } },
};
// 옷 무늬: (x, y, r) → 색. r = { y0, y1, cx, part: 'top'|'bot' } (32×32 기준 좌표)
const RAINBOW = ['#e8384f', '#f59a2c', '#f5d63a', '#4caf50', '#3f8ef0', '#8a5cf0'];
const CLOTH = {
  // 프라이드(2026-12-08) — 무지개 드랙 드레스(가로 무지개 + 위에 보아는 따로), 반짝이 디스코 수트, 무지개 튜튜
  w_drag: (x, y, r) => RAINBOW[Math.max(0, Math.min(5, Math.floor(((y - r.y0) / Math.max(1, r.y1 - r.y0 + 1)) * 6)))],
  w_disco: (x, y) => ((x * 7 + y * 3) % 11 === 0 ? '#ffffff' : (x + y) % 5 === 0 ? '#f5c518' : (x + y) % 2 ? '#c9cfe0' : '#9aa3bd'),
  w_tutu: (x) => RAINBOW[((x % 6) + 6) % 6],
  // 아기 옷 — 턱받이는 가슴 가운데만(null = 원래 몸 그대로), 우주복은 노랑 + 단추
  w_bib: (x, y, r) => (Math.abs(x - r.cx) <= 3 + (y - r.y0 > 2 ? 0 : 1) ? (y === r.y0 || Math.abs(x - r.cx) === 3 + (y - r.y0 > 2 ? 0 : 1) ? '#f39bbb' : '#ffffff') : null),
  w_onesie: (x, y, r) => (x === r.cx && y % 2 === 0 && r.part === 'top' ? '#7fb6e6' : r.part === 'bot' && y === r.y1 ? '#f5c518' : '#ffe58a'),
  w_tee: (x, y) => (y % 2 ? '#3d5a9e' : '#f5f5f5'),
  w_hoodie: (x, y, r) => (y <= r.y0 + 1 && (x === r.cx - 2 || x === r.cx + 2) ? '#f5f5f5' : y >= r.y1 - 1 && Math.abs(x - r.cx) <= 3 ? '#8f72c4' : '#a98ad8'),
  w_hawaii: (x, y) => ((x * 3 + y * 5) % 7 === 0 ? '#ffd34d' : (x * 5 + y * 3) % 9 === 0 ? '#ff7f9e' : '#2fa7a0'),
  w_xmas_sweater: (x, y, r) => (y === r.y0 + 1 && x % 2 ? '#f5f5f5' : y === r.y1 - 1 && x % 3 === 0 ? '#2e8b57' : y === r.y0 + 3 && x % 4 === 1 ? '#f5d63a' : '#c8463c'),
  w_shorts: (x, y, r) => (x === r.cx ? '#c08e4e' : '#d9a866'),
  w_jeans: (x, y, r) => (x === r.cx ? '#3a5f9a' : y === r.y0 ? '#36568c' : '#4a74b8'),
  w_skirt: (x, y) => ((x >> 1) % 2 ? (y % 2 ? '#b83b37' : '#d9534f') : x % 4 === 0 ? '#f2d16b' : '#d9534f'),
  w_prison: (x, y, r) => (r.part === 'top' && y === r.y0 + 2 && x >= r.cx - 4 && x <= r.cx - 1 ? '#f6e27a' : y % 2 ? '#2b2b2b' : '#f1f1f1'),
  w_lingerie: (x, y, r) => (r.part === 'top' && y === r.y0 ? (x % 2 ? '#ffffff' : '#f6c6d8') : r.part === 'top' && y === r.y0 + 1 && x === r.cx ? '#e05b8a' : r.part === 'bot' && y === r.y1 && (x + y) % 2 ? '#ffffff' : '#f6c6d8'),
  w_santa_suit: (x, y, r) => (r.part === 'top' && y === r.y0 ? '#ffffff' : r.part === 'bot' && y === r.y0 ? (x === r.cx || x === r.cx + 1 ? '#f5c518' : '#2b2b2b') : r.part === 'bot' && y === r.y1 ? '#ffffff' : '#d33b3b'),
  w_police: (x, y, r) => (r.part === 'top' && (y === r.y0 + 1 || y === r.y0 + 2) && x === r.cx - 3 ? '#f5c518' : r.part === 'top' && x === r.cx ? '#f5c518' : r.part === 'bot' && y === r.y0 ? '#1b1b1b' : r.part === 'bot' ? '#22305e' : '#2c3e78'),
  w_fire: (x, y, r) => ((r.part === 'top' && y === r.y1 - 1) || (r.part === 'bot' && y === r.y0 + 1) ? '#dfe6e9' : (r.part === 'top' && y === r.y1) || (r.part === 'bot' && y === r.y0 + 2) ? '#f5d63a' : '#d9a441'),
  w_tux: (x, y, r) => (r.part === 'top' && Math.abs(x - r.cx) <= Math.max(0, 3 - (y - r.y0)) + 0.5 ? (y === r.y0 && Math.abs(x - r.cx) === 1 ? '#c8463c' : '#f5f5f5') : '#2a2a32'),
  w_hanbok: (x, y, r) => (r.part === 'top' ? ((x === r.cx + 1 || x === r.cx + 2) && y >= r.y0 + 1 && y <= r.y0 + 3 ? '#d6334a' : y === r.y0 ? '#f5f5f5' : '#f7d65a') : y === r.y1 ? '#c22d52' : '#e0426a'),
  w_princess: (x, y, r) => (r.part === 'top' ? (y === r.y0 ? '#ffffff' : y === r.y0 + 1 && x === r.cx ? '#f5c518' : '#f7a8c8') : '#f28bb5'),
};
const FLARE = { w_drag: ['#8a5cf0', '#f5d63a'], w_tutu: ['#ff8fb8', '#ffffff'], w_princess: ['#f28bb5', '#ffffff'], w_hanbok: ['#e0426a', '#c22d52'], w_skirt: ['#d9534f', null] };
// 위가 둥근 반원(모자 몸통) — 밑줄이 b
function dome(L, cx, b, rx, ry, c) { for (let y = Math.floor(b - ry); y <= b; y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) { const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - b) / ry; if (dx * dx + dy * dy <= 1) L.set(x, y, c); } }
function arc(L, cx, b, hw, h, c, fn) { for (let dx = -Math.floor(hw); dx <= Math.floor(hw); dx++) { const y = b - Math.round(Math.sqrt(Math.max(0, 1 - (dx / hw) ** 2)) * h); L.set(cx + dx, y, c); if (fn) fn(cx + dx, y); } }
const HATS = {
  w_tiara: (L, cx, b, hw) => { const x0 = Math.round(cx - hw + 2), w = Math.round(hw * 2 - 3); L.rect(x0, b - 1, w, 2, '#f5c518'); for (let i = 0; i < 5; i++) { const x = x0 + Math.round((i * (w - 1)) / 4), h = i === 2 ? 4 : i % 2 ? 3 : 2; L.rect(x, b - h, 1, h, '#f5c518'); L.set(x, b - h - 1, RAINBOW[(i + 1) % 6]); } L.set(Math.round(cx), b - 6, '#e8384f'); },
  w_babyhat: (L, cx, b, hw) => { dome(L, cx, b + 1, hw + 1.2, 5.2, '#ffd6e7'); for (let x = Math.round(cx - hw - 1); x <= Math.round(cx + hw + 1); x++) L.set(x, b + 1, x % 2 ? '#ffffff' : '#f6b6cc'); L.rect(Math.round(cx - hw - 1), b + 2, 1, 4, '#f39bbb').rect(Math.round(cx + hw + 1), b + 2, 1, 4, '#f39bbb'); L.ell(cx, b - 5.4, 1.4, 1.2, '#ffffff'); },
  w_cap: (L, cx, b, hw, back) => { dome(L, cx, b, hw, 4.2, '#3f6fc6'); L.set(cx, b - 4, '#2c4f94'); if (!back) { L.px([[cx - 1, b - 2], [cx, b - 2]], '#ffffff'); L.rect(Math.round(cx - hw - 1), b, Math.round(hw * 2 + 3), 1, '#2c4f94'); } },
  w_beanie: (L, cx, b, hw) => { dome(L, cx, b, hw + 0.5, 5, '#e0553f'); L.only('#e0553f', (x, y) => y < b - 1 && x % 3 === 0, '#c4432f'); for (let x = Math.round(cx - hw - 0.5); x <= Math.round(cx + hw + 0.5); x++) { L.set(x, b, x % 2 ? '#f2efe8' : '#d9d2c7'); L.set(x, b - 1, x % 2 ? '#f2efe8' : '#d9d2c7'); } L.ell(cx, b - 5.6, 1.9, 1.9, '#f2efe8'); },
  w_ribbon: (L, cx, b, hw) => { arc(L, cx, b, hw, 3.4, '#f26b9a'); const bx = cx + hw - 2, by = b - 3; L.ell(bx - 2.3, by, 2.2, 1.8, '#f26b9a').ell(bx + 2.3, by, 2.2, 1.8, '#f26b9a').ell(bx, by, 1, 1, '#d94c7e').px([[bx - 3, by - 1], [bx + 3, by - 1]], '#ffb3cc'); },
  w_flower: (L, cx, b, hw) => { arc(L, cx, b, hw, 3, '#4f9a45'); const cols = ['#f7a8c8', '#fff3a0', '#ffffff', '#f58cc0', '#a7d8ff']; [-hw + 1, -hw / 2, 0, hw / 2, hw - 1].forEach((dx, i) => { const y = b - Math.round(Math.sqrt(Math.max(0, 1 - (dx / hw) ** 2)) * 3); L.ell(cx + dx, y - 0.5, 1.5, 1.4, cols[i]); L.set(cx + dx, y - 1, '#f5c518'); }); },
  w_crown: (L, cx, b, hw) => { const x0 = Math.round(cx - hw + 1), w = Math.round(hw * 2 - 1); L.rect(x0, b - 2, w, 3, '#f5c518'); [x0, Math.round(cx), x0 + w - 1].forEach((sx) => { L.rect(sx - 1, b - 3, 3, 1, '#f5c518'); L.set(sx, b - 4, '#f5c518'); L.set(sx, b - 5, '#fff3a0'); }); L.px([[Math.round(cx), b - 1]], '#e8384f').px([[x0 + 2, b - 1], [x0 + w - 3, b - 1]], '#3f9be0').set(x0 + 1, b - 2, '#fff3a0'); },
  w_santa: (L, cx, b, hw) => { dome(L, cx, b, hw, 4, '#d33b3b'); for (let i = 0; i < 6; i++) L.ell(cx + 1.5 + i * 0.95, b - 4 - i * 0.55, Math.max(0.9, 3 - i * 0.42), 1.4, '#d33b3b'); L.rect(Math.round(cx - hw - 0.5), b - 1, Math.round(hw * 2 + 2), 2, '#ffffff'); L.ell(cx + 7.4, b - 7.2, 1.9, 1.9, '#ffffff'); },
  w_frog: (L, cx, b, hw, back) => { dome(L, cx, b, hw + 0.5, 4.6, '#6cc24a'); L.ell(cx - 3.6, b - 4.6, 2.3, 2.3, '#6cc24a').ell(cx + 3.6, b - 4.6, 2.3, 2.3, '#6cc24a'); if (!back) { L.ell(cx - 3.6, b - 4.8, 1.3, 1.3, '#ffffff').ell(cx + 3.6, b - 4.8, 1.3, 1.3, '#ffffff').px([[Math.round(cx - 3.6), b - 5], [Math.round(cx + 3.6), b - 5]], C.k); L.px([[cx - 2, b - 1], [cx - 1, b], [cx, b], [cx + 1, b], [cx + 2, b - 1]], '#e05b8a'); } },
};
const WIG = { w_drag_wig: ['#ff6fb5', '#e0479a'], w_wig_blonde: ['#f4d06f', '#d9b04a'], w_wig_twin: ['#f58cc0', '#d9679f'], w_wig_afro: ['#5a3a26', '#7a5236'] };
function wigLayer(L, id, st, back) {   // 햄찌 단계(머리가 몸에 붙은 모양): 위를 덮는 머리 + 양옆 머리/양갈래/뽀글
  const [col, dkc] = WIG[id], { b, hw, len, noDome } = st.wig, cx = 16 + OX, by = b + OY;
  if (id === 'w_drag_wig') {   // 드랙 가발: 위로 높이 솟은 핑크 머리 + 양옆 웨이브
    const top = noDome ? by - 4 : by - 9;
    L.ell(cx, top + 1, hw + 2.5, 6.5, col).ell(cx - hw - 1.5, by + 3, 2.6, 6, col).ell(cx + hw + 1.5, by + 3, 2.6, 6, col);
    if (!noDome) dome(L, cx, by + 1, hw + 1.5, 5, col);
    L.only(col, (x, y) => (x + y * 2) % 6 === 0, dkc).set(Math.round(cx - 2), Math.round(top - 2), '#ffffff');
    return;
  }
  if (id === 'w_wig_afro') {
    if (noDome) { L.ell(cx - hw - 1, by + 3, 3, 5, col).ell(cx + hw + 1, by + 3, 3, 5, col); }
    else for (let y = Math.floor(by - 7.5); y <= by + 2; y++) for (let x = Math.floor(cx - hw - 4); x <= Math.ceil(cx + hw + 4); x++) { const dx = (x + 0.5 - cx) / (hw + 3.6), dy = (y + 0.5 - (by - 1)) / 6.6; if (dx * dx + dy * dy <= 1 && (y <= by || Math.abs(x + 0.5 - cx) > hw - 1)) L.set(x, y, col); }
    L.only(col, (x, y) => (x * 2 + y) % 5 === 0, dkc);
    return;
  }
  if (!noDome) {
    dome(L, cx, by + 1, hw + 1.5, 5.2, col);
    if (!back) for (let x = Math.round(cx - hw); x <= Math.round(cx + hw); x++) L.set(x, by + 2, x % 3 === 0 ? dkc : col);
    else L.rect(Math.round(cx - hw - 1), by, Math.round(hw * 2 + 3), Math.round(len * 0.7), col);
  }
  if (id === 'w_wig_blonde') { L.rect(Math.round(cx - hw - 2), by, 3, len, col).rect(Math.round(cx + hw), by, 3, len, col); L.only(col, (x, y) => y > by + 1 && x % 2 === 0, dkc); }
  else { L.ell(cx - hw - 2.6, by + 5, 2.3, 4.6, col).ell(cx + hw + 2.6, by + 5, 2.3, 4.6, col); L.ell(cx - hw - 1.2, by + 1.4, 1.2, 1.2, '#ffe066').ell(cx + hw + 1.2, by + 1.4, 1.2, 1.2, '#ffe066'); }
}
const SHOES = {
  w_platform: (L, x, y, rx, ry) => { const x0 = Math.round(x - rx), w = Math.round(rx * 2 + 1), yy = Math.round(y); for (let i = 0; i < 3; i++) L.rect(x0, yy + i - 1, w, 1, RAINBOW[(i * 2) % 6]); L.ell(x, y - 2, rx, ry, '#8a5cf0'); L.set(Math.round(x), Math.round(y - 2.6), '#ffd1f0'); },
  w_sneakers: (L, x, y, rx, ry) => { L.ell(x, y, rx + 0.3, ry + 0.2, '#e94f4f'); L.only('#e94f4f', (xx, yy) => yy >= Math.round(y + ry - 0.6), '#f5f5f5'); L.set(Math.round(x), Math.round(y - 0.6), '#f5f5f5'); },
  w_boots: (L, x, y, rx, ry) => { L.rect(Math.round(x - rx + 0.5), Math.round(y - 3), Math.round(rx * 2), 3, '#f5c518'); L.ell(x + 0.3, y, rx + 0.4, ry + 0.1, '#f5c518'); L.only('#f5c518', (xx, yy) => yy >= Math.round(y + ry - 0.5), '#c79a10'); },
  w_slippers: (L, x, y, rx, ry) => { L.ell(x, y, rx + 0.4, ry + 0.2, '#f7f2ee'); L.rect(Math.round(x - 1.5), Math.round(y - ry - 2), 1, 2, '#f7f2ee').rect(Math.round(x + 0.5), Math.round(y - ry - 2), 1, 2, '#f7f2ee'); L.set(Math.round(x - 0.5), Math.round(y), '#f29aa8'); },
  w_redshoes: (L, x, y, rx, ry) => { L.ell(x, y, rx + 0.2, ry + 0.1, '#c8263c'); L.set(Math.round(x - 1), Math.round(y - 0.6), '#ffd1d9'); },
};
const HAND = {
  w_pride_flag: (L, x, y) => { L.line(x, y + 1, x, y - 10, '#9c6a3c'); for (let i = 0; i < 6; i++) L.rect(x + 1, y - 10 + i, 6, 1, RAINBOW[i]); L.set(x, y - 11, '#f5c518'); },
  w_discoball: (L, x, y) => { L.line(x, y, x, y - 3, '#857e77'); L.ell(x + 0.5, y - 6, 3, 3, '#c9cfe0'); L.only('#c9cfe0', (xx, yy) => (xx + yy) % 2 === 0, '#9aa3bd'); L.set(x - 1, y - 7, '#ffffff').set(x + 2, y - 5, '#f5c518'); },
  w_rattle: (L, x, y) => { L.rect(x, y - 3, 1, 4, '#f5d63a'); L.ell(x + 0.5, y - 5.5, 2.2, 2.2, '#ff8fb8'); L.set(x, y - 6, '#ffffff').set(x + 1, y - 4, '#f5d63a'); },
  w_bouquet: (L, x, y) => { L.line(x, y, x, y - 3, '#4f9a45'); L.rect(x - 1, y - 2, 3, 3, '#fdf3e1'); L.ell(x - 1.4, y - 5, 1.5, 1.4, '#f26b9a').ell(x + 1.6, y - 5, 1.5, 1.4, '#e8384f').ell(x + 0.1, y - 6.7, 1.5, 1.4, '#f7d65a'); },
  w_balloon: (L, x, y) => { L.line(x, y, x + 1, y - 8, '#857e77'); heartAt(L, x + 1.5, y - 15, 3.2, '#e8384f'); L.px([[x, y - 13], [x, y - 12]], '#ff9aa8'); },
  w_mic: (L, x, y) => { L.rect(x, y - 3, 1, 4, '#2b2b2b'); L.ell(x + 0.5, y - 5, 1.9, 1.9, '#9aa3ad'); L.set(x, y - 6, '#dfe6ee'); },
  w_wand: (L, x, y) => { L.line(x, y, x + 1, y - 6, '#f29aa8'); const sx = x + 1, sy = y - 9; L.px([[sx, sy - 2], [sx, sy - 1], [sx - 2, sy], [sx - 1, sy], [sx, sy], [sx + 1, sy], [sx + 2, sy], [sx, sy + 1], [sx - 1, sy + 2], [sx + 1, sy + 2]], '#f5c518'); L.set(sx, sy, '#fff3a0'); },
  w_icecream: (L, x, y) => { for (let i = 0; i < 4; i++) L.rect(Math.round(x - 1.5 + i * 0.5), y - 2 + i, Math.max(1, Math.round(3 - i)), 1, '#d9a35a'); L.ell(x, y - 3.6, 2.2, 1.8, '#f6a6c1').ell(x, y - 5.7, 1.9, 1.6, '#9fe0c7'); },
  w_coffee: (L, x, y) => { L.rect(x - 1, y - 4, 3, 5, '#e8e2d6'); L.rect(x - 1, y - 2, 3, 3, '#6b4226'); L.rect(x - 1, y - 5, 3, 1, '#ffffff'); L.line(x + 1, y - 6, x + 2, y - 8, '#4f9a45'); },
};
function rowSpan(s, y) { let a = -1, b = -1; for (let x = 0; x < s.w; x++) { const c = s.get(x, y); if (c && !OUTLINES.has(c)) { if (a < 0) a = x; b = x; } } return a < 0 ? null : [a, b]; }
// 몸 영역(test)의 픽셀만 무늬(pat)로 다시 칠한다 — 아래/오른쪽이 외곽선이면 한 톤 어둡게(그늘)
function paintCloth(out, test, pat, part) {
  const pts = []; let y0 = 99, y1 = -1;
  for (let y = 0; y < out.h; y++) for (let x = 0; x < out.w; x++) { const c = out.get(x, y); if (c && !OUTLINES.has(c) && test(x - OX, y - OY, c)) { pts.push([x, y]); y0 = Math.min(y0, y - OY); y1 = Math.max(y1, y - OY); } }
  if (!pts.length) return null;
  const r = { y0, y1, cx: 16, part };
  const cols = pts.map(([x, y]) => { const c = pat(x - OX, y - OY, r), n = out.get(x + 1, y + 1); return c == null ? null : !n || OUTLINES.has(n) ? dk(c, 0.16) : c; });   // null = 그 픽셀은 원래 몸 그대로(턱받이)
  pts.forEach(([x, y], i) => { if (cols[i]) out.set(x, y, cols[i]); });
  return r;
}
function flare(out, r, [col, hem]) {   // 치마: 허리부터 아래로 갈수록 넓어진다(최대 ±3)
  const L = new S(out.w, out.h), n = Math.max(1, r.y1 - r.y0);
  for (let y = r.y0; y <= r.y1; y++) { const sp = rowSpan(out, y + OY); if (!sp) continue; const k = Math.round(((y - r.y0) / n) * 3); for (let x = sp[0] - k; x <= sp[1] + k; x++) L.set(x, y + OY, y === r.y1 && hem && x % 2 ? hem : (x === sp[0] - k || x === sp[1] + k) && y > r.y0 ? dk(col, 0.15) : col); }
  out.blit(L.outline(C.ink));
  // 원래 몸 영역은 무늬 그대로 두고 바깥만 넓힌 것처럼 보이게 다시 무늬를 얹지는 않는다(작은 그림이라 단색 치마가 더 또렷하다)
}
function backLayer(id, st, back, base) {   // 망토·날개 — 앞모습이면 몸 뒤, 뒷모습이면 몸 위
  const L = new S(40, 40), cx = 16 + OX, ny = st.neck + OY, sp = rowSpan(base, st.neck) ?? [10, 22], footY = 30 + OY;
  if (MBACK[id]) { MBACK[id](L, st, back, base); return L.outline(C.ink); }   // 미션 보상(아래 '미션 보상 옷')
  if (id === 'w_wings') {
    const wx = back ? 3.5 : (sp[1] - sp[0]) / 2 + 2.4;
    for (const d of [-1, 1]) { L.ell(cx + d * wx, ny + 0.5, 4.2, 5.2, '#ffffff'); L.ell(cx + d * (wx + 2.4), ny - 2.5, 2.2, 2.4, '#ffffff'); }
    L.only('#ffffff', (x, y) => y % 2 === 0 && Math.abs(x - cx) > (back ? 2 : 4), '#e3e9f1');
  } else {   // 망토
    for (let y = ny; y < footY; y++) { const half = back ? 4 + (y - ny) * 0.32 : (rowSpan(base, Math.min(31, y - OY))?.[1] ?? 22) - 16 + 2.6 + (y - ny) * 0.1; L.rect(Math.round(cx - half), y, Math.round(half * 2), 1, '#d33b3b'); }
    if (id === 'w_rainbow_cape') { for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) if (L.get(x, y) === '#d33b3b') L.set(x, y, RAINBOW[Math.min(5, Math.floor(Math.abs(x - cx) / 1.6))]); }
    else L.only('#d33b3b', (x, y) => back && x % 3 === 0 && y > ny + 1, '#b3262b');
    if (back) L.rect(cx - 3, ny, 7, 1, '#f5c518');
  }
  return L.outline(C.ink);
}
function eyeWear(out, id, st) {
  if (MEYES[id]) { MEYES[id](out, st); return; }   // 미션 보상(아래 '미션 보상 옷 2차')
  const [ey, eh, lx, rx] = st.eye, t = ey - 1 + OY, h = eh + 2, X = (x) => x + OX;
  const fill = { w_sunglass: '#1e1e24', w_heartglass: '#ff5c8a', w_rainbow_glass: '#e8384f' }[id], frame = id === 'w_roundglass' ? '#6b4a2b' : id === 'w_rainbow_glass' ? '#8a5cf0' : fill;
  for (const ex of [lx, rx]) {
    const x0 = X(ex - 1);
    if (fill) { out.rect(x0, t, 4, h, fill); out.set(x0 + 1, t, id === 'w_sunglass' ? '#6c6c80' : '#ffd1de'); if (id === 'w_rainbow_glass') for (let j = 0; j < h; j++) out.rect(x0, t + j, 4, 1, RAINBOW[Math.min(5, Math.round((j * 5) / Math.max(1, h - 1)))]); if (id === 'w_heartglass' || id === 'w_rainbow_glass') { out.set(x0, t + h - 1, out.get(x0 - 1, t + h - 1) || 0); out.set(x0 + 3, t + h - 1, out.get(x0 + 4, t + h - 1) || 0); } }
    else { out.rect(x0 + 1, t, 2, 1, frame).rect(x0 + 1, t + h - 1, 2, 1, frame).rect(x0, t + 1, 1, h - 2, frame).rect(x0 + 3, t + 1, 1, h - 2, frame); }
  }
  out.rect(X(lx + 3), t, Math.max(1, rx - lx - 4), 1, frame);
  out.set(X(lx - 2), t, frame).set(X(rx + 3), t, frame);
}
function dressed(name, o, back, eyes = null) {
  const st = DRESS[name];
  let base = STAGE_FN[name]({ noStick: !!o.hand });
  if (back) base = backOf(name, base);
  const out = new S(40, 40);
  if (o.back && !back) out.blit(backLayer(o.back, st, false, base));
  if (st.hair && o.head === 'w_drag_wig') { const L = new S(40, 40); L.ell(16 + OX, 5 + OY, 11, 9, WIG.w_drag_wig[0]).ell(16 + OX - 10, 14 + OY, 3, 7, WIG.w_drag_wig[0]).ell(16 + OX + 10, 14 + OY, 3, 7, WIG.w_drag_wig[0]).only(WIG.w_drag_wig[0], (x, y) => (x + y * 2) % 6 === 0, WIG.w_drag_wig[1]); out.blit(L.outline(C.ink)); }
  if (st.hair && o.head === 'w_wig_afro') { const L = new S(40, 40); L.ell(16 + OX, 10 + OY, 13.5, 11.5, WIG.w_wig_afro[0]).only(WIG.w_wig_afro[0], (x, y) => (x * 2 + y) % 5 === 0, WIG.w_wig_afro[1]); out.blit(L.outline(C.ink)); }
  out.blit(base, OX, OY);
  if (st.hair && WIG[o.head]) { const [c1, c2] = WIG[o.head]; out.only(C.hair, () => true, c1); out.only(C.hairL, () => true, c2); }
  // 옷(몸 영역 다시 칠하기)
  const tp = o.suit ?? o.top, bt = o.suit ?? o.bottom;
  if (tp && CLOTH[tp]) paintCloth(out, st.top, CLOTH[tp], 'top');
  if (bt && CLOTH[bt]) { const r = paintCloth(out, st.bot, CLOTH[bt], 'bot'); if (r && FLARE[bt]) flare(out, r, FLARE[bt]); }
  if (o.suit === 'w_drag') {   // 깃털 보아: 목둘레를 따라 보송보송한 핑크
    const sp = rowSpan(out, st.neck + OY), L = new S(40, 40);
    if (sp) { for (let x = sp[0]; x <= sp[1]; x += 2) L.ell(x + 0.5, st.neck + OY + 0.5 + ((x >> 1) % 2) * 0.6, 1.7, 1.5, '#ff8fd0'); L.only('#ff8fd0', (x, y) => (x + y) % 3 === 0, '#ffc2e6'); out.blit(L.outline('#b0397a')); }
  }
  if (o.shoes && SHOES[o.shoes]) { const L = new S(40, 40); st.feet.forEach(([x, y]) => SHOES[o.shoes](L, x + OX, y + OY, st.fr[0], st.fr[1])); out.blit(L.outline(C.ink)); }
  if (o.back && back) out.blit(backLayer(o.back, st, true, base));
  if (o.head) {
    const L = new S(40, 40), [hx, hb, hw] = st.hat;
    if (HATS[o.head]) HATS[o.head](L, hx + OX, hb + OY, hw, back);
    else if (WIG[o.head] && !st.hair) wigLayer(L, o.head, st, back);
    else if (st.hair && o.head === 'w_wig_twin') { L.ell(16 + OX - 10.5, 14 + OY, 2.4, 5, WIG.w_wig_twin[0]).ell(16 + OX + 10.5, 14 + OY, 2.4, 5, WIG.w_wig_twin[0]).ell(16 + OX - 9, 9 + OY, 1.2, 1.2, '#ffe066').ell(16 + OX + 9, 9 + OY, 1.2, 1.2, '#ffe066'); }
    out.blit(L.outline(C.ink));
  }
  if (eyes && !back && !o.eyes) eyesOf(out, name, eyes, OX, OY);   // 안경을 썼으면 눈이 안 보이니 그대로
  if (o.eyes && !back) eyeWear(out, o.eyes, st);
  if (o.face === 'w_pacifier' && !back) {   // 쪽쪽이: 입 자리(눈 아래 가운데)
    const [ey, eh] = st.eye, my = ey + eh + 2 + OY, mx = 16 + OX, L = new S(40, 40);
    L.ell(mx, my + 0.5, 2.4, 1.3, '#7fc8f8').set(mx - 1, my, '#c6e8fd').ell(mx, my + 2.4, 1.2, 1.2, '#f5d63a').set(mx, my + 2, 0);
    out.blit(L.outline(C.ink));
  }
  if (o.hand && HAND[o.hand]) { const L = new S(40, 40); HAND[o.hand](L, st.hand[0] + OX, st.hand[1] + OY); out.blit(L.outline(C.ink)); }
  return out;
}
// ── 미션 보상 옷(2026-12-14, lib/missions.js) — 상점에서 안 판다. 등급(일반·고급·희귀·전설)이 오를수록 화려하게. 움직임은 components/MissionFx.jsx(CSS)가 얹는다
function starAt(L, x, y, r, c, core = null) {   // 도트 별: r 1 = 십자, 2 = 큰 별(대각 끝 포함)
  x = Math.round(x); y = Math.round(y);
  for (let i = -r; i <= r; i++) { L.set(x + i, y, c); L.set(x, y + i, c); }
  if (r >= 2) L.px([[x - 1, y - 1], [x + 1, y - 1], [x - 1, y + 1], [x + 1, y + 1]], c);
  if (core) L.set(x, y, core);
}
const GOLD = '#f5c518', GOLD_L = '#fff3a0', GOLD_D = '#c99a0e';
Object.assign(HATS, {
  w_m_clock: (L, cx, b, hw, back) => {   // 알람 시계: 빨간 몸통 + 종 두 개 + 다리
    L.ell(cx, b - 4.2, 4.4, 4.2, '#e8504a').ell(cx - 3.6, b - 8.4, 1.9, 1.5, GOLD).ell(cx + 3.6, b - 8.4, 1.9, 1.5, GOLD).rect(Math.round(cx) - 1, b - 9, 2, 1, '#8a8a8a');
    L.px([[cx - 3, b], [cx + 3, b]], '#6b4a2b');
    if (!back) { L.ell(cx, b - 4.2, 3.1, 2.9, '#fffaf0'); L.px([[cx, b - 6], [cx, b - 5], [cx, b - 4], [cx + 1, b - 4]], '#2b2b2b').px([[cx - 2, b - 4], [cx + 2, b - 4], [cx, b - 2]], '#c9b8a6'); L.set(cx - 2, b - 7, '#ffb3a8'); }
    else L.set(cx, b - 4, '#b83b37');
  },
  w_m_starcrown: (L, cx, b, hw) => {   // 영원의 별 왕관: 금 띠 + 별 셋 + 후광
    const x0 = Math.round(cx - hw + 1), w = Math.round(hw * 2 - 1);
    L.rect(x0, b - 2, w, 3, GOLD).rect(x0, b - 2, w, 1, GOLD_L);
    for (let x = x0 + 1; x < x0 + w - 1; x += 3) L.set(x, b - 1, ['#ff5c8a', '#6ec6ff', '#b28dff'][((x - x0) / 3) % 3 | 0]);
    starAt(L, cx, b - 7, 4, GOLD, '#ffffff'); L.px([[cx - 1, b - 8], [cx + 1, b - 6], [cx - 1, b - 6], [cx + 1, b - 8]], GOLD_L); L.px([[cx - 2, b - 9], [cx + 2, b - 9], [cx - 2, b - 5], [cx + 2, b - 5]], GOLD);
    starAt(L, x0, b - 4, 2, GOLD, GOLD_L); starAt(L, x0 + w - 1, b - 4, 2, GOLD, GOLD_L);
  },
  w_m_carrothat: (L, cx, b, hw) => {   // 당근 모자: 거꾸로 선 당근 + 잎
    const h = 8;
    for (let y = b; y > b - h; y--) { const half = (hw - 0.5) * ((y - (b - h)) / h) + 0.6; L.rect(Math.round(cx - half), y, Math.max(1, Math.round(half * 2)), 1, (b - y) % 3 === 1 ? '#d9701c' : '#f08a2c'); }
    L.px([[cx - 2, b - 2], [cx + 1, b - 5]], '#ffb066');
    L.line(cx, b - h, cx - 3, b - h - 3, '#4f9a45').line(cx, b - h, cx + 3, b - h - 3, '#4f9a45').line(cx, b - h, cx, b - h - 4, '#6cc24a').set(cx - 1, b - h - 2, '#6cc24a');
  },
  w_m_bunny: (L, cx, b, hw, back) => {   // 토끼 모자: 하얀 두건 + 쫑긋한 두 귀(오른쪽은 살짝 접힘)
    dome(L, cx, b, hw + 0.4, 3, '#f7f2ee');
    L.ell(cx - 3, b - 7.5, 1.8, 4.6, '#f7f2ee').ell(cx + 3.6, b - 6.8, 1.8, 3.8, '#f7f2ee').ell(cx + 5.2, b - 10.2, 1.6, 1.4, '#f7f2ee');
    if (!back) L.ell(cx - 3, b - 7.3, 0.7, 3.3, '#f6b6cc').ell(cx + 3.6, b - 6.6, 0.7, 2.6, '#f6b6cc');
    L.only('#f7f2ee', (x, y) => y === b, '#e3dcd4');
  },
  w_m_goldstraw: (L, cx, b, hw) => {   // 황금 밀짚모자: 넓은 챙 + 빨간 띠 + 반짝 짜임
    L.rect(Math.round(cx - hw - 3), b - 1, Math.round(hw * 2 + 7), 2, '#f2c230');
    dome(L, cx, b - 1, hw - 0.5, 4.5, '#f2c230');
    L.only('#f2c230', (x, y) => (x + y) % 3 === 0, '#d9a514');
    L.rect(Math.round(cx - hw + 0.5), b - 3, Math.round(hw * 2 - 1), 1, '#d33b3b');
    L.px([[cx - 2, b - 5], [cx + 3, b - 4], [Math.round(cx - hw - 2), b - 1]], GOLD_L);
  },
  w_m_harvestcrown: (L, cx, b, hw) => {   // 풍년의 왕관: 황금 이삭 띠 + 당근·토마토·옥수수 + 가운데 큰 이삭
    const x0 = Math.round(cx - hw + 1), w = Math.round(hw * 2 - 1);
    L.rect(x0, b - 2, w, 3, '#d9a514').rect(x0, b - 2, w, 1, GOLD);
    for (let i = 0; i < 5; i++) { const x = x0 + Math.round((i * (w - 1)) / 4), h = i === 2 ? 8 : i % 2 ? 4 : 6; L.line(x, b - 2, x, b - 2 - h, '#c99a0e'); for (let j = 1; j < h; j += 2) L.px([[x - 1, b - 2 - j], [x + 1, b - 3 - j]], GOLD); L.set(x, b - 3 - h, GOLD_L); }
    L.ell(x0 + 1.5, b - 3.5, 1.5, 1.5, '#e8384f').set(x0 + 1, b - 5, '#4f9a45');   // 토마토
    L.rect(x0 + w - 3, b - 5, 2, 3, '#f08a2c').set(x0 + w - 2, b - 6, '#4f9a45');   // 당근
    L.px([[cx - 1, b - 1], [cx + 1, b - 1]], '#ffffff').set(cx, b - 1, '#e8384f');
  },
  w_m_sprout: (L, cx, b, hw) => {   // 새싹 머리띠
    arc(L, cx, b, hw, 3.2, '#8fd07a');
    const tx = Math.round(cx), ty = b - 3;
    L.line(tx, ty, tx, ty - 3, '#4f9a45').ell(tx - 2.2, ty - 4, 2.2, 1.3, '#6cc24a').ell(tx + 2.2, ty - 4.8, 2.2, 1.3, '#6cc24a').px([[tx - 3, ty - 4], [tx + 3, ty - 5]], '#a6e08f');
  },
  w_m_chick: (L, cx, b, hw, back) => {   // 병아리 모자: 동그란 병아리가 앉아 있다
    L.ell(cx, b - 2.6, 4, 3, '#ffd84d').ell(cx + 1, b - 6.6, 2.7, 2.5, '#ffd84d').px([[cx + 1, b - 9], [cx, b - 10]], '#f5b800');
    L.ell(cx - 2.6, b - 2.4, 1.8, 1.2, '#f5c518');
    if (!back) { L.set(cx + 2, b - 7, '#2b2b2b').px([[cx + 3, b - 6], [cx + 4, b - 6]], '#f08a2c'); L.set(cx + 2, b - 5, '#ffb3a8'); }
  },
  w_m_chef: (L, cx, b, hw) => {   // 요리사 모자
    L.rect(Math.round(cx - hw + 1), b - 2, Math.round(hw * 2 - 1), 3, '#ffffff').rect(Math.round(cx - hw + 1), b, Math.round(hw * 2 - 1), 1, '#e3e6ea');
    L.ell(cx - 3, b - 5.5, 3.2, 3, '#ffffff').ell(cx + 3, b - 5.5, 3.2, 3, '#ffffff').ell(cx, b - 8, 3.6, 3.3, '#ffffff');
    L.px([[cx - 4, b - 4], [cx + 2, b - 4], [cx - 1, b - 7]], '#e3e6ea');
  },
  w_m_hardhat: (L, cx, b, hw) => {   // 공사 안전모
    dome(L, cx, b, hw + 0.3, 4.6, GOLD); L.rect(Math.round(cx - hw - 1.5), b, Math.round(hw * 2 + 4), 1, GOLD_D);
    L.rect(Math.round(cx) - 1, b - 4, 2, 4, '#e0ac0a'); L.set(cx - 3, b - 3, GOLD_L);
  },
  w_m_detective: (L, cx, b, hw, back) => {   // 탐정 모자: 체크 무늬 + 앞뒤 챙 + 위 끈 리본
    dome(L, cx, b, hw + 0.4, 4.6, '#a07a4e');
    L.only('#a07a4e', (x, y) => x % 3 === 0 || y % 3 === 0, '#7a5a36');
    L.rect(Math.round(cx - hw - (back ? 0 : 2)), b, Math.round(hw * 2 + 2), 1, '#8a6a42');
    L.ell(cx - 1.5, b - 5.4, 1.3, 1, '#5a3a26').ell(cx + 1.5, b - 5.4, 1.3, 1, '#5a3a26');
  },
});
Object.assign(CLOTH, {
  w_m_moonpj: (x, y, r) => (r.part === 'top' && y === r.y0 ? '#5b6bc9' : (x * 5 + y * 3) % 11 === 0 ? '#ffe680' : (x * 3 + y * 7) % 13 === 0 ? '#ffffff' : r.part === 'bot' && y === r.y1 ? '#5b6bc9' : r.part === 'top' && x === r.cx && y % 2 === 0 ? '#ffe680' : '#2f3f8f'),
  w_m_carrotsuit: (x, y, r) => (r.part === 'top' && y === r.y0 ? '#6cc24a' : (y - r.y0) % 3 === 2 ? '#d9701c' : (x + y) % 9 === 0 ? '#ffb066' : '#f08a2c'),
  w_m_petal: (x, y, r) => (r.part === 'top' && y === r.y0 ? '#ffffff' : (x * 2 + y * 3) % 7 === 0 ? '#ffe4ef' : (x + y) % 4 === 0 ? '#f28bb5' : '#f7a8c8'),
  w_m_cow: (x, y, r) => (r.part === 'top' && y === r.y0 && Math.abs(x - r.cx) <= 1 ? GOLD : ((x >> 1) * 7 + (y >> 1) * 5) % 9 < 2 ? '#2b2b2b' : '#f5f5f5'),
  w_m_apron: (x, y, r) => (Math.abs(x - r.cx) <= 3 ? (y === r.y0 + 3 && Math.abs(x - r.cx) <= 1 ? '#b83b37' : (x + y) % 2 ? '#ffffff' : '#e86a64') : null),
  w_m_wizard: (x, y, r) => (r.part === 'bot' && y === r.y1 ? GOLD : r.part === 'top' && y === r.y0 ? GOLD : (x * 5 + y * 3) % 13 === 0 ? '#ffe680' : (x * 7 + y) % 17 === 0 ? '#ffffff' : '#6a3fc4'),
});
Object.assign(FLARE, { w_m_petal: ['#f7a8c8', '#ffffff'], w_m_wizard: ['#5a32ad', GOLD], w_m_carrotsuit: ['#f08a2c', null] });
Object.assign(HAND, {
  w_m_ladle: (L, x, y) => { L.line(x, y + 1, x + 1, y - 6, GOLD_D); L.ell(x + 2, y - 8, 2.3, 1.8, GOLD); L.rect(x + 1, y - 8, 3, 1, GOLD_L); },
  w_m_hammer: (L, x, y) => { L.line(x, y + 1, x, y - 6, '#9c6a3c'); L.rect(x - 3, y - 9, 7, 3, '#8a8f99').rect(x - 3, y - 9, 7, 1, '#c3c8d0').set(x + 3, y - 7, '#6b7079'); },
  w_m_magnifier: (L, x, y) => { L.line(x, y + 1, x + 1, y - 3, '#6b4a2b'); L.ell(x + 2.5, y - 7, 3.2, 3.2, GOLD_D); L.ell(x + 2.5, y - 7, 2.2, 2.2, '#bfe8ff'); L.px([[x + 2, y - 8], [x + 1, y - 7]], '#ffffff'); },
});
Object.assign(SHOES, {
  w_m_goldboots: (L, x, y, rx, ry) => { L.rect(Math.round(x - rx + 0.5), Math.round(y - 3), Math.round(rx * 2), 3, GOLD); L.ell(x + 0.3, y, rx + 0.4, ry + 0.1, GOLD); L.only(GOLD, (xx, yy) => yy >= Math.round(y + ry - 0.5), GOLD_D); L.set(Math.round(x - rx + 1), Math.round(y - 2), '#ffffff'); },
});
// 등에 거는 것: 망토 모양(capeAt)을 깔고 무늬로 다시 칠한다 / 날개는 따로
function capeAt(L, st, back, base, col, wide = 0) {   // wide: 앞모습에서 몸 옆으로 더 펄럭이게(아래로 갈수록 넓게)
  const cx = 16 + OX, ny = st.neck + OY, footY = 30 + OY;
  for (let y = ny; y < footY; y++) { const half = back ? 4 + (y - ny) * (0.32 + wide * 0.05) : (rowSpan(base, Math.min(31, y - OY))?.[1] ?? 22) - 16 + 2.6 + wide + (y - ny) * (0.1 + wide * 0.12); L.rect(Math.round(cx - half), y, Math.round(half * 2), 1, col); }
  return { cx, ny, footY };
}
const recolor = (L, col, fn) => { for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) if (L.get(x, y) === col) { const c = fn(x, y); if (c !== undefined) L.set(x, y, c); } };
const MBACK = {
  w_m_meteor: (L, st, back, base) => {   // 별똥별 망토: 남색 밤하늘 + 별 + 비스듬한 꼬리
    const { cx, ny } = capeAt(L, st, back, base, '#3b2a7a', 1);
    recolor(L, '#3b2a7a', (x, y) => ((x * 5 + y * 3) % 11 === 0 ? '#ffe680' : (x * 3 + y * 7) % 17 === 0 ? '#ffffff' : y > ny + 1 && (x - cx) - (y - ny) * 0.6 > -1.2 && (x - cx) - (y - ny) * 0.6 < 0.4 ? '#9fd3ff' : y % 4 === 0 && x % 2 ? '#33236b' : undefined));
    if (back) { L.rect(cx - 3, ny, 7, 1, GOLD); starAt(L, cx + 2, ny + 3, 1, '#ffffff', '#ffe680'); }
  },
  w_m_fleece: (L, st, back, base) => {   // 황금 양털 망토: 가장자리가 몽글몽글
    const { cx, ny } = capeAt(L, st, back, base, '#f2c230', 1);
    const edge = []; for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) if (L.get(x, y) === '#f2c230' && (!L.get(x - 1, y) || !L.get(x + 1, y) || !L.get(x, y + 1))) edge.push([x, y]);
    edge.forEach(([x, y], i) => { if (i % 2 === 0) L.ell(x + 0.5, y + 0.5, 1.5, 1.4, '#f2c230'); });
    recolor(L, '#f2c230', (x, y) => ((x + y * 2) % 5 === 0 ? '#fff3a0' : (x * 2 + y) % 7 === 0 ? '#d9a514' : undefined));
    if (back) L.rect(cx - 3, ny, 7, 1, '#ffffff');
  },
  w_m_ghost: (L, st, back, base) => {   // 비밀의 유령 망토: 연한 하늘색, 밑단이 물결, 앞에서 보면 양옆에 유령 얼굴
    const { cx, ny, footY } = capeAt(L, st, back, base, '#e8f4ff', 2);
    if (!back) { L.ell(cx, ny - 6, 10, 8.5, '#e8f4ff'); for (const [dx, dy, r] of [[-12, 2, 1.6], [12, -1, 1.4], [-13, -5, 1], [13, 5, 1.1]]) L.ell(cx + dx, ny + dy, r, r, '#e8f4ff'); }   // 앞: 머리 뒤 두건 + 둥둥 떠다니는 넋
    for (let x = 0; x < L.w; x++) for (let y = footY - 3; y < footY; y++) if (L.get(x, y) === '#e8f4ff' && (y - (footY - 3)) > [0, 1, 2, 1][x % 4]) L.set(x, y, 0);
    recolor(L, '#e8f4ff', (x, y) => ((x + y) % 5 === 0 ? '#cfe8ff' : (x * 3 + y) % 11 === 0 ? '#ffffff' : undefined));
    if (back) { L.ell(cx - 2, ny + 6, 1, 1.3, '#5a6a8a').ell(cx + 2, ny + 6, 1, 1.3, '#5a6a8a').ell(cx, ny + 9, 1.2, 0.9, '#5a6a8a'); }
  },
  w_m_butterfly: (L, st, back, base) => {   // 나비 날개: 위 큰 날개 + 아래 작은 날개, 무지갯빛 무늬
    const sp = rowSpan(base, st.neck) ?? [10, 22], cx = 16 + OX, ny = st.neck + OY, wx = back ? 4 : (sp[1] - sp[0]) / 2 + 3;
    for (const d of [-1, 1]) { L.ell(cx + d * wx, ny - 1.5, 4.6, 4.4, '#8ad1ff'); L.ell(cx + d * (wx - 0.5), ny + 4.5, 3.2, 3, '#c7a3ff'); L.ell(cx + d * (wx + 1), ny - 2.5, 1.7, 1.6, '#ffffff'); L.ell(cx + d * (wx - 0.5), ny + 4.5, 1.3, 1.2, '#ffd84d'); }
    L.only('#8ad1ff', (x, y) => (x + y) % 4 === 0, '#5fb6f0');
  },
};
// ── 미션 보상 옷 2차(2026-12-14): 미니홈피(일촌평·방명록·사진)·커플(일정·함께 출석·선물)
Object.assign(HATS, {
  w_m_postcap: (L, cx, b, hw, back) => {   // 우체부 모자: 남색 + 빨간 띠 + 챙 + 편지 배지
    dome(L, cx, b, hw + 0.3, 4.4, '#2c4f94'); L.rect(Math.round(cx - hw), b - 1, Math.round(hw * 2 + 1), 1, '#d33b3b');
    if (!back) { L.rect(Math.round(cx - hw - 1), b, Math.round(hw * 2 + 3), 1, '#1e3a70'); L.rect(cx - 2, b - 4, 4, 3, '#ffffff').px([[cx - 1, b - 3], [cx, b - 3]], '#f26b9a'); }
  },
  w_m_heartpin: (L, cx, b, hw) => { heartAt(L, cx + hw - 2.5, b - 4.5, 2.4, '#ff5c8a'); L.px([[Math.round(cx + hw - 4), b - 4]], '#ffc2d6'); heartAt(L, cx + hw - 6.5, b - 2.5, 1.3, '#ffb3cc'); },
  w_m_ddayband: (L, cx, b, hw, back) => {   // 디데이 머리띠: 하트 두 개 + 가운데 달력 한 장
    arc(L, cx, b, hw, 3.2, '#f26b9a');
    heartAt(L, cx - hw + 1.5, b - 6, 1.8, '#ff5c8a'); heartAt(L, cx + hw - 1.5, b - 6, 1.8, '#ff5c8a');
    if (!back) { L.rect(cx - 2, b - 8, 5, 5, '#ffffff').rect(cx - 2, b - 8, 5, 1, '#e8384f').px([[cx - 1, b - 6], [cx + 1, b - 6], [cx, b - 5]], '#3a2a20'); }
  },
  w_m_giftbox: (L, cx, b) => {   // 선물 상자 모자: 민트 상자 + 분홍 리본
    L.rect(Math.round(cx - 4), b - 6, 9, 6, '#7fd3c0').rect(Math.round(cx - 4), b - 6, 9, 1, '#a8e6d8').rect(Math.round(cx), b - 6, 1, 6, '#ff6b9d').rect(Math.round(cx - 4), b - 4, 9, 1, '#ff6b9d');
    L.ell(cx - 1.8, b - 8, 2, 1.4, '#ff6b9d').ell(cx + 2.8, b - 8, 2, 1.4, '#ff6b9d').set(cx, b - 8, '#e0447f');
  },
  w_m_mailbox: (L, cx, b, hw, back) => {   // 하트 우체통 모자: 둥근 지붕 빨간 우체통 + 금 깃발 + 솟는 하트
    L.rect(Math.round(cx - 4), b - 6, 9, 6, '#e8384f').ell(cx + 0.5, b - 6, 4.5, 2.4, '#e8384f').rect(Math.round(cx - 4), b - 1, 9, 1, '#b8283a');
    if (!back) L.rect(cx - 2, b - 5, 5, 1, '#3a2a20').set(cx + 1, b - 6, '#ffffff');
    L.line(cx + 5, b - 2, cx + 5, b - 8, '#8a8a8a').rect(cx + 6, b - 8, 3, 2, GOLD);
    heartAt(L, cx - 2, b - 12, 1.6, '#ff5c8a'); heartAt(L, cx + 2, b - 14, 1.1, '#ffb3cc');
  },
  w_m_veil: (L, cx, b, hw, back) => {   // 웨딩 베일: 진주 티아라 + 양옆으로 길게 내려오는 레이스 베일(뒤에선 등 전체)
    const V = '#f6f8ff', VD = '#dfe6f5';
    if (back) { for (let y = b - 2; y < b + 22; y++) { const half = hw + 1 + (y - b) * 0.25; L.rect(Math.round(cx - half), y, Math.round(half * 2), 1, (y - b) % 4 === 3 ? VD : V); } }
    else for (const d of [-1, 1]) for (let y = b - 1; y < b + 20; y++) { const x0 = cx + d * (hw + 0.5 + (y - b) * 0.18); L.rect(Math.round(Math.min(x0, x0 + d * 2.6)), y, 3, 1, (y + Math.round(x0)) % 3 === 0 ? VD : V); }
    arc(L, cx, b, hw, 3, '#e8e8f0');
    for (let i = -2; i <= 2; i++) { const x = Math.round(cx + i * (hw / 2.6)); L.set(x, b - Math.round(3 - Math.abs(i) * 0.6) - 1, '#ffffff'); }
    L.set(cx, b - 5, '#ffd1e6').set(cx, b - 6, '#ffffff').px([[cx - 1, b - 5], [cx + 1, b - 5]], '#ffb3d1');
  },
});
Object.assign(CLOTH, {
  w_m_postman: (x, y, r) => (r.part === 'top' && y === r.y0 ? '#d33b3b' : r.part === 'top' && x === r.cx + 2 && y === r.y0 + 2 ? GOLD : r.part === 'top' && x === r.cx && y % 2 ? GOLD : r.part === 'bot' ? '#22305e' : '#2c4f94'),
  w_m_ribbondress: (x, y, r) => (r.part === 'top' && y === r.y0 + 1 && Math.abs(x - r.cx) <= 2 ? (x === r.cx ? '#e0447f' : '#ff6b9d') : (x + y) % 6 === 0 ? '#ffffff' : r.part === 'bot' && y === r.y1 ? '#ff6b9d' : '#ffc2d6'),
  w_m_coupletee: (x, y, r) => { const dx = x - r.cx, dy = y - r.y0 - 2.6; return Math.abs(dx) <= 2.2 && dy > -2 && dy < 2 && ((Math.abs(dx) - 1.1) ** 2 + (dy + 0.6) ** 2 < 1.6 || (dy >= -0.2 && Math.abs(dx) <= 2 - dy)) ? '#ff5c8a' : '#ffffff'; },
});
Object.assign(FLARE, { w_m_ribbondress: ['#ffc2d6', '#ffffff'] });
Object.assign(HAND, {
  w_m_quill: (L, x, y) => { L.line(x, y + 1, x + 3, y - 8, '#e3dcd4'); L.px([[x + 1, y - 4], [x + 2, y - 6], [x + 3, y - 7], [x + 4, y - 7], [x + 4, y - 9], [x + 2, y - 5]], '#ffffff').set(x + 3, y - 9, '#ffffff'); L.set(x, y + 1, '#3a2a20'); },
  w_m_envelope: (L, x, y) => { L.rect(x - 2, y - 5, 7, 5, '#ffffff').line(x - 2, y - 5, x + 1, y - 3, '#d9d2c7').line(x + 4, y - 5, x + 1, y - 3, '#d9d2c7'); heartAt(L, x + 1, y - 4, 1, '#ff5c8a'); },
  w_m_camera: (L, x, y) => { L.rect(x - 3, y - 6, 8, 5, '#3a3a40').rect(x - 2, y - 7, 2, 1, '#3a3a40').rect(x - 3, y - 6, 8, 1, '#5b5b66'); L.ell(x + 1, y - 3.5, 1.8, 1.8, '#9fd3ff'); L.set(x + 1, y - 4, '#ffffff').set(x + 4, y - 6, '#f5c518'); },
  w_m_diary: (L, x, y) => { L.rect(x - 2, y - 7, 6, 7, '#f26b9a').rect(x - 2, y - 7, 1, 7, '#c94d7a').rect(x - 1, y - 6, 5, 1, '#ffffff'); heartAt(L, x + 1.5, y - 4, 1.2, '#ffffff'); },
  w_m_cupid: (L, x, y) => {   // 큐피드 활: 금빛 활 + 하트 화살
    for (let i = -6; i <= 1; i++) L.set(x + 2 - Math.round(Math.sqrt(Math.max(0, 1 - ((i + 2.5) / 4) ** 2)) * 3), y + i, GOLD);
    L.line(x + 2, y - 6, x + 2, y + 1, '#ffffff'); L.line(x - 3, y - 2, x + 5, y - 2, '#9c6a3c'); heartAt(L, x + 6, y - 3.5, 1.4, '#ff5c8a'); L.px([[x - 3, y - 3], [x - 3, y - 1]], '#ffb3cc');
  },
});
const MEYES = {
  w_m_filmglass: (out, st) => {   // 필름 안경: 네모난 검은 테 + 하늘색 렌즈 + 위쪽 필름 구멍
    const [ey, eh, lx, rx] = st.eye, t = ey - 1 + OY, h = eh + 2, X = (x) => x + OX;
    for (const ex of [lx, rx]) { const x0 = X(ex - 1); out.rect(x0 - 1, t - 1, 6, h + 2, '#2b2b2b').rect(x0, t, 4, h, '#9fd3ff').set(x0, t, '#ffffff'); out.px([[x0, t - 1], [x0 + 2, t - 1]], '#ffffff'); }
    out.rect(X(lx + 4), t, Math.max(1, rx - lx - 5), 1, '#2b2b2b');
  },
};
function wingPair(L, cx, ny, wx, draw) { for (const d of [-1, 1]) draw(d, cx + d * wx); }
Object.assign(MBACK, {
  w_m_letterwings: (L, st, back, base) => {   // 편지 날개: 하트 봉인 편지 두 장씩
    const sp = rowSpan(base, st.neck) ?? [10, 22], cx = 16 + OX, ny = st.neck + OY, wx = back ? 4 : (sp[1] - sp[0]) / 2 + 3;
    wingPair(L, cx, ny, wx, (d, x) => { for (const [dx, dy] of [[0, -3], [d * 2, 2]]) { const x0 = Math.round(x + dx - 3), y0 = ny + dy - 2; L.rect(x0, y0, 7, 5, '#ffffff').line(x0, y0, x0 + 3, y0 + 2, '#e3dcd4').line(x0 + 6, y0, x0 + 3, y0 + 2, '#e3dcd4').set(x0 + 3, y0 + 3, '#ff5c8a'); } });
  },
  w_m_polaroid: (L, st, back, base) => {   // 폴라로이드 날개: 사진 세 장이 부채꼴로
    const sp = rowSpan(base, st.neck) ?? [10, 22], cx = 16 + OX, ny = st.neck + OY, wx = back ? 4 : (sp[1] - sp[0]) / 2 + 3, PH = ['#7fc8f8', '#ffb3cc', '#a6e08f'];
    wingPair(L, cx, ny, wx, (d, x) => [[-5, 0], [-1, 2], [3, 1]].forEach(([dy, dx], i) => { const x0 = Math.round(x + d * dx - 2.5), y0 = ny + dy - 2; L.rect(x0, y0, 6, 6, '#ffffff').rect(x0 + 1, y0 + 1, 4, 3, PH[i]).set(x0 + 1, y0 + 1, '#ffffff'); }));
  },
  w_m_heartwings: (L, st, back, base) => {   // 하트 날개
    const sp = rowSpan(base, st.neck) ?? [10, 22], cx = 16 + OX, ny = st.neck + OY, wx = back ? 4.5 : (sp[1] - sp[0]) / 2 + 3.5;
    wingPair(L, cx, ny, wx, (d, x) => { heartAt(L, x, ny - 7, 4.4, '#ff6b9d'); heartAt(L, x + d * 1.5, ny + 1, 2.8, '#ffb3cc'); L.set(Math.round(x - d), ny - 5, '#ffffff'); });
    L.only('#ff6b9d', (x, y) => (x + y) % 5 === 0, '#ff8fb8');
  },
  w_m_constellation: (L, st, back, base) => {   // 별자리 망토: 남색 밤하늘 + 이어진 별
    const { cx, ny } = capeAt(L, st, back, base, '#1f2a5c', 1);
    recolor(L, '#1f2a5c', (x, y) => ((x * 7 + y * 3) % 19 === 0 ? '#ffe680' : (x * 3 + y * 5) % 23 === 0 ? '#ffffff' : undefined));
    if (back) { const pts = [[cx - 3, ny + 3], [cx + 1, ny + 5], [cx - 1, ny + 9], [cx + 4, ny + 11]]; pts.slice(1).forEach((p, i) => L.line(pts[i][0], pts[i][1], p[0], p[1], '#5b6bc9')); pts.forEach(([x, y]) => starAt(L, x, y, 1, '#ffe680', '#ffffff')); L.rect(cx - 3, ny, 7, 1, '#c9cfe0'); }
  },
  w_m_aurora: (L, st, back, base) => {   // 추억의 오로라: 넓게 펄럭이는 오로라 빛 망토 + 별
    const { cx, ny, footY } = capeAt(L, st, back, base, '#4fd1b0', 2);
    const AU = ['#4fd1b0', '#5ec8e8', '#7f9cf5', '#b28dff', '#f59ad0'];
    recolor(L, '#4fd1b0', (x, y) => ((x * 5 + y * 3) % 17 === 0 ? '#ffffff' : AU[Math.min(4, Math.floor(((y - ny) / Math.max(1, footY - ny)) * 5 + Math.sin(x * 0.7) * 0.6 + 0.3))]));
    if (!back) for (const [dx, dy] of [[-12, -3], [12, -5], [-13, 6], [13, 4]]) starAt(L, cx + dx, ny + dy, 1, '#fff6c8', '#ffffff');
    else L.rect(cx - 3, ny, 7, 1, '#ffffff');
  },
});
const okey = (o) => ['head', 'eyes', 'face', 'top', 'bottom', 'suit', 'shoes', 'hand', 'back'].map((p) => o?.[p] ?? '').join(',');
export const hasOutfit = (o) => !!o && Object.values(o).some(Boolean);
// 옷 입은 그림(40×40). frame = null이면 서 있는 그림, 0~3이면 걷기 프레임. 옷이 없으면 null(부르는 쪽이 원래 그림을 쓴다).
export const dressedSprite = (name, outfit, back = false, frame = null, eyes = null, fur = null) => (STAGE_FN[name] && hasOutfit(outfit)
  ? toUrl(`dr:${name}:${back ? 1 : 0}:${frame ?? 's'}:${okey(outfit)}${eyes && !back ? ':' + eyes : ''}${fk(fur)}`, () => { const s = furize(dressed(name, outfit, back, eyes), name, fur, OX, OY); return frame == null ? s : stepOf(s, frame % 4); }) : null);
// 가구 속 작은 햄찌(소파·침대·욕조…)용 요약: 모자 색·가발 여부·안경·옷 색
const TONE = { w_cap: '#3f6fc6', w_ribbon: '#f26b9a', w_beanie: '#e0553f', w_santa: '#d33b3b', w_flower: '#f7a8c8', w_frog: '#6cc24a', w_wig_blonde: '#f4d06f', w_wig_twin: '#f58cc0', w_wig_afro: '#5a3a26', w_crown: '#f5c518',
  w_tee: '#3d5a9e', w_hoodie: '#a98ad8', w_hawaii: '#2fa7a0', w_xmas_sweater: '#c8463c', w_prison: '#4a4a4a', w_lingerie: '#f6c6d8', w_santa_suit: '#d33b3b', w_police: '#2c3e78', w_fire: '#d9a441', w_tux: '#2a2a32', w_hanbok: '#f7d65a', w_princess: '#f7a8c8',
  w_drag: '#b28dff', w_disco: '#c9cfe0', w_drag_wig: '#ff6fb5', w_tiara: '#f5c518', w_babyhat: '#ffd6e7', w_bib: '#ffffff', w_onesie: '#ffe58a',
  w_m_clock: '#e8504a', w_m_starcrown: '#f5c518', w_m_carrothat: '#f08a2c', w_m_bunny: '#f7f2ee', w_m_goldstraw: '#f2c230', w_m_harvestcrown: '#f5c518', w_m_sprout: '#6cc24a', w_m_chick: '#ffd84d', w_m_chef: '#ffffff', w_m_hardhat: '#f5c518', w_m_detective: '#a07a4e',
  w_m_moonpj: '#2f3f8f', w_m_carrotsuit: '#f08a2c', w_m_petal: '#f7a8c8', w_m_cow: '#f5f5f5', w_m_apron: '#e86a64', w_m_wizard: '#6a3fc4' };
function miniOf(o) {
  if (!hasOutfit(o)) return null;
  const cloth = TONE[o.suit ?? o.top];
  return { head: o.head && TONE[o.head] ? { id: o.head, c: TONE[o.head], wig: !!WIG[o.head] } : null, eyes: o.eyes ?? null, c: cloth ?? null, cl: cloth ? lt(cloth, 0.3) : null, cd: cloth ? dk(cloth) : null };
}
// 가구 그림 속 머리(cx, 정수리 top, 눈 픽셀들)에 모자/가발·안경을 얹는다
function acc(s, p, cx, top, eyes) {
  const m = p.m; if (!m) return;
  const h = m.head;
  if (h) {
    if (h.id === 'w_crown') s.rect(Math.round(cx - 2), top - 1, 5, 2, h.c).px([[Math.round(cx - 2), top - 2], [Math.round(cx), top - 2], [Math.round(cx + 2), top - 2]], h.c);
    else if (h.wig) s.ell(cx, top + 1.4, 4, 2.1, h.c);
    else s.ell(cx, top + 0.8, 3.5, 2, h.c);
  }
  if (m.eyes === 'w_sunglass' || m.eyes === 'w_heartglass') s.px(eyes.map(([x, y]) => [x, y]), m.eyes === 'w_sunglass' ? '#1e1e24' : '#ff5c8a');
}
export const WEAR_ART_IDS = new Set([...Object.keys(HATS), ...Object.keys(WIG), ...Object.keys(CLOTH), ...Object.keys(SHOES), ...Object.keys(HAND), 'w_sunglass', 'w_heartglass', 'w_roundglass', 'w_rainbow_glass', 'w_pacifier', 'w_wings', 'w_cape', 'w_rainbow_cape', ...Object.keys(MBACK), ...Object.keys(MEYES)]);   // economy-test: 상점의 옷마다 그림이 있는지

// 오락실 게임 그림(2026-12-08, components/ArcadeDialog.jsx): 해바라기씨·황금씨·돌·하트·해바라기
export const gameSprite = (kind) => toUrl(`game:${kind}`, () => {
  if (kind === 'seed' || kind === 'gseed') {
    // 해바라기씨: 위는 둥글고 아래로 뾰족한 물방울 + 세로 줄무늬(가로 줄을 넣으면 십자가처럼 보였다). 테두리 자리 1칸씩 비움
    const g = kind === 'gseed', s = new S(11, 15), a = g ? '#f5c518' : '#2f2a28', b = g ? '#fff3a8' : '#bdb5aa';
    s.ell(5.5, 5, 3.8, 4.2, a);
    for (let y = 6; y < 14; y++) { const hw = Math.max(0.5, 3.6 * (1 - (y - 6) / 8)); s.rect(Math.round(5.5 - hw), y, Math.max(1, Math.round(hw * 2)), 1, a); }
    s.line(4, 2, 4, 9, b).line(7, 2, 7, 9, b).line(5, 10, 5, 11, b);
    s.set(5, 2, g ? '#ffffff' : '#57504b');
    if (g) s.px([[6, 4], [6, 5]], '#ffffff');
    return s.outline(g ? '#8a6200' : '#14100e');
  }
  if (kind === 'rock') { const s = new S(14, 10); s.ell(7, 6, 6.6, 4, '#8d8a86').ell(6, 5, 4, 2.4, '#b4b0ab').px([[4, 4], [5, 4]], '#d6d2cd'); return s.outline('#3a3632'); }
  if (kind === 'heart') { const s = new S(13, 12), c = '#ff6b9d'; s.ell(4, 4, 3, 3, c).ell(9, 4, 3, 3, c); for (let y = 4; y < 11; y++) { const hw = 5.5 * (1 - (y - 4) / 7); s.rect(Math.round(6.5 - hw), y, Math.max(1, Math.round(hw * 2)), 1, c); } s.px([[3, 2], [2, 3], [3, 3]], '#ffd1e0'); return s.outline('#7a2e4a'); }
  if (kind === 'flower') { const s = new S(16, 16); for (let i = 0; i < 8; i++) { const t = (i / 8) * Math.PI * 2; s.ell(8 + Math.cos(t) * 4.6, 8 + Math.sin(t) * 4.6, 2.4, 2.4, '#f5c518'); } s.ell(8, 8, 3.4, 3.4, '#6b4423').px([[7, 7], [9, 9], [8, 6]], '#3b2614'); return s.outline('#8a6200'); }
  return new S(1, 1);
});

// 테스트용(dir-test.mjs): 방향 있는 물건마다 4방향 × (쉬는/쓰는 중) 그림이 기존 크기와 같은지
export const dirViewSizes = () => DIR_IDS.flatMap((id) => [0, 1, 2, 3].flatMap((d) => [false, true].map((busy) => { const s = viewFn(id, d)[0](1, busy, PAL.햄찌); return { id, d, busy, ok: s.w === OBJ_SIZE[id][0] && s.h === OBJ_SIZE[id][1] }; })));

// 정원 꽃 그림(lib/plantSprites.js)이 같은 도트 엔진을 쓴다
export { S as PixCanvas, toUrl as pixUrl };

// ── 햄찌 몸짓(2026-12-09, 1.0.257) ─────────────────────────────────────────────
// 진화 단계·옷·털색이 다 들어간 기본 그림(정면/뒷모습)을 칸 단위로 변형해서 만든다 — 단계마다 따로 그리지 않아도 모든 단계·옷에 그대로 맞는다.
// 캔버스 크기는 기본 그림과 같다(32×32, 옷 입으면 40×40). 좌우는 화면에서 뒤집는다(scaleX). 발(바닥) 위치는 늘 그대로.
// pose: sit 앉기 · lie 눕기 · sleep 자기 · crawl 기어가기 · stretch 기지개 · bow 인사 · jump 점프 · roll 데굴데굴 · drink 물 마시기 · poop 응가(모래 덮기)
//       yawn 하품 · scratch 귀 긁기 · groom 털 고르기 · cheek 볼에 씨앗 넣기 · surprise 깜짝 · wave 손 흔들기 · shake 몸 털기 · diag 대각선 걷기 · side 옆으로 걷기(고개 돌린 3/4 얼굴)
export const POSES = {
  sit: { n: 2, ms: 700 }, lie: { n: 2, ms: 900 }, sleep: { n: 2, ms: 1100 }, crawl: { n: 4, ms: 130 }, stretch: { n: 6, ms: 260 }, bow: { n: 4, ms: 260 },
  jump: { n: 4, ms: 170 }, roll: { n: 4, ms: 110 }, drink: { n: 4, ms: 300 }, poop: { n: 8, ms: 300 }, yawn: { n: 5, ms: 280 }, scratch: { n: 4, ms: 140 },
  groom: { n: 4, ms: 190 }, cheek: { n: 6, ms: 330 }, surprise: { n: 3, ms: 160 }, wave: { n: 4, ms: 200 }, shake: { n: 4, ms: 70 }, diag: { n: 4, ms: 150 }, side: { n: 4, ms: 150 },
  // 2차(장소별): 사다리 오르기 · 괭이질 · 물 붓기 · 덮치기(벌레) · 잡아당기기 · 번쩍 들기(수확) · 젓기(요리) · 젖 짜기
  climb: { n: 4, ms: 160 }, hoe: { n: 4, ms: 200 }, pour: { n: 2, ms: 400 }, pounce: { n: 4, ms: 140 }, tug: { n: 4, ms: 160 }, hold: { n: 3, ms: 260 }, stir: { n: 4, ms: 180 }, milk: { n: 4, ms: 220 },
};
const OUTLN = new Set([C.ink, '#2b1d22']);
function bboxOf(s) { let x0 = s.w, y0 = s.h, x1 = -1, y1 = -1; for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) if (s.get(x, y)) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return { x0, y0, x1, y1 }; }
// 바닥 가운데 기준 크기 바꾸기(가장 가까운 칸). sx·sy < 1이면 줄어든다
function scaleS(s, sx, sy) {
  const b = bboxOf(s), cx = (b.x0 + b.x1 + 1) / 2, by = b.y1 + 1, o = new S(s.w, s.h);
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { const X = Math.floor(cx + (x + 0.5 - cx) / sx), Y = Math.floor(by + (y + 0.5 - by) / sy); const c = s.get(X, Y); if (c) o.set(x, y, c); }
  return o;
}
// 가운데 기준 90°씩 돌리기 → 바닥에 붙인다
function rotS(s, q) {
  q = ((q % 4) + 4) % 4; if (!q) return s;
  const b = bboxOf(s), cx = (b.x0 + b.x1 + 1) / 2, cy = (b.y0 + b.y1 + 1) / 2, o = new S(s.w, s.h);
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
    const [sx, sy] = q === 1 ? [dy, -dx] : q === 2 ? [-dx, -dy] : [-dy, dx];
    const c = s.get(Math.floor(cx + sx), Math.floor(cy + sy)); if (c) o.set(x, y, c);
  }
  const ob = bboxOf(o); return shiftS(o, 0, b.y1 - ob.y1);
}
function shiftS(s, dx, dy) { const o = new S(s.w, s.h); for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { const c = s.get(x, y); if (c) o.set(x + dx, y + dy, c); } return o; }
// y < cut 줄을 (dx, dy)만큼 옮겨 그 아래 몸 위에 덮는다(고개 숙이기·들기)
function headShift(s, cut, dx, dy) { const o = new S(s.w, s.h); for (let y = cut; y < s.h; y++) for (let x = 0; x < s.w; x++) { const c = s.get(x, y); if (c) o.set(x, y, c); } for (let y = 0; y < cut; y++) for (let x = 0; x < s.w; x++) { const c = s.get(x, y); if (c) o.set(x + dx, y + dy, c); } return o; }
// 줄마다 가로로 밀기(몸 털기·기울이기)
function rowShift(s, fn) { const o = new S(s.w, s.h); for (let y = 0; y < s.h; y++) { const d = fn(y); for (let x = 0; x < s.w; x++) { const c = s.get(x, y); if (c) o.set(x + d, y, c); } } return o; }
// 작은 조각(앞발·씨앗·물병…)을 따로 그려 테두리 친 뒤 얹는다
function stamp(s, fn, ink = C.ink) { const L = new S(s.w, s.h); fn(L); return s.blit(L.outline(ink)); }
function posePal(name, s, ox, oy) {
  const st = DRESS[name], [ey, eh, lx, rx] = st.eye;
  const fur = s.get(lx + ox - 2, ey + oy + 1) || s.get(lx + ox - 1, ey + oy - 2) || palOf(name).b;
  const cx = (lx + rx + 2) / 2 + ox, my = ey + eh + oy + (name === '왕햄찌' || name === '전설햄찌' ? 2 : 3);
  return { fur, light: lt(fur, 0.3), cx, ey: ey + oy, lx: lx + ox, rx: rx + ox, my, neck: st.neck + oy };
}
const eyesWide = (s, P) => { for (const ex of [P.lx, P.rx]) s.rect(ex - 1, P.ey - 1, 4, 4, C.w).rect(ex, P.ey, 2, 2, C.k); return s; };
function poseOf(name, base, pose, f, ox, oy) {
  const P = posePal(name, base, ox, oy), paw = (L, x, y) => L.ell(x, y, 2.1, 1.9, P.fur).set(Math.round(x - 1), Math.round(y), lt(P.fur, 0.25));
  switch (pose) {
    case 'sit': return scaleS(base, 1.06, f ? 0.87 : 0.88 + 0.0);
    case 'lie': case 'sleep': { const o = rotS(scaleS(base, 1, 0.92), 3); return f ? scaleS(o, 1.02, 0.95) : o; }
    case 'crawl': return stepOf(rowShift(scaleS(base, 1.14, 0.72), (y) => (y < P.neck * 0.8 && f % 2 ? 1 : 0)), f);
    case 'stretch': {
      const k = [0, 1, 2, 2, 1, 0][f], o = scaleS(base, 1 - k * 0.05, 1 + k * 0.08);
      if (!k) return o;
      const b = bboxOf(o);
      return stamp(o, (L) => { const ty = b.y0 + 2 - k * 2; for (const [ax, bx] of [[P.cx - 7 + k, P.cx - 7], [P.cx + 6 - k, P.cx + 6]]) { L.line(ax, ty + 1, bx, b.y0 + 7, P.fur).line(ax + 1, ty + 1, bx + 1, b.y0 + 7, P.fur); paw(L, ax + 0.5, ty); } });
    }
    case 'bow': return headShift(base, P.neck, 0, [0, 2, 4, 2][f]);
    case 'jump': return scaleS(base, [1.1, 0.93, 1, 1.08][f], [0.82, 1.1, 1.02, 0.88][f]);
    case 'roll': return rotS(scaleS(base, 0.92, 0.86), f);
    case 'drink': {
      const o = headShift(base, P.neck, 1, f % 2 ? -1 : 0), bx = Math.min(o.w - 6, P.rx + 6);
      return stamp(o, (L) => { L.rect(bx, 1, 5, 11, '#cfe9fb').rect(bx, 5 + (f >> 1), 5, 7 - (f >> 1), '#7fb6e6').rect(bx, 0, 5, 2, '#e05b52').line(bx, 11, P.cx + 3, P.my - 2, '#9aa3ad'); if (f % 2) L.set(bx + 2, 4 + (f >> 1), C.w); });
    }
    case 'poop': {
      const o = scaleS(base, 1.06, f < 2 ? 0.86 : 0.83), b = bboxOf(o);
      const sh = f === 2 ? rowShift(o, () => 1) : f === 3 ? rowShift(o, () => -1) : o;
      if (f < 4) return sh;
      const px = Math.max(1, b.x0 - 1), py = b.y1 - 2, n = f >= 7 ? 0 : f >= 6 ? 1 : 2;   // 응가 → 모래로 덮기(점점 작아짐)
      const out = stamp(sh, (L) => { if (n >= 1) L.ell(px + 2, py + 1, n > 1 ? 2.4 : 1.6, n > 1 ? 1.6 : 1, '#8a5a32').set(px + 1, py, '#b07a4a'); });
      if (f >= 5) out.px([[px, b.y1], [px + 3, b.y1 - 1], [px + 5, b.y1]], '#e2b37c');
      return out;
    }
    case 'yawn': { const r = [0, 1.2, 2.2, 2.2, 1][f]; return r ? stamp(base, (L) => L.ell(P.cx, P.my, r * 0.9, r, '#7a2e4a').set(Math.round(P.cx), Math.round(P.my + r - 0.5), C.pink)) : base; }
    case 'scratch': { const o = scaleS(base, 1.04, 0.92), b = bboxOf(o); return stamp(o, (L) => paw(L, P.lx - 2 + (f % 2), b.y0 + 3 + (f % 2))); }
    case 'groom': return stamp(base, (L) => { const d = f % 2 ? 1 : -1; paw(L, P.lx - 1, P.my - 1 + d); paw(L, P.rx + 2, P.my - 1 - d); });
    case 'cheek': {
      if (f < 2) return stamp(base, (L) => L.ell(P.cx, P.my + (f ? 0 : 2), 1.6, 1.1, '#9c6a3c').set(Math.round(P.cx), Math.round(P.my), '#c9925a'));
      const r = f === 2 ? 2.2 : 2.8;
      return stamp(base, (L) => { L.ell(P.lx - 2, P.my, r, r * 0.85, P.light).ell(P.rx + 3, P.my, r, r * 0.85, P.light); if (f % 2) L.px([[P.lx - 2, P.my], [P.rx + 3, P.my]], lt(P.light, 0.3)); });
    }
    case 'surprise': return eyesWide(scaleS(base, f === 1 ? 0.94 : 1, f === 1 ? 1.12 : 1), P);
    case 'wave': { const b = bboxOf(base); return stamp(base, (L) => { const x = Math.min(base.w - 3, b.x1 + 1), y = P.neck - 2 - (f % 2) * 3; paw(L, x, y); L.line(x - 1, y + 1, b.x1 - 2, P.neck + 1, P.fur); }); }
    case 'shake': { const o = rowShift(base, (y) => ((y >> 1) + f) % 2 ? 1 : -1), b = bboxOf(o); return o.px(f % 2 ? [[b.x0 - 2, b.y0 + 4], [b.x1 + 2, b.y0 + 8], [b.x0 - 1, b.y1 - 6]] : [[b.x1 + 1, b.y0 + 3], [b.x0 - 2, b.y0 + 9], [b.x1 + 2, b.y1 - 5]], '#7fb6e6'); }
    case 'diag': return stepOf(rowShift(base, (y) => (y < P.neck ? 2 : y < P.neck + 6 ? 1 : 0)), f);
    case 'side': {   // 고개를 옆으로 돌린 모습(3/4): 두 눈·볼·주둥이를 앞으로 2칸 옮기고(빈 자리는 털색), 머리를 앞으로 내민 뒤 폭을 줄인다
      const o = new S(base.w, base.h); o.blit(base);
      const x0 = P.lx - 3, x1 = P.rx + 4, y0 = P.ey - 1, y1 = P.my + 2, keep = (c) => !c || c === P.fur || OUTLN.has(c);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (!keep(base.get(x, y))) o.set(x, y, P.fur);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const c = base.get(x, y); if (!keep(c) && !OUTLN.has(o.get(x + 2, y)) && o.get(x + 2, y)) o.set(x + 2, y, c); }
      return stepOf(scaleS(rowShift(o, (y) => (y < P.neck ? 2 : y < P.neck + 5 ? 1 : 0)), 0.86, 1), f);
    }
    case 'climb': {   // 뒷모습으로 팔 하나씩 머리 위 가로대로, 반대쪽 발 들기
      const o = stepOf(base, f % 2 ? 1 : 3), b = bboxOf(o), up = f % 2 ? -1 : 1;
      return stamp(o, (L) => {
        for (const [x, hi] of [[b.x0 + 3, up < 0], [b.x1 - 3, up > 0]]) { const y = hi ? b.y0 - 3 : b.y0 + 3; L.line(x, y + 1, x, b.y0 + 9, P.fur).line(x + (x < P.cx ? 1 : -1), y + 1, x + (x < P.cx ? 1 : -1), b.y0 + 9, P.fur); paw(L, x + (x < P.cx ? 0.5 : -0.5), y); }
      });
    }
    case 'hoe': {   // 괭이를 들었다 내리찍기: 0 들기 1 머리 위 2 내리찍기 3 흙 튐
      const o = headShift(base, P.neck, f >= 2 ? 1 : 0, f === 2 ? 2 : f === 3 ? 1 : 0), b = bboxOf(o);
      return stamp(o, (L) => {
        const hx = b.x1 - 1, hy = P.neck;
        const [tx, ty] = f === 0 ? [hx + 4, b.y0 + 3] : f === 1 ? [hx + 1, b.y0 - 2] : [hx + 6, b.y1 - 1];
        L.line(hx, hy, tx, ty, '#a0703c'); L.rect(tx - 1, ty - (f >= 2 ? 0 : 1), 3, 2, '#9aa3ad'); paw(L, hx, hy);
        if (f === 3) L.px([[tx - 2, ty - 3], [tx + 2, ty - 4], [tx + 3, ty - 2]], '#8a5a32');
      });
    }
    case 'pour': return headShift(rowShift(base, (y) => (y < P.neck ? 2 : y < P.neck + 4 ? 1 : 0)), P.neck, 0, f ? 1 : 0);
    case 'pounce': {   // 몸을 낮췄다가 앞으로 쭉
      if (f < 2) return scaleS(rowShift(base, () => (f ? 1 : 0)), 1.1, f ? 0.78 : 0.84);
      const o = rowShift(scaleS(base, 1.22, 0.7), (y) => (y < P.neck ? 3 : 2)), b = bboxOf(o);
      return stamp(o, (L) => { paw(L, b.x1 + 1, b.y1 - 2); paw(L, b.x1, b.y1 - 5); });
    }
    case 'tug': {   // 뒤로 젖히며 앞쪽 줄기를 당긴다
      const k = f % 2, o = rowShift(base, (y) => (y < P.neck ? -1 - k : y < P.neck + 5 ? -k : 0)), b = bboxOf(o);
      return stamp(o, (L) => { const y = P.neck + 2; L.line(b.x1 - 4, y, b.x1 + 1, y + 1, P.fur); paw(L, b.x1 + 1, y + 1); });
    }
    case 'hold': {   // 두 팔 번쩍
      const o = f === 0 ? scaleS(base, 1.04, 0.92) : scaleS(base, 0.97, f === 1 ? 1.06 : 1.03), b = bboxOf(o);
      if (!f) return o;
      return stamp(o, (L) => { for (const x of [P.cx - 6, P.cx + 5]) { L.line(x, b.y0 + 1, x, b.y0 + 7, P.fur); paw(L, x, b.y0); } });
    }
    case 'stir': {   // 국자를 원 그리며 젓기
      const b = bboxOf(base), a = (f / 4) * Math.PI * 2, x = b.x1 + 1 + Math.round(Math.cos(a) * 2), y = P.neck + 3 + Math.round(Math.sin(a));
      return stamp(base, (L) => { L.line(x, y, x + 3, y + 5, '#9aa3ad').ell(x + 3, y + 6, 1.3, 1, '#9aa3ad'); paw(L, x, y); });
    }
    case 'milk': {   // 앉아서 양동이에 젖 짜기
      const o = scaleS(base, 1.06, 0.86), b = bboxOf(o), bx = Math.min(o.w - 7, b.x1 + 1), by = b.y1 - 5;
      return stamp(o, (L) => { L.rect(bx, by, 6, 5, '#b8c2cc').rect(bx, by, 6, 1, '#e6ecf1').rect(bx + 1, by + 1, 4, 1, C.w); paw(L, bx - 1, by - 2 + (f % 2)); paw(L, bx + 2, by - 2 + ((f + 1) % 2)); if (f % 2) L.px([[bx + 2, by - 1]], C.w); });
    }
    default: return base;
  }
}
// 몸짓 그림 URL. outfit이 있으면 옷 입은 그림(40×40)에서, 아니면 단계 그림(32×32)에서. eyes: 'blink' | 'sleepy' | null
export const poseSprite = (name, pose, frame = 0, { outfit = null, fur = null, eyes = null, back = false } = {}) => {
  if (!STAGE_FN[name] || !POSES[pose]) return null;
  const n = POSES[pose].n, f = ((frame % n) + n) % n, dr = hasOutfit(outfit);
  const ey = pose === 'sleep' || pose === 'groom' || pose === 'scratch' ? 'blink' : pose === 'lie' || pose === 'yawn' ? (pose === 'yawn' && f === 0 ? eyes : 'blink') : pose === 'poop' && f >= 1 && f <= 3 ? 'blink' : pose === 'surprise' ? null : eyes;
  const bk = pose === 'climb' || (back && (pose === 'diag' || pose === 'crawl'));
  return toUrl(`pose:${name}:${pose}:${f}:${bk ? 1 : 0}:${dr ? okey(outfit) : ''}${ey ? ':' + ey : ''}${fk(fur)}`, () => {
    const base = dr ? furize(dressed(name, outfit, bk, bk ? null : ey), name, fur, OX, OY) : furize(bk ? backOf(name, STAGE_FN[name]()) : eyesOf(STAGE_FN[name](), name, ey), name, fur);
    return poseOf(name, base, pose, f, dr ? OX : 0, dr ? OY : 0);
  });
};
