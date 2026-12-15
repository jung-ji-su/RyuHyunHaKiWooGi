// 방마다 덧붙이는 무서운 장식(2026-12-15 3차) — 누를 수 없음(pointerEvents none), 단서 아님.
// 좌표는 iso.js(P·onLeft·onRight·onFloor). 움직임은 SMIL만(움직임 줄이기면 정지).
import { P, onLeft, onRight, onFloor } from './iso';

const Swing = ({ x, y, len, children, dur = 5, amp = 4, reduce }) => (
  <g>
    {!reduce && <animateTransform attributeName="transform" type="rotate" values={`${-amp} ${x} ${y};${amp} ${x} ${y};${-amp} ${x} ${y}`} dur={`${dur}s`} repeatCount="indefinite" />}
    <line x1={x} y1={y} x2={x} y2={y + len} stroke="#2a2420" strokeWidth="1.2" />
    <g transform={`translate(${x} ${y + len})`}>{children}</g>
  </g>
);
const Scratch = ({ n = 4, len = 26, c = '#d8c8b0', o = 0.35 }) => (
  <g stroke={c} strokeWidth="1.1" opacity={o} strokeLinecap="round">{Array.from({ length: n }, (_, i) => <line key={i} x1={i * 4} y1="0" x2={i * 4 - 6} y2={len} />)}</g>
);
const Prints = ({ n = 5, c = '#6e0a0a', o = 0.7, step = 22 }) => (
  <g fill={c} opacity={o}>
    {Array.from({ length: n }, (_, i) => (
      <g key={i} transform={`translate(${(i % 2) * 14} ${-i * step}) rotate(${i % 2 ? 12 : -10})`}>
        <ellipse cx="0" cy="4" rx="5" ry="6" />{[-4, -1.4, 1.2, 3.8].map((d, k) => <rect key={k} x={d - 1} y={-6 + Math.abs(k - 1.5)} width="2.2" height="8" rx="1.1" />)}
      </g>
    ))}
  </g>
);
const Roaches = ({ pts: list }) => (
  <g>{list.map(([x, y, r], i) => (
    <g key={i} transform={`translate(${x} ${y}) rotate(${r}) scale(.55)`}>
      <path d="M-7 -3 L-11 -7 M-7 3 L-11 7 M0 -4 L-2 -10 M0 4 L-2 10 M6 -3 L9 -9 M6 3 L9 9" stroke="#1b0f05" strokeWidth="1" /><ellipse rx="8" ry="4.4" fill="#3a2410" /><circle cx="8.5" r="2.4" fill="#1d1107" />
    </g>
  ))}</g>
);

// ── 1방: 할퀸 벽, 천장까지 올라간 작은 손자국, 얼굴이 긁힌 가족사진, 벽 글씨, 매달린 인형, 찢긴 곰인형, 피 묻은 톱밥
export function Deco1({ reduce, stage }) {
  return (
    <g pointerEvents="none">
      <g transform={onLeft(66, 120)}><Scratch n={5} len={40} /></g>
      <g transform={onLeft(150, 60)}><Scratch n={4} len={30} c="#6e0a0a" o={0.6} /></g>
      <g transform={onLeft(80, 40)}><Prints n={5} o={0.55} /></g>
      {/* 가족사진: 엄마 얼굴만 까맣게 긁힘 */}
      <g transform={onRight(236, 226)}>
        <rect x="-2" y="-2" width="44" height="34" fill="#3a2614" /><rect width="40" height="30" fill="#b9ab90" />
        <circle cx="12" cy="12" r="6" fill="#d8c8b0" /><rect x="7" y="18" width="10" height="10" fill="#7a5a6a" />
        <circle cx="28" cy="13" r="5" fill="#d8c8b0" /><rect x="24" y="18" width="8" height="10" fill="#c98aa6" />
        <g stroke="#0a0505" strokeWidth="1.6">{Array.from({ length: 7 }, (_, i) => <line key={i} x1={5 + i * 2} y1={4 + (i % 2) * 2} x2={18 - i} y2={18} />)}</g>
        <circle cx="26.5" cy="12" r=".9" fill="#000" /><circle cx="29.5" cy="12" r=".9" fill="#000" />
      </g>
      <g transform={onRight(204, 96)}>
        <text x="0" y="0" fontSize="13" fill="#c41818" fontFamily="'Gamja Flower',cursive" opacity=".95">엄마 아니야</text>
        <text x="4" y="14" fontSize="9" fill="#b01414" fontFamily="'Gamja Flower',cursive" opacity=".8">아니야 아니야</text>
      </g>
      {/* 천장에 목 매달린 헝겊 인형 */}
      <Swing x={212} y={-10} len={128} dur={6} amp={3} reduce={reduce}>
        <circle r="6" fill="#d9c7b6" /><path d="M-3 -1 l2 2 M-1 -1 l-2 2 M1 -1 l2 2 M3 -1 l-2 2" stroke="#000" strokeWidth=".8" />
        <path d="M-5 5 l-2 16 h14 l-2 -16z" fill="#6a3a4a" /><path d="M-3 21 v8 M3 21 v8" stroke="#d9c7b6" strokeWidth="2" />
        <path d="M0 6 q2 10 -1 18" stroke="#7a0909" strokeWidth="1" fill="none" />
      </Swing>
      {/* 찢긴 곰인형 + 솜 + 피 묻은 톱밥 */}
      <g transform={onFloor(0)}>
        {Array.from({ length: 18 }, (_, i) => <rect key={i} x={150 + (i * 37) % 60} y={20 + (i * 23) % 50} width="3" height="1.4" fill={i % 3 ? '#c8b88a' : '#7a1a10'} transform={`rotate(${i * 33} ${150 + (i * 37) % 60} ${20 + (i * 23) % 50})`} />)}
        {Array.from({ length: 6 }, (_, i) => <ellipse key={`c${i}`} cx={250 + (i * 13) % 30} cy={170 + (i * 7) % 18} rx="3.4" ry="2.4" fill="#efeadf" opacity=".85" />)}
      </g>
      {(() => { const [x, y] = P(262, 176); return (
        <g transform={`translate(${x} ${y})`}>
          <ellipse cx="0" cy="3" rx="12" ry="4" fill="#000" opacity=".45" />
          <ellipse cx="0" cy="-6" rx="9" ry="8" fill="#7a5638" /><circle cx="-10" cy="-10" r="4" fill="#7a5638" />
          <circle cx="-12" cy="-17" r="2.6" fill="#7a5638" /><circle cx="-7" cy="-18" r="2.6" fill="#7a5638" />
          <circle cx="-11" cy="-11" r="1" fill="#000" /><path d="M-3 -6 q4 -4 8 0 q-4 5 -8 0" fill="#efeadf" /><path d="M2 -2 q2 6 6 8" stroke="#7a0909" strokeWidth="1.4" fill="none" />
        </g>
      ); })()}
      <Roaches pts={[[40, 360, 30], [58, 372, -40], [318, 120, 120], [330, 132, 200], ...(stage >= 2 ? [[150, 470, 10], [170, 462, -30], [290, 455, 80]] : [])]} />
    </g>
  );
}

