// 캘린더 연동 장식(2026-12-08) — 오늘 일정(lib/roomEvent)에 따라 미니룸 위에 겹쳐 그리는 SVG. 클릭은 통과(pointer-events none).
// 크기·위치는 px 좌표로 직접(transform: scale 금지). 움직임은 SVG SMIL(움직임 줄이기면 정지).
import { memo } from 'react';
import { ROOM_EVENTS } from '../lib/roomEvent';

const FLAGS = {
  birthday: ['#FF6B9D', '#FFD54F', '#4FC3F7', '#81C784', '#BA68C8'],
  hundred: ['#FF8A65', '#FFD54F', '#4DD0E1', '#F06292'],
  anniv: ['#F06292', '#FFFFFF', '#E91E63', '#F8BBD0'],
  date: ['#FF6B9D', '#FFC1D6', '#E53950', '#FFE4EC'],
  star: ['#FFD54F', '#FFF59D', '#FFB300', '#90CAF9'],
};
const BALLOON = ['#FF5C8A', '#FFD54F', '#4FC3F7', '#9CCC65', '#B388FF', '#FF8A65'];

const heartPath = (x, y, r) => `M${x} ${y + r * 0.9} C${x - r * 1.6} ${y - r * 0.2} ${x - r * 0.7} ${y - r * 1.3} ${x} ${y - r * 0.45} C${x + r * 0.7} ${y - r * 1.3} ${x + r * 1.6} ${y - r * 0.2} ${x} ${y + r * 0.9}Z`;
const starPath = (x, y, r) => Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r; return `${i ? 'L' : 'M'}${(x + Math.cos(a) * rr).toFixed(1)} ${(y + Math.sin(a) * rr).toFixed(1)}`; }).join(' ') + 'Z';

// 깃발 줄: 벽 윗부분을 벽 기울기대로(가운데 모서리에서 양옆으로 내려가며) 두 번 처진 줄
function Bunting({ W, s, y0, colors, kind }) {
  const base = (x) => y0 + Math.abs(x - W / 2) * s, seg = W / 4;
  const sag = (x) => Math.sin(((x % seg) / seg) * Math.PI) * 9;
  const pts = [];
  for (let x = 0; x <= W; x += 6) pts.push(`${x.toFixed(1)} ${(base(x) + sag(x)).toFixed(1)}`);
  const n = 16, flags = [];
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * (W / n), y = base(x) + sag(x), c = colors[i % colors.length], fw = Math.min(14, W / n * 0.42);
    flags.push(kind === 'date' || kind === 'anniv' ? <path key={i} d={heartPath(x, y + 7, fw * 0.55)} fill={c} stroke="rgba(0,0,0,0.3)" strokeWidth="0.8" />
      : kind === 'star' ? <path key={i} d={starPath(x, y + 7, fw * 0.62)} fill={c} stroke="rgba(0,0,0,0.3)" strokeWidth="0.8" />
      : <path key={i} d={`M${x - fw / 2} ${y} L${x + fw / 2} ${y} L${x} ${y + fw * 1.25}Z`} fill={c} stroke="rgba(0,0,0,0.28)" strokeWidth="0.8" />);
  }
  return <g><path d={'M' + pts.join(' L')} fill="none" stroke="#6d5a4a" strokeWidth="1.2" />{flags}</g>;
}

// 풍선 묶음(줄은 바닥 쪽으로). 둥실둥실 위아래
function Balloons({ x, top, floor, n = 3, seed = 0, reduce }) {
  return (
    <g>
      {Array.from({ length: n }, (_, i) => {
        const bx = x + (i - (n - 1) / 2) * 15, by = top + (i % 2) * 12 + (i === 1 ? -6 : 0), c = BALLOON[(i + seed) % BALLOON.length];
        return (
          <g key={i}>
            {!reduce && <animateTransform attributeName="transform" type="translate" values={`0 0; 0 ${-4 - i}; 0 0`} dur={`${2.6 + i * 0.5}s`} repeatCount="indefinite" />}
            <path d={`M${bx} ${by + 13} Q${bx + 4} ${(by + floor) / 2} ${x} ${floor}`} fill="none" stroke="rgba(90,70,60,0.55)" strokeWidth="0.9" />
            <ellipse cx={bx} cy={by} rx="9" ry="11.5" fill={c} stroke="rgba(0,0,0,0.3)" strokeWidth="0.9" />
            <path d={`M${bx - 2.5} ${by + 11} L${bx + 2.5} ${by + 11} L${bx} ${by + 14}Z`} fill={c} />
            <ellipse cx={bx - 3.2} cy={by - 4.5} rx="2.2" ry="3.4" fill="rgba(255,255,255,0.6)" />
          </g>
        );
      })}
    </g>
  );
}

