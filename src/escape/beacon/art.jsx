// 끝나지 않는 등대 그림 부품(2026-12-22) — 신호기 여덟 장(Flag)·바다 문양(Sym)·분필 표시(Mark)·쫓아오는 잠수부(Diver)·전시품·가방 아이콘·뱃지.
// 같은 물건은 방·확대 화면·가방에서 같은 그림을 쓴다. 크기·위치는 SVG 좌표로 직접(HTML 요소에 transform: scale 안 씀).
import { memo } from 'react';

// ── 신호기(왼쪽 위 원점, 40×28) ──
const FLAG = {
  wind: <g><rect width="40" height="28" fill="#1f4f9a" /><path d="M0 0 L40 28 M40 0 L0 28" stroke="#f4f0e4" strokeWidth="6" /></g>,
  fog: <g><rect width="40" height="28" fill="#f4f0e4" />{[0, 1, 2, 3].map((c) => [0, 1, 2].map((r) => (c + r) % 2 === 0 && <rect key={`${c}${r}`} x={c * 10} y={r * 9.34} width="10" height="9.34" fill="#2a3a56" />))}</g>,
  ship: <g><rect width="40" height="28" fill="#c2332c" /><path d="M20 3 L35 14 L20 25 L5 14z" fill="#f4f0e4" /></g>,
  light: <g><rect width="20" height="28" fill="#f2c832" /><rect x="20" width="20" height="28" fill="#c2332c" /></g>,
  wave: <g><rect width="40" height="28" fill="#f4f0e4" /><rect y="9.3" width="40" height="9.4" fill="#1f4f9a" /></g>,
  star: <g><rect width="40" height="28" fill="#1f4f9a" /><rect x="15" width="10" height="28" fill="#f4f0e4" /><rect y="9.4" width="40" height="9.2" fill="#f4f0e4" /></g>,
  isle: <g><rect width="40" height="28" fill="#2e7a4a" /><rect x="9" y="7" width="22" height="14" fill="#f4f0e4" /></g>,
  man: <g><rect width="40" height="28" fill="#f2c832" /><circle cx="20" cy="14" r="8.5" fill="#1c1c22" /></g>,
};
export const Flag = ({ id, x = 0, y = 0, w = 40, cloth = true }) => (
  <svg x={x} y={y} width={w} height={w * 0.7} viewBox="0 0 40 28" overflow="visible">
    {FLAG[id]}
    {cloth && <g pointerEvents="none"><path d="M6 0 q3 14 -1 28 h5 q4 -14 0 -28z M24 0 q-3 14 1 28 h4 q-4 -14 1 -28z" fill="#000" opacity=".12" /><path d="M14 0 q3 14 0 28 h3 q3 -14 0 -28z M34 0 q-2 14 1 28 h2 q-3 -14 0 -28z" fill="#fff" opacity=".16" /></g>}
    <rect width="40" height="28" fill="none" stroke="#14100c" strokeWidth="1" />
  </svg>
);

