// 부리부리랜드 확대 화면 배경·입체 부품(2026-12-20) — 확대 그림은 세로로 긴 틀(300×380)을 꽉 채운다.
// 벽(방마다 무늬) + 바닥(체크·판자·콘크리트, 안쪽으로 좁아지는 원근) + 가장자리 어둠. 빛은 왼쪽 위(zoomKit와 같음).
// 크기·위치는 SVG 좌표로 직접(HTML 요소에 transform: scale 안 씀).
import { shade } from '../horror/iso';

const W0 = -40, W1 = 340, BOT = 440;
// 바닥 원근: 줄 k(0~n)의 y, 세로선 c의 x(가로 위치 u는 −1~1)
const rowY = (fy, k, n) => fy + (BOT - fy) * (k / n) ** 1.55;
const colX = (u, y, fy) => 150 + u * (150 + (y - fy) * 1.15);

export function Floor({ fy, kind = 'checker', fc = ['#c9bca6', '#4a2a34'] }) {
  const n = 7, cols = 8;
  const ys = Array.from({ length: n + 1 }, (_, k) => rowY(fy, k, n));
  const cells = [];
  if (kind === 'checker') {
    for (let r = 0; r < n; r++) for (let c = -cols; c < cols; c++) {
      const u0 = c / 4, u1 = (c + 1) / 4, a = ys[r], b = ys[r + 1];
      cells.push(<path key={`${r}.${c}`} d={`M${colX(u0, a, fy)} ${a} L${colX(u1, a, fy)} ${a} L${colX(u1, b, fy)} ${b} L${colX(u0, b, fy)} ${b}z`} fill={fc[(r + c + 40) % 2]} />);
    }
  }
  const base = kind === 'checker' ? fc[0] : kind === 'plank' ? '#4a3020' : kind === 'concrete' ? '#34362f' : kind;
  return (
    <g pointerEvents="none">
      <rect x={W0} y={fy} width={W1 - W0} height={BOT - fy} fill={base} />
      {cells}
      {kind === 'plank' && Array.from({ length: 17 }, (_, i) => { const u = (i - 8) / 4; return <path key={i} d={`M${colX(u, fy, fy)} ${fy} L${colX(u, BOT, fy)} ${BOT}`} stroke="#1e130b" strokeWidth="1.6" />; })}
      {kind === 'plank' && <rect x={W0} y={fy} width={W1 - W0} height={BOT - fy} fill="url(#zk-wood)" opacity=".7" />}
      {kind === 'concrete' && <g>{Array.from({ length: 9 }, (_, i) => { const u = (i - 4) / 2.2; return <path key={i} d={`M${colX(u, fy, fy)} ${fy} L${colX(u, BOT, fy)} ${BOT}`} stroke="#22241f" strokeWidth="1.2" />; })}{ys.slice(1, -1).map((y, i) => <path key={`h${i}`} d={`M${W0} ${y} H${W1}`} stroke="#22241f" strokeWidth="1" />)}<rect x={W0} y={fy} width={W1 - W0} height={BOT - fy} fill="url(#zk-grime)" /></g>}
      {/* 벽 쪽(안쪽)이 어둡고 앞이 조금 밝게 */}
      <rect x={W0} y={fy} width={W1 - W0} height={BOT - fy} fill="url(#zb-fl)" />
      <rect x={W0} y={fy - 3} width={W1 - W0} height="5" fill="#000" opacity=".5" />
    </g>
  );
}

// 벽: stripe = [바탕, 줄] 세로 줄무늬 / 'diamond' / 'night' / 'brick' / 'concrete'
export function Wall({ fy, kind = 'stripe', c = ['#5e3a46', '#77505a'], wains }) {
  return (
    <g pointerEvents="none">
      <rect x={W0} y="-40" width={W1 - W0} height={fy + 40} fill={c[0]} />
      {kind === 'stripe' && Array.from({ length: 16 }, (_, i) => <rect key={i} x={W0 + i * 26} y="-40" width="13" height={fy + 40} fill={c[1]} />)}
      {kind === 'diamond' && Array.from({ length: 14 }, (_, i) => Array.from({ length: Math.ceil((fy + 40) / 30) }, (_, j) => <path key={`${i}.${j}`} d={`M${W0 + i * 30 + (j % 2) * 15} ${-40 + j * 30} l7 15 l-7 15 l-7 -15z`} fill={c[1]} />))}
      {kind === 'night' && Array.from({ length: 34 }, (_, i) => <circle key={i} cx={(i * 53) % 380 - 40} cy={(i * 37) % fy - 30} r={i % 5 ? 0.9 : 1.6} fill="#fff" opacity={0.35 + (i % 3) * 0.2} />)}
      {kind === 'brick' && Array.from({ length: Math.ceil((fy + 40) / 22) }, (_, r) => Array.from({ length: 9 }, (_, k) => <rect key={`${r}.${k}`} x={W0 + k * 46 - (r % 2) * 23} y={-40 + r * 22} width="44" height="20" fill={c[1]} stroke={shade(c[0], 0.7)} strokeWidth="1" />))}
      <rect x={W0} y="-40" width={W1 - W0} height={fy + 40} fill="url(#zk-grime)" />
      {wains && <g><rect x={W0} y={fy - 46} width={W1 - W0} height="46" fill={wains} /><rect x={W0} y={fy - 46} width={W1 - W0} height="46" fill="url(#zk-wood)" /><rect x={W0} y={fy - 49} width={W1 - W0} height="5" fill={shade(wains, 1.4)} /></g>}
      <rect x={W0} y="-40" width={W1 - W0} height={fy + 40} fill="url(#zb-wall)" />
    </g>
  );
}

