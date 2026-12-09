// 햄찌 농장 도트 그림(2026-12-09) — 채소 8종(24×32, 씨앗·싹·자라는 중·다 익음 + 시듦·죽음), 창고 아이콘(16×16), 농부 햄찌(40×34), 표지판.
// 엔진은 pixelSprites의 S(PixCanvas), 시듦·죽음 색 바꾸기는 정원 그림(plantKit)의 dryOf/deadOf를 그대로 쓴다.
import { PixCanvas as S, pixUrl } from './pixelSprites.js';
import { plantKit } from './plantArt.js';

const K = plantKit(S);
export const VEG_W = 24, VEG_H = 32;
const W = 24, H = 32, CX = 12, GY = 31;
const C = {
  ink: '#3a2618', w: '#ffffff', soil: '#8a5a3b', soilD: '#6b4429',
  g: '#5cb85c', gD: '#3e8e41', gL: '#86d06a', stem: '#4fa04a',
  car: '#f28a2e', carD: '#c9631a', oni: '#e9c27a', oniD: '#c79a4e', oniL: '#f7e3b5',
  pot: '#c9a066', potD: '#9c7442', rice: '#e9c84a', riceD: '#c4a12a', riceG: '#9bc85a',
  tom: '#e0344b', tomD: '#a81f33', tomL: '#ff8a97', stake: '#b08a5a',
  sp: '#9b4f8f', spD: '#6e3266', corn: '#ffd23f', cornD: '#e0a81c', husk: '#9fcf6a', silk: '#c7843c',
  cab: '#a6e08a', cabD: '#6fb85a', cabL: '#d8f5c4', fl: '#fff6c8',
  fur: '#e89a4e', furD: '#c77a33', furL: '#fbe8cc', pink: '#f29aa8', k: '#1b1412',
  denim: '#4f7fc0', denimD: '#3a5f96', straw: '#f0cf6a', strawD: '#c9a23a', band: '#d8574a', gold: '#ffd23f', goldD: '#c9961a',
  pump: '#f08a24', pumpD: '#c0611a', pumpL: '#ffb45a', egg: '#6b3a8f', eggD: '#4a2566', eggL: '#9a6abf', pep: '#e0344b', pepD: '#a81f33',
  bandana: '#5cb85c', can: '#7fb6e6', canD: '#4f86b8', wood: '#c9925a', woodD: '#9c6a3c', woodL: '#e2b37c',
};
const mound = (s, col = '#e9d3a2') => { s.ell(CX, GY + 0.5, 5, 2.2, C.soil).ell(CX, GY - 0.6, 3.2, 1.2, C.soilD); s.px([[CX - 1, GY - 2], [CX, GY - 2], [CX, GY - 3]], col); return s; };
const dirt = (s, rx = 6) => s.ell(CX, GY + 0.5, rx, 2, C.soil).ell(CX, GY - 0.3, rx - 2, 1, C.soilD);
const leaf = (s, x, y, rx, ry, c = C.g) => s.ell(x, y, rx, ry, c);
const blade = (s, x0, y0, x1, y1, c = C.g) => s.line(x0, y0, x1, y1, c);
const SEED_COL = { carrot: '#e9b06a', onion: '#2f2a26', potato: '#c9a066', rice: '#e9c84a', tomato: '#f2d48a', sweet_potato: '#9b4f8f', corn: '#ffd23f', cabbage: '#3a3530', pepper: '#f2d48a', broccoli: '#7aa85a', eggplant: '#c9a066', pumpkin: '#f2e2b0' };

