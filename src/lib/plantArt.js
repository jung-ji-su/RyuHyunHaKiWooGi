// 정원 꽃·화분 도트 그림(2026-12-09) — 도트 엔진(S)을 받아 그리는 순수 그림 모음. 다른 모듈을 import하지 않는다
// (pixelSprites가 미니룸 화분을 그릴 때 이걸 쓰고, plantSprites가 정원 그림을 낼 때도 이걸 쓴다 → 순환 import 방지).
// 꽃 24×32, 맨 아래 줄이 흙 높이. 단계 0 씨앗 · 1 싹 · 2 봉오리 · 3 꽃, 시든 모습(dry)·죽은 모습(dead)·황금꽃(gold), 식인괴물꽃 입 벌리기 프레임.
export function plantKit(S) {
const W = 24, H = 32, CX = 12, GY = 31;
const C = {
  ink: '#3a2618', w: '#ffffff', soil: '#8a5a3b', soilD: '#6b4429', seed: '#e9d3a2',
  g: '#5cb85c', gD: '#3e8e41', gL: '#3fa34d', stem: '#4fa04a',
  ylw: '#ffd23f', ylwD: '#f2a516', brn: '#7a4a22', brnD: '#523014',
  pink: '#ff6f91', pinkD: '#d94a6f', pinkL: '#ffb3c6',
  red: '#e0344b', redD: '#9e1b2c', redL: '#ff8a97',
  ban: '#ffe14d', banD: '#d9b21c', banF: '#7a2f5a', trunk: '#8fbf5a', trunkD: '#6b9a3e',
  cac: '#5fae5a', cacD: '#3f8a3e', spine: '#f3fbe6',
  pu: '#8b3fb0', puD: '#5f2780', puL: '#b77ad6', lip: '#b6e85a', mouth: '#ff5f7e', tongue: '#ff9ab0', dark: '#3b1030',
  wcan: '#7fb6e6', wcanD: '#4f86b8', wcanL: '#cfe6fb',
};
const RB = ['#ff5a5a', '#ff9f3a', '#ffd23f', '#5cc85c', '#4fa3ff', '#a06cff'];

const leaf = (s, cx, cy, rx = 2.6, ry = 1.4, c = C.g) => s.ell(cx, cy, rx, ry, c);
const bigLeaf = (s, x0, y0, x1, y1, c) => { for (let k = 0; k <= 10; k++) { const t = k / 10; s.ell(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * 2, 0.8 + 1.6 * Math.sin(t * Math.PI), 0.8 + 1.6 * Math.sin(t * Math.PI), c); } return s; };
const blossom = (s, x, y) => s.px([[x, y - 1], [x - 1, y], [x + 1, y], [x, y + 1]], C.w).set(x, y, C.ylw);
const stem = (s, y0, w = 1, c = C.stem, x = CX) => s.rect(x - (w > 1 ? 1 : 0), y0, w, GY - y0 + 1, c);
const mound = (s, c = C.seed) => { s.ell(CX, GY + 0.5, 5, 2.2, C.soil).ell(CX, GY - 0.6, 3.2, 1.2, C.soilD); s.px([[CX - 1, GY - 2], [CX, GY - 2], [CX, GY - 3]], c); return s; };

// ── 씨앗(단계 0) — 흙 무더기 + 씨앗 하나(씨앗마다 색) ──
const SEED_COLOR = { sunflower: '#3b2d22', tulip: '#c98b52', clover: '#b9d77a', cactus: '#d8c27a', rose: '#a55a3a', strawberry: '#ffd23f', banana: '#5a4030', monster: '#8b3fb0', rainbow: '#ff6fd1' };

// ── 싹(단계 1) ──
function sprout(id) {
  const s = new S(W, H);
  if (id === 'cactus') { s.rect(CX - 1, GY - 5, 3, 6, C.cac).ell(CX, GY - 5, 1.6, 1.2, C.cac); s.px([[CX - 2, GY - 3], [CX + 2, GY - 4]], C.spine); return s.outline(C.ink); }
  if (id === 'clover') { stem(s, GY - 4); leaf(s, CX - 2, GY - 5, 1.6, 1.4); leaf(s, CX + 2, GY - 5, 1.6, 1.4); leaf(s, CX, GY - 7, 1.4, 1.6); return s.outline(C.ink).rim(C.g, C.gD); }
  if (id === 'banana') { s.rect(CX - 1, GY - 6, 2, 7, C.trunk); leaf(s, CX + 3, GY - 8, 3.2, 1.3); leaf(s, CX - 2, GY - 9, 2.2, 1.6, C.gL); return s.outline(C.ink).rim(C.g, C.gD); }
  if (id === 'monster') { s.line(CX, GY, CX + 1, GY - 4, C.puD).line(CX + 1, GY - 4, CX, GY - 6, C.puD); leaf(s, CX - 3, GY - 4, 2.4, 1.2, C.gD); leaf(s, CX + 3, GY - 6, 2.2, 1.2, C.gD); s.set(CX, GY - 7, C.pu); return s.outline(C.ink); }
  stem(s, GY - 5);
  leaf(s, CX - 3, GY - 5, 2.8, 1.4); leaf(s, CX + 3, GY - 6, 2.8, 1.4, C.gL);
  return s.outline(C.ink).rim(C.g, C.gD);
}

// ── 봉오리(단계 2) ──
function bud(id) {
  const s = new S(W, H);
  switch (id) {
    case 'sunflower': stem(s, 9, 2); leaf(s, 7, 22, 3.6, 1.8); leaf(s, 17, 18, 3.6, 1.8, C.gL); s.ell(CX, 8, 3.6, 3.2, C.g).px([[CX - 1, 5], [CX + 1, 5], [CX, 4]], C.ylw); break;
    case 'tulip': stem(s, 12); leaf(s, 8, 25, 1.8, 5); leaf(s, 16, 23, 1.6, 4.5, C.gL); s.ell(CX, 10, 2.6, 3.6, C.pink).px([[CX, 7]], C.pinkL); break;
    case 'clover': for (const [dx, dy] of [[-4, -6], [4, -5], [0, -10]]) { s.line(CX, GY, CX + dx, GY + dy + 2, C.stem); leaf(s, CX + dx - 1, GY + dy, 1.6, 1.5); leaf(s, CX + dx + 1, GY + dy, 1.6, 1.5); leaf(s, CX + dx, GY + dy - 1.5, 1.5, 1.6); } break;
    case 'cactus': s.rect(9, 13, 7, 19, C.cac).ell(12.5, 13, 3.5, 3, C.cac).rect(5, 19, 3, 4, C.cac).rect(5, 22, 5, 2, C.cac); s.ell(12.5, 9.5, 2, 1.6, C.pinkD); s.px([[10, 16], [14, 18], [11, 22], [14, 26], [10, 28], [6, 20]], C.spine); break;
    case 'rose': stem(s, 10); s.px([[CX - 1, 18], [CX + 1, 24], [CX - 1, 27]], C.redD); leaf(s, 8, 20, 3, 1.5); leaf(s, 16, 16, 3, 1.5, C.gL); s.ell(CX, 9, 2.4, 3.2, C.red).px([[CX - 2, 11], [CX + 2, 11], [CX, 12]], C.g); break;
    case 'strawberry': s.ell(CX, 25, 8, 5, C.g).ell(CX - 4, 23, 3.5, 2.5, C.gL).ell(CX + 4, 22, 3.2, 2.4, C.g); for (const [x, y] of [[5, 22], [19, 23], [12, 20], [9, 26]]) blossom(s, x, y); break;
    case 'banana': s.rect(10, 14, 4, 18, C.trunk).px([[11, 18], [12, 22], [11, 26]], C.trunkD); bigLeaf(s, 12, 14, 2, 11, C.g); bigLeaf(s, 12, 14, 22, 10, C.gL); bigLeaf(s, 12, 13, 10, 3, C.g); s.ell(15, 19, 1.8, 2.6, C.banF); break;
    case 'monster': s.line(CX, GY, CX - 2, 24, C.puD).line(CX - 2, 24, CX + 1, 18, C.puD).line(CX + 1, 18, CX, 15, C.puD); leaf(s, 7, 26, 3.4, 1.5, C.gD); leaf(s, 17, 22, 3.2, 1.5, C.gD);
      s.ell(CX, 10, 4.5, 5.5, C.pu).ell(CX - 1, 8, 1.8, 2, C.puL); s.line(CX - 3, 12, CX + 3, 12, C.dark); s.px([[CX - 2, 13], [CX, 13], [CX + 2, 13]], C.w); s.ell(CX + 1, 7, 1.5, 1.5, C.w).set(CX + 1, 7, C.dark); break;
    case 'rainbow': stem(s, 11); leaf(s, 8, 21, 3, 1.5); leaf(s, 16, 17, 3, 1.5, C.gL); s.ell(CX, 9, 2.8, 3.4, C.g); RB.forEach((c, i) => s.set(CX - 2 + (i % 5), 6 + (i > 4 ? 1 : 0), c)); break;
    default: stem(s, 12); s.ell(CX, 10, 2.5, 3, C.g);
  }
  return s.outline(C.ink).rim(C.g, C.gD);
}

// ── 꽃(단계 3) ── f = 프레임(식인괴물꽃 입 0 닫힘 · 1 벌림 · 2 와앙)
function bloom(id, f = 0) {
  const s = new S(W, H);
  switch (id) {
    case 'sunflower': {
      stem(s, 12, 2); leaf(s, 7, 23, 3.8, 1.8); leaf(s, 17, 19, 3.8, 1.8, C.gL);
      for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; s.ell(CX + Math.cos(a) * 5.4, 9 + Math.sin(a) * 5.4, 2, 2, k % 2 ? C.ylw : C.ylwD); }
      s.ell(CX, 9, 4, 4, C.brn); s.px([[10, 8], [12, 7], [14, 9], [11, 10], [13, 11], [12, 9]], C.brnD).set(11, 7, '#9a6a3a');
      return s.outline(C.ink).rim(C.g, C.gD);
    }
    case 'tulip':
      stem(s, 13); leaf(s, 8, 25, 1.9, 5.5); leaf(s, 16, 23, 1.7, 5, C.gL);
      s.ell(CX, 11, 4.6, 4.2, C.pink).rect(CX - 4, 5, 9, 6, C.pink); s.px([[CX - 2, 5], [CX + 2, 5]], 0).px([[CX - 1, 6], [CX + 1, 6]], C.pinkD);
      s.line(CX, 6, CX, 13, C.pinkD).px([[CX - 3, 7], [CX - 3, 8]], C.pinkL);
      return s.outline(C.ink).rim(C.g, C.gD).rim(C.pink, C.pinkD);
    case 'clover':
      for (const [dx, dy] of [[-5, -7], [5, -6], [0, -12]]) s.line(CX, GY, CX + dx, GY + dy + 2, C.stem);
      for (const [x, y] of [[CX - 5, GY - 7], [CX + 5, GY - 6]]) { leaf(s, x - 1, y, 1.6, 1.5); leaf(s, x + 1, y, 1.6, 1.5); leaf(s, x, y - 1.5, 1.5, 1.6); }
      { const x = CX, y = 13; for (const [dx, dy] of [[-2.4, -2.4], [2.4, -2.4], [-2.4, 2.4], [2.4, 2.4]]) s.ell(x + dx, y + dy, 2.6, 2.6, C.g); s.ell(x, y, 1.2, 1.2, C.gD); s.px([[x - 3, y - 3], [x + 2, y - 3]], C.gL); }
      s.px([[19, 6], [18, 7], [20, 7], [19, 8]], C.ylw);
      return s.outline(C.ink).rim(C.g, C.gD);
    case 'cactus':
      s.rect(9, 11, 7, 21, C.cac).ell(12.5, 11, 3.5, 3, C.cac).rect(4, 16, 3, 7, C.cac).rect(4, 21, 6, 2, C.cac).rect(17, 19, 3, 5, C.cac).rect(15, 22, 5, 2, C.cac);
      s.px([[10, 14], [14, 16], [11, 20], [14, 24], [10, 27], [5, 18], [18, 21], [13, 29]], C.spine);
      for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2 - Math.PI / 2; s.ell(12.5 + Math.cos(a) * 2.3, 6.5 + Math.sin(a) * 2, 1.6, 1.6, C.pink); }
      s.ell(12.5, 6.5, 1.1, 1.1, C.ylw);
      return s.outline(C.ink).rim(C.cac, C.cacD);
    case 'rose':
      stem(s, 12); s.px([[CX - 1, 18], [CX + 1, 24], [CX - 1, 27]], C.redD); leaf(s, 8, 20, 3.2, 1.6); leaf(s, 16, 16, 3.2, 1.6, C.gL);
      s.ell(CX, 9, 5.2, 4.8, C.red);
      s.px([[CX - 1, 7], [CX, 7], [CX + 1, 8], [CX + 1, 9], [CX, 10], [CX - 1, 10], [CX - 2, 9], [CX - 3, 8], [CX - 3, 11], [CX + 3, 6], [CX + 3, 11], [CX - 1, 12], [CX + 2, 12]], C.redD);
      s.px([[CX - 3, 6], [CX - 2, 5], [CX + 1, 5]], C.redL);
      s.px([[CX - 3, 13], [CX + 3, 13], [CX, 14]], C.g);
      return s.outline(C.ink).rim(C.g, C.gD);
    case 'strawberry':
      s.ell(CX, 24, 9, 5.5, C.g).ell(CX - 4, 22, 4, 2.8, C.gL).ell(CX + 4, 21, 3.6, 2.6, C.g);
      for (const [x, y] of [[6, 26], [17, 27], [12, 20], [9, 18]]) { s.ell(x, y, 2.2, 2.6, C.red).px([[x - 1, y], [x + 1, y + 1], [x, y + 2]], C.ylw).px([[x - 1, y - 2], [x, y - 3], [x + 1, y - 2]], C.gD); }
      blossom(s, 19, 19);
      return s.outline(C.ink).rim(C.g, C.gD);
    case 'banana':
      s.rect(10, 13, 4, 19, C.trunk).px([[11, 17], [12, 21], [11, 25], [12, 28]], C.trunkD);
      bigLeaf(s, 12, 13, 1, 10, C.g); bigLeaf(s, 12, 13, 23, 9, C.gL); bigLeaf(s, 12, 12, 8, 2, C.g); bigLeaf(s, 12, 12, 17, 2, C.gL);
      for (const [x, y] of [[15, 15], [17, 16], [16, 18], [18, 18], [15, 20]]) s.ell(x, y, 2.2, 1.2, C.ban).set(x + 2, y, C.banD);
      s.ell(15, 24, 1.6, 2.4, C.banF);
      return s.outline(C.ink).rim(C.g, C.gD).rim(C.ban, C.banD);
    case 'monster': {
      s.line(CX, GY, CX - 2, 25, C.puD).line(CX - 2, 25, CX + 1, 20, C.puD).line(CX + 1, 20, CX, 16, C.puD).line(CX + 1, GY, CX - 1, 25, C.puD);
      leaf(s, 6, 27, 3.8, 1.6, C.gD); leaf(s, 18, 23, 3.6, 1.6, C.gD);
      if (f === 0) {   // 입 다물고 히죽
        s.ell(CX, 10, 7, 5.6, C.pu).ell(CX - 2, 7.5, 2.5, 1.8, C.puL);
        for (let x = CX - 6; x <= CX + 6; x++) s.set(x, 11, C.lip);
        for (let x = CX - 5; x <= CX + 5; x += 2) s.set(x, 12, C.w);
        s.px([[CX - 3, 14], [CX + 3, 13], [CX + 1, 15]], C.puD);
      } else {   // 입 벌림(1) / 와앙(2) — 위턱이 더 들린다
        const up = f === 2 ? 2 : 0;
        s.ell(CX, 6 - up, 7, 4.2, C.pu).ell(CX, 16, 6.5, 3.6, C.pu);
        s.ell(CX, 11 - up / 2, 5.6, 3.6 + up / 2, C.mouth).ell(CX, 13, 2.6, 1.4, C.tongue);
        for (let x = CX - 5; x <= CX + 5; x++) { s.set(x, 9 - up, C.lip); s.set(x, 14, C.lip); }
        for (let x = CX - 4; x <= CX + 4; x += 2) { s.set(x, 10 - up, C.w); s.set(x + 1, 13, C.w); }
        s.ell(CX - 2, 4 - up, 2.2, 1.4, C.puL);
      }
      const ey = f === 0 ? 5 : 3 - (f === 2 ? 2 : 0);   // 머리 위 두 눈(심술)
      for (const x of [CX - 3, CX + 3]) s.ell(x, ey, 1.7, 1.7, C.w).set(x, ey, C.dark);
      s.px([[CX - 5, ey - 2], [CX - 4, ey - 2], [CX + 4, ey - 2], [CX + 5, ey - 2]], C.dark);
      return s.outline(C.ink).rim(C.pu, C.puD);
    }
    case 'rainbow':
      stem(s, 13); leaf(s, 8, 22, 3.2, 1.6); leaf(s, 16, 18, 3.2, 1.6, C.gL);
      RB.forEach((c, k) => { const a = (k / RB.length) * Math.PI * 2 - Math.PI / 2; s.ell(CX + Math.cos(a) * 4.6, 9 + Math.sin(a) * 4.6, 2.5, 2.5, c); });
      s.ell(CX, 9, 2.3, 2.3, C.w).ell(CX, 9, 1.1, 1.1, C.ylw);
      s.px([[3, 4], [21, 6], [19, 15]], C.w).px([[2, 4], [4, 4], [3, 3], [3, 5]], '#fff7b0');
      return s.outline(C.ink).rim(C.g, C.gD);
    default: return s;
  }
}