// 케이크(도트 느낌의 사각형 쌓기) — 바닥 뒤쪽 가운데
function Cake({ cx, base, reduce }) {
  const u = 3, x0 = cx - 8 * u;
  const r = (x, y, w, h, c) => <rect x={x0 + x * u} y={base - (y + h) * u} width={w * u} height={h * u} fill={c} />;
  return (
    <g>
      <ellipse cx={cx} cy={base} rx={9 * u} ry={1.6 * u} fill="rgba(0,0,0,0.18)" />
      {r(0, 0, 16, 1, '#E0E0E0')}
      {r(1, 1, 14, 5, '#F8C9A0')}{r(1, 3, 14, 1, '#FF8FB1')}
      {r(1, 6, 14, 1, '#FFFFFF')}{r(2, 7, 12, 4, '#FFE3EC')}{r(2, 9, 12, 1, '#FF8FB1')}
      {r(2, 11, 12, 1, '#FFFFFF')}
      {[4, 8, 12].map((x) => <g key={x}>{r(x - 0.5, 12, 1, 3, '#4FC3F7')}<ellipse cx={x0 + x * u} cy={base - 16.2 * u} rx={1.1 * u} ry={1.6 * u} fill="#FFB300">{!reduce && <animate attributeName="ry" values={`${1.6 * u};${1.1 * u};${1.6 * u}`} dur={`${0.5 + x * 0.03}s`} repeatCount="indefinite" />}</ellipse></g>)}
      {[3, 7, 11].map((x) => r(x, 2, 1, 1, '#FF5C8A'))}
    </g>
  );
}

// 떠오르는 하트(데이트·기념일)
function Hearts({ W, top, bottom, reduce, color = '#FF6B9D' }) {
  if (reduce) return null;
  return (
    <g>
      {Array.from({ length: 7 }, (_, i) => {
        const x = W * (0.1 + (i * 0.8) / 6), d = 5 + (i % 3) * 1.6;
        return (
          <path key={i} d={heartPath(x, bottom, 6 - (i % 3))} fill={i % 2 ? '#FFC1D6' : color} opacity="0">
            <animateTransform attributeName="transform" type="translate" values={`0 0; ${i % 2 ? 6 : -6} ${(top - bottom) / 2}; 0 ${top - bottom}`} dur={`${d}s`} begin={`${i * 0.9}s`} repeatCount="indefinite" />
            <animate attributeName="opacity" values="0;0.85;0.85;0" keyTimes="0;0.15;0.7;1" dur={`${d}s`} begin={`${i * 0.9}s`} repeatCount="indefinite" />
          </path>
        );
      })}
    </g>
  );
}

// 반짝이(중요한 날)
function Sparkles({ W, cy, reduce }) {
  return (
    <g>
      {Array.from({ length: 8 }, (_, i) => {
        const x = W * (0.08 + i * 0.12), y = cy * (0.35 + (i % 3) * 0.18);
        return <path key={i} d={starPath(x, y, 4)} fill="#FFE082" opacity="0.8">{!reduce && <animate attributeName="opacity" values="0.15;0.95;0.15" dur={`${1.4 + (i % 4) * 0.4}s`} begin={`${i * 0.25}s`} repeatCount="indefinite" />}</path>;
      })}
    </g>
  );
}

function RoomEventDecor({ kind, W, H, room, yMin, fairy = false, reduce = false }) {
  if (!kind || !ROOM_EVENTS[kind] || !W || !H || !room) return null;
  const { cy, s } = room, y0 = cy * 0.07 + (fairy ? 22 : 6);
  const banner = ROOM_EVENTS[kind].banner, bw = Math.min(W * 0.46, banner.length * 8.2 + 20), by = y0 + 22;
  return (
    <svg aria-hidden="true" width={W} height={H} style={{ position: 'absolute', left: 0, top: 0, zIndex: 2, pointerEvents: 'none', overflow: 'visible' }}>
      <Bunting W={W} s={s} y0={y0} colors={FLAGS[kind]} kind={kind} />
      {/* 가운데 모서리 위 현수막 */}
      <g>
        <rect x={W / 2 - bw / 2} y={by} width={bw} height="18" rx="3" fill={kind === 'star' ? '#3949AB' : '#FFFDF6'} stroke={FLAGS[kind][0]} strokeWidth="2" />
        <text x={W / 2} y={by + 13} textAnchor="middle" fontSize="10.5" fontWeight="800" letterSpacing="0.6" fill={kind === 'star' ? '#FFE082' : '#C2185B'} style={{ fontFamily: '"Gulim","Dotum","Noto Sans KR",sans-serif' }}>{banner}</text>
      </g>
      {(kind === 'birthday' || kind === 'hundred' || kind === 'anniv') && <>
        <Balloons x={W * 0.08} top={cy * 0.25 + (W * 0.42) * s} floor={yMin - 4} reduce={reduce} seed={0} />
        <Balloons x={W * 0.92} top={cy * 0.25 + (W * 0.42) * s} floor={yMin - 4} reduce={reduce} seed={3} />
      </>}
      {kind === 'birthday' && <Cake cx={W / 2} base={yMin + 2} reduce={reduce} />}
      {(kind === 'date' || kind === 'anniv') && <Hearts W={W} top={cy * 0.3} bottom={H * 0.72} reduce={reduce} color={kind === 'anniv' ? '#E91E63' : '#FF6B9D'} />}
      {kind === 'star' && <Sparkles W={W} cy={cy} reduce={reduce} />}
    </svg>
  );
}
export default memo(RoomEventDecor);
