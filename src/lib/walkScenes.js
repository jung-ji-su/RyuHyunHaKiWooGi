// 산책 장소 그림(2026-12-09) — 캔버스에 도트 느낌으로 그린다. 화면 보기와 기념사진이 같은 함수를 써서 똑같이 나온다.
// 좌표는 120×90 격자(한 칸 = W/120 px). t = 초(움직임: 파도·꽃잎·별·관람차). 사람 얼굴·실존 장소·캐릭터는 그리지 않는다.
export const SCENE_W = 120, SCENE_H = 90;

const hash = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

function painter(ctx, W) {
  const u = W / SCENE_W;
  const r = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x * u), Math.round(y * u), Math.ceil(w * u), Math.ceil(h * u)); };
  const circ = (x, y, rr, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x * u, y * u, rr * u, 0, Math.PI * 2); ctx.fill(); };
  const grad = (y0, y1, stops) => { const g = ctx.createLinearGradient(0, y0 * u, 0, y1 * u); stops.forEach(([o, c]) => g.addColorStop(o, c)); ctx.fillStyle = g; ctx.fillRect(0, y0 * u, W, (y1 - y0) * u); };
  return { u, r, circ, grad };
}

function cloud(p, x, y, s = 1) { p.circ(x, y, 4 * s, '#ffffff'); p.circ(x + 5 * s, y - 2 * s, 5 * s, '#ffffff'); p.circ(x + 10 * s, y, 4 * s, '#ffffff'); p.r(x, y, 10 * s, 4 * s, '#ffffff'); }
function tree(p, x, y, c = '#5fae4e', d = '#3f8a3a') { p.r(x - 1, y, 3, 10, '#7a4a2a'); p.circ(x + 0.5, y - 3, 7, d); p.circ(x - 2, y - 2, 5, c); p.circ(x + 3, y - 5, 5, c); }
function bench(p, x, y) { p.r(x, y, 18, 2, '#a8743f'); p.r(x, y - 4, 18, 2, '#c48b48'); p.r(x + 1, y + 2, 2, 4, '#5a3a20'); p.r(x + 15, y + 2, 2, 4, '#5a3a20'); }

