// 계절 이벤트 장식(2026-12-09) — lib/seasonEvent가 고른 이벤트에 따라 미니룸 위에 겹쳐 그리는 SVG. 클릭은 통과(pointer-events none).
// 벽 위쪽 줄 장식(top)은 캘린더 장식(RoomEventDecor, 생일 등)이 있는 날엔 빼고, 나머지(화환·복주머니·박쥐·달 등)만 그린다.
// 크기·위치는 px 좌표로 직접(transform: scale 금지). 움직임은 SVG SMIL(움직임 줄이기면 정지).
import { memo } from 'react';
import { heartPath, starPath } from '../lib/svgShapes';

const hash = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// 벽 꼭대기를 따라(가운데 모서리에서 양옆으로 내려가며) 늘어진 줄. 점마다 item(x, y, i)을 그린다
function Swag({ W, s, y0, n, sag = 9, stroke = '#6d5a4a', width = 1.2, item }) {
  const base = (x) => y0 + Math.abs(x - W / 2) * s, seg = W / 4;
  const dip = (x) => Math.sin(((x % seg) / seg) * Math.PI) * sag;
  const pts = [];
  for (let x = 0; x <= W; x += 6) pts.push(`${x.toFixed(1)} ${(base(x) + dip(x)).toFixed(1)}`);
  return (
    <g>
      {stroke && <path d={'M' + pts.join(' L')} fill="none" stroke={stroke} strokeWidth={width} strokeLinecap="round" />}
      {Array.from({ length: n }, (_, i) => { const x = (i + 0.5) * (W / n); return <g key={i}>{item(x, base(x) + dip(x), i)}</g>; })}
    </g>
  );
}

// 떨어지는 것(꽃잎·눈)
function Falling({ W, top, bottom, n, reduce, draw }) {
  if (reduce) return null;
  return (
    <g>
      {Array.from({ length: n }, (_, i) => {
        const x = W * (0.04 + hash(i) * 0.92), d = 6 + hash(i + 9) * 5, sway = (hash(i + 3) - 0.5) * 40;
        return (
          <g key={i} opacity="0">
            <animateTransform attributeName="transform" type="translate" values={`0 0; ${sway} ${(bottom - top) * 0.5}; ${-sway * 0.4} ${bottom - top}`} dur={`${d}s`} begin={`${(hash(i + 5) * d).toFixed(2)}s`} repeatCount="indefinite" />
            <animate attributeName="opacity" values="0;0.9;0.9;0" keyTimes="0;0.1;0.8;1" dur={`${d}s`} begin={`${(hash(i + 5) * d).toFixed(2)}s`} repeatCount="indefinite" />
            {draw(x, top, i)}
          </g>
        );
      })}
    </g>
  );
}

const Twinkle = ({ reduce, dur = 1.6, begin = 0, children }) => <g>{!reduce && <animate attributeName="opacity" values="1;0.35;1" dur={`${dur}s`} begin={`${begin}s`} repeatCount="indefinite" />}{children}</g>;