// 시든 모습 — 초록은 누렇게, 꽃잎은 빛바래게, 윗부분이 한 칸 처진다
const hex = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const toHex = (r, g, b) => '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
function dryOf(s) {
  const o = new S(s.w, s.h);
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
    let c = s.get(x, y); if (!c) continue;
    if (c !== C.ink && c !== C.soil && c !== C.soilD) {
      const [r, g, b] = hex(c), l = 0.3 * r + 0.59 * g + 0.11 * b, green = g > r && g > b;
      c = green ? toHex(l * 0.95 + 40, l * 0.85 + 20, l * 0.4) : toHex(r * 0.55 + l * 0.25, g * 0.55 + l * 0.2, b * 0.5 + l * 0.15);
    }
    o.set(x, y < s.h - 6 ? y + 1 : y, c);
  }
  return o;
}

const make = (id, stage, f) => (stage <= 0 ? mound(new S(W, H), SEED_COLOR[id]).outline(C.ink) : stage === 1 ? sprout(id) : stage === 2 ? bud(id) : bloom(id, f));

// ── 2차(2026-12-09): 교배 품종 · 죽은 꽃 · 황금꽃 · 벌레·잡초 · 손님 · 요정 · 정원 꾸미기 · 화분 ──
Object.assign(SEED_COLOR, { heartbloom: '#ff4f8b', sunspike: '#ffb02e', luckyberry: '#7ed957', bananamon: '#c9a227' });
const HYB = {
  heartbloom: (f) => {
    const s = new S(W, H);
    stem(s, 14); leaf(s, 8, 24, 3, 1.5); leaf(s, 16, 20, 3, 1.5, C.gL);
    s.ell(CX - 2.6, 8, 3.4, 3.4, C.pink).ell(CX + 2.6, 8, 3.4, 3.4, C.pink);
    for (let y = 9; y <= 15; y++) { const hw = Math.max(0, 5.8 - (y - 9) * 0.95); for (let x = Math.round(CX - hw); x <= Math.round(CX + hw); x++) s.set(x, y, C.pink); }
    s.px([[CX - 4, 6], [CX - 3, 5], [CX + 2, 5]], C.pinkL).px([[CX, 10], [CX - 1, 9], [CX + 1, 9], [CX, 11]], C.red);
    if (f % 2) s.px([[3, 5], [2, 6], [4, 6], [3, 7], [20, 9], [21, 10], [19, 10], [20, 11]], C.pinkL);
    return s.outline(C.ink).rim(C.g, C.gD).rim(C.pink, C.pinkD);
  },
  sunspike: () => {
    const s = new S(W, H);
    s.rect(9, 13, 7, 19, C.cac).ell(12.5, 13, 3.5, 3, C.cac).rect(4, 18, 3, 6, C.cac).rect(4, 22, 6, 2, C.cac).rect(17, 20, 3, 5, C.cac).rect(15, 23, 5, 2, C.cac);
    s.px([[10, 16], [14, 18], [11, 22], [14, 25], [10, 28], [5, 20], [18, 22]], C.spine);
    for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; s.ell(12.5 + Math.cos(a) * 4, 7 + Math.sin(a) * 4, 1.8, 1.8, k % 2 ? C.ylw : C.ylwD); }
    s.ell(12.5, 7, 2.6, 2.6, C.brn).px([[12, 6], [13, 8]], C.brnD);
    return s.outline(C.ink).rim(C.cac, C.cacD);
  },
  luckyberry: () => {
    const s = new S(W, H);
    for (const [dx, dy] of [[-5, -7], [5, -6]]) s.line(CX, GY, CX + dx, GY + dy + 2, C.stem);
    s.line(CX, GY, CX, 16, C.stem);
    for (const [x, y] of [[CX - 5, GY - 7], [CX + 5, GY - 6]]) { leaf(s, x - 1, y, 1.6, 1.5); leaf(s, x + 1, y, 1.6, 1.5); leaf(s, x, y - 1.5, 1.5, 1.6); }
    for (const [dx, dy] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) { const x = CX + dx, y = 12 + dy; s.ell(x, y, 2.6, 2.8, C.red).px([[x - 1, y], [x + 1, y + 1], [x, y - 1]], C.ylw); }
    s.ell(CX, 12, 1.4, 1.4, C.gD).px([[CX - 1, 7], [CX + 1, 7], [CX, 6]], C.g);
    return s.outline(C.ink).rim(C.g, C.gD).rim(C.red, C.redD);
  },
  bananamon: (f) => {
    const s = new S(W, H), j = f % 2;
    s.rect(10, 13, 4, 19, C.trunk).px([[11, 17], [12, 21], [11, 25]], C.trunkD);
    bigLeaf(s, 12, 13, 1, 10, C.gD); bigLeaf(s, 12, 13, 23, 9, C.gD); bigLeaf(s, 12, 12, 9, 2, C.g);
    for (const [x, y] of [[15, 14], [18, 16], [15, 19]]) { const yy = y - (j && x === 18 ? 1 : 0); s.ell(x, yy, 2.8, 1.6, C.ban).set(x + 2, yy, C.banD).set(x - 1, yy - 1, C.w).set(x - 1, yy, C.dark); }
    s.px([[19, 21], [20, 21], [21, 20]], C.pu).ell(15, 24, 1.6, 2.4, C.pu);
    return s.outline(C.ink).rim(C.g, C.gD).rim(C.ban, C.banD);
  },
};
const make2 = (id, stage, f = 0) => (stage === 3 && HYB[id] ? HYB[id](f) : make(id, stage, f));

