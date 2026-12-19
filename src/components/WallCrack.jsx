// 미니룸 벽 아래쪽 금(2026-12-19) — 방탈출로 가는 두 번째 길. 낮이든 밤이든 첫 방 벽 밑동에 가는 금이 가 있고,
// 가끔 회반죽 부스러기가 톡 떨어진다(밤엔 금 사이로 붉은 빛이 아주 옅게). 누르면 금이 쩍 번지고 조각이 떨어지며 쥐구멍만 한 구멍이 난다.
// 벽 기울기(왼쪽 벽은 모서리 쪽으로 올라가고 오른쪽 벽은 내려간다)대로 그리고, 크기·위치는 px(SVG 좌표)로 직접 — transform: scale 안 씀.
// 상태: open 0 금 · 1 부서지는 중 · 2 구멍.
import { crackBox } from '../lib/wallCrackGeo';

const INK = 'rgba(38,22,12,0.82)', LIT = 'rgba(255,250,235,0.45)';
// 금 모양(구멍 반폭 hw, 높이 hh 기준 비율) — 위로 갈라지는 줄기 + 양옆 잔가지
const MAIN = [[0, 0], [0.12, 0.28], [-0.06, 0.52], [0.1, 0.78], [-0.02, 1.02], [0.14, 1.3], [0.06, 1.55]];
const BR = [[[-0.06, 0.52], [-0.38, 0.66], [-0.52, 0.9]], [[0.1, 0.78], [0.42, 0.9], [0.6, 0.86]], [[-0.02, 1.02], [-0.3, 1.2]], [[0.12, 0.28], [0.46, 0.22]]];
const BIG = [[[0.14, 1.3], [0.5, 1.48], [0.8, 1.42]], [[-0.38, 0.66], [-0.82, 0.6]], [[0.06, 1.55], [-0.2, 1.85]], [[0.42, 0.9], [0.86, 1.06]]];
// 구멍 테두리(아치, 들쭉날쭉) — [x 비율, 높이 비율]
const ARCH = [[-1, 0], [-1.02, 0.3], [-0.94, 0.58], [-0.8, 0.78], [-0.56, 0.94], [-0.3, 1.02], [0, 1.06], [0.26, 0.98], [0.5, 1.0], [0.74, 0.8], [0.9, 0.6], [1.02, 0.32], [1, 0]];
const KF = `@keyframes wcCrumb{0%,86%{opacity:0;transform:translate(0,0)}87%{opacity:1}97%{opacity:1;transform:translate(var(--dx),var(--dy))}100%{opacity:0;transform:translate(var(--dx),var(--dy))}}
@keyframes wcPuff{0%,95%{opacity:0;transform:scale(.4)}97%{opacity:.55}100%{opacity:0;transform:scale(1.5)}}
@keyframes wcFall{0%{opacity:1;transform:translate(0,0) rotate(0)}100%{opacity:0;transform:translate(var(--dx),var(--dy)) rotate(var(--r))}}
@keyframes wcShake{0%,100%{translate:0 0}20%{translate:-1.5px 0}40%{translate:1.5px 0}60%{translate:-1px 0}80%{translate:1px 0}}
@keyframes wcGlow{0%,100%{opacity:.18}50%{opacity:.42}}
@keyframes wcIn{from{opacity:0}to{opacity:1}}`;