// ── 이벤트별 ──
function Christmas({ W, s, y0, cy, top, reduce, clear }) {
  const balls = ['#E53950', '#FFD54F', '#4FC3F7', '#E53950', '#FFFFFF'];
  // 2026-12-10: 모서리 옆 문(옆방 문·농장 문)을 가리지 않게 — 줄은 문 꼭대기(clear) 위로 올리고, 리스는 그 위 틈에 들어가는 크기로 모서리 꼭대기에 건다
  const sag = Math.max(3, Math.min(7, clear - 10)), gy = Math.max(2, Math.min(y0, clear - sag - 8));
  const wr = Math.max(4, Math.min(22, W * 0.055, (clear - 3) / 2 / 1.32)), wx = W / 2, wy = Math.min(Math.max(gy + 46, cy * 0.5), clear - wr * 1.32 - 2), k = wr / 22;
  return (
    <g>
      {top && <Swag W={W} s={s} y0={gy} n={34} sag={sag} stroke="#2E7D32" width={5} item={(x, y, i) => (i % 3 === 1
        ? <Twinkle reduce={reduce} dur={1.2 + (i % 4) * 0.3} begin={i * 0.1}><circle cx={x} cy={y + 4} r="2.6" fill={balls[i % balls.length]} stroke="rgba(0,0,0,0.25)" strokeWidth="0.6" /></Twinkle>
        : <circle cx={x} cy={y} r="3.4" fill={i % 2 ? '#388E3C' : '#1B5E20'} />)} />}
      {/* 모서리 꼭대기 화환(리스) — 문 위 틈에 맞춘 크기 */}
      <g>
        {Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * Math.PI * 2; return <circle key={i} cx={wx + Math.cos(a) * wr} cy={wy + Math.sin(a) * wr} r={wr * 0.32} fill={i % 2 ? '#2E7D32' : '#43A047'} />; })}
        {[0.4, 1.9, 3.3, 4.6].map((a, i) => <circle key={i} cx={wx + Math.cos(a) * wr} cy={wy + Math.sin(a) * wr} r={Math.max(1, 2.4 * k)} fill="#E53950" />)}
        <path d={`M${wx} ${wy + wr - 2 * k} l${-9 * k} ${-5 * k} l0 ${10 * k} Z M${wx} ${wy + wr - 2 * k} l${9 * k} ${-5 * k} l0 ${10 * k} Z`} fill="#D32F2F" stroke="rgba(0,0,0,0.3)" strokeWidth="0.6" />
        <circle cx={wx} cy={wy + wr - 2 * k} r={Math.max(1.2, 2.6 * k)} fill="#B71C1C" />
      </g>
    </g>
  );
}

function Seollal({ W, s, y0, cy, top, reduce }) {
  const saek = ['#E53950', '#FFD54F', '#43A047', '#1E88E5', '#EC407A', '#FFFFFF'];
  const px = W / 2, py = Math.max(y0 + 54, cy * 0.52);
  return (
    <g>
      {top && <Swag W={W} s={s} y0={y0} n={14} item={(x, y, i) => {
        const fw = Math.min(16, W / 14 * 0.6), h = fw * 1.5;
        return <g>{saek.map((c, k) => <rect key={k} x={x - fw / 2} y={y + (h / saek.length) * k} width={fw} height={h / saek.length + 0.3} fill={saek[(k + i) % saek.length]} />)}<rect x={x - fw / 2} y={y} width={fw} height={h} fill="none" stroke="rgba(0,0,0,0.28)" strokeWidth="0.8" /></g>;
      }} />}
      {/* 복주머니 — 끈에 매달려 살랑 */}
      <g>
        {!reduce && <animateTransform attributeName="transform" type="rotate" values={`-4 ${px} ${py - 22}; 4 ${px} ${py - 22}; -4 ${px} ${py - 22}`} dur="3.2s" repeatCount="indefinite" />}
        <line x1={px} y1={py - 22} x2={px} y2={py - 10} stroke="#B8860B" strokeWidth="1.2" />
        <path d={`M${px - 7} ${py - 8} Q${px - 16} ${py + 6} ${px - 9} ${py + 13} L${px + 9} ${py + 13} Q${px + 16} ${py + 6} ${px + 7} ${py - 8} Z`} fill="#D32F2F" stroke="rgba(0,0,0,0.35)" strokeWidth="0.9" />
        <path d={`M${px - 8} ${py - 9} Q${px} ${py - 4} ${px + 8} ${py - 9}`} fill="none" stroke="#FFD54F" strokeWidth="2" />
        <circle cx={px} cy={py + 3} r="4.6" fill="#FFD54F" /><text x={px} y={py + 6} textAnchor="middle" fontSize="6.5" fontWeight="900" fill="#B71C1C">福</text>
      </g>
    </g>
  );
}

function Valentine({ W, s, y0, cy, H, top, reduce }) {
  const cols = ['#E53950', '#FF8FB1', '#C2185B', '#FFC1D6'];
  return (
    <g>
      {top && <Swag W={W} s={s} y0={y0} n={16} stroke="#C2185B" item={(x, y, i) => <path d={heartPath(x, y + 7, Math.min(8, W / 16 * 0.32))} fill={cols[i % cols.length]} stroke="rgba(0,0,0,0.25)" strokeWidth="0.7" />} />}
      <Falling W={W} top={cy * 0.3} bottom={H * 0.75} n={7} reduce={reduce} draw={(x, y, i) => <path d={heartPath(x, y, 4 + (i % 3))} fill={cols[i % cols.length]} />} />
    </g>
  );
}