const lum = (c) => { const [r, g, b] = hex(c); return 0.3 * r + 0.59 * g + 0.11 * b; };
const keep = (c) => c === C.ink || c === C.soil || c === C.soilD;
// 죽은 꽃 — 전부 갈색 잿빛, 위가 두 칸 처진다
function deadOf(s) {
  const o = new S(s.w, s.h);
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
    let c = s.get(x, y); if (!c) continue;
    if (!keep(c)) { const l = lum(c); c = toHex(l * 0.42 + 68, l * 0.36 + 52, l * 0.28 + 38); }
    o.set(x, y < s.h - 8 ? y + 2 : y, c);
  }
  return o;
}
// 황금꽃 — 꽃·열매만 금빛(줄기·잎은 그대로)
function goldOf(s) {
  const o = new S(s.w, s.h);
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
    let c = s.get(x, y); if (!c) continue;
    if (!keep(c)) { const [r, g, b] = hex(c), l = lum(c); if (!(g > r && g > b)) c = l < 80 ? '#a8740f' : l < 140 ? '#e0a81c' : l < 200 ? '#f7d24a' : '#fff3a6'; }
    o.set(x, y, c);
  }
  return o;
}
// 한 장 그림 → 상태(시듦·죽음·황금)
const variant = (id, stage, { dry = false, dead = false, gold = false, frame = 0 } = {}) => {
  const s = make2(id, stage, frame);
  return dead ? deadOf(s) : gold && stage === 3 ? goldOf(s) : dry && stage < 3 ? dryOf(s) : s;
};

