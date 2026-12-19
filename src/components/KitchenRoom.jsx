// 지하 주방 방 그림(2026-12-19 입체화) — 안쪽 벽·양옆 벽·원근 바닥·천장 들보 + 가구는 앞면·윗면·옆면 세 면으로 그린다.
// 소실점은 장면 가운데 위라서 가운데보다 왼쪽 물건은 오른쪽 옆면이, 오른쪽 물건은 왼쪽 옆면이 보인다.
// 누르는 자리·햄찌 자리는 KitchenDialog의 P와 fridgeGeo가 정한다(그림이 그 값을 따라 그린다). 크기·위치는 px, transform 없음.
import { memo } from 'react';
import { boxGeo, fridgeGeo } from '../lib/kitchenGeo';

const INK = '#2a1a10';
const stoveGeo = (W, H, fy, P) => { const d = W * 0.07; return boxGeo(W, P.stove.x - W * 0.1, P.stove.x + W * 0.1, fy + d * 0.55, H * 0.17, d); };
const pts = (...a) => a.map((p) => p.join(',')).join(' ');

function Box3({ g, front, top, side, stroke = INK, sw = 1.2 }) {
  const { x0, x1, yb, top: t, ox, oy } = g;
  const sx = ox > 0 ? x1 : x0;
  return (
    <g>
      <polygon points={pts([sx, t], [sx + ox, t - oy], [sx + ox, yb - oy], [sx, yb])} fill={side} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
      <polygon points={pts([x0, t], [x1, t], [x1 + ox, t - oy], [x0 + ox, t - oy])} fill={top} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
      <rect x={x0} y={t} width={x1 - x0} height={yb - t} fill={front} stroke={stroke} strokeWidth={sw} />
    </g>
  );
}