// ── 2방: 피 주머니가 달린 링거대, 바닥의 수술 도구 쟁반, 타일 핏자국 손자국, 천장 갈고리, 흘린 알약, 살려줘
export function Deco2({ reduce, stage }) {
  const [ix, iy] = P(150, 60);
  return (
    <g pointerEvents="none">
      {/* 링거대 */}
      <g>
        <ellipse cx={ix} cy={iy + 2} rx="10" ry="3.4" fill="#000" opacity=".5" />
        <line x1={ix} y1={iy} x2={ix} y2={iy - 120} stroke="#9aa19d" strokeWidth="2" />
        <line x1={ix - 10} y1={iy - 118} x2={ix + 10} y2={iy - 118} stroke="#9aa19d" strokeWidth="1.6" />
        <rect x={ix + 3} y={iy - 116} width="12" height="18" rx="3" fill="#7a0b0b" opacity=".9" /><rect x={ix + 4} y={iy - 114} width="3" height="14" fill="#c33" opacity=".5" />
        <path d={`M${ix + 9} ${iy - 98} q2 30 -14 60 q-10 20 -4 34`} stroke="#7a0b0b" strokeWidth="1" fill="none" />
        {!reduce && <circle cx={ix - 9} cy={iy - 4} r="1.4" fill="#7a0b0b"><animate attributeName="cy" values={`${iy - 4};${iy + 2};${iy + 2}`} keyTimes="0;.3;1" dur="2.2s" repeatCount="indefinite" /><animate attributeName="opacity" values="1;1;0" keyTimes="0;.28;.32" dur="2.2s" repeatCount="indefinite" /></circle>}
      </g>
      {/* 수술 도구 쟁반(바닥에 엎어짐) */}
      <g transform={onFloor(0)}>
        <rect x="120" y="170" width="34" height="22" rx="2" fill="#a9b1ad" transform="rotate(-18 137 181)" />
        <path d="M112 196 l26 -4 M118 206 l24 2 M150 200 l18 8" stroke="#d7dbd6" strokeWidth="1.6" />
        <ellipse cx="150" cy="200" rx="14" ry="6" fill="#4a0505" opacity=".7" />
        {Array.from({ length: 9 }, (_, i) => <circle key={i} cx={60 + (i * 17) % 50} cy={90 + (i * 11) % 30} r="1.6" fill={i % 2 ? '#e8e4d8' : '#d9b8c4'} opacity=".75" />)}
      </g>
      {/* 타일 위 핏자국 손자국이 문 쪽으로 */}
      <g transform={onRight(212, 80)}><Prints n={4} step={16} o={0.6} /></g>
      <g transform={onLeft(30, 160)}><Prints n={3} step={18} o={0.45} /></g>
      <g transform={onRight(240, 140)}>
        <text x="0" y="0" fontSize="13" fill="#c41818" fontFamily="'Gamja Flower',cursive" opacity=".95">살려줘</text>
        <path d="M2 2 q1 10 -1 18 M18 2 q2 8 0 14" stroke="#8e1010" strokeWidth="1" fill="none" opacity=".7" />
      </g>
      {/* 천장 갈고리와 사슬 */}
      {[[P(40, 40, 0)[0], 70, 5.5], [P(110, 20, 0)[0] + 30, 40, 7]].map(([x, len, d], i) => (
        <Swing key={i} x={x} y={-10} len={len} dur={d} amp={2.5} reduce={reduce}>
          <path d="M0 0 q8 6 4 14 q-4 6 -8 0" stroke="#7d7a72" strokeWidth="2" fill="none" /><path d="M-4 14 q-2 6 -1 12" stroke="#7a0909" strokeWidth="1.2" fill="none" />
        </Swing>
      ))}
      <Roaches pts={[[20, 430, 60], [36, 440, -20], [330, 300, 150], ...(stage >= 2 ? [[200, 470, 0], [220, 465, 40], [96, 280, -60]] : [])]} />
    </g>
  );
}