// 벌레(애벌레) 12×7 — 2프레임 꿈틀
const bug = (f) => {
  const s = new S(12, 7), up = f % 2;
  [[2, 4], [4.5, 4 - up], [7, 4]].forEach(([x, y], k) => s.ell(x, y, 1.9, 1.8, k % 2 ? '#7ed957' : '#5cb85c'));
  s.ell(9.6, 3.6, 1.9, 1.9, '#ff6b6b').set(10, 3, C.w).set(10, 4, C.ink).px([[9, 1], [11, 1]], C.ink);
  s.px([[2, 6], [4, 6], [7, 6]], C.gD);
  return s.outline(C.ink);
};
// 잡초 12×12 — 2프레임 흔들
const weed = (f) => {
  const s = new S(12, 12), d = f % 2;
  for (const [x, y] of [[1 + d, 3], [4, 1], [8 + d, 1], [11, 4]]) { s.line(6, 11, x, y, '#3e7d2c').line(6, 11, x + (x < 6 ? 1 : -1), y + 1, '#4f9a3a'); }
  s.ell(6, 10.5, 3, 1.2, '#3e7d2c');
  s.px([[1 + d, 2], [8 + d, 0]], '#c48bf0').px([[4, 0]], '#ffd23f');
  return s.outline(C.ink);
};
// 손님: 나비 12×10 · 꿀벌 11×9 · 달팽이 14×9 (2프레임)
const guestArt = {
  butterfly: (f) => {
    const s = new S(12, 10), o = f % 2 ? 1.6 : 3;
    s.ell(6 - o * 0.9, 3.4, o, 2.8, '#ff9ad5').ell(6 + o * 0.9, 3.4, o, 2.8, '#ff9ad5').ell(6 - o * 0.7, 7, o * 0.7, 1.9, '#ffc34d').ell(6 + o * 0.7, 7, o * 0.7, 1.9, '#ffc34d');
    if (o > 2) s.px([[3, 3], [9, 3]], C.w);
    s.rect(5, 2, 2, 7, C.ink).px([[4, 0], [8, 0], [5, 1], [7, 1]], C.ink);
    return s.outline(C.ink);
  },
  bee: (f) => {
    const s = new S(11, 9);
    s.ell(5, 1.8 + (f % 2), 2.4, 1.6, '#e8f6ff').ell(7, 1.8 + (f % 2), 2, 1.4, '#e8f6ff');
    s.ell(5, 5.5, 4, 2.8, '#ffd23f').rect(3, 3, 1, 5, C.ink).rect(6, 3, 1, 5, C.ink).set(1, 5, C.w).set(1, 6, C.ink).set(9, 6, C.ink);
    return s.outline(C.ink);
  },
  snail: (f) => {
    const s = new S(14, 9), e = f % 2;
    s.rect(1, 7, 12, 1, '#e9cf9f').ell(11, 6, 2, 1.8, '#e9cf9f').line(11, 5, 12, 1 + e, '#e9cf9f').line(12, 5, 13, 2 - e, '#e9cf9f').set(12, 1 + e, C.ink);
    s.ell(5.5, 4.5, 4, 3.8, '#b5703a').ell(5.5, 4.5, 2.3, 2.2, '#d99254').ell(5.5, 4.5, 1, 1, '#b5703a');
    s.px([[3, 1], [4, 0], [5, 1]], '#7ed957');   // 업고 온 씨앗 새싹
    return s.outline(C.ink);
  },
};
// 요정 12×14 — 날개 퍼덕(2프레임)
const fairy = (f) => {
  const s = new S(12, 14), w = f % 2 ? 1.6 : 2.8;
  s.ell(2.4, 5 - (f % 2), w, 2.4, '#bfe9ff').ell(9.6, 5 - (f % 2), w, 2.4, '#bfe9ff');
  s.ell(6, 3.5, 2.6, 2.6, '#ffe27a').ell(6, 4.2, 1.9, 1.9, '#ffe1cc').px([[5, 4], [7, 4]], C.ink).set(6, 5, '#ff8fa3');
  for (let y = 7; y <= 12; y++) { const hw = 1 + (y - 7) * 0.6; for (let x = Math.round(6 - hw); x <= Math.round(6 + hw); x++) s.set(x, y, '#ff9ad5'); }
  s.line(9, 8, 11, 5, '#c98b2a').px([[11, 3], [10, 4], [11, 4], [12, 4], [11, 5]], '#fff36b');
  return s.outline(C.ink);
};
// 정원 꾸미기 — 허수아비(계절 모자) 20×30 · 팻말 22×16 · 바람개비 머리 12×12
const scarecrow = (hat = 'straw') => {
  const s = new S(20, 30);
  s.rect(9, 14, 2, 16, '#8a5a3b').rect(1, 15, 18, 2, '#8a5a3b');
  s.rect(5, 14, 10, 9, '#d9534f'); for (let x = 5; x < 15; x += 3) s.rect(x, 14, 1, 9, '#3b6fb6'); s.rect(5, 18, 10, 1, '#3b6fb6');
  s.px([[0, 15], [0, 16], [19, 15], [19, 16], [1, 14], [18, 14]], '#e8c55a');
  s.ell(10, 10, 4.2, 4, '#e7c58f').px([[8, 9], [12, 9]], C.ink).px([[8, 12], [9, 13], [10, 13], [11, 13], [12, 12]], C.ink).px([[7, 11], [13, 11]], '#f2a0a0');
  if (hat === 'santa') { for (let y = 1; y <= 6; y++) { const hw = (y - 1) * 0.9; for (let x = Math.round(9 - hw); x <= Math.round(11 + hw); x++) s.set(x, y, '#e0344b'); } s.rect(5, 6, 10, 2, C.w).ell(15, 2, 1.4, 1.4, C.w); }
  else if (hat === 'witch') { s.line(10, 0, 7, 6, '#6a3fa0').line(10, 0, 13, 6, '#6a3fa0'); s.rect(8, 3, 5, 4, '#6a3fa0').rect(3, 7, 14, 1, '#4a2b78').rect(8, 6, 5, 1, '#ffd23f'); }
  else { s.rect(3, 6, 14, 1, '#e8c55a').rect(6, 2, 8, 4, '#e8c55a').rect(6, 5, 8, 1, hat === 'flower' ? '#ff9ad5' : '#d9534f'); if (hat === 'flower') s.px([[7, 4], [9, 3], [12, 4]], '#ff6f91').px([[8, 4], [11, 3]], C.ylw); }
  return s.outline(C.ink);
};
const signArt = () => {
  const s = new S(22, 16);
  s.rect(4, 9, 2, 7, '#8a5a3b').rect(16, 9, 2, 7, '#8a5a3b').rect(0, 0, 22, 11, '#d9a86c').rect(0, 5, 22, 1, '#b8854c').px([[2, 2], [19, 8], [11, 3]], '#b8854c');
  return s.outline(C.ink);
};
const pinwheel = () => {
  const s = new S(12, 12), cols = ['#ff6f91', '#ffd23f', '#5cc8ff', '#7ed957'];
  [[[6, 6], [6, 0], [11, 0]], [[6, 6], [11, 6], [11, 11]], [[6, 6], [6, 11], [0, 11]], [[6, 6], [0, 6], [0, 0]]].forEach((tri, k) => {
    for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) { const [a, b, c] = tri, d = (p, q, r) => (p[0] - r[0]) * (q[1] - r[1]) - (q[0] - r[0]) * (p[1] - r[1]), pt = [x + 0.5, y + 0.5], d1 = d(pt, a, b), d2 = d(pt, b, c), d3 = d(pt, c, a); if (!((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0))) s.set(x, y, cols[k]); }
  });
  s.set(6, 6, C.w).set(5, 5, C.w);
  return s.outline(C.ink);
};