function sprout(id) {
  const s = new S(W, H);
  dirt(s, 5);
  if (id === 'rice' || id === 'onion' || id === 'corn') { blade(s, CX, GY - 1, CX - 2, GY - 7); blade(s, CX + 1, GY - 1, CX + 2, GY - 8, C.gL); blade(s, CX, GY - 1, CX, GY - 6); return s.outline(C.ink); }
  s.line(CX, GY - 1, CX, GY - 5, C.stem); leaf(s, CX - 2.5, GY - 5, 2.4, 1.3); leaf(s, CX + 2.5, GY - 6, 2.4, 1.3, C.gL);
  return s.outline(C.ink).rim(C.g, C.gD);
}
function grow(id) {
  const s = new S(W, H);
  dirt(s);
  switch (id) {
    case 'carrot': for (const [x, y] of [[-4, -10], [-1, -13], [2, -12], [5, -9]]) { blade(s, CX, GY - 1, CX + x, GY + y); leaf(s, CX + x, GY + y, 1.6, 1.4, x % 2 ? C.gL : C.g); } break;
    case 'onion': for (const [x, y] of [[-3, -13], [0, -16], [3, -12]]) { blade(s, CX, GY - 1, CX + x, GY + y, C.g); blade(s, CX + 1, GY - 1, CX + x + 1, GY + y, C.gL); } s.ell(CX, GY - 1, 2.2, 1.5, C.oniL); break;
    case 'potato': leaf(s, CX - 4, GY - 6, 3.6, 2.6); leaf(s, CX + 4, GY - 7, 3.6, 2.6, C.gL); leaf(s, CX, GY - 10, 3.8, 3); break;
    case 'rice': for (let k = -4; k <= 4; k += 2) { blade(s, CX + k * 0.3, GY - 1, CX + k, GY - 15 + Math.abs(k), k % 4 ? C.gL : C.g); } break;
    case 'tomato': s.rect(CX + 3, GY - 18, 1, 18, C.stake); s.line(CX, GY - 1, CX, GY - 14, C.stem); leaf(s, CX - 3, GY - 8, 2.8, 1.6); leaf(s, CX + 1, GY - 12, 2.6, 1.5, C.gL); s.ell(CX - 2, GY - 11, 1.4, 1.4, '#9bd36a'); break;
    case 'sweet_potato': for (const [x, y] of [[-6, -4], [-2, -7], [3, -5], [6, -3]]) { s.ell(CX + x, GY + y, 2.2, 1.9, x > 0 ? C.gL : C.g); } s.line(CX - 7, GY - 2, CX + 7, GY - 2, C.spD); break;
    case 'corn': s.rect(CX - 1, GY - 17, 2, 17, C.stem); for (const [x, y, r] of [[-1, -6, -5], [1, -10, 5], [-1, -14, -4]]) blade(s, CX + x, GY + y, CX + r, GY + y - 3, C.g); break;
    case 'cabbage': leaf(s, CX - 4, GY - 4, 3.5, 2.6, C.cabD); leaf(s, CX + 4, GY - 4, 3.5, 2.6, C.cabD); s.ell(CX, GY - 6, 3.8, 3.4, C.cab); break;
    case 'pepper': s.line(CX, GY - 1, CX, GY - 11, C.stem); for (const [x, y] of [[-3, -5], [3, -7], [-2, -10], [2, -12]]) leaf(s, CX + x, GY + y, 2.4, 1.4, x > 0 ? C.gL : C.g); s.px([[CX + 1, GY - 9]], C.w); break;
    case 'broccoli': leaf(s, CX - 4, GY - 5, 3.2, 2.2, C.cabD); leaf(s, CX + 4, GY - 6, 3.2, 2.2, C.cabD); s.line(CX, GY - 1, CX, GY - 9, C.stem).ell(CX, GY - 10, 2.6, 2, C.gD); break;
    case 'eggplant': s.line(CX, GY - 1, CX, GY - 13, C.stem); leaf(s, CX - 4, GY - 7, 3.4, 2, C.g); leaf(s, CX + 4, GY - 10, 3.4, 2, C.gL); s.px([[CX - 1, GY - 14], [CX + 1, GY - 14], [CX, GY - 15]], C.eggL); break;
    case 'pumpkin': s.line(CX - 8, GY - 2, CX + 8, GY - 2, C.stem); for (const [x, y] of [[-6, -5], [0, -7], [6, -5]]) leaf(s, CX + x, GY + y, 3.2, 2.6, x ? C.g : C.gL); s.px([[CX + 3, GY - 3], [CX + 4, GY - 3]], C.corn); break;
    default: leaf(s, CX, GY - 6, 4, 3);
  }
  return s.outline(C.ink).rim(C.g, C.gD).rim(C.gL, C.g);
}
function ripe(id) {
  const s = new S(W, H);
  switch (id) {
    case 'carrot':
      for (const [x, y] of [[-5, -13], [-2, -17], [1, -16], [4, -14], [6, -10]]) { blade(s, CX, GY - 6, CX + x, GY + y); leaf(s, CX + x, GY + y, 1.8, 1.5, x % 2 ? C.gL : C.g); }
      dirt(s, 7); s.ell(CX, GY - 3, 3.2, 4, C.car).px([[CX - 1, GY - 4], [CX + 1, GY - 2]], C.carD).set(CX - 2, GY - 5, '#ffb070'); break;
    case 'onion':
      for (const [x, y] of [[-4, -16], [0, -19], [4, -15]]) { blade(s, CX, GY - 6, CX + x, GY + y); blade(s, CX + 1, GY - 6, CX + x + 1, GY + y, C.gL); }
      dirt(s, 7); s.ell(CX, GY - 3, 4.2, 3.8, C.oni).px([[CX - 2, GY - 4], [CX + 2, GY - 3], [CX, GY - 1]], C.oniD).set(CX - 1, GY - 5, C.oniL).px([[CX, GY - 7], [CX, GY - 8]], C.oniD); break;
    case 'potato':
      leaf(s, CX - 5, GY - 9, 4, 3); leaf(s, CX + 5, GY - 10, 4, 3, C.gL); leaf(s, CX, GY - 14, 4.4, 3.4);
      for (const [x, y] of [[-4, -15], [2, -17], [6, -12]]) s.px([[CX + x, GY + y - 1], [CX + x - 1, GY + y], [CX + x + 1, GY + y], [CX + x, GY + y + 1]], C.fl).set(CX + x, GY + y, C.corn);
      dirt(s, 8); for (const [x, y] of [[-4, -2], [0, -1], [4, -2]]) s.ell(CX + x, GY + y, 2.4, 2, C.pot).set(CX + x - 1, GY + y - 1, C.potD); break;
    case 'rice':
      dirt(s, 7);
      for (let k = -4; k <= 4; k += 2) { const tx = CX + k * 1.3, ty = GY - 18 + Math.abs(k) * 0.6; blade(s, CX + k * 0.3, GY - 1, tx, ty, C.riceG); for (let j = 0; j < 4; j++) s.ell(tx + (k >= 0 ? j * 0.7 : -j * 0.7), ty + j * 1.5, 1.1, 0.9, j % 2 ? C.riceD : C.rice); }
      break;
    case 'tomato':
      s.rect(CX + 4, GY - 22, 1, 22, C.stake); s.line(CX, GY - 1, CX, GY - 19, C.stem);
      leaf(s, CX - 4, GY - 10, 3, 1.7); leaf(s, CX + 1, GY - 16, 2.8, 1.6, C.gL); leaf(s, CX - 3, GY - 19, 2.4, 1.4);
      for (const [x, y] of [[-3, -14], [2, -11], [-1, -7], [3, -18]]) s.ell(CX + x, GY + y, 2, 2, C.tom).set(CX + x - 1, GY + y - 1, C.tomL).set(CX + x, GY + y - 2, C.g);
      dirt(s, 6); break;
    case 'sweet_potato':
      for (const [x, y] of [[-7, -7], [-3, -10], [2, -9], [7, -6]]) s.ell(CX + x, GY + y, 2.6, 2.2, x > 0 ? C.gL : C.g);
      dirt(s, 8); s.ell(CX - 3, GY - 2, 3.4, 2.2, C.sp).ell(CX + 3, GY - 2, 3, 2, C.sp).px([[CX - 4, GY - 3], [CX + 3, GY - 3]], '#c27ab8').px([[CX - 1, GY - 1], [CX + 5, GY - 1]], C.spD); break;
    case 'corn':
      s.rect(CX - 1, GY - 25, 2, 25, C.stem); for (const [x, y, r] of [[-1, -6, -6], [1, -12, 6], [-1, -18, -5]]) blade(s, CX + x, GY + y, CX + r, GY + y - 3);
      s.ell(CX + 3, GY - 15, 2.3, 4.6, C.corn); for (let j = 0; j < 4; j++) s.set(CX + 3, GY - 18 + j * 2, C.cornD);
      s.line(CX + 1, GY - 11, CX + 1, GY - 18, C.husk).line(CX + 5, GY - 11, CX + 5, GY - 17, C.husk).px([[CX + 3, GY - 20], [CX + 4, GY - 21], [CX + 2, GY - 21]], C.silk);
      s.px([[CX - 1, GY - 26], [CX - 2, GY - 27], [CX + 1, GY - 27]], C.riceD); dirt(s, 5); break;
    case 'cabbage':
      dirt(s, 9); leaf(s, CX - 6, GY - 4, 4, 3, C.cabD); leaf(s, CX + 6, GY - 4, 4, 3, C.cabD); s.ell(CX, GY - 7, 6.5, 6, C.cab).ell(CX, GY - 8, 4.5, 4.2, C.cabL);
      s.line(CX, GY - 12, CX, GY - 3, C.cabD).px([[CX - 3, GY - 9], [CX + 3, GY - 9], [CX - 2, GY - 5], [CX + 2, GY - 5]], C.cabD); break;
    case 'pepper':
      s.line(CX, GY - 1, CX, GY - 16, C.stem); for (const [x, y] of [[-4, -7], [4, -9], [-3, -13], [3, -15], [0, -18]]) leaf(s, CX + x, GY + y, 2.8, 1.7, x > 0 ? C.gL : C.g);
      for (const [x, y] of [[-4, -10], [3, -12], [-1, -6], [5, -5]]) { s.line(CX + x, GY + y, CX + x, GY + y + 4, C.pep).set(CX + x + 1, GY + y + 1, C.pep).set(CX + x, GY + y - 1, C.g).set(CX + x + 1, GY + y + 2, C.pepD); }
      dirt(s, 6); break;
    case 'broccoli':
      leaf(s, CX - 7, GY - 6, 3.6, 2.4, C.cabD); leaf(s, CX + 7, GY - 7, 3.6, 2.4, C.cabD); dirt(s, 7); s.rect(CX - 1, GY - 9, 3, 8, '#9bc85a');
      for (const [x, y, r] of [[-4, -12, 3.2], [4, -12, 3.2], [0, -15, 3.6], [-2, -11, 3], [2, -10, 3]]) s.ell(CX + x, GY + y, r, r * 0.9, '#3f8a3a');
      s.px([[CX - 4, GY - 14], [CX + 1, GY - 17], [CX + 4, GY - 14], [CX - 1, GY - 12]], '#6fbf5a'); break;
    case 'eggplant':
      s.line(CX, GY - 1, CX, GY - 19, C.stem); leaf(s, CX - 5, GY - 15, 3.8, 2.2); leaf(s, CX + 5, GY - 18, 3.8, 2.2, C.gL); leaf(s, CX + 1, GY - 20, 2.6, 1.6);
      for (const [x, y] of [[-3, -10], [4, -12]]) { s.ell(CX + x, GY + y + 3, 2.2, 3.8, C.egg).set(CX + x - 1, GY + y + 1, C.eggL).set(CX + x + 1, GY + y + 5, C.eggD).px([[CX + x - 1, GY + y - 1], [CX + x, GY + y - 1], [CX + x + 1, GY + y - 1]], C.g); }
      dirt(s, 6); break;
    case 'pumpkin':
      s.line(CX - 10, GY - 3, CX + 10, GY - 5, C.stem); leaf(s, CX - 8, GY - 9, 3.4, 2.8); leaf(s, CX + 8, GY - 11, 3.4, 2.8, C.gL);
      dirt(s, 9); s.ell(CX, GY - 5, 7.5, 5.2, C.pump).line(CX, GY - 10, CX, GY - 1, C.pumpD).line(CX - 4, GY - 9, CX - 4, GY - 1, C.pumpD).line(CX + 4, GY - 9, CX + 4, GY - 1, C.pumpD).px([[CX - 2, GY - 8], [CX - 6, GY - 6]], C.pumpL).rect(CX - 1, GY - 13, 2, 3, C.stem); break;
    default: s.ell(CX, GY - 6, 5, 5, C.g);
  }
  return s.outline(C.ink).rim(C.g, C.gD).rim(C.gL, C.g);
}
const make = (id, st) => (st <= 0 ? mound(new S(W, H), SEED_COL[id]).outline(C.ink) : st === 1 ? sprout(id) : st === 2 ? grow(id) : ripe(id));
export const vegSprite = (id, stage, { dry = false, dead = false } = {}) => pixUrl(`veg:${id}:${stage}:${dead ? 'x' : dry ? 'd' : ''}`, () => { const s = make(id, stage); return dead ? K.deadOf(s) : dry && stage < 3 ? K.dryOf(s) : s; });
export const vegSizes = () => Object.keys(SEED_COL).flatMap((id) => [0, 1, 2, 3].map((st) => { const s = make(id, st); return { id, st, ok: s.w === W && s.h === H, filled: s.p.some(Boolean) }; }));