export default function WallCrack({ hw, hh, s, side, open, night, reduce }) {
  const k = side === 'l' ? -s : s, { w: W, h: H, bx, by } = crackBox(hw, hh, s);                                  // 금 밑동(걸레받이 아래 끝) = 그림 상자 안 (bx, by)
  const P = (u, z) => [bx + u * hw, by + u * hw * k - z * hh];   // u = 가로(반폭 배수), z = 높이(hh 배수)
  const line = (a) => a.map(([u, z]) => P(u, z).join(',')).join(' ');
  const cracks = [MAIN, ...BR, ...(open ? BIG : [])];
  const arch = line(ARCH), inner = line(ARCH.map(([u, z]) => [u * 0.8, z * 0.86]));
  const floorY = (u) => P(u, 0)[1];
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true" style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible', pointerEvents: 'none', shapeRendering: 'crispEdges' }}>
      <style>{KF}</style>
      <defs>
        <radialGradient id="wcHole" cx="50%" cy="85%" r="75%"><stop offset="0" stopColor={night ? '#3a0606' : '#1c120c'} /><stop offset="1" stopColor="#050302" /></radialGradient>
        <filter id="wcBlur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.2" /></filter>
      </defs>
      <g style={{ animation: open === 1 && !reduce ? 'wcShake .5s linear' : 'none' }}>
        {/* 밤: 금 사이로 붉은 빛이 옅게 */}
        {night && !open && <polyline points={line(MAIN)} fill="none" stroke="#ff2a10" strokeWidth="4" filter="url(#wcBlur)" style={{ animation: reduce ? 'none' : 'wcGlow 4.5s ease-in-out infinite', opacity: 0.3 }} />}
        {open === 2 && (
          <g style={{ animation: reduce ? 'none' : 'wcIn .4s ease-out' }}>
            {/* 깨진 회반죽 테두리 → 안쪽 어둠 → 안쪽 아랫벽 두께 */}
            <polygon points={arch} fill="#d9cdb8" stroke={INK} strokeWidth="1.2" />
            <polygon points={inner} fill="url(#wcHole)" />
            <polygon points={line([[-0.8, 0], [0.8, 0], [0.6, 0.12], [-0.6, 0.12]])} fill="#2a1a10" />
            {night && <ellipse cx={P(0, 0.35)[0]} cy={P(0, 0.35)[1]} rx={hw * 0.5} ry={hh * 0.3} fill="#c01808" filter="url(#wcBlur)" style={{ animation: reduce ? 'none' : 'wcGlow 3.2s ease-in-out infinite' }} />}
            {/* 구멍 안에서 새어 나오는 찬 바람(옅은 김) */}
            {!reduce && [0, 1].map((i) => { const [x, y] = P(0.1, 0.08); return (
              <ellipse key={i} cx={x} cy={y} rx="3" ry="1.4" fill={night ? '#5a0a0a' : '#fff'} opacity="0">
                <animate attributeName="cx" values={`${x};${x + (i ? -1 : 1) * hw * 1.4}`} dur={`${3.6 + i}s`} begin={`${i * 1.5}s`} repeatCount="indefinite" />
                <animate attributeName="rx" values="2;8" dur={`${3.6 + i}s`} begin={`${i * 1.5}s`} repeatCount="indefinite" />
                <animate attributeName="opacity" values="0;.45;0" dur={`${3.6 + i}s`} begin={`${i * 1.5}s`} repeatCount="indefinite" />
              </ellipse>
            ); })}
            {/* 바닥에 떨어진 부스러기 */}
            {[[-1.3, 3, 3], [-1.05, 2, 2], [1.15, 4, 3], [1.4, 2, 2], [-0.7, 2, 1.5], [0.9, 2.5, 2]].map(([u, w, h], i) => { const x = P(u, 0)[0]; return <rect key={i} x={x - w / 2} y={floorY(u) + 2 + (i % 3)} width={w * 1.4} height={h * 1.3} fill={i % 2 ? '#cfc2aa' : '#b8a98e'} stroke={INK} strokeWidth=".5" />; })}
          </g>
        )}
        {/* 금(어두운 선 + 한쪽 밝은 결로 깊이) */}
        {open !== 2 && cracks.map((c, i) => (
          <g key={i}>
            <polyline points={line(c.map(([u, z]) => [u + 0.05, z - 0.02]))} fill="none" stroke={LIT} strokeWidth="1" strokeLinejoin="miter" />
            <polyline points={line(c)} fill="none" stroke={INK} strokeWidth={i ? 1.1 : 1.7} strokeLinejoin="miter"
              strokeDasharray={open === 1 && i > BR.length ? 60 : undefined} strokeDashoffset={open === 1 && i > BR.length ? 0 : undefined}
              style={open === 1 && i > BR.length && !reduce ? { animation: 'wcIn .25s ease-out' } : undefined} />
          </g>
        ))}
        {open === 2 && [...BR, ...BIG].map((c, i) => <polyline key={'o' + i} points={line(c.map(([u, z]) => [u * 1.15, z]))} fill="none" stroke={INK} strokeWidth="1" />)}
      </g>
      {/* 평소: 가끔 부스러기 두 톨이 떨어지고 바닥에 먼지 */}
      {!open && !reduce && [[0.06, 0.95, 13, 0], [-0.1, 0.6, 17, 6]].map(([u, z, dur, del], i) => { const [x, y] = P(u, z); return (
        <rect key={i} x={x - 1.2} y={y - 1.2} width="2.6" height="2.6" fill="#cfc2aa" stroke={INK} strokeWidth=".4"
          style={{ '--dx': `${u * 6 + (i ? -3 : 3)}px`, '--dy': `${z * hh + 3}px`, opacity: 0, animation: `wcCrumb ${dur}s linear ${del}s infinite` }} />
      ); })}
      {!open && !reduce && (() => { const [x, y] = P(0, 0); return <ellipse cx={x} cy={y + 2} rx="6" ry="2" fill="#e8dcc6" style={{ opacity: 0, transformBox: 'fill-box', transformOrigin: 'center', animation: 'wcPuff 13s linear infinite' }} />; })()}
      {/* 부서질 때: 회반죽 조각이 떨어진다 */}
      {open === 1 && !reduce && [[-0.5, 0.7, -10, 'a'], [0.4, 0.9, 12, 'b'], [0, 1.0, 3, 'c'], [-0.2, 0.4, -6, 'd'], [0.6, 0.45, 8, 'e']].map(([u, z, dx, key], i) => { const [x, y] = P(u, z); return (
        <polygon key={key} points={`${x - 3},${y - 2} ${x + 3},${y - 3} ${x + 4},${y + 2} ${x - 2},${y + 3}`} fill="#d9cdb8" stroke={INK} strokeWidth=".6"
          style={{ '--dx': `${dx}px`, '--dy': `${z * hh + 6 + i}px`, '--r': `${dx * 12}deg`, transformBox: 'fill-box', transformOrigin: 'center', animation: `wcFall .6s cubic-bezier(.5,0,.9,.6) ${i * 0.05}s forwards` }} />
      ); })}
    </svg>
  );
}