function WhiteDay({ W, s, y0, cy, top, reduce }) {
  const cols = ['#7FD1FF', '#FFD84A', '#FF8FB1', '#9DEE7A', '#C39BFF'];
  return (
    <g>
      {top && <Swag W={W} s={s} y0={y0} n={15} stroke="#8EA4C8" item={(x, y, i) => <g>
        <path d={`M${x - 9} ${y + 3} l4 3 l-4 3 Z M${x + 9} ${y + 3} l-4 3 l4 3 Z`} fill={cols[(i + 2) % cols.length]} />
        <circle cx={x} cy={y + 6} r="4.6" fill={cols[i % cols.length]} stroke="rgba(0,0,0,0.25)" strokeWidth="0.6" />
        <path d={`M${x - 3} ${y + 4} q3 4 6 0`} fill="none" stroke="#fff" strokeWidth="1" />
      </g>} />}
      {Array.from({ length: 7 }, (_, i) => <Twinkle key={i} reduce={reduce} dur={1.3 + (i % 3) * 0.4} begin={i * 0.3}><path d={starPath(W * (0.1 + i * 0.13), cy * (0.42 + (i % 3) * 0.14), 3.6)} fill="#FFF59D" /></Twinkle>)}
    </g>
  );
}

function Spring({ W, y0, cy, H, top, reduce }) {
  const petal = (x, y, i) => <ellipse cx={x} cy={y} rx="3.4" ry="2.1" fill={i % 2 ? '#F8BBD0' : '#F48FB1'} transform={`rotate(${(i * 47) % 180} ${x} ${y})`} />;
  return (
    <g>
      {top && <g>
        {/* 왼쪽 위에서 뻗은 벚꽃 가지 */}
        <path d={`M0 ${y0 + 34} Q${W * 0.14} ${y0 + 20} ${W * 0.3} ${y0 + 30} M${W * 0.12} ${y0 + 25} q8 -14 22 -12`} fill="none" stroke="#6D4C41" strokeWidth="2.4" strokeLinecap="round" />
        {[[0.06, 30], [0.12, 20], [0.17, 12], [0.21, 26], [0.27, 31], [0.09, 37]].map(([fx, dy], i) => <g key={i}>{[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx={W * fx + Math.cos((a * Math.PI) / 180) * 3.2} cy={y0 + dy + Math.sin((a * Math.PI) / 180) * 3.2} rx="2.6" ry="2" fill="#F8BBD0" />)}<circle cx={W * fx} cy={y0 + dy} r="1.4" fill="#E91E63" /></g>)}
      </g>}
      <Falling W={W} top={cy * 0.2} bottom={H * 0.8} n={12} reduce={reduce} draw={petal} />
    </g>
  );
}

function Halloween({ W, s, y0, cy, top, reduce }) {
  const cols = ['#FF8F00', '#6A1B9A', '#212121'];
  const web = (x, y, flip) => { const d = flip ? -1 : 1, L = 34; return <g stroke="rgba(230,230,240,0.75)" strokeWidth="0.8" fill="none">{[0, 30, 60, 90].map((a) => <line key={a} x1={x} y1={y} x2={x + d * Math.cos((a * Math.PI) / 180) * L} y2={y + Math.sin((a * Math.PI) / 180) * L} />)}{[12, 22, 32].map((r) => <path key={r} d={`M${x + d * r} ${y} Q${x + d * r * 0.8} ${y + r * 0.45} ${x + d * r * 0.7} ${y + r * 0.7} Q${x + d * r * 0.4} ${y + r * 0.75} ${x} ${y + r}`} />)}</g>; };
  const bat = (x, y, k) => <path key={k} d={`M${x} ${y} q-4 -4 -9 -2 q2 2 1 4 q3 -1 4 1 q2 -2 4 -1 q2 -1 4 1 q1 -2 4 -1 q-1 -2 1 -4 q-5 -2 -9 2 Z`} fill="#2B1B3A" />;
  return (
    <g>
      {top && <Swag W={W} s={s} y0={y0} n={14} item={(x, y, i) => { const fw = Math.min(14, W / 14 * 0.5); return <path d={`M${x - fw / 2} ${y} L${x + fw / 2} ${y} L${x} ${y + fw * 1.3}Z`} fill={cols[i % cols.length]} stroke="rgba(0,0,0,0.3)" strokeWidth="0.8" />; }} />}
      {web(0, y0 + W * 0.5 * s - 4, false)}
      {web(W, y0 + W * 0.5 * s - 4, true)}
      {Array.from({ length: 3 }, (_, i) => (
        <g key={i}>
          {!reduce && <animateTransform attributeName="transform" type="translate" values={`0 0; ${W * 0.25} ${-8 - i * 4}; ${W * 0.5} 6; ${W * 0.25} ${10 + i * 3}; 0 0`} dur={`${9 + i * 3}s`} begin={`${i * 1.7}s`} repeatCount="indefinite" />}
          {bat(W * (0.18 + i * 0.12), cy * (0.42 + i * 0.12), i)}
        </g>
      ))}
    </g>
  );
}