// ── 창고 아이콘 16×16 ──
const ICON = {
  carrot: (s) => { s.line(4, 12, 10, 5, C.car).ell(9, 7, 2.6, 2.6, C.car).ell(6, 10, 2, 2, C.car).px([[7, 8], [5, 11]], C.carD); s.line(10, 5, 13, 2, C.g).line(11, 5, 14, 4, C.gL).line(10, 4, 11, 1, C.g); },
  onion: (s) => { s.ell(8, 10, 5, 4.6, C.oni).px([[6, 9], [10, 11], [8, 13]], C.oniD).set(6, 8, C.oniL); s.line(8, 6, 8, 2, C.g).line(9, 6, 10, 2, C.gL); },
  potato: (s) => { s.ell(8, 9, 6, 4.5, C.pot).px([[5, 8], [10, 10], [8, 7], [11, 8]], C.potD).set(5, 7, '#e2c08a'); },
  rice: (s) => { s.ell(8, 11, 6, 3.5, '#f7f2e6').ell(8, 10, 4, 1.5, C.w); s.rect(2, 11, 12, 3, '#d8574a').rect(2, 11, 12, 1, '#ee8270'); },
  tomato: (s) => { s.ell(8, 9, 5.5, 5, C.tom).ell(6, 7, 1.5, 1.2, C.tomL).px([[7, 4], [8, 4], [9, 4], [8, 3], [6, 5], [10, 5]], C.g); },
  sweet_potato: (s) => { s.ell(8, 9, 6.5, 3.6, C.sp).px([[5, 8], [10, 10], [12, 8]], C.spD).set(5, 7, '#c27ab8').line(14, 9, 15, 10, C.spD); },
  corn: (s) => { s.ell(8, 8, 3.2, 6.5, C.corn); for (let j = 0; j < 5; j++) s.set(8, 4 + j * 2, C.cornD).set(7, 5 + j * 2, C.cornD); s.line(4, 14, 7, 6, C.husk).line(12, 14, 9, 6, C.husk); },
  cabbage: (s) => { s.ell(8, 9, 6.5, 6, C.cab).ell(8, 8, 4.4, 4, C.cabL).line(8, 4, 8, 13, C.cabD).px([[5, 7], [11, 7], [6, 11], [10, 11]], C.cabD); },
  pepper: (s) => { s.line(5, 4, 11, 13, C.pep).line(6, 4, 12, 12, C.pep).line(5, 5, 10, 13, C.pep).px([[7, 6], [9, 9]], '#ff8a97').px([[11, 13], [12, 13]], C.pepD); s.line(5, 4, 4, 2, C.g).set(6, 3, C.g); },
  broccoli: (s) => { s.rect(7, 9, 3, 6, '#9bc85a'); s.ell(5, 7, 3.4, 3, '#3f8a3a').ell(11, 7, 3.4, 3, '#3f8a3a').ell(8, 5, 3.6, 3.2, '#3f8a3a').px([[5, 6], [8, 4], [11, 6]], '#6fbf5a'); },
  eggplant: (s) => { s.ell(9, 10, 4.5, 5, C.egg).ell(6, 6, 3, 3, C.egg).px([[6, 5], [8, 8]], C.eggL).px([[11, 13], [12, 11]], C.eggD); s.px([[4, 3], [5, 3], [6, 3], [5, 2], [3, 4], [7, 4]], C.g); },
  pumpkin: (s) => { s.ell(8, 10, 7, 5, C.pump).line(8, 6, 8, 14, C.pumpD).line(5, 6, 5, 14, C.pumpD).line(11, 6, 11, 14, C.pumpD).px([[6, 7], [3, 9]], C.pumpL).rect(7, 3, 2, 3, C.stem).set(9, 3, C.g); },
};
export const cropIcon = (id) => pixUrl(`crop:${id}`, () => { const s = new S(16, 16); (ICON[id] ?? ICON.potato)(s); return s.outline(C.ink); });