const SCENES = {
  park(p, t) {
    p.grad(0, 50, [[0, '#8fd0ff'], [1, '#d8f1ff']]);
    cloud(p, 12 + ((t * 2) % 130) - 10, 12); cloud(p, 70 + ((t * 1.4) % 130) - 60, 20, 0.8);
    p.r(0, 46, 120, 44, '#8ccf6a'); p.r(0, 46, 120, 3, '#a6dd82');
    for (let i = 0; i < 40; i++) p.r(hash(i) * 120, 50 + hash(i + 40) * 38, 1, 2, '#6fb655');
    p.r(46, 60, 28, 30, '#e9d3a3'); p.r(50, 56, 20, 4, '#e9d3a3');
    tree(p, 14, 40); tree(p, 104, 42); tree(p, 30, 34, '#7cc46a'); tree(p, 92, 34, '#7cc46a');
    bench(p, 80, 58);
    [[10, 70, '#ff8fb1'], [22, 78, '#ffd84a'], [100, 74, '#ffffff'], [108, 82, '#ff8fb1'], [34, 84, '#c39bff']].forEach(([x, y, c]) => { p.r(x, y, 2, 2, c); p.r(x + 0.5, y + 2, 1, 2, '#4f8a3a'); });
  },
  cafe(p, t) {
    p.r(0, 0, 120, 58, '#f6e6cf'); p.r(0, 52, 120, 6, '#d9b98c');
    for (let x = 0; x < 120; x += 8) p.r(x, 0, 4, 52, '#f1dcc0');
    p.r(8, 8, 34, 28, '#7a4a2a'); p.r(10, 10, 30, 24, '#bfe6ff'); p.r(24, 10, 2, 24, '#7a4a2a'); p.r(10, 21, 30, 2, '#7a4a2a'); cloud(p, 13, 18, 0.5);
    p.r(78, 8, 32, 22, '#3b4a3f'); p.r(80, 10, 28, 18, '#2f3b33');
    ['#ffffff', '#ffd84a', '#ff8fb1'].forEach((c, i) => p.r(83, 13 + i * 5, 12 + i * 3, 2, c));
    [[56, 0], [100, 0]].forEach(([x], i) => { p.r(x, 0, 1, 10, '#5a3a20'); p.r(x - 4, 10, 9, 4, '#e8b44a'); p.circ(x + 0.5, 15, 2.4, (Math.floor(t * 2) + i) % 2 ? '#fff3b0' : '#ffe27a'); });
    for (let y = 58; y < 90; y += 6) for (let x = 0; x < 120; x += 6) p.r(x, y, 6, 6, ((x + y) / 6) % 2 ? '#e7d3b5' : '#d4b892');
    p.r(30, 62, 60, 4, '#a8743f'); p.r(34, 66, 4, 18, '#7a4a2a'); p.r(82, 66, 4, 18, '#7a4a2a');
    [[44, 56, '#ffffff'], [70, 56, '#ffb6c8']].forEach(([x, y, c], i) => { p.r(x, y, 7, 6, c); p.r(x + 7, y + 1, 2, 3, c); p.r(x + 1, y, 5, 2, '#a0643a'); const k = (t * 3 + i) % 6; p.r(x + 2 + (k % 2), y - 3 - k * 0.6, 1, 2, 'rgba(255,255,255,0.8)'); });
    p.r(56, 56, 8, 6, '#ffd6e2'); p.r(57, 54, 6, 2, '#ff6b9d'); p.r(59, 52, 2, 2, '#e53950');
  },
  fair(p, t) {
    p.grad(0, 60, [[0, '#ffb4c8'], [1, '#ffe6b0']]);
    const cx = 34, cy = 32, R = 22, a0 = t * 0.35;
    p.r(cx - 1, cy, 2, 34, '#8a8fa0'); p.r(cx - 10, cy + 30, 20, 4, '#8a8fa0');
    p.circ(cx, cy, R + 1, '#c9ccd8'); p.circ(cx, cy, R - 1, '#ffd8e4');
    for (let i = 0; i < 8; i++) { const a = a0 + (i * Math.PI) / 4, x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R; p.ctx.strokeStyle = '#ffffff'; p.ctx.lineWidth = Math.max(1, p.u * 0.6); p.ctx.beginPath(); p.ctx.moveTo(cx * p.u, cy * p.u); p.ctx.lineTo(x * p.u, y * p.u); p.ctx.stroke(); p.circ(x, y + 2, 3.2, ['#ff6b9d', '#4fc3f7', '#ffd84a', '#9dee7a'][i % 4]); }
    for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2; p.r(cx + Math.cos(a) * (R - 1), cy + Math.sin(a) * (R - 1), 1, 1, '#ffffff'); }
    p.circ(cx, cy, 3, '#ffffff');
    p.r(72, 36, 40, 26, '#fff3e0'); for (let x = 72; x < 112; x += 8) p.r(x, 30, 8, 8, (x / 8) % 2 ? '#e53950' : '#ffffff');
    p.r(90, 18, 4, 12, '#e53950'); p.r(91, 14, 2, 4, '#ffd84a');
    [[78, 50], [92, 50], [104, 50]].forEach(([x, y], i) => { const b = Math.sin(t * 3 + i) * 1.5; p.r(x, y - 8 + b, 1, 12, '#c8a050'); p.r(x - 3, y + b, 7, 4, ['#ff8fb1', '#7fd1ff', '#ffd84a'][i]); });
    p.r(0, 62, 120, 28, '#ffd59a'); for (let i = 0; i < 30; i++) p.r(hash(i) * 120, 64 + hash(i + 7) * 24, 1, 1, ['#ff6b9d', '#4fc3f7', '#9dee7a'][i % 3]);
    [[10, 10], [112, 8], [60, 6]].forEach(([x, y], i) => { const b = Math.sin(t * 1.5 + i) * 2; p.circ(x, y + b, 3, ['#ff5c8a', '#4fc3f7', '#ffd54f'][i]); p.r(x, y + 3 + b, 0.5, 8, 'rgba(90,70,60,0.6)'); });
  },
  sakura(p, t) {
    p.grad(0, 54, [[0, '#cfe8ff'], [1, '#fff0f6']]);
    p.r(0, 50, 120, 40, '#b8e09a'); p.r(36, 50, 48, 40, '#f2e2c4'); p.r(30, 74, 60, 16, '#f2e2c4');
    const blossom = (x, y) => { p.r(x - 1, y, 3, 16, '#6d4c41'); p.circ(x + 0.5, y - 2, 9, '#f8bcd0'); p.circ(x - 5, y + 1, 6, '#f9c9da'); p.circ(x + 6, y - 1, 6, '#f6aec6'); p.circ(x, y - 8, 6, '#fcd5e3'); };
    blossom(12, 34); blossom(106, 34); blossom(24, 44); blossom(96, 44);
    bench(p, 4, 66);
    for (let i = 0; i < 26; i++) { const x = (hash(i) * 140 + t * (6 + hash(i + 3) * 6)) % 130 - 5, y = (hash(i + 9) * 100 + t * (8 + hash(i + 5) * 6)) % 95; p.r(x, y, 2, 1, i % 2 ? '#f48fb1' : '#f8bbd0'); }
  },
  beach(p, t) {
    p.grad(0, 40, [[0, '#7cc8ff'], [1, '#ffe7c2']]);
    p.circ(98, 14, 7, '#fff3a0'); p.circ(98, 14, 5, '#ffe066');
    cloud(p, 14, 12, 0.7);
    p.r(0, 36, 120, 20, '#4fb3e8');
    for (let i = 0; i < 6; i++) { const x = (i * 24 + t * 6) % 140 - 12; p.r(x, 40 + (i % 3) * 5, 10, 1, '#bfe8ff'); }
    const wave = Math.sin(t * 1.6) * 1.5;
    p.r(0, 54 + wave, 120, 3, '#ffffff'); p.r(0, 56 + wave, 120, 34, '#f5dfae');
    for (let i = 0; i < 30; i++) p.r(hash(i) * 120, 60 + hash(i + 3) * 28, 1, 1, '#e4c98d');
    p.r(92, 46, 1.5, 30, '#8a6a4a'); for (let k = 0; k < 6; k++) { const a = Math.PI + (k / 5) * Math.PI; p.circ(93 + Math.cos(a) * 9, 47 + Math.sin(a) * 4, 3.4, k % 2 ? '#ff6b6b' : '#ffffff'); }
    [[18, 80, '#ffb6c8'], [104, 84, '#ffffff'], [30, 70, '#ffd84a']].forEach(([x, y, c]) => { p.circ(x, y, 2, c); p.r(x - 2, y, 4, 1, c); });
    p.r(10, 62, 12, 6, '#ff9f5a'); p.r(12, 60, 8, 2, '#ffc58a');
  },
  hill(p, t) {
    p.grad(0, 70, [[0, '#0f1638'], [1, '#3b3f7a']]);
    for (let i = 0; i < 40; i++) { const on = (Math.floor(t * 2) + i) % 5 !== 0; p.r(hash(i) * 120, hash(i + 20) * 52, 1, 1, on ? '#ffffff' : '#8a90c8'); }
    p.circ(92, 16, 7, '#fff6cf'); p.circ(95, 14, 6, '#3b3f7a');
    if ((t % 8) < 0.9) { const k = (t % 8) / 0.9; p.r(10 + k * 30, 8 + k * 10, 4, 1, '#ffffff'); }
    for (let x = 0; x < 120; x += 5) { const h = 4 + hash(x) * 8; p.r(x, 62 - h, 4, h, '#232850'); if (hash(x + 1) > 0.4) p.r(x + 1, 60 - h * 0.6, 1, 1, '#ffd84a'); }
    p.r(0, 60, 120, 30, '#1f3a2c'); p.circ(60, 92, 50, '#2c5a3a');
    bench(p, 48, 60);
    for (let i = 0; i < 8; i++) { const x = 10 + hash(i) * 100 + Math.sin(t + i) * 3, y = 66 + hash(i + 4) * 18 + Math.cos(t * 1.3 + i) * 2; if ((Math.floor(t * 3) + i) % 3) p.r(x, y, 1, 1, '#d8ff7a'); }
  },
};

// 장면 하나를 W×H 캔버스에 그린다(H = W × 3/4)
export function drawScene(ctx, id, W, t = 0) {
  const p = painter(ctx, W); p.ctx = ctx;
  ctx.clearRect(0, 0, W, (W * SCENE_H) / SCENE_W);
  (SCENES[id] ?? SCENES.park)(p, t);
}

// 햄찌 자리(장면 좌표 비율): 둘이면 나란히, 혼자면 가운데
export const hamsterSpots = (n) => (n > 1 ? [{ x: 0.4, y: 0.94 }, { x: 0.62, y: 0.94 }] : [{ x: 0.5, y: 0.94 }]);
export const HAMSTER_W = 0.24;   // 장면 폭 대비 햄찌 크기