function KitchenRoom({ W, H, fy, P }) {
  const a = W * 0.055, ch = H * 0.045, vx = W / 2;
  const F = fridgeGeo(W, H, fy, P), S = stoveGeo(W, H, fy, P);
  // 바닥 판자: 뒤 모서리(a~W-a, fy) → 앞 모서리(0~W, H)
  const planks = 9, joints = [0.08, 0.2, 0.36, 0.56, 0.8];
  const fl = (t) => fy + (H - fy) * t;                                   // 앞쪽으로 갈수록 간격이 넓어지게 t는 미리 정한 값
  const fxAt = (u, t) => (a + u * (W - 2 * a)) * (1 - t) + u * W * t;   // u = 왼쪽 0 → 오른쪽 1, t = 뒤 0 → 앞 1
  const lx = P.ladderTop.x, lw = W * 0.045;
  const tb = P.table, tr = W * 0.13, ty = tb.y - H * 0.08;
  const bk = P.basket;
  const sh = { x0: W * 0.26, x1: W * 0.5, y: fy * 0.34 };
  return (
    <svg width={W} height={H} aria-hidden="true" style={{ position: 'absolute', left: 0, top: 0 }}>
      <defs>
        <pattern id="kr-brick" width="30" height="15" patternUnits="userSpaceOnUse">
          <rect width="30" height="15" fill="#5c4a3e" />
          <rect x="1" y="1" width="28" height="6" rx="1" fill="#7a6555" /><rect x="1" y="1" width="28" height="1.4" fill="#8d7766" />
          <rect x="-14" y="8.5" width="28" height="5.5" rx="1" fill="#715c4c" /><rect x="16" y="8.5" width="28" height="5.5" rx="1" fill="#6c5848" />
          <rect x="-14" y="8.5" width="28" height="1.2" fill="#847060" /><rect x="16" y="8.5" width="28" height="1.2" fill="#7f6b5b" />
          <circle cx="8" cy="4" r=".7" fill="#5c4a3e" /><circle cx="22" cy="11" r=".6" fill="#5c4a3e" />
        </pattern>
        <pattern id="kr-tile" width="12" height="12" patternUnits="userSpaceOnUse">
          <rect width="12" height="12" fill="#c9c2b3" /><rect x=".8" y=".8" width="10.4" height="10.4" rx="1.2" fill="#f1ece0" /><rect x="1.6" y="1.6" width="4" height="1.4" rx=".7" fill="#fff" opacity=".8" />
        </pattern>
        <linearGradient id="kr-wallshade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#140c06" stopOpacity=".55" /><stop offset=".35" stopColor="#140c06" stopOpacity=".1" /><stop offset=".82" stopColor="#140c06" stopOpacity=".05" /><stop offset="1" stopColor="#140c06" stopOpacity=".5" /></linearGradient>
        <linearGradient id="kr-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7a4e2c" /><stop offset=".3" stopColor="#a06c40" /><stop offset="1" stopColor="#b67c4a" /></linearGradient>
        <linearGradient id="kr-floorao" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1a0e06" stopOpacity=".55" /><stop offset="1" stopColor="#1a0e06" stopOpacity="0" /></linearGradient>
        <linearGradient id="kr-sideL" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#1e140e" /><stop offset="1" stopColor="#3e3028" /></linearGradient>
        <linearGradient id="kr-sideR" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stopColor="#1e140e" /><stop offset="1" stopColor="#3e3028" /></linearGradient>
        <linearGradient id="kr-steel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#d9dbe2" /><stop offset=".45" stopColor="#f4f5f8" /><stop offset="1" stopColor="#b9bcc6" /></linearGradient>
        <linearGradient id="kr-fridge" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#cfe6f8" /><stop offset=".3" stopColor="#eef8ff" /><stop offset="1" stopColor="#bcd8ee" /></linearGradient>
        <linearGradient id="kr-pot" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#b93f33" /><stop offset=".35" stopColor="#ef7666" /><stop offset="1" stopColor="#9a3026" /></linearGradient>
        <linearGradient id="kr-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d9a46a" /><stop offset="1" stopColor="#b47a44" /></linearGradient>
        <linearGradient id="kr-leg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#6a4224" /><stop offset=".4" stopColor="#a8703f" /><stop offset="1" stopColor="#5a361c" /></linearGradient>
        <linearGradient id="kr-rail" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#7a4e26" /><stop offset=".5" stopColor="#c48b52" /><stop offset="1" stopColor="#6a421f" /></linearGradient>
        <linearGradient id="kr-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2c1c10" /><stop offset="1" stopColor="#4d331d" /></linearGradient>
        <linearGradient id="kr-barrel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#6e4424" /><stop offset=".4" stopColor="#b07a46" /><stop offset="1" stopColor="#5a3519" /></linearGradient>
        <radialGradient id="kr-oven" cx="50%" cy="70%" r="70%"><stop offset="0" stopColor="#ffb25a" stopOpacity=".45" /><stop offset="1" stopColor="#1d1d24" stopOpacity="0" /></radialGradient>
        <radialGradient id="kr-vig" cx="50%" cy="45%" r="75%"><stop offset=".55" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".5" /></radialGradient>
        <radialGradient id="kr-shadow"><stop offset="0" stopColor="#1a0e06" stopOpacity=".5" /><stop offset="1" stopColor="#1a0e06" stopOpacity="0" /></radialGradient>
        <radialGradient id="kr-rug" cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#d9644e" /><stop offset=".7" stopColor="#c14f3c" /><stop offset=".72" stopColor="#f2d48a" /><stop offset=".8" stopColor="#f2d48a" /><stop offset=".82" stopColor="#a63e2e" /><stop offset="1" stopColor="#a63e2e" /></radialGradient>
      </defs>

      {/* 안쪽 벽(벽돌) + 위아래 그늘 */}
      <rect x={a} y="0" width={W - 2 * a} height={fy} fill="url(#kr-brick)" />
      {/* 화구 뒤 타일 */}
      <rect x={S.x0 - W * 0.03} y={fy - H * 0.36} width={S.x1 - S.x0 + W * 0.06} height={H * 0.36} fill="url(#kr-tile)" stroke="#8a7f6c" strokeWidth="1" />
      <rect x={a} y="0" width={W - 2 * a} height={fy} fill="url(#kr-wallshade)" />
      {/* 걸레받이(윗면이 보이는 돌) */}
      <polygon points={pts([a, fy - 7], [W - a, fy - 7], [W - a + 2, fy - 9], [a - 2, fy - 9])} fill="#8b7a6a" />
      <rect x={a} y={fy - 7} width={W - 2 * a} height="7" fill="#544438" stroke={INK} strokeWidth=".8" />
      {/* 양옆 벽 */}
      <polygon points={pts([0, 0], [a, ch], [a, fy], [0, H])} fill="url(#kr-sideL)" />
      <polygon points={pts([W, 0], [W - a, ch], [W - a, fy], [W, H])} fill="url(#kr-sideR)" />
      {Array.from({ length: 7 }, (_, k) => { const y = ch + (fy - ch) * (k / 7); return <g key={k} stroke="#160e09" strokeWidth=".8" opacity=".7"><line x1={a} y1={y} x2={0} y2={y * (H / fy) * 0.98} /><line x1={W - a} y1={y} x2={W} y2={y * (H / fy) * 0.98} /></g>; })}
      {/* 바닥: 원근 판자 */}
      <polygon points={pts([a, fy], [W - a, fy], [W, H], [0, H])} fill="url(#kr-floor)" />
      {Array.from({ length: planks - 1 }, (_, k) => { const u = (k + 1) / planks; return <line key={k} x1={fxAt(u, 0)} y1={fy} x2={fxAt(u, 1)} y2={H} stroke="#6b4222" strokeWidth="1.1" />; })}
      {joints.map((t, k) => Array.from({ length: planks }, (_, i) => { if ((i + k) % 2) return null; const u0 = i / planks, u1 = (i + 1) / planks, y = fl(t); return <line key={`${k}-${i}`} x1={fxAt(u0, t)} y1={y} x2={fxAt(u1, t)} y2={y} stroke="#6b4222" strokeWidth=".9" />; }))}
      {joints.map((t, k) => <circle key={'n' + k} cx={fxAt((k * 2 + 1.3) / planks, t + 0.05)} cy={fl(t + 0.05)} r={0.8 + t} fill="#5a361b" />)}
      <polygon points={pts([a, fy], [W - a, fy], [W - a + 6, fy + 12], [a - 6, fy + 12])} fill="url(#kr-floorao)" />
      {/* 천장 들보 */}
      <rect x="0" y="0" width={W} height={ch} fill="url(#kr-beam)" />
      {Array.from({ length: 6 }, (_, k) => { const x = a + (W - 2 * a) * ((k + 0.5) / 6); return <g key={k}><polygon points={pts([x - 7, ch], [x + 7, ch], [x + 7 + (vx - x) * 0.02, ch + 5], [x - 7 + (vx - x) * 0.02, ch + 5])} fill="#3a2614" /><rect x={x - 7} y="0" width="14" height={ch} fill="#5e3e22" stroke="#1d1209" strokeWidth=".8" /><rect x={x - 5} y="1" width="3" height={ch - 2} fill="#7a5530" opacity=".6" /></g>; })}
      <rect x="0" y={ch - 2} width={W} height="2" fill="#1d1209" />

      {/* 천장 구멍 + 빛줄기 */}
      <rect x={lx - W * 0.085} y="0" width={W * 0.17} height={ch + 2} fill="#fff6cf" />
      <rect x={lx - W * 0.085} y={ch - 1} width={W * 0.17} height="3" fill="#c9a874" />
      <path d={`M ${lx - W * 0.08} 0 L ${lx - W * 0.14} ${fy + H * 0.22} L ${lx + W * 0.14} ${fy + H * 0.22} L ${lx + W * 0.08} 0 Z`} fill="#fff6cf" opacity=".13" />
      <ellipse cx={lx} cy={fy + H * 0.16} rx={W * 0.13} ry={H * 0.05} fill="#fff6cf" opacity=".16" />

      {/* 마늘·고추 다발(선반과 조리도구 걸이 사이) */}
      {[0, 1].map((k) => { const x = W * (0.497 + k * 0.03), y0 = ch; return (
        <g key={k}>
          <line x1={x} y1={y0} x2={x} y2={y0 + H * (0.13 + k * 0.03)} stroke="#7a5a32" strokeWidth="1.2" />
          {Array.from({ length: 4 + k }, (_, i) => { const yy = y0 + 6 + i * H * 0.03; return k ? <path key={i} d={`M${x} ${yy} q ${i % 2 ? 6 : -6} 3 ${i % 2 ? 3 : -3} 10`} fill="none" stroke={i % 2 ? '#c8281e' : '#e0402e'} strokeWidth="3.4" strokeLinecap="round" /> : <g key={i}><ellipse cx={x + (i % 2 ? 2.5 : -2.5)} cy={yy + 3} rx="4" ry="3.6" fill="#f1e8d4" stroke="#8a7a5a" strokeWidth=".7" /><path d={`M${x + (i % 2 ? 2.5 : -2.5)} ${yy} v-2`} stroke="#8a7a5a" strokeWidth=".8" /><line x1={x + (i % 2 ? 1.5 : -3.5)} y1={yy + 1.4} x2={x + (i % 2 ? 1.5 : -3.5)} y2={yy + 5} stroke="#d9ccb0" strokeWidth=".7" /></g>; })}
        </g>
      ); })}

      {/* 선반(윗면이 보이는 판자 + 받침) + 항아리 */}
      {(() => { const g = boxGeo(W, sh.x0, sh.x1, sh.y + 5, 5, W * 0.05); return (
        <g>
          <ellipse cx={(sh.x0 + sh.x1) / 2} cy={sh.y + 12} rx={(sh.x1 - sh.x0) * 0.5} ry="5" fill="#1a0e06" opacity=".25" />
          {[0.15, 0.85].map((k) => { const x = sh.x0 + (sh.x1 - sh.x0) * k; return <path key={k} d={`M${x - 2} ${sh.y + 5} v10 l8 -10 z`} fill="#5a3a20" stroke={INK} strokeWidth=".8" />; })}
          <Box3 g={g} front="#8a5a32" top="#c48b52" side="#5e3c22" />
          {[0, 1, 2, 3].map((k) => {
            const x = sh.x0 + (sh.x1 - sh.x0) * (0.1 + k * 0.22), w = 13 - (k % 2) * 2, h = [16, 13, 18, 12][k], y = g.top - g.oy * 0.45, c = ['#f2c14e', '#d8574a', '#9bc85a', '#e9a2c4'][k];
            return (
              <g key={k}>
                <rect x={x} y={y - h} width={w} height={h} rx="3.5" fill={c} stroke={INK} strokeWidth="1" />
                <rect x={x + 2} y={y - h + 3} width="2.2" height={h - 6} rx="1" fill="#fff" opacity=".45" />
                <rect x={x + 1.5} y={y - h * 0.55} width={w - 3} height={h * 0.28} fill="#fff6e4" opacity=".85" />
                <ellipse cx={x + w / 2} cy={y - h} rx={w / 2 + 0.8} ry="2.4" fill="#f3e1c2" stroke={INK} strokeWidth=".8" />
                <ellipse cx={x + w / 2} cy={y - h - 1} rx={w / 2 - 1} ry="1.5" fill="#fff4dc" />
              </g>
            );
          })}
        </g>
      ); })()}

      {/* 조리도구 걸이 */}
      {(() => { const y = fy * 0.2, x0 = W * 0.53, x1 = W * 0.73; return (
        <g>
          <rect x={x0} y={y - 2} width={x1 - x0} height="4" rx="2" fill="#7c7f8c" stroke={INK} strokeWidth=".8" /><rect x={x0 + 2} y={y - 1.4} width={x1 - x0 - 4} height="1.2" fill="#d6d9e2" />
          {[x0 + 2, x1 - 2].map((x) => <circle key={x} cx={x} cy={y} r="2.6" fill="#5a5d68" stroke={INK} strokeWidth=".7" />)}
          {/* 국자 */}
          <path d={`M${W * 0.565} ${y} v${fy * 0.23}`} stroke="#a7aab6" strokeWidth="2.6" strokeLinecap="round" />
          <path d={`M${W * 0.565 - 6} ${y + fy * 0.23} a6 5 0 0 0 12 0 z`} fill="#b9bcc8" stroke={INK} strokeWidth=".9" /><ellipse cx={W * 0.565} cy={y + fy * 0.23} rx="6" ry="1.6" fill="#e9ebf0" />
          {/* 뒤집개 */}
          <path d={`M${W * 0.61} ${y} v${fy * 0.16}`} stroke="#6a4a2a" strokeWidth="2.6" strokeLinecap="round" />
          <rect x={W * 0.61 - 5} y={y + fy * 0.16} width="10" height="11" rx="1.5" fill="#c8cbd6" stroke={INK} strokeWidth=".8" />{[0, 1, 2].map((k) => <line key={k} x1={W * 0.61 - 3 + k * 3} y1={y + fy * 0.16 + 3} x2={W * 0.61 - 3 + k * 3} y2={y + fy * 0.16 + 9} stroke="#8a8e9a" strokeWidth=".8" />)}
          {/* 프라이팬 */}
          <path d={`M${W * 0.68} ${y} v${fy * 0.1}`} stroke="#2e2e36" strokeWidth="3.4" strokeLinecap="round" />
          <circle cx={W * 0.68} cy={y + fy * 0.1 + W * 0.04} r={W * 0.04} fill="#3a3a44" stroke="#15151b" strokeWidth="1.4" />
          <circle cx={W * 0.68} cy={y + fy * 0.1 + W * 0.04} r={W * 0.03} fill="#4d4d5a" />
          <path d={`M${W * 0.68 - W * 0.022} ${y + fy * 0.1 + W * 0.025} a${W * 0.03} ${W * 0.03} 0 0 1 ${W * 0.026} -${W * 0.012}`} fill="none" stroke="#8a8a9a" strokeWidth="1.4" strokeLinecap="round" />
          {/* 거품기 */}
          <path d={`M${W * 0.715} ${y} v${fy * 0.12}`} stroke="#6a4a2a" strokeWidth="2.4" strokeLinecap="round" />
          {[-4, -1.5, 1.5, 4].map((d) => <path key={d} d={`M${W * 0.715} ${y + fy * 0.12} q ${d} 10 0 16`} fill="none" stroke="#b9bcc8" strokeWidth=".9" />)}
        </g>
      ); })()}

      {/* 화구: 앞면(오븐 창·손잡이·손잡이 바) + 윗면(화구 두 개) + 옆면 */}
      <ellipse cx={(S.x0 + S.x1) / 2} cy={S.yb + 2} rx={(S.x1 - S.x0) * 0.62} ry="7" fill="url(#kr-shadow)" />
      <Box3 g={S} front="url(#kr-steel)" top="#9fa2ae" side="#8a8d99" />
      {[0.3, 0.7].map((k) => { const cx = S.x0 + (S.x1 - S.x0) * k + S.ox * 0.5, cy = S.top - S.oy * 0.5; return <g key={k}><ellipse cx={cx} cy={cy} rx={W * 0.032} ry={S.oy * 0.32} fill="#26262e" stroke="#111" strokeWidth=".8" /><ellipse cx={cx} cy={cy} rx={W * 0.02} ry={S.oy * 0.18} fill="none" stroke="#55555f" strokeWidth="1" /></g>; })}
      <rect x={S.x0} y={S.top} width={S.x1 - S.x0} height="7" fill="#7d808c" stroke={INK} strokeWidth=".8" />
      {[0.18, 0.39, 0.61, 0.82].map((k) => <circle key={k} cx={S.x0 + (S.x1 - S.x0) * k} cy={S.top + 3.5} r="2.3" fill="#2e2e36" stroke="#111" strokeWidth=".5" />)}
      <rect x={S.x0 + W * 0.02} y={S.top + 12} width={S.x1 - S.x0 - W * 0.04} height="3.5" rx="1.7" fill="#c6c9d2" stroke={INK} strokeWidth=".8" />
      {(() => { const x = S.x0 + W * 0.03, y = S.top + 20, w = S.x1 - S.x0 - W * 0.06, h = (S.yb - S.top) - 28; return (
        <g><rect x={x} y={y} width={w} height={h} rx="3" fill="#24242c" stroke="#111" strokeWidth="1.2" /><rect x={x} y={y} width={w} height={h} rx="3" fill="url(#kr-oven)" />
          <path d={`M${x + 4} ${y + 3} l${w * 0.25} 0 l-${w * 0.12} ${h - 6} l-${w * 0.13} 0 z`} fill="#fff" opacity=".1" />
          <line x1={x + 4} y1={y + h * 0.72} x2={x + w - 4} y2={y + h * 0.72} stroke="#4a4a56" strokeWidth="1" /></g>
      ); })()}
      {/* 냄비(윗면 타원) */}
      {(() => { const cx = P.stove.x - W * 0.035, w = W * 0.1, yb = S.top - S.oy * 0.45, h = H * 0.08; return (
        <g>
          <rect x={cx - w / 2} y={yb - h} width={w} height={h} rx="3" fill="url(#kr-pot)" stroke={INK} strokeWidth="1.2" />
          <ellipse cx={cx} cy={yb} rx={w / 2} ry="3" fill="#9a3026" stroke={INK} strokeWidth="1" />
          {[-1, 1].map((d) => <rect key={d} x={cx + d * (w / 2 + 3) - 3} y={yb - h + 5} width="6" height="3" rx="1.5" fill="#3a2618" />)}
          <ellipse cx={cx} cy={yb - h} rx={w / 2 + 2} ry="4" fill="#c94a3c" stroke={INK} strokeWidth="1.1" />
          <ellipse cx={cx} cy={yb - h - 1} rx={w / 2 - 2} ry="2.6" fill="#e2685a" />
          <ellipse cx={cx} cy={yb - h - 4} rx="3" ry="2" fill="#3a2618" />
          <rect x={cx - w / 2 + 3} y={yb - h + 6} width="2.4" height={h - 10} rx="1.2" fill="#fff" opacity=".4" />
        </g>
      ); })()}

      {/* 냉장고: 옆면·윗면 + 앞면(위·아래 문, 손잡이, 자석, 쪽지) — 문 열림은 KitchenDialog가 이 자리 위에 덮는다 */}
      <ellipse cx={(F.x0 + F.x1) / 2} cy={F.yb + 2} rx={(F.x1 - F.x0) * 0.7} ry="7" fill="url(#kr-shadow)" />
      <Box3 g={F} front="url(#kr-fridge)" top="#f4fbff" side="#9ebfd8" />
      {(() => { const { x0, x1, top, yb } = F, w = x1 - x0, mid = top + (yb - top) * 0.36; return (
        <g>
          <line x1={x0} y1={mid} x2={x1} y2={mid} stroke={INK} strokeWidth="1.2" />
          <rect x={x0 + 1} y={mid + 1} width={w - 2} height="2" fill="#a9c6dc" />
          <rect x={x0 + w * 0.12} y={top + (mid - top) * 0.35} width="4" height={(mid - top) * 0.4} rx="2" fill="#a7aab6" stroke={INK} strokeWidth=".7" />
          <rect x={x0 + w * 0.12} y={mid + 8} width="4" height={(yb - mid) * 0.32} rx="2" fill="#a7aab6" stroke={INK} strokeWidth=".7" />
          <rect x={x0 + w * 0.12 + 1} y={mid + 9} width="1.2" height={(yb - mid) * 0.3} fill="#fff" opacity=".7" />
          <circle cx={x0 + w * 0.72} cy={top + 12} r="4" fill="#ff8fb0" stroke={INK} strokeWidth=".8" /><circle cx={x0 + w * 0.7} cy={top + 10.6} r="1.2" fill="#fff" opacity=".8" />
          <g transform={`rotate(-6 ${x0 + w * 0.6} ${mid + 18})`}><rect x={x0 + w * 0.42} y={mid + 10} width={w * 0.36} height={w * 0.42} fill="#fffbe8" stroke="#a89a70" strokeWidth=".7" />{[0, 1, 2].map((k) => <line key={k} x1={x0 + w * 0.46} y1={mid + 16 + k * 4} x2={x0 + w * 0.74 - k * 3} y2={mid + 16 + k * 4} stroke="#9a8a68" strokeWidth=".7" />)}<circle cx={x0 + w * 0.6} cy={mid + 10} r="2" fill="#5cb85c" stroke={INK} strokeWidth=".5" /></g>
          <rect x={x0 + 3} y={top + 3} width="3" height={yb - top - 6} rx="1.5" fill="#fff" opacity=".55" />
          {/* 냉장고 위 바구니 */}
          <path d={`M${x0 + w * 0.15 + F.ox * 0.5} ${top - F.oy * 0.5} l${w * 0.7} 0 l-3 -10 l-${w * 0.7 - 6} 0 z`} fill="#d9a24a" stroke={INK} strokeWidth=".9" />
          {[0.3, 0.5, 0.7].map((k) => <line key={k} x1={x0 + w * (0.15 + k * 0.7) + F.ox * 0.5} y1={top - F.oy * 0.5} x2={x0 + w * (0.15 + k * 0.7) + F.ox * 0.5 - 1} y2={top - F.oy * 0.5 - 10} stroke="#a8742c" strokeWidth=".8" />)}
          <circle cx={x0 + w * 0.42 + F.ox * 0.5} cy={top - F.oy * 0.5 - 12} r="4" fill="#e8483c" stroke={INK} strokeWidth=".7" /><circle cx={x0 + w * 0.58 + F.ox * 0.5} cy={top - F.oy * 0.5 - 11} r="3.6" fill="#f2c14e" stroke={INK} strokeWidth=".7" />
        </g>
      ); })()}

      {/* 깔개 + 식탁(두께 있는 둥근 판 + 기둥 + 받침) */}
      <ellipse cx={tb.x} cy={tb.y + 2} rx={W * 0.2} ry={H * 0.07} fill="url(#kr-rug)" opacity=".9" />
      <ellipse cx={tb.x} cy={tb.y + 2} rx={W * 0.2} ry={H * 0.07} fill="none" stroke="#7a2a1e" strokeWidth="1" />
      <ellipse cx={tb.x} cy={tb.y - 1} rx={W * 0.09} ry={H * 0.022} fill="#1a0e06" opacity=".35" />
      <path d={`M${tb.x - 4} ${ty + 4} L${tb.x - 5} ${tb.y - 4} L${tb.x + 5} ${tb.y - 4} L${tb.x + 4} ${ty + 4} Z`} fill="url(#kr-leg)" stroke={INK} strokeWidth="1" />
      <ellipse cx={tb.x} cy={tb.y - 3} rx={W * 0.05} ry={H * 0.014} fill="#7a4e2a" stroke={INK} strokeWidth="1" />
      <path d={`M${tb.x - tr} ${ty} v4 a${tr} ${H * 0.035} 0 0 0 ${tr * 2} 0 v-4`} fill="#8a5a32" stroke={INK} strokeWidth="1.2" />
      <ellipse cx={tb.x} cy={ty} rx={tr} ry={H * 0.035} fill="url(#kr-wood)" stroke={INK} strokeWidth="1.2" />
      <ellipse cx={tb.x} cy={ty} rx={tr * 0.8} ry={H * 0.026} fill="none" stroke="#c48b52" strokeWidth=".8" opacity=".8" />
      <path d={`M${tb.x - tr * 0.7} ${ty - 4} q ${tr * 0.3} -3 ${tr * 0.6} -2`} fill="none" stroke="#fff" strokeWidth="1.4" opacity=".4" strokeLinecap="round" />
      {/* 꽃병 */}
      <g>
        <path d={`M${tb.x + tr * 0.5} ${ty - 1} q -4 -2 -3 -8 q 1 -3 3 -3 q 2 0 3 3 q 1 6 -3 8 z`} fill="#7ec4e8" stroke={INK} strokeWidth=".8" />
        <path d={`M${tb.x + tr * 0.5} ${ty - 12} q -3 -6 -1 -10 M${tb.x + tr * 0.5} ${ty - 12} q 3 -5 5 -7`} stroke="#4f9a3c" strokeWidth="1" fill="none" />
        <circle cx={tb.x + tr * 0.5 - 1} cy={ty - 23} r="2.6" fill="#ff8fb0" stroke={INK} strokeWidth=".6" /><circle cx={tb.x + tr * 0.5 + 5} cy={ty - 20} r="2.3" fill="#ffe27a" stroke={INK} strokeWidth=".6" />
      </g>

      {/* 사다리(둥근 기둥 + 가로대) */}
      {[-1, 1].map((d) => <rect key={d} x={lx + d * lw - 2.5} y="0" width="5" height={fy + H * 0.13} rx="2" fill="url(#kr-rail)" stroke={INK} strokeWidth="1" />)}
      {Array.from({ length: 9 }, (_, k) => { const y = H * 0.06 + k * ((fy + H * 0.08) / 9); return <g key={k}><rect x={lx - lw} y={y} width={lw * 2} height="3.6" rx="1.8" fill="#c9925a" stroke={INK} strokeWidth=".8" /><rect x={lx - lw + 1} y={y + 0.6} width={lw * 2 - 2} height="1" fill="#e8b884" /></g>; })}
      <ellipse cx={lx} cy={fy + H * 0.13} rx={lw * 1.6} ry="3" fill="#1a0e06" opacity=".35" />

      {/* 선물 바구니(엮은 결 + 리본) */}
      <ellipse cx={bk.x} cy={bk.y + 1} rx="20" ry="4.5" fill="#1a0e06" opacity=".35" />
      <path d={`M ${bk.x - 17} ${bk.y - 14} L ${bk.x + 17} ${bk.y - 14} L ${bk.x + 12} ${bk.y} L ${bk.x - 12} ${bk.y} Z`} fill="#d9a24a" stroke={INK} strokeWidth="1.2" />
      {[-9, -3, 3, 9].map((d) => <line key={d} x1={bk.x + d * 1.4} y1={bk.y - 14} x2={bk.x + d} y2={bk.y} stroke="#a8742c" strokeWidth=".9" />)}
      {[-10, -5].map((d) => <line key={d} x1={bk.x - 16 - d * 0.3} y1={bk.y + d} x2={bk.x + 16 + d * 0.3} y2={bk.y + d} stroke="#a8742c" strokeWidth=".8" />)}
      <ellipse cx={bk.x} cy={bk.y - 14} rx="17" ry="3.4" fill="#b47e2e" stroke={INK} strokeWidth="1" />
      <ellipse cx={bk.x} cy={bk.y - 14.4} rx="14" ry="2.2" fill="#3a2410" />
      <path d={`M ${bk.x - 12} ${bk.y - 14} Q ${bk.x} ${bk.y - 36} ${bk.x + 12} ${bk.y - 14}`} fill="none" stroke="#8a5a32" strokeWidth="3" />
      <path d={`M ${bk.x - 12} ${bk.y - 14} Q ${bk.x} ${bk.y - 36} ${bk.x + 12} ${bk.y - 14}`} fill="none" stroke="#c48b52" strokeWidth="1" />
      <rect x={bk.x - 3} y={bk.y - 13} width="6" height="13" fill="#ff7aa8" />
      <path d={`M${bk.x} ${bk.y - 12} l-6 -4 l0 6 z M${bk.x} ${bk.y - 12} l6 -4 l0 6 z`} fill="#ff5c93" stroke={INK} strokeWidth=".6" />

      {/* 앞쪽 소품: 오른쪽 나무통 · 왼쪽 밀가루 자루 */}
      {(() => { const cx = W * 0.92, yb = H - 3, w = W * 0.12, h = H * 0.13; return (
        <g>
          <ellipse cx={cx} cy={yb} rx={w * 0.62} ry="5" fill="#1a0e06" opacity=".4" />
          <path d={`M${cx - w / 2} ${yb - h} q -4 ${h / 2} 0 ${h} h${w} q 4 -${h / 2} 0 -${h} z`} fill="url(#kr-barrel)" stroke={INK} strokeWidth="1.1" />
          {[0.18, 0.82].map((k) => <path key={k} d={`M${cx - w / 2 - 2} ${yb - h * k} h${w + 4}`} stroke="#3e3f48" strokeWidth="2.6" />)}
          <ellipse cx={cx} cy={yb - h} rx={w / 2} ry="4" fill="#8a5a32" stroke={INK} strokeWidth="1" /><ellipse cx={cx} cy={yb - h} rx={w / 2 - 3} ry="2.6" fill="#a06c3e" />
          <circle cx={cx - 3} cy={yb - h - 4} r="4.5" fill="#e8483c" stroke={INK} strokeWidth=".7" /><circle cx={cx + 5} cy={yb - h - 3} r="4" fill="#9bc85a" stroke={INK} strokeWidth=".7" />
        </g>
      ); })()}
      {(() => { const cx = W * 0.075, yb = H - 3, w = W * 0.085; return (
        <g>
          <ellipse cx={cx + 3} cy={yb} rx={w * 0.6} ry="4" fill="#1a0e06" opacity=".4" />
          <path d={`M${cx - w / 2} ${yb} q -2 -${w * 0.7} ${w * 0.15} -${w * 0.95} l${w * 0.7} 0 q ${w * 0.17} ${w * 0.25} ${w * 0.15} ${w * 0.95} z`} fill="#efe4cc" stroke={INK} strokeWidth="1" />
          <path d={`M${cx - w * 0.36} ${yb - w * 0.95} q ${w * 0.36} -6 ${w * 0.72} 0`} fill="none" stroke="#a89068" strokeWidth="1.6" />
          <text x={cx} y={yb - w * 0.38} textAnchor="middle" fontSize={w * 0.24} fontFamily="Jua, sans-serif" fill="#a85a3a">밀</text>
        </g>
      ); })()}

      {/* 가장자리 어둠 */}
      <rect width={W} height={H} fill="url(#kr-vig)" />
    </svg>
  );
}
export default memo(KitchenRoom);