// ── 문양(가운데 원점, 약 ±13). c = 채움, k = 안쪽 선 ──
const S = {
  fish: (c, k) => <g><path d="M-13 0 q9 -10 20 0 q-11 10 -20 0z M5 0 l8 -7 v14z" fill={c} /><circle cx="-7" cy="-1.5" r="1.4" fill={k} /><path d="M-3 -4 q3 4 0 8" stroke={k} strokeWidth="1.2" fill="none" /></g>,
  crab: (c, k) => <g><ellipse cy="2" rx="9" ry="6.4" fill={c} /><path d="M-8 -1 q-6 -3 -4 -9 M8 -1 q6 -3 4 -9 M-8 4 l-5 3 M-6 7 l-4 5 M8 4 l5 3 M6 7 l4 5" stroke={c} strokeWidth="2.2" fill="none" strokeLinecap="round" /><path d="M-15 -11 a4 4 0 1 1 6 1 l-2.6 -3z M15 -11 a4 4 0 1 0 -6 1 l2.6 -3z" fill={c} /><circle cx="-3" cy="0" r="1.2" fill={k} /><circle cx="3" cy="0" r="1.2" fill={k} /></g>,
  octo: (c, k) => <g><path d="M-8 -2 a8 9 0 1 1 16 0 v3 h-16z" fill={c} /><path d="M-7 0 q-1 8 -6 8 M-3.6 1 q0 9 -4 12 M0 1 v12 M3.6 1 q0 9 4 12 M7 0 q1 8 6 8" stroke={c} strokeWidth="3" fill="none" strokeLinecap="round" /><circle cx="-3" cy="-4" r="1.4" fill={k} /><circle cx="3" cy="-4" r="1.4" fill={k} /></g>,
  star: (c, k) => <g><path d="M0 -13 l3.6 8.4 l9.2 .8 l-7 6 l2.2 9 l-8 -4.8 l-8 4.8 l2.2 -9 l-7 -6 l9.2 -.8z" fill={c} strokeLinejoin="round" stroke={c} strokeWidth="1.6" />{[[0, -7], [-6, -1], [6, -1], [-4, 6], [4, 6], [0, 0]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r=".9" fill={k} />)}</g>,
  snail: (c, k) => <g><path d="M-13 9 q0 -4 5 -4 h14 q4 0 5 -7 l3 -5 m-3 5 l-1 -6" stroke={c} strokeWidth="2.6" fill="none" strokeLinecap="round" /><circle cx="-1" cy="-2" r="8.6" fill={c} /><path d="M-1 -2 a2 2 0 1 1 2 2.4 a4.4 4.4 0 1 1 2.6 -5 " stroke={k} strokeWidth="1.5" fill="none" /></g>,
  clam: (c, k) => <g><path d="M-13 3 q3 -14 13 -14 q10 0 13 14z" fill={c} /><path d="M-13 5 q13 12 26 0z" fill={c} /><path d="M0 2 V-9 M-5 2 L-7 -7 M5 2 L7 -7" stroke={k} strokeWidth="1.2" /><circle cy="4.6" r="2.6" fill={k} /></g>,
  shell: (c, k) => <g><path d="M-4 11 h8 l1.6 -4 q8 -4 6 -10 q-3 -8 -11.6 -9 q-8.6 1 -11.6 9 q-2 6 6 10z" fill={c} /><path d="M0 8 V-9 M-2 8 L-6 -7 M2 8 L6 -7 M-3 8 L-10 -3 M3 8 L10 -3" stroke={k} strokeWidth="1.1" /></g>,
  gull: (c, k) => <g><path d="M-15 -4 q8 -8 15 3 q7 -11 15 -3 q-8 -2 -11 6 q-2 6 -8 5 q-3 -1 -3 -4 q-3 -7 -8 -7z" fill={c} /><circle cx="2" cy="1" r="1" fill={k} /></g>,
  whale: (c, k) => <g><path d="M-13 1 q1 -9 11 -8 q8 1 10 8 l3 -1 l-1 -5 l4 2 l4 -2 q0 7 -6 9 q-3 6 -12 6 q-12 0 -13 -9z" fill={c} /><path d="M-6 -8 q0 -5 -4 -5 M-6 -8 q0 -5 4 -5" stroke={c} strokeWidth="1.6" fill="none" /><circle cx="-8" cy="0" r="1.2" fill={k} /><path d="M-12 4 q6 3 12 0" stroke={k} strokeWidth="1" fill="none" /></g>,
  anchor: (c) => <g stroke={c} strokeWidth="2.8" fill="none" strokeLinecap="round"><circle cy="-10" r="2.8" /><path d="M0 -7 V12 M-6 -3 H6 M-11 4 q1 8 11 8 q10 0 11 -8 M-13 6 l2 -3 l3 2.6 M13 6 l-2 -3 l-3 2.6" /></g>,
  boat: (c, k) => <g><path d="M-13 5 h26 l-5 7 h-16z" fill={c} /><path d="M-1 3 V-13 L-11 3z M1.6 3 V-10 L10 3z" fill={c} /><path d="M-10 8 h20" stroke={k} strokeWidth="1" /></g>,
  bell: (c, k) => <g><path d="M-10 7 q4 -3 4 -9 q0 -8 6 -8 q6 0 6 8 q0 6 4 9z" fill={c} /><circle cy="9.6" r="2.6" fill={c} /><circle cy="-11.6" r="1.8" fill={c} /><path d="M-6 3 h12" stroke={k} strokeWidth="1.2" /></g>,
  candle: (c, k) => <g><path d="M-3.6 -3 h7.2 v12 h-7.2z M-9 9 h18 q-1 4 -9 4 q-8 0 -9 -4z" fill={c} /><path d="M0 -4 q-4 -4 0 -9 q4 5 0 9z" fill={c} /><path d="M-3.6 0 q2 3 3.6 0" stroke={k} fill="none" /></g>,
  shirt: (c, k) => <g><path d="M-5 -11 q5 4 10 0 l8 5 l-3 6 l-4 -2 v13 h-12 v-13 l-4 2 l-3 -6z" fill={c} /><path d="M0 -7 v17" stroke={k} strokeWidth="1" />{[-3, 1, 5].map((y) => <circle key={y} cx="1.8" cy={y} r=".8" fill={k} />)}</g>,
  pot: (c, k) => <g><path d="M-10 -3 h20 v7 q0 7 -10 7 q-10 0 -10 -7z M-11 -6 h22 v2 h-22z M-2 -9 h4 v3 h-4z M-14 -1 h4 v3 h-4z M10 -1 h4 v3 h-4z" fill={c} /><path d="M-8 1 h16" stroke={k} strokeWidth="1" /></g>,
  nail: (c, k) => <g><path d="M-6 -12 h12 v3 h-12z M-2 -9 h4 v16 l-2 6 l-2 -6z" fill={c} /><path d="M-.6 -8 v14" stroke={k} strokeWidth=".8" /></g>,
  brush: (c, k) => <g transform="rotate(38)"><path d="M-1.8 -14 h3.6 v15 h-3.6z M-3 1 h6 v3 h-6z" fill={c} /><path d="M-3 4.6 h6 q1.6 5 -3 10 q-4.6 -5 -3 -10z" fill={c} /><path d="M-3 4.4 h6" stroke={k} strokeWidth="1" /></g>,
  cow: (c, k) => <g><path d="M-7 -6 q7 -4 14 0 v8 q0 8 -7 9 q-7 -1 -7 -9z M-8 -5 l-6 1 q2 5 6 4z M8 -5 l6 1 q-2 5 -6 4z" fill={c} /><path d="M-6 -7 q-4 -1 -4 -6 M6 -7 q4 -1 4 -6" stroke={c} strokeWidth="2.2" fill="none" strokeLinecap="round" /><circle cx="-3" cy="-1" r="1.2" fill={k} /><circle cx="3" cy="-1" r="1.2" fill={k} /><ellipse cy="6" rx="4.6" ry="3" fill={k} opacity=".5" /></g>,
  ticket: (c, k) => <g transform="rotate(-12)"><path d="M-13 -7 h26 v4.4 a2.6 2.6 0 0 0 0 5.2 v4.4 h-26 v-4.4 a2.6 2.6 0 0 0 0 -5.2z" fill={c} /><path d="M5 -6 v13" stroke={k} strokeWidth="1.2" strokeDasharray="2 1.6" /><path d="M-9 -2 h10 M-9 2 h7" stroke={k} strokeWidth="1.3" /></g>,
  feather: (c, k) => <g transform="rotate(24)"><path d="M0 12 q-9 -8 -5 -18 q2 -6 5 -8 q3 2 5 8 q4 10 -5 18z" fill={c} /><path d="M0 14 V-10 M0 -2 l-4 -3 M0 3 l-5 -3 M0 -2 l4 -3 M0 3 l5 -3" stroke={k} strokeWidth="1" /></g>,
  peach: (c, k) => <g><path d="M0 -7 q-12 -4 -11 6 q1 9 11 12 q10 -3 11 -12 q1 -10 -11 -6z" fill={c} /><path d="M0 -7 q-3 9 0 18 M0 -7 q2 -6 8 -5 q-2 6 -8 5z" stroke={k} strokeWidth="1.1" fill={c} /></g>,
  bean: (c, k) => <g>{[[-5, -4, -20], [5, -3, 30], [0, 6, 0]].map(([x, y, r]) => <g key={x} transform={`translate(${x} ${y}) rotate(${r})`}><path d="M-6 0 q0 -5 6 -5 q6 0 6 5 q-2 4 -5 1 q-2 -1 -3 1 q-4 3 -4 -2z" fill={c} /><path d="M-2 -2 q2 -1 4 0" stroke={k} strokeWidth=".9" fill="none" /></g>)}</g>,
  heart: (c) => <path d="M0 11 q-13 -8 -12 -15 q2 -8 12 -2 q10 -6 12 2 q1 7 -12 15z" fill={c} />,
  moon: (c) => <path d="M4 -12 a12 12 0 1 0 8 17 a10 10 0 0 1 -8 -17z" fill={c} />,
  sun: (c) => <g><circle r="6" fill={c} /><path d="M0 -8 v-5 M0 8 v5 M-8 0 h-5 M8 0 h5 M-6 -6 l-3.4 -3.4 M6 6 l3.4 3.4 M-6 6 l-3.4 3.4 M6 -6 l3.4 -3.4" stroke={c} strokeWidth="2" strokeLinecap="round" /></g>,
  cat: (c, k) => <g><path d="M-10 -11 l5 5 h10 l5 -5 v12 q0 9 -10 9 q-10 0 -10 -9z" fill={c} /><circle cx="-4" cy="0" r="1.5" fill={k} /><circle cx="4" cy="0" r="1.5" fill={k} /><path d="M-2 5 q1 1.6 2 0 q1 1.6 2 0" stroke={k} strokeWidth="1.1" fill="none" /></g>,
  flower: (c, k) => <g>{[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cy="-7" rx="4.4" ry="6" fill={c} transform={`rotate(${a})`} />)}<circle r="3.6" fill={k} /></g>,
};
S.tuna = S.fish;
export const Sym = ({ id, x = 0, y = 0, s = 1, c = '#2a1a10', k = '#f0e6cc', o = 1, r = 0 }) => <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`} opacity={o}>{S[id]?.(c, k)}</g>;
// 분필로 그린 표시(선만) — 1방에서 직접 그린다
const M = {
  heart: 'M0 11 q-13 -8 -12 -15 q2 -8 12 -2 q10 -6 12 2 q1 7 -12 15', moon: 'M4 -12 a12 12 0 1 0 8 17 a10 10 0 0 1 -8 -17', cat: 'M-10 -11 l5 5 h10 l5 -5 v12 q0 9 -10 9 q-10 0 -10 -9z M-4 -1 v2 M4 -1 v2 M-2 5 q1 1.6 2 0 q1 1.6 2 0 M-7 4 l-7 -1 M7 4 l7 -1',
  star: 'M0 -12 l3.5 8 l9 .8 l-7 6 l2.2 9 l-7.7 -4.8 l-7.7 4.8 l2.2 -9 l-7 -6 l9 -.8z', boat: 'M-12 5 h24 l-5 7 h-14z M0 5 V-12 L-10 3 M0 -12 L9 3', flower: 'M0 -3 q-5 -10 0 -10 q5 0 0 10 M3 -1 q8 -8 10 -3 q1 5 -10 3 M2 2 q9 6 4 9 q-5 1 -4 -9 M-2 2 q1 10 -4 9 q-5 -3 4 -9 M-3 -1 q-11 2 -10 -3 q2 -5 10 3',
};
export const Mark = ({ id, x = 0, y = 0, s = 1, c = '#f4eedc', o = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={o}><path d={M[id]} stroke={c} strokeWidth="2.4" /><path d={M[id]} stroke={c} strokeWidth="3.6" opacity=".28" strokeDasharray="1.5 2.4" /></g>
);

// ── 잠수부(viewBox 0 0 100 200): 놋쇠 헬멧·캔버스 잠수복·납 장화. 창 안은 캄캄(붉게 = 시간 끝), face = 창 안에 보일 그림 ──
export const Helmet = ({ red, reduce, face, id = 'bh' }) => (
  <g>
    <defs>
      <radialGradient id={`${id}-b`} cx=".36" cy=".3" r=".8"><stop offset="0" stopColor="#ffe9a8" /><stop offset=".4" stopColor="#c8923a" /><stop offset=".8" stopColor="#6e4414" /><stop offset="1" stopColor="#3a2208" /></radialGradient>
      <radialGradient id={`${id}-w`} cx=".5" cy=".5" r=".6"><stop offset="0" stopColor={red ? '#5a1206' : '#12333a'} /><stop offset="1" stopColor="#020608" /></radialGradient>
      <clipPath id={`${id}-c`}><circle cx="50" cy="44" r="13.5" /></clipPath>
    </defs>
    <path d="M22 66 q28 16 56 0 l6 10 q-34 18 -68 0z" fill={`url(#${id}-b)`} stroke="#2a1806" strokeWidth="1.2" />
    {[24, 34, 45, 56, 67, 77].map((x, i) => <circle key={x} cx={x} cy={74.5 + [0, 3, 4.6, 4.6, 3, 0][i]} r="1.7" fill="#4a2e0c" />)}
    <circle cx="50" cy="42" r="29" fill={`url(#${id}-b)`} stroke="#2a1806" strokeWidth="1.4" />
    <path d="M50 13 q-4 -7 0 -9 q4 2 0 9z" fill="#8a5e1e" stroke="#2a1806" /><path d="M24 30 q-6 10 -2 22 M76 30 q6 10 2 22" stroke="#2a1806" strokeOpacity=".5" fill="none" />
    <ellipse cx="24.5" cy="42" rx="4.6" ry="8" fill="#1a2a2e" stroke="#7a5018" strokeWidth="2.4" /><ellipse cx="75.5" cy="42" rx="4.6" ry="8" fill="#1a2a2e" stroke="#7a5018" strokeWidth="2.4" />
    <circle cx="50" cy="44" r="17.5" fill="#8a5e1e" stroke="#2a1806" strokeWidth="1.2" />
    {Array.from({ length: 8 }, (_, i) => <circle key={i} cx={50 + Math.cos(i * 0.785) * 15.6} cy={44 + Math.sin(i * 0.785) * 15.6} r="1.3" fill="#3a2208" />)}
    <circle cx="50" cy="44" r="13.5" fill={`url(#${id}-w)`} />
    <g clipPath={`url(#${id}-c)`}>{face}</g>
    {!face && <g fill={red ? '#ff7a3a' : '#8adfd0'} opacity={red ? 1 : 0.55}><circle cx="45" cy="44" r={red ? 2 : 1.5} /><circle cx="55" cy="44" r={red ? 2 : 1.5} />{red && !reduce && <animate attributeName="opacity" values="1;.5;1" dur="1.1s" repeatCount="indefinite" />}</g>}
    <path d="M40 36 q5 -6 13 -5" stroke="#fff" strokeOpacity=".5" strokeWidth="2" fill="none" strokeLinecap="round" />
    <path d="M30 26 q6 -9 16 -10" stroke="#fff" strokeOpacity=".45" strokeWidth="2.4" fill="none" strokeLinecap="round" />
  </g>
);
export const Diver = memo(function Diver({ red = false, reduce, arm = 0, lamp = true, face, id }) {
  return (
    <g>
      <ellipse cx="50" cy="196" rx="36" ry="5" fill="#000" opacity=".5" />
      <path d="M78 60 q24 10 16 60 q-4 34 10 60" stroke="#1c1512" strokeWidth="4.6" fill="none" /><path d="M78 60 q24 10 16 60 q-4 34 10 60" stroke="#6a5a48" strokeWidth="1.2" strokeDasharray="3 3" fill="none" />
      <path d="M30 70 q-10 6 -12 26 l4 46 l6 40 h18 l4 -42 l4 42 h18 l6 -40 l4 -46 q-2 -20 -12 -26z" fill="#6e6a56" stroke="#24221a" strokeWidth="1.4" />
      <path d="M34 78 q4 30 0 60 M66 78 q-4 30 0 60 M50 90 v48 M26 150 q10 5 22 0 M52 150 q12 5 22 0" stroke="#3a382c" strokeWidth="1.3" fill="none" />
      <path d="M20 128 h60 v8 h-60z" fill="#3a2414" stroke="#14100a" /><rect x="44" y="126" width="12" height="12" rx="2" fill="#c8923a" stroke="#3a2208" />
      <path d="M22 178 h26 v14 q-14 6 -28 0z M52 178 h26 l2 14 q-14 6 -28 0z" fill="#3e444a" stroke="#14181c" strokeWidth="1.3" /><path d="M22 184 h26 M52 184 h27" stroke="#8a949c" strokeWidth="1.5" />
      <path d="M20 88 q-12 22 -8 48" stroke="#6e6a56" strokeWidth="13" strokeLinecap="round" fill="none" /><circle cx="12" cy="140" r="7.5" fill="#4a2e1a" stroke="#1a0e06" />
      <g transform={`rotate(${arm} 80 88)`}>
        <path d="M80 88 q14 18 10 44" stroke="#6e6a56" strokeWidth="13" strokeLinecap="round" fill="none" /><circle cx="90" cy="136" r="7.5" fill="#4a2e1a" stroke="#1a0e06" />
        {lamp && <g transform="translate(91 172)"><path d="M-8 -26 q8 -12 16 0" stroke="#5a4420" strokeWidth="2" fill="none" /><path d="M-7 -26 h14 l3 5 h-20z M-9 -4 h18 l2 5 h-22z" fill="#a87830" stroke="#2a1806" /><rect x="-8" y="-21" width="16" height="17" fill="#24343a" stroke="#2a1806" /><path d="M-5 -19 l6 12" stroke="#fff" strokeOpacity=".35" strokeWidth="1.5" /></g>}
      </g>
      <Helmet red={red} reduce={reduce} face={face} id={id} />
      {!reduce && [[30, 0], [62, 0.7], [44, 1.3]].map(([x, d]) => <ellipse key={x} cx={x} cy="150" rx="1.4" ry="2.2" fill="#bfe6f0"><animate attributeName="cy" values="140;194" dur="1.9s" begin={`${d}s`} repeatCount="indefinite" /><animate attributeName="opacity" values="0;.9;0" dur="1.9s" begin={`${d}s`} repeatCount="indefinite" /></ellipse>)}
    </g>
  );
});
const Svg100 = ({ children, vb = '0 0 100 200' }) => <svg viewBox={vb} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" style={{ display: 'block', overflow: 'visible' }}>{children}</svg>;
export const DiverBig = () => <Svg100><Diver red id="dv1" /></Svg100>;
export const DiverHint = () => <Svg100><Diver arm={48} id="dv2" /></Svg100>;
export const DiverApproach = ({ stage = 0 }) => <Svg100><Diver red={stage >= 3} lamp={stage >= 1} id="dv3" reduce /></Svg100>;
export const DiverGhost = () => <Svg100><g opacity=".75"><Diver id="dv4" reduce /></g></Svg100>;
export const ScareFace = () => (
  <svg viewBox="0 0 100 100" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" style={{ display: 'block' }}><rect width="100" height="100" fill="#000" opacity=".7" /><g transform="translate(-10 -6) scale(1.2)"><Helmet red id="dv5" /></g></svg>
);