// 화분(미니룸 가구) 24×40 — 위에 핀 꽃, 아래 꽃마다 다른 화분
const POT_STYLE = {
  sunflower: ['#c9643a', '#9e4a28', 'band', '#e8a04a'], tulip: ['#ffffff', '#d8dde3', 'stripe', '#ff8fb0'], clover: ['#5fb36a', '#3f8a4a', 'dots', '#d4f0c0'],
  cactus: ['#e3b77a', '#b9894c', 'zig', '#c9643a'], rose: ['#9e1b2c', '#6e1020', 'band', '#ffd23f'], strawberry: ['#c98b52', '#9c6a3c', 'wood', '#7a4a22'],
  banana: ['#d9a86c', '#a8783c', 'basket', '#8a5a2b'], monster: ['#3b3340', '#221c26', 'cauldron', '#9be35a'], rainbow: ['#ffffff', '#d8dde3', 'rainbow', ''],
  heartbloom: ['#ffc2d6', '#ff8fb0', 'heart', '#ff4f8b'], sunspike: ['#ffd23f', '#e0a81c', 'dots', '#ff9f3a'], luckyberry: ['#ffffff', '#d8dde3', 'cup', '#7ed957'], bananamon: ['#8b3fb0', '#5f2780', 'eyes', '#ffffff'],
};
const RBW = ['#ff5a5a', '#ff9f3a', '#ffd23f', '#5cc85c', '#4fa3ff', '#a06cff'];
function potBase(style) {
  const [c, d, pat, a] = style, s = new S(24, 40);
  if (pat === 'cup') { s.ell(12, 34, 7.5, 5, c).rect(4, 29, 16, 5, c).ell(20.5, 33, 2.6, 2.4, c).ell(20.5, 33, 1.1, 1.1, 0).rect(5, 39, 14, 1, d); s.px([[7, 32], [11, 34], [15, 32], [9, 36]], a); return s; }
  if (pat === 'cauldron') { s.ell(12, 34, 8.5, 5.5, c).rect(3, 29, 18, 2, d).px([[5, 39], [18, 39]], d); s.rect(4, 29, 16, 1, a).px([[6, 28], [10, 28], [15, 28]], a); return s; }
  s.rect(3, 29, 18, 3, d);
  for (let y = 32; y <= 39; y++) { const hw = 7.2 - (y - 32) * 0.3; for (let x = Math.round(12 - hw); x <= Math.round(11 + hw); x++) s.set(x, y, c); }
  const inPot = (x, y) => y >= 32 && s.get(x, y) === c;
  for (let y = 32; y <= 39; y++) for (let x = 0; x < 24; x++) {
    if (!inPot(x, y)) continue;
    if (pat === 'band' && (y === 34 || y === 35)) s.set(x, y, a);
    if (pat === 'stripe' && x % 3 === 0) s.set(x, y, a);
    if (pat === 'dots' && (x + y * 2) % 5 === 0) s.set(x, y, a);
    if (pat === 'zig' && (y === 35 || y === 36) && (x + y) % 2 === 0) s.set(x, y, a);
    if (pat === 'wood' && (y === 35 || x % 6 === 0)) s.set(x, y, a);
    if (pat === 'basket' && (x + y) % 2 === 0) s.set(x, y, a);
    if (pat === 'rainbow') s.set(x, y, RBW[Math.min(5, y - 33 < 0 ? 0 : y - 33)]);
  }
  if (pat === 'heart') s.px([[10, 34], [11, 35], [12, 35], [13, 34], [11, 36], [12, 36], [10, 35], [13, 35], [12, 37], [11, 37]], a);
  if (pat === 'eyes') { s.ell(9, 35, 1.6, 1.6, a).ell(15, 35, 1.6, 1.6, a).set(9, 35, C.ink).set(15, 35, C.ink).px([[11, 38], [12, 38], [13, 38]], C.ink); }
  return s;
}
const MONSTER_POT = [0, 0, 0, 0, 0, 1, 2, 1];
const potArt = (id, f = 0) => {
  const o = new S(24, 40), plant = make2(id, 3, id === 'monster' ? MONSTER_POT[f % 8] : f);
  o.blit(plant, 0, -3);
  return o.blit(potBase(POT_STYLE[id] ?? POT_STYLE.sunflower).outline(C.ink));
};

return { W, H, C, make: make2, variant, dryOf, deadOf, goldOf, SEED_COLOR, bug, weed, guestArt, fairy, scarecrow, signArt, pinwheel, potArt, POT_IDS: Object.keys(POT_STYLE),
  can: () => { const s = new S(18, 12); s.ell(7, 7, 5, 4, C.wcan).rect(2, 5, 10, 6, C.wcan).line(11, 6, 16, 2, C.wcan).line(11, 7, 16, 3, C.wcan).rect(15, 1, 3, 2, C.wcanD); s.line(3, 4, 5, 1, C.wcanD).line(5, 1, 9, 1, C.wcanD).line(9, 1, 10, 4, C.wcanD); s.px([[4, 6], [5, 6], [4, 7]], C.wcanL); return s.outline(C.ink).rim(C.wcan, C.wcanD); } };
}