// ── 농부 햄찌 40×34 ── lv 1 초록 두건 · 2 밀짚모자 · 3 멜빵바지 · 4 장화 · 5 황금 모자. mode: walk | water | idle
const eye2 = (s, x, y) => s.px([[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]], C.k).set(x, y, C.w);
// g = 정원사(1.0.253): 분홍 두건·꽃 단 모자·초록 앞치마
function farmer(lv, mode, frame, back, g = false) {
  const s = new S(40, 34), b = new S(40, 34), up = mode === 'walk' && frame % 2 ? 1 : 0;
  const dn = g ? '#6fbf73' : C.denim, dnD = g ? '#4c9550' : C.denimD, band = g ? '#ff7aa8' : C.band, kerchief = g ? '#ff8fb0' : C.bandana;
  b.ell(9.5, 9, 2.8, 2.8, C.fur).ell(22.5, 9, 2.8, 2.8, C.fur).ell(9.5, 9, 1.3, 1.3, C.pink).ell(22.5, 9, 1.3, 1.3, C.pink);
  b.ell(16, 19, 10.5, 10.5, C.fur);
  const feetY = 30 - (mode === 'walk' ? (frame % 4 === 1 ? 1 : 0) : 0), feet2 = 30 - (mode === 'walk' ? (frame % 4 === 3 ? 1 : 0) : 0);
  b.ell(12, feetY, 2.6, 1.3, lv >= 4 ? '#e8b84a' : C.pink).ell(20, feet2, 2.6, 1.3, lv >= 4 ? '#e8b84a' : C.pink);
  if (!back) {
    b.ell(16, 22.5, 7, 6.5, C.furL);
    eye2(b, 11, 12); eye2(b, 19, 12); b.px([[15, 15], [16, 15]], C.pink).px([[15, 16], [16, 16]], C.ink);
    b.px([[9, 15], [22, 15]], '#f6b7b0');
  }
  if (lv >= 3) {   // 멜빵바지(정원사는 초록 앞치마)
    b.rect(9, 22, 14, 7, dn).rect(10, 17, 3, 5, dn).rect(19, 17, 3, 5, dn);
    if (!back) b.rect(13, 21, 6, 4, dn).px([[11, 18], [20, 18]], C.gold).rect(14, 23, 4, 2, dnD);
  } else b.rect(9, 24, 14, 2, '#c9925a');   // 허리끈
  b.outline(C.ink).rim(C.fur, C.furD).rim(dn, dnD);
  // 모자
  const hat = new S(40, 34);
  if (lv >= 2) {
    const hc = lv >= 5 ? C.gold : C.straw, hd = lv >= 5 ? C.goldD : C.strawD;
    hat.ell(16, 7, 11, 2.2, hc).ell(16, 4.5, 6, 3.5, hc).rect(10, 5, 12, 2, lv >= 5 ? '#e0344b' : band);
    if (g) hat.px([[21, 3], [23, 3], [22, 2], [22, 4]], '#ff5a8a').set(22, 3, '#ffd23f');
    hat.px([[8, 7], [12, 8], [20, 8], [24, 7]], hd);
    if (lv >= 5) hat.px([[16, 2], [15, 3], [17, 3]], C.w);
  } else hat.rect(9, 5, 14, 3, kerchief).px([[23, 6], [24, 5], [24, 7]], kerchief).px([[12, 6], [18, 6]], C.w);
  hat.outline(C.ink);
  // 물뿌리개 / 빈손
  const tool = new S(40, 34);
  if (mode === 'water') {
    tool.rect(27, 18, 7, 6, C.can).rect(27, 18, 7, 1, '#cfe6fb').line(34, 20, 38, 16, C.canD).line(34, 21, 38, 17, C.can).line(28, 17, 31, 15, C.canD).line(31, 15, 33, 17, C.canD);
    tool.ell(25, 20, 2, 2, C.fur);
  } else if (!back) tool.ell(25.5, 20, 2, 2, C.fur);
  tool.outline(C.ink);
  s.blit(b, 0, -up).blit(hat, 0, -up).blit(tool, 0, -up);
  if (mode === 'water') s.px(frame % 2 ? [[38, 20], [39, 23], [37, 26]] : [[39, 19], [38, 22], [39, 25]], '#5aa9f0');
  return s;
}
export const farmerSprite = (lv = 1, mode = 'idle', frame = 0, back = false, g = false) => pixUrl(`farmer:${lv}:${mode}:${frame % 4}:${back ? 1 : 0}:${g ? 1 : 0}`, () => farmer(lv, mode, frame % 4, back, g));