// ── 물건 그림(가운데 원점, 약 ±22) — 방·확대·가방·전시실이 같이 쓴다 ──
const B = '#c8923a', BD = '#3a2208';
export const Thing = ({ id, x = 0, y = 0, s = 1, r = 0 }) => <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>{T_[id]}</g>;
const T_ = {
  chalk: <g transform="rotate(-32)"><rect x="-17" y="-5" width="34" height="10" rx="4" fill="#f6f2e6" stroke="#8a8474" /><path d="M-15 2 h30" stroke="#b8b2a0" strokeWidth="2.4" /><ellipse cx="17" rx="3" ry="4.6" fill="#dcd6c4" /></g>,
  glass: <g><path d="M-3.5 6 h7 l1.5 15 q-5 3 -10 0z" fill={B} stroke={BD} /><circle cy="-7" r="14.5" fill={B} stroke={BD} strokeWidth="1.3" /><circle cy="-7" r="11" fill="#a8c4cc" stroke="#5a3a10" /><path d="M-7 -11 l6 -6 M-7 -4 l12 -12" stroke="#fff" strokeOpacity=".8" strokeWidth="2" strokeLinecap="round" /><path d="M-4 -21.5 q4 -4 8 0" stroke={BD} fill={B} /></g>,
  knob: <g><ellipse cx="0" cy="10" rx="13" ry="5" fill="#6a7680" stroke="#2a3238" /><path d="M-5 9 V0 h10 V9z" fill="#98a6b0" stroke="#2a3238" /><circle cy="-6" r="12" fill="#c4d0d8" stroke="#2a3238" strokeWidth="1.3" /><circle cx="-4" cy="-10" r="4" fill="#fff" opacity=".85" /><path d="M-8 1 q8 5 15 -3" stroke="#5a6872" strokeWidth="1.6" fill="none" /></g>,
  thread: <g><rect x="-12" y="-16" width="24" height="5" rx="2" fill="#7a5230" stroke="#2a1608" /><rect x="-12" y="11" width="24" height="5" rx="2" fill="#7a5230" stroke="#2a1608" /><rect x="-9" y="-11" width="18" height="22" fill="#46e0b8" stroke="#0e5a4a" />{[-7, -3, 1, 5, 9].map((y) => <path key={y} d={`M-9 ${y} L9 ${y - 3}`} stroke="#c8fff0" strokeWidth="1.4" />)}<path d="M9 8 q10 2 8 12" stroke="#7affd8" strokeWidth="1.8" fill="none" /></g>,
  lead: <g><path d="M0 -20 V-10" stroke="#8a7a5a" strokeWidth="2" /><circle cy="-11" r="3.6" fill="none" stroke="#3a4048" strokeWidth="2.4" /><path d="M-7 -8 h14 l5 22 q-12 7 -24 0z" fill="#6a727c" stroke="#1e2228" strokeWidth="1.3" /><path d="M-4 -6 l-3.6 19" stroke="#c4ccd4" strokeWidth="2.6" strokeLinecap="round" /><path d="M9 14 l-3 -19" stroke="#2e343c" strokeWidth="2.4" /></g>,
  ckey: <g transform="rotate(-38)"><circle cx="-11" r="8" fill="#c08a4e" stroke="#4a2c10" strokeWidth="1.3" /><circle cx="-11" r="3.2" fill="#1c1208" /><path d="M-3 -3 h22 v6 h-3 v5 h-4 v-5 h-3 v4 h-4 v-4 h-8z" fill="#c08a4e" stroke="#4a2c10" /><g fill="#6e4620"><circle cx="-15" cy="-4" r="1" /><circle cx="-8" cy="5" r="1.2" /><circle cx="4" cy="0" r=".9" /><circle cx="12" cy="1" r=".9" /></g></g>,
  bkey: <g transform="rotate(-38)"><circle cx="-12" cy="-4" r="4.6" fill="none" stroke={B} strokeWidth="3.6" /><circle cx="-12" cy="4" r="4.6" fill="none" stroke={B} strokeWidth="3.6" /><circle cx="-18" r="4.6" fill="none" stroke={B} strokeWidth="3.6" /><path d="M-7 -2.4 h27 v5 h-3 v6 h-4 v-4 h-3 v4 h-4 v-6 h-13z" fill={B} stroke={BD} /></g>,
  lamp: <g><path d="M-10 -13 q10 -15 20 0" stroke="#5a4420" strokeWidth="2" fill="none" /><path d="M-8 -14 h16 l4 6 h-24z M-11 13 h22 l3 7 h-28z" fill={B} stroke={BD} /><rect x="-10" y="-8" width="20" height="21" rx="3" fill="#ffe9a8" stroke={BD} /><path d="M0 11 q-6 -6 0 -15 q6 8 0 15z" fill="#ff8a2a" /><path d="M-7 -5 l4 10" stroke="#fff" strokeWidth="2" strokeLinecap="round" /></g>,
  oldlamp: <g><path d="M-10 -13 q10 -15 20 0" stroke="#5a4420" strokeWidth="2" fill="none" /><path d="M-8 -14 h16 l4 6 h-24z M-11 13 h22 l3 7 h-28z" fill="#8a6a38" stroke={BD} /><rect x="-10" y="-8" width="20" height="21" rx="3" fill="#2a3a40" stroke={BD} /><path d="M0 11 v-7" stroke="#111" strokeWidth="2" /><path d="M-7 -5 l4 10 M3 -7 l-3 6 l5 4" stroke="#cfe0e4" strokeOpacity=".6" strokeWidth="1.3" fill="none" /></g>,
  flag: <g><path d="M-16 -20 V22" stroke="#8a6a3a" strokeWidth="3" /><Flag id="wind" x={-15} y={-18} w={32} /></g>,
  card: <g transform="rotate(-6)"><rect x="-20" y="-14" width="40" height="28" fill="#f2e8d0" stroke="#8a7a5a" /><rect x="-18" y="-12" width="36" height="24" fill="#24486a" /><path d="M-18 4 q9 -5 18 0 t18 0 v8 h-36z" fill="#0e2a40" /><path d="M-9 5 l1.6 -14 h4.6 l1.6 14z" fill="#f4eedc" /><path d="M-8.4 0 h5.6" stroke="#c2332c" strokeWidth="3" /><path d="M-5 -8 L17 -12 V-3z" fill="#ffe9a0" opacity=".8" /></g>,
  book: <g><path d="M-17 -16 h31 q4 0 4 4 v26 q0 4 -4 4 h-31z" fill="#5a2e1a" stroke="#1e0e06" /><path d="M-14 13 h30" stroke="#e8dcc0" strokeWidth="3.6" /><path d="M-13 -16 v33" stroke="#2a140a" strokeWidth="2" /><Sym id="anchor" x={2} y={-2} s={0.7} c="#d8a84a" /></g>,
  book2: <g><path d="M-17 -16 h31 q4 0 4 4 v26 q0 4 -4 4 h-31z" fill="#24405a" stroke="#0a1620" /><path d="M-14 13 h30" stroke="#e8dcc0" strokeWidth="3.6" /><path d="M-13 -16 v33" stroke="#10202e" strokeWidth="2" /><Sym id="anchor" x={2} y={-2} s={0.7} c="#d8a84a" /></g>,
  photo: <g transform="rotate(5)"><rect x="-19" y="-17" width="38" height="36" fill="#f6f0e0" stroke="#8a7a5a" /><rect x="-16" y="-14" width="32" height="24" fill="#4a3a2a" /><path d="M-16 4 h32 v6 h-32z" fill="#2a1e14" /><rect x="-4" y="-9" width="9" height="13" fill="#8a6a44" /><circle cx="-10" cy="-6" r="3" fill="#c8b488" /><path d="M8 -11 h6 v8 h-6z" fill="#7a94a0" /></g>,
  note: <g transform="rotate(-5)"><path d="M-15 -18 h30 v30 l-8 7 h-22z" fill="#ece2c8" stroke="#8a7a5a" /><path d="M15 12 h-8 v7z" fill="#c4b890" stroke="#8a7a5a" /><path d="M-10 -11 h20 M-10 -5 h17 M-10 1 h20 M-10 7 h12" stroke="#5a4a34" strokeWidth="1.7" /></g>,
  stars: <g><rect x="-19" y="-15" width="38" height="30" fill="#16284a" stroke="#c8a860" strokeWidth="1.5" />{[[-11, -7], [-4, -2], [2, -8], [9, -3], [5, 7], [-8, 8]].map(([a, b]) => <circle key={a} cx={a} cy={b} r="1.7" fill="#ffe9a0" />)}<path d="M-11 -7 L-4 -2 L2 -8 L9 -3 L5 7" stroke="#9ab4d8" strokeWidth="1" fill="none" /></g>,
  ledger: <g><rect x="-15" y="-19" width="30" height="38" fill="#e6e8dc" stroke="#4a5248" /><rect x="-15" y="-19" width="30" height="7" fill="#3a5a4a" /><path d="M-11 -6 h22 M-11 0 h22 M-11 6 h22 M-11 12 h14 M2 -9 v22" stroke="#5a6a5e" strokeWidth="1.3" /></g>,
  radio: <g><rect x="-15" y="-19" width="30" height="38" fill="#e6e8dc" stroke="#4a5248" /><path d="M-9 -9 q9 -8 18 0 M-6 -5 q6 -5 12 0" stroke="#8a3a2a" strokeWidth="2" fill="none" /><circle cy="-1" r="2" fill="#8a3a2a" /><path d="M-10 6 h20 M-10 12 h14" stroke="#5a6a5e" strokeWidth="1.5" /></g>,
};
const ICON = { b1_card: 'card', b1_log: 'book', b1_photo: 'photo', b1_chalk: 'chalk', b2_glass: 'glass', b2_knob: 'knob', b2_diary: 'note', b3_star: 'stars', b3_ledger: 'ledger', b3_thread: 'thread', b4_note: 'note', b4_lead: 'lead', b4_key: 'ckey', b4_radio: 'radio', b5_log: 'book2', b6_key: 'bkey', b7_lamp: 'lamp', b7_page: 'book2' };
export const ItemIcon = ({ id }) => <svg viewBox="-25 -25 50 50" width="100%" height="100%" style={{ display: 'block' }}><Thing id={ICON[id]} /></svg>;