// ── 3방: 천장에 매달려 흔들리는 빈 케이지, 해골 더미, 벽의 기호, 흘러내린 촛농, 검은 두건의 그림자들
export function Deco3({ reduce, stage, lit }) {
  return (
    <g pointerEvents="none">
      {[[150, 60, 5.2], [216, 40, 6.6], [262, 84, 4.4]].map(([x, len, d], i) => (
        <Swing key={i} x={x} y={-10} len={len} dur={d} amp={3.5} reduce={reduce}>
          <rect x="-11" y="0" width="22" height="24" fill="#0a0505" opacity=".7" />
          {[0, 1, 2, 3, 4].map((k) => <rect key={k} x={-11 + k * 5.2} y="0" width="1" height="24" fill="#5a524c" />)}
          <rect x="-12" y="-1" width="24" height="2" fill="#5a524c" /><rect x="-12" y="23" width="24" height="2" fill="#5a524c" />
          {i === 1 && <path d="M-6 24 q2 8 0 16" stroke="#7a0909" strokeWidth="1.4" fill="none" />}
          {i === 2 && <g><circle cx="-2" cy="20" r="2" fill="#d8cfb4" /><circle cx="3" cy="20" r="2" fill="#d8cfb4" /></g>}
        </Swing>
      ))}
      {/* 벽의 기호(오른쪽 벽) */}
      <g transform={onRight(316, 120)} stroke="#7a0909" strokeWidth="1.6" fill="none" opacity=".75">
        <circle cx="10" cy="10" r="9" /><path d="M10 1 v18 M2 6 l16 8 M18 6 l-16 8" />
      </g>
      <g transform={onLeft(150, 230)} stroke="#7a0909" strokeWidth="1.4" fill="none" opacity=".6">
        <path d="M0 0 l10 16 l10 -16 z M10 0 v26" /><circle cx="10" cy="30" r="3" />
      </g>
      {/* 해골·뼈 더미(왼쪽 안쪽) */}
      {(() => { const [x, y] = P(223, 99); return (
        <g transform={`translate(${x} ${y})`}>
          <ellipse cx="0" cy="4" rx="22" ry="7" fill="#000" opacity=".5" />
          {[[-12, -2], [0, -6], [12, -1], [-5, -14], [7, -13]].map(([dx, dy], i) => (
            <g key={i} transform={`translate(${dx} ${dy})`}><circle r="5.4" fill="#cfc6ae" /><rect x="-3" y="3" width="6" height="3" rx="1" fill="#cfc6ae" /><circle cx="-2" cy="-.5" r="1.4" fill="#000" /><circle cx="2" cy="-.5" r="1.4" fill="#000" /></g>
          ))}
          <path d="M-20 4 l14 -4 M10 4 l12 -6" stroke="#d8cfb4" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      ); })()}
      {/* 벽에 기대선 두건 그림자 셋(불이 켜져 있을 때 더 짙게) */}
      {[[P(0, 100, 0), 0], [P(0, 170, 0), 1], [P(64, 0, 0), 2]].map(([[x, y], i]) => (
        <g key={i} opacity={(lit ? 0.55 : 0.35) + stage * 0.1}>
          <path d={`M${x - 9} ${y} q-2 -40 9 -54 q11 14 9 54z`} fill="#000" />
          <ellipse cx={x - 2} cy={y - 42} rx="1.2" ry=".7" fill="#c21010" /><ellipse cx={x + 3} cy={y - 42} rx="1.2" ry=".7" fill="#c21010" />
          {!reduce && <animateTransform attributeName="transform" type="translate" values={`0 0;${i % 2 ? 2 : -2} 0;0 0`} dur={`${7 + i}s`} repeatCount="indefinite" />}
        </g>
      ))}
      <Roaches pts={[[300, 440, 30], [312, 452, -60], [24, 300, 90], ...(stage >= 2 ? [[140, 470, 10], [160, 462, -40], [100, 300, 70], [118, 310, 120]] : [])]} />
    </g>
  );
}