// ── 길 표지판 34×44 — 나무 기둥 + 화살표 판 세 장(그림만, 글자는 화면에서 얹는다) ──
export const signpostSprite = () => pixUrl('signpost', () => {
  const s = new S(34, 44);
  s.rect(15, 8, 4, 36, C.wood).rect(15, 8, 1, 36, C.woodL).rect(18, 8, 1, 36, C.woodD);
  const board = (y, left) => { const x0 = left ? 3 : 9; s.rect(x0, y, 22, 6, C.woodL).rect(x0, y + 5, 22, 1, C.woodD); if (left) s.px([[2, y + 2], [2, y + 3], [1, y + 3]], C.woodL); else s.px([[31, y + 2], [31, y + 3], [32, y + 3]], C.woodL); };
  board(6, true); board(16, false); board(26, false);
  s.ell(17, 43, 7, 1.5, C.soil);
  return s.outline(C.ink);
});

// ── 텃밭 흙(2026-12-09) — 두둑 이랑이 있는 흙더미(위 면 + 앞 면). 상태: 'plain' 갓 간 흙 · 'wet' 물 먹은 흙(진하고 반짝) · 'dry' 마른 흙(옅고 갈라짐)
// 같은 칸은 늘 같은 얼룩(seed). 크기 BED_W×BED_H, 그중 위 면 BED_TOP줄.
export const BED_W = 34, BED_H = 22, BED_TOP = 17;
const SOIL = {
  plain: { base: '#7a4c2e', ridge: '#946039', hi: '#ab7448', furrow: '#5c3820', front: '#5a361f', frontD: '#45291a', speck: ['#a37045', '#6a4127', '#b58457'] },
  wet: { base: '#553220', ridge: '#68402a', hi: '#7e5136', furrow: '#3c2216', front: '#3f2517', frontD: '#2e1b11', speck: ['#78503a', '#4a2b1b', '#9fb8c8'] },
  dry: { base: '#a98059', ridge: '#bf9670', hi: '#d2ad86', furrow: '#8a6443', front: '#8a6443', frontD: '#6f4f34', speck: ['#c9a47c', '#94704d', '#e0c39d'] },
};
const rng = (seed) => { let h = 2166136261; for (const ch of String(seed)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; };
export const soilBed = (state = 'plain', seed = 0) => pixUrl(`soil2:${state}:${seed}`, () => {
  const P = SOIL[state] ?? SOIL.plain, r = rng(`${state}${seed}`), s = new S(BED_W, BED_H);
  // 흙더미 모양: 모서리를 둥글게 깎고, 윗가장자리는 울퉁불퉁(칸마다 0~1줄)
  const topOf = Array.from({ length: BED_W }, (_, x) => { const e = Math.min(x, BED_W - 1 - x); return e < 1 ? 99 : e < 2 ? 3 : e < 4 ? 2 : 1 + (r() < 0.3 ? 1 : 0); });
  const botOf = (x) => { const e = Math.min(x, BED_W - 1 - x); return e < 1 ? -1 : e < 2 ? BED_H - 3 : BED_H - 2; };
  const wob = Array.from({ length: BED_W }, (_, x) => Math.round(Math.sin(x * 0.55 + seed * 1.7) * 0.7 + (r() - 0.5) * 0.9));   // 이랑이 자로 그은 듯 곧지 않게
  for (let x = 0; x < BED_W; x++) for (let y = topOf[x]; y <= botOf(x); y++) {
    if (y > BED_TOP) { s.set(x, y, y === botOf(x) || r() < 0.3 ? P.frontD : P.front); continue; }
    const k = (((y - 2 + wob[x]) % 5) + 5) % 5, n = r();   // 이랑 = 5줄: 꼭대기 → 비탈 → 고랑
    s.set(x, y, k === 0 ? (n < 0.7 ? P.hi : P.ridge) : k === 1 ? (n < 0.8 ? P.ridge : P.base) : k === 4 ? (n < 0.75 ? P.furrow : P.base) : (n < 0.12 ? P.ridge : P.base));
  }
  for (let n = 0; n < 60; n++) { const x = 2 + Math.floor(r() * (BED_W - 4)), y = 2 + Math.floor(r() * (BED_TOP - 2)); if (s.get(x, y)) s.set(x, y, P.speck[Math.floor(r() * 2)]); }   // 흙덩이·부스러기
  for (let n = 0; n < 6; n++) { const x = 2 + Math.floor(r() * (BED_W - 5)), y = 2 + Math.floor(r() * (BED_TOP - 3)); if (s.get(x, y)) { s.set(x, y, P.speck[2]); if (state !== 'wet' && s.get(x + 1, y + 1)) s.set(x + 1, y + 1, P.furrow); } }   // 작은 돌(+그림자)·물 반짝
  if (state === 'dry') for (let n = 0; n < 4; n++) { let x = 4 + Math.floor(r() * (BED_W - 9)), y = 3 + Math.floor(r() * 6); for (let k = 0; k < 7 && y < BED_TOP; k++) { if (s.get(x, y)) s.set(x, y, P.frontD); x += r() < 0.5 ? 1 : -1; y += 1; } }   // 갈라진 금
  if (state === 'wet') for (let n = 0; n < 4; n++) { const x = 3 + Math.floor(r() * (BED_W - 8)), y = 3 + Math.floor(r() * (BED_TOP - 4)); if (s.get(x, y) && s.get(x + 2, y)) s.rect(x, y, 3, 1, '#465f6c').set(x + 1, y, '#9fc4d8'); }   // 고인 물 자국
  return s.outline('#3a2418');
});
// 텃밭 바닥 길(밟아 다진 흙길) — 장면 크기(도트 단위)마다 한 장, 자갈·발자국 얼룩
export const pathGround = (w, h) => pixUrl(`fpath:${w}:${h}`, () => {
  const s = new S(w, h), r = rng(`p${w}x${h}`), cols = ['#d6b787', '#cfae7c', '#dcc092'];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) s.set(x, y, cols[r() < 0.82 ? 0 : r() < 0.6 ? 1 : 2]);
  for (let n = 0; n < (w * h) / 90; n++) { const x = Math.floor(r() * w), y = Math.floor(r() * h), c = r() < 0.5 ? '#a8896a' : '#ece0c4'; s.set(x, y, c); if (r() < 0.4) s.set(x + 1, y, c); if (r() < 0.3) s.set(x, y + 1, '#8f7354'); }
  for (let n = 0; n < (w * h) / 700; n++) { const x = Math.floor(r() * w), y = Math.floor(r() * h); s.rect(x, y, 2, 1, '#bf9f70').set(x + 3, y + 1, '#bf9f70').rect(x + 2, y + 2, 2, 1, '#bf9f70'); }
  return s;
});
// 물통(펌프 달린 나무 통) 20×24 — 햄찌가 여기서 물뿌리개를 들고 간다
export const waterTubSprite = () => pixUrl('watertub', () => {
  const s = new S(20, 24);
  s.rect(3, 11, 14, 11, C.wood).rect(3, 11, 14, 1, C.woodL).rect(3, 15, 14, 1, C.woodD).rect(3, 19, 14, 1, C.woodD);
  s.ell(10, 11, 7, 2, '#4f86b8').ell(10, 10.6, 5, 1.2, '#7fb6e6').set(8, 10, '#d8ecfa');
  s.rect(15, 2, 2, 10, '#7a8a96').rect(13, 2, 4, 2, '#7a8a96').rect(12, 3, 1, 3, '#5f6d78').rect(17, 4, 2, 1, '#5f6d78');   // 펌프
  return s.outline(C.ink);
});