// ── 벽 뱃지(viewBox 0 0 40 44): 밧줄 두른 놋쇠 창 안의 불 켜진 등대 ──
export function BeaconBadge() {
  return (
    <svg viewBox="0 0 40 44" width="100%" height="100%" style={{ display: 'block', overflow: 'visible' }}>
      <defs><linearGradient id="bb-n" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1a2c5a" /><stop offset="1" stopColor="#e88a5a" /></linearGradient><linearGradient id="bb-b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffe9a8" /><stop offset=".5" stopColor="#c8923a" /><stop offset="1" stopColor="#5a3810" /></linearGradient><clipPath id="bb-c"><circle cx="20" cy="23" r="13.5" /></clipPath></defs>
      <path d="M20 1 v6" stroke="#8a6a3a" strokeWidth="1.5" /><circle cx="20" cy="23" r="18.6" fill="#c8a468" stroke="#5a3a14" strokeWidth=".8" />
      {Array.from({ length: 24 }, (_, i) => <path key={i} d="M-1.4 -18.6 q1.6 1.8 2.6 3.6" transform={`translate(20 23) rotate(${i * 15})`} stroke="#7a5424" strokeWidth=".9" fill="none" />)}
      <circle cx="20" cy="23" r="15.2" fill="url(#bb-b)" stroke="#3a2208" strokeWidth=".7" />
      <g clipPath="url(#bb-c)"><rect x="5" y="8" width="30" height="30" fill="url(#bb-n)" /><path d="M20 16 L-2 8 V22z M20 16 L42 8 V22z" fill="#ffe9a0" opacity=".75"><animate attributeName="opacity" values=".8;.35;.8" dur="3.6s" repeatCount="indefinite" /></path><path d="M4 31 q4 -2 8 0 t8 0 t8 0 t8 0 v8 h-32z" fill="#143a54" /><path d="M16.5 32 l1.5 -14 h4 l1.5 14z" fill="#f6f0e0" stroke="#4a3a2a" strokeWidth=".5" /><path d="M17.5 23 h5 l.4 3.6 h-5.8z" fill="#c2332c" /><rect x="17.6" y="14" width="4.8" height="4" fill="#ffe27a" stroke="#4a3a2a" strokeWidth=".5" /><path d="M16.8 14 l3.2 -3 l3.2 3z" fill="#c2332c" /></g>
    </svg>
  );
}