// 배경 한 벌 + 공용 그라데이션. top = 그 위에 그릴 것(물건)
export function Bg({ fy = 250, wall, floor }) {
  return (
    <g>
      <defs>
        <linearGradient id="zb-fl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity=".55" /><stop offset=".45" stopColor="#000" stopOpacity=".1" /><stop offset="1" stopColor="#000" stopOpacity=".45" /></linearGradient>
        <radialGradient id="zb-wall" cx=".5" cy=".7" r=".8"><stop offset="0" stopColor="#000" stopOpacity="0" /><stop offset=".7" stopColor="#000" stopOpacity=".35" /><stop offset="1" stopColor="#000" stopOpacity=".7" /></radialGradient>
        <radialGradient id="zb-vig" cx=".5" cy=".5" r=".72"><stop offset=".6" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".7" /></radialGradient>
        <radialGradient id="zb-spot" cx=".5" cy=".45" r=".5"><stop offset="0" stopColor="#ffe8c0" stopOpacity=".2" /><stop offset="1" stopColor="#ffe8c0" stopOpacity="0" /></radialGradient>
      </defs>
      <Wall fy={fy} {...wall} />
      <Floor fy={fy} {...floor} />
      <ellipse cx="150" cy={fy - 40} rx="190" ry="210" fill="url(#zb-spot)" pointerEvents="none" />
    </g>
  );
}
// 맨 위에 덮는 가장자리 어둠(누르는 데 방해 안 되게)
export const Vig = () => <rect x="-40" y="-40" width="380" height="480" fill="url(#zb-vig)" pointerEvents="none" />;

// 세로 원기둥(위에서 본 타원 + 옆면 명암). top = 윗면 그릴지
export function Cyl({ cx, y, rx, ry = rx * 0.28, h, c, top = true, children }) {
  const id = `zb-cy-${c.replace('#', '')}`;
  return (
    <g>
      <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={shade(c, 0.5)} /><stop offset=".22" stopColor={shade(c, 1.05)} /><stop offset=".34" stopColor={shade(c, 1.4)} /><stop offset=".5" stopColor={c} /><stop offset=".85" stopColor={shade(c, 0.6)} /><stop offset="1" stopColor={shade(c, 0.35)} /></linearGradient></defs>
      <path d={`M${cx - rx} ${y} V${y + h} A${rx} ${ry} 0 0 0 ${cx + rx} ${y + h} V${y}z`} fill={`url(#${id})`} stroke={shade(c, 0.35)} strokeWidth="1" />
      {children}
      {top && <ellipse cx={cx} cy={y} rx={rx} ry={ry} fill={shade(c, 1.2)} stroke={shade(c, 0.35)} strokeWidth="1" />}
    </g>
  );
}

// 팝콘 한 알(구름처럼 부푼 덩어리, 가운데 노릇한 속)
export const Kernel = ({ x, y, s = 1, r = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
    <path d="M-5.2 1.4 a3.2 3.2 0 0 1 1.6 -5.4 a3.4 3.4 0 0 1 5.8 -0.6 a3 3 0 0 1 3.4 4.2 a3.2 3.2 0 0 1 -2.6 4.6 a3.4 3.4 0 0 1 -5.4 0.4 a3 3 0 0 1 -2.8 -3.2z" fill="#fff6d8" stroke="#c8a050" strokeWidth=".6" />
    <path d="M-1.8 -0.6 a1.6 1.6 0 0 1 2.8 -0.6 a1.4 1.4 0 0 1 0.6 2.4" stroke="#e0b860" strokeWidth=".8" fill="none" />
    <circle cx=".6" cy="1.4" r="1.2" fill="#d89a3a" opacity=".8" />
    <ellipse cx="-2.6" cy="-2.4" rx="1.4" ry=".8" fill="#fff" opacity=".8" />
  </g>
);