function Chuseok({ W, s, y0, cy, top, reduce }) {
  const mx = W / 2, my = Math.max(y0 + 38, cy * 0.46), mr = Math.min(20, W * 0.05);
  const lantern = (x, y, i) => {
    const blue = i % 2;
    return (
      <g>
        <line x1={x} y1={y} x2={x} y2={y + 5} stroke="#5D4037" strokeWidth="0.8" />
        <rect x={x - 5} y={y + 5} width="10" height="12" rx="2" fill={blue ? '#1E5AA8' : '#C62828'} stroke="rgba(0,0,0,0.3)" strokeWidth="0.6" />
        <rect x={x - 5} y={y + 9} width="10" height="4" fill={blue ? '#C62828' : '#1E5AA8'} />
        <Twinkle reduce={reduce} dur={2 + (i % 3) * 0.5} begin={i * 0.2}><rect x={x - 2} y={y + 8} width="4" height="6" fill="#FFE082" opacity="0.75" /></Twinkle>
        <line x1={x} y1={y + 17} x2={x} y2={y + 21} stroke="#E53950" strokeWidth="1.2" />
      </g>
    );
  };
  return (
    <g>
      {top && <Swag W={W} s={s} y0={y0} n={8} item={lantern} />}
      {/* 모서리 위 보름달 */}
      <g>
        <circle cx={mx} cy={my} r={mr + 6} fill="#FFF3C4" opacity="0.35">{!reduce && <animate attributeName="r" values={`${mr + 4};${mr + 8};${mr + 4}`} dur="4s" repeatCount="indefinite" />}</circle>
        <circle cx={mx} cy={my} r={mr} fill="#FFE082" stroke="#F6C343" strokeWidth="1" />
        <circle cx={mx - mr * 0.35} cy={my - mr * 0.2} r={mr * 0.18} fill="#F6CF5E" /><circle cx={mx + mr * 0.3} cy={my + mr * 0.3} r={mr * 0.13} fill="#F6CF5E" />
      </g>
    </g>
  );
}

const BY_ID = { christmas: Christmas, seollal: Seollal, valentine: Valentine, whiteday: WhiteDay, spring: Spring, halloween: Halloween, chuseok: Chuseok };

function SeasonDecor({ id, W, H, room, fairy = false, top = true, reduce = false, clear = Infinity }) {   // clear = 모서리 옆 문 꼭대기 y(px). 장식이 그 아래로 내려오지 않게
  const Comp = BY_ID[id];
  if (!Comp || !W || !H || !room) return null;
  const { cy, s } = room, y0 = cy * 0.07 + (fairy ? 22 : 6);
  return (
    <svg aria-hidden="true" width={W} height={H} style={{ position: 'absolute', left: 0, top: 0, zIndex: 2, pointerEvents: 'none', overflow: 'visible' }}>
      <Comp W={W} H={H} s={s} y0={y0} cy={cy} top={top} reduce={reduce} clear={clear} />
    </svg>
  );
}
export default memo(SeasonDecor);
