// 공포 테마 방 그림(2026-12-15) — 장면 viewBox 360×480 SVG. 상태(flags)에 따라 열린 서랍·켜진 촛불·꺼진 불 등을 바꿔 그린다.
// 움직이는 부분(핏방울·바퀴벌레·깜빡임·촛불)은 SVG SMIL/CSS로만(React 다시 그리기 없음). 움직임 줄이기면 정지 그림.
import { memo } from 'react';
import { CANDLE_COLORS, CANDLE_ORDER } from './data';
import { CY, P, pts, onLeft, onRight, onFloor } from './iso';
import { Deco1, Deco2, Deco3 } from './deco';
import { Box3, Shadow, Shell, Mold, Lighting, CreepShadow, CrackEyes, Pool, Drag } from './isoArt';

const fl = (run, k) => !!run.flags[k];
const xy = ([x, y]) => ({ x, y });
const Drip = ({ x, y, len = 30, dur = 4, delay = 0, w = 2.4, reduce, c = '#7a0909' }) => (
  <g>
    <rect x={x - w / 2} y={y} width={w} height={len} rx={w / 2} fill={c} />
    {!reduce && (
      <circle cx={x} cy={y + len} r={w * 0.9} fill={c}>
        <animate attributeName="cy" values={`${y + len};${y + len + 60};${y + len + 60}`} keyTimes="0;0.35;1" dur={`${dur}s`} begin={`${delay}s`} repeatCount="indefinite" />
        <animate attributeName="opacity" values="1;1;0" keyTimes="0;0.33;0.36" dur={`${dur}s`} begin={`${delay}s`} repeatCount="indefinite" />
      </circle>
    )}
  </g>
);
export const Roach = ({ s = 1, c = '#3a2410' }) => (
  <g transform={`scale(${s})`}>
    <path d="M-7 -3 L-11 -7 M-7 3 L-11 7 M0 -4 L-2 -10 M0 4 L-2 10 M6 -3 L9 -9 M6 3 L9 9" stroke="#1b0f05" strokeWidth="1" />
    <ellipse cx="0" cy="0" rx="8" ry="4.4" fill={c} />
    <ellipse cx="-1" cy="-1.3" rx="6" ry="1.4" fill="#6a4423" opacity=".6" />
    <circle cx="8.5" cy="0" r="2.4" fill="#1d1107" />
    <path d="M10 -1 Q16 -6 20 -3 M10 1 Q16 6 20 3" stroke="#1d1107" strokeWidth=".7" fill="none" />
  </g>
);
const CrawlRoach = ({ path, dur = 9, begin = 0, s = 1, reduce }) => (reduce ? null : (
  <g opacity="0">
    <animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.02;0.3;0.32;1" dur={`${dur * 3}s`} begin={`${begin}s`} repeatCount="indefinite" />
    <animateMotion path={path} dur={`${dur}s`} begin={`${begin}s`} repeatCount="indefinite" rotate="auto" />
    <Roach s={s} />
  </g>
));
const Hand = ({ x, y, r = 0, s = 1, c = '#6e0a0a', o = 0.8 }) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`} opacity={o} fill={c}>
    <ellipse cx="0" cy="4" rx="7" ry="8" />
    {[-6, -2.2, 1.6, 5.4].map((dx, i) => <rect key={i} x={dx - 1.5} y={-12 + Math.abs(i - 1.5) * 1.6} width="3.2" height="12" rx="1.6" />)}
    <rect x="6" y="0" width="3" height="9" rx="1.5" transform="rotate(-40 7 4)" />
  </g>
);

// ── 1방: 현하의 방(입체) ───────────────────────────────────────
// 빛: 창으로 드는 달빛 한 줄기. 시간이 줄수록(stage 0~3) 핏자국이 번지고, 모서리 그림자가 다가오고, 옷장 틈에 눈.
export const Room1 = memo(function Room1({ run, reduce, look = 190, stage = 0 }) {
  const cabOpen = fl(run, 'r1.cabinet'), drawerOpen = fl(run, 'r1.drawer'), exit = fl(run, 'r1.exit'), blanket = fl(run, 'r1.blanket'), bellyOpen = fl(run, 'r1.belly'), boxOpen = fl(run, 'r1.box'), rug = fl(run, 'r1.rug');
  const slots = ['circle', 'tri', 'sq'].map((k) => fl(run, `r1.slot.${k}`));
  const pdx = Math.max(-1.4, Math.min(1.4, (look - 170) / 50));   // 인형 눈동자가 햄찌 쪽으로
  const [wx, wy] = P(0, 130, 150);   // 창 가운데(빛 자리)
  return (
    <svg viewBox="0 0 360 480" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" style={{ display: 'block' }}>
      <defs>
        <pattern id="r1wpL" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="skewY(-26.565)"><rect width="22" height="22" fill="#262a3c" /><path d="M11 3 l3 5 l-3 5 l-3 -5z" fill="#4a3a58" opacity=".55" /><circle cx="0" cy="18" r="1.4" fill="#4a3a58" opacity=".5" /><rect x="0" y="0" width="1" height="22" fill="#1c1f2c" /></pattern>
        <pattern id="r1wpR" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="skewY(26.565)"><rect width="22" height="22" fill="#2c3044" /><path d="M11 3 l3 5 l-3 5 l-3 -5z" fill="#4a3a58" opacity=".55" /><circle cx="0" cy="18" r="1.4" fill="#4a3a58" opacity=".5" /><rect x="0" y="0" width="1" height="22" fill="#20243a" /></pattern>
        <linearGradient id="r1fl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3a2a1e" /><stop offset="1" stopColor="#21160f" /></linearGradient>
        <linearGradient id="r1beam" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#b9c8ff" stopOpacity=".34" /><stop offset="1" stopColor="#b9c8ff" stopOpacity="0" /></linearGradient>
        <filter id="r1blur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3" /></filter>
      </defs>
      <Shell id="r1" wallL="url(#r1wpL)" wallR="url(#r1wpR)" floor="url(#r1fl)" />
      {/* 마룻바닥 판자(왼쪽 벽 방향으로 길게) */}
      <g transform={onFloor(0)} stroke="#140d08" strokeWidth="1.3" opacity=".8">
        {Array.from({ length: 16 }, (_, i) => <line key={i} x1={i * 24} y1="0" x2={i * 24} y2="420" />)}
        {Array.from({ length: 30 }, (_, i) => <line key={`b${i}`} x1={(i % 16) * 24} y1={30 + ((i * 53) % 380)} x2={(i % 16) * 24 + 24} y2={30 + ((i * 53) % 380)} />)}
      </g>
      {/* 벽지 찢김·곰팡이·물 얼룩 */}
      <Mold x={30} y={40} r={26} />
      <Mold x={330} y={60} r={18} c="#22301e" o={0.45} />
      <g transform={onLeft(126, 250)}><path d="M0 0 q8 26 -2 52 q10 8 6 26 l-12 -4 q-6 -36 8 -74z" fill="#141622" opacity=".9" /><path d="M2 0 q30 10 28 40" stroke="#4a3a2a" strokeWidth="6" fill="none" opacity=".35" /></g>
      <g transform={onRight(250, 236)}><path d="M0 0 h40 q-6 16 -16 20 q-10 30 -18 6 q-8 -8 -6 -26z" fill="#3a2f22" opacity=".35" /></g>
      {/* 크레파스 그림(왼쪽 벽) */}
      <g data-o="drawing" transform={onLeft(98, 186)}>
        <rect x="2" y="3" width="64" height="58" fill="#000" opacity=".35" />
        <rect width="64" height="58" fill="#e2d6bb" />
        <path d="M0 0 l64 0 l-2 6 l-60 2z" fill="#fff" opacity=".12" />
        <g strokeLinecap="round" fill="none">
          <circle cx="20" cy="18" r="7" stroke="#2b2b2b" strokeWidth="1.6" /><circle cx="17.5" cy="17" r="1.8" fill="#000" /><circle cx="22.5" cy="17" r="1.8" fill="#000" />
          <path d="M15 22 q5 4 10 0" stroke="#b01010" strokeWidth="1.6" />
          <path d="M20 25 v15 M20 30 l-15 11 M20 30 l15 11 M20 40 l-5 12 M20 40 l5 12" stroke="#2b2b2b" strokeWidth="1.5" />
          <circle cx="45" cy="34" r="4" stroke="#d65a8a" strokeWidth="1.5" /><path d="M45 38 v9 M41 42 h8" stroke="#d65a8a" strokeWidth="1.5" />
          {[38, 46, 54].map((x) => <ellipse key={x} cx={x} cy="53" rx="3" ry="2.2" stroke="#c48a2a" strokeWidth="1.2" />)}
          <path d="M34 48 l8 8 M42 48 l-8 8" stroke="#b01010" strokeWidth="1.8" />
        </g>
        <circle cx="32" cy="2" r="1.6" fill="#888" />
      </g>
      {/* 창(왼쪽 벽) + 달빛 */}
      <g data-o="window" transform={onLeft(22, 200)}>
        <rect x="-4" y="-4" width="58" height="92" fill="#2a2018" />
        <rect width="50" height="84" fill="#070b18" />
        <circle cx="36" cy="18" r="9" fill="#dfe6ff" opacity=".9" />
        <path d="M0 42 h50 M25 0 v84" stroke="#2a2018" strokeWidth="3.5" />
        <Hand x={12} y={58} r={-8} s={0.7} o={0.6} /><Hand x={38} y={66} r={14} s={0.6} o={0.5} />
        <path d="M8 30 q3 -8 6 0 q2 10 -1 18" stroke="#5a1010" strokeWidth="1.6" fill="none" opacity=".7" />
        <rect x="-6" y="86" width="62" height="6" fill="#3a2c20" />
      </g>
      <polygon points={`${P(0, 158, 112).join(',')} ${P(0, 110, 112).join(',')} ${P(170, 40).join(',')} ${P(170, 130).join(',')}`} fill="url(#r1beam)" />
      <g transform={onFloor(0)}><polygon points="60,110 60,158 170,176 170,116" fill="#b9c8ff" opacity=".07" /></g>
      {/* 햄찌 케이지 선반(오른쪽 벽) */}
      <g data-o="cages">
        <g transform={onRight(196, 160)}>
          <rect y="44" width="104" height="6" fill="#3b2a1d" /><rect y="50" width="104" height="4" fill="#1a120c" />
          {[0, 1, 2].map((i) => (
            <g key={i} transform={`translate(${4 + i * 34} 8)`}>
              <rect x="3" y="3" width="28" height="36" fill="#000" opacity=".4" />
              <rect width="28" height="36" fill="#121212" opacity=".55" />
              {[0, 1, 2, 3, 4, 5].map((k) => <rect key={k} x={k * 5.4} width="1.1" height="36" fill="#8a867a" />)}
              <rect width="28" height="2.4" fill="#8a867a" /><rect y="34" width="28" height="2.4" fill="#8a867a" />
              <rect x="5" y="40" width="18" height="7" fill="#e9e1c8" />
              <path d={`M${5 + i * 6} 30 q2 5 6 5`} stroke="#6e0a0a" strokeWidth="1.6" fill="none" />
            </g>
          ))}
        </g>
      </g>
      {/* 장식장(오른쪽 벽, 모양 구멍) */}
      <g data-o="cabinet">
        <Shadow u0={118} u1={178} v0={0} v1={34} du={-4} dv={10} o={0.5} blur="r1blur" />
        <Box3 u0={118} u1={178} v0={0} v1={34} h={168} c="#3a2a1f" lit="v"
          fv={({ w, h }) => (
            <g>
              <rect x="4" y="4" width={w - 8} height={h * 0.55} fill={cabOpen ? '#0b0806' : '#2c2018'} stroke="#160f0a" />
              <line x1={w / 2} y1="4" x2={w / 2} y2={h * 0.55 + 4} stroke="#160f0a" strokeWidth="1.5" />
              {!cabOpen && <g fill="#0a0604">
                <circle cx={w * 0.25} cy={h * 0.3} r="5" opacity={slots[0] ? 0.25 : 1} />{slots[0] && <circle cx={w * 0.25} cy={h * 0.3} r="4.4" fill="#c4473e" />}
                <path d={`M${w * 0.5} ${h * 0.3 - 6} l6 10 h-12z`} opacity={slots[1] ? 0.25 : 1} />{slots[1] && <path d={`M${w * 0.5} ${h * 0.3 - 5} l5 9 h-10z`} fill="#d6a733" />}
                <rect x={w * 0.75 - 5} y={h * 0.3 - 5} width="10" height="10" opacity={slots[2] ? 0.25 : 1} />{slots[2] && <rect x={w * 0.75 - 4.4} y={h * 0.3 - 4.4} width="8.8" height="8.8" fill="#3f7cc4" />}
              </g>}
              {cabOpen && !run.docs.includes('r1_photo') && <rect x={w * 0.36} y={h * 0.3} width="14" height="17" fill="#e8e4d8" transform={`rotate(8 ${w * 0.4} ${h * 0.36})`} />}
              {cabOpen && <text x={w / 2} y={h * 0.18} fontSize="8" textAnchor="middle" fill="#6a0909" fontFamily="'Gamja Flower',cursive">나가</text>}
              <rect x="4" y={h * 0.62} width={w - 8} height={h * 0.34} fill="#2c2018" stroke="#160f0a" />
              <rect x={w / 2 - 6} y={h * 0.62 + 6} width="12" height="3" rx="1.5" fill="#8a7a5a" />
              <path d={`M${w * 0.7} ${h * 0.62} q3 20 0 ${h * 0.3}`} stroke="#5e0909" strokeWidth="2" fill="none" opacity=".8" />
            </g>
          )} />
        {cabOpen && <polygon points={pts([118, 34, 160], [100, 58, 160], [100, 58, 70], [118, 34, 70])} fill="#2a1d15" stroke="#0c0806" />}
      </g>
      <CrackEyes x={P(148, 34, 120)[0] - 3} y={P(148, 34, 120)[1]} stage={stage} reduce={reduce} gap={5} />
      {/* 서랍장(왼쪽 벽) + 일기장 */}
      <g data-o="dresser">
        <Shadow u0={0} u1={30} v0={34} v1={96} du={12} dv={4} o={0.5} blur="r1blur" />
        <Box3 u0={0} u1={30} v0={34} v1={96} h={78} c="#3d2c20"
          fu={({ w }) => (
            <g>
              {[0, 1, 2].map((i) => <g key={i}><rect x="4" y={5 + i * 24} width={w - 8} height="20" fill={i === 1 && drawerOpen ? '#0c0806' : '#2e2118'} stroke="#140d08" /><rect x={w / 2 - 6} y={13 + i * 24} width="12" height="3" rx="1.5" fill="#8a7a5a" /></g>)}
              {!drawerOpen && <g transform={`translate(${w / 2} ${33})`}><path d="M-4 -1 v-4 a4 4 0 0 1 8 0 v4" fill="none" stroke="#a39a86" strokeWidth="1.6" /><rect x="-5.5" y="-1" width="11" height="9" rx="1.5" fill="#7e7460" /></g>}
              <path d={`M${w * 0.78} 0 q3 14 1 30`} stroke="#5e0909" strokeWidth="1.8" fill="none" opacity=".85" />
            </g>
          )} />
        {drawerOpen && <polygon points={pts([30, 44, 52], [50, 44, 52], [50, 88, 52], [30, 88, 52])} fill="#120a07" stroke="#2e2118" />}
      </g>
      {!run.docs.includes('r1_diary') && <g data-o="diary" transform={onFloor(78)}><rect x="8" y="48" width="16" height="22" fill="#000" opacity=".4" transform="translate(3 2)" /><rect x="8" y="48" width="16" height="22" fill="#c98aa6" /><rect x="10" y="50" width="12" height="18" fill="#e6b7c9" /><path d="M16 56 l2 3 l-2 3 l-2 -3z" fill="#7a2a4a" /></g>}
      {run.docs.includes('r1_diary') && <g data-o="diary" transform={onFloor(78)}><rect x="8" y="48" width="16" height="22" fill="#000" opacity="0" /></g>}
      {/* 깔개(바닥 가운데) */}
      <g data-o="rug" transform={onFloor(0)}>
        <rect x="74" y="80" width="86" height="96" rx="6" fill="#4a1f2a" opacity=".9" />
        <rect x="80" y="86" width="74" height="84" rx="4" fill="none" stroke="#c49a6a" strokeWidth="2" strokeDasharray="5 3" opacity=".6" />
        {rug ? <path d="M134 80 h26 v30 q-18 4 -26 -30z" fill="#2d1219" /> : <path d="M140 80 h20 v20 q-12 2 -20 -20z" fill="#5a2733" />}
        <ellipse cx="110" cy="130" rx="14" ry="9" fill="#2a0505" opacity=".6" />
      </g>
      {rug && <Drag d="M150 90 q30 40 60 50 q30 10 40 40" o={0.7} />}
      {/* 침대(왼쪽 앞) */}
      <g data-o="bed">
        <Shadow u0={0} u1={62} v0={106} v1={182} du={12} dv={4} o={0.55} blur="r1blur" />
        <Box3 u0={0} u1={62} v0={106} v1={182} h={22} c="#2c221c" />
        <Box3 u0={2} u1={60} v0={108} v1={180} h={10} z={22} c={blanket ? '#bdb5a3' : '#4a3a5a'} lit="u" />
        {!blanket && <g transform={onFloor(32)}><path d="M4 126 q28 -6 54 6 v48 h-54z" fill="#5b476e" /><path d="M10 144 q22 8 42 0 M10 164 q22 8 42 0" stroke="#3a2c48" strokeWidth="2" fill="none" /><ellipse cx="32" cy="152" rx="14" ry="8" fill="#3b2b4a" /></g>}
        {blanket && <g transform={onFloor(32)}><Hand x={26} y={140} r={30} s={0.9} /><Hand x={42} y={158} r={-10} s={0.8} /><path d="M30 166 q6 8 2 14" stroke="#6e0a0a" strokeWidth="2.6" fill="none" /></g>}
        <g transform={onFloor(32)}><ellipse cx="30" cy="116" rx="20" ry="7" fill="#d8d2c4" /></g>
        <Box3 u0={0} u1={62} v0={102} v1={108} h={58} c="#2b2019" />
      </g>
      {/* 인형(의자 위) */}
      <g data-o="doll">
        <Shadow u0={102} u1={128} v0={118} v1={144} du={10} dv={4} o={0.5} blur="r1blur" />
        <Box3 u0={102} u1={128} v0={118} v1={144} h={22} c="#3b2a1d" />
        <Box3 u0={102} u1={106} v0={118} v1={144} h={34} z={22} c="#33241a" />
        {(() => { const [x, y] = P(116, 131, 22); return (
          <g transform={`translate(${x} ${y})`}>
            <ellipse cx="0" cy="-12" rx="13" ry="12" fill="#d9c7b6" /><ellipse cx="3" cy="-10" rx="9" ry="9" fill="#000" opacity=".12" />
            {bellyOpen ? <><path d="M-7 -12 q7 -6 14 0 q-7 8 -14 0" fill="#1a0505" /><circle cx="-3" cy="-11" r="1.6" fill="#eee" /><circle cx="3" cy="-12" r="1.3" fill="#eee" /></> : <path d="M-6 -16 l12 8 M-4 -8 l8 -8" stroke="#5e2020" strokeWidth="1" />}
            <circle cx="0" cy="-34" r="12" fill="#e6d6c6" /><circle cx="3" cy="-32" r="10" fill="#000" opacity=".08" />
            <path d="M-12 -37 q12 -14 24 0 q-2 -8 -12 -9 q-10 1 -12 9z" fill="#2a1a12" />
            <circle cx="-5" cy="-33" r="3.4" fill="#f4f0ea" /><circle cx="5" cy="-33" r="3.4" fill="#f4f0ea" />
            <circle cx={-5 + pdx} cy="-32.6" r="1.9" fill="#000" /><circle cx={5 + pdx} cy="-32.6" r="1.9" fill="#000" />
            <path d="M-5 -27 q5 3 10 0" stroke="#7a0a0a" strokeWidth="1.3" fill="none" /><path d="M-5 -29 q1 7 -1 12" stroke="#7a0a0a" strokeWidth="1.2" fill="none" opacity=".8" />
          </g>
        ); })()}
      </g>
      {/* 오르골(침대 옆 바닥) */}
      <g data-o="musicbox">
        <Shadow u0={76} u1={92} v0={164} v1={180} du={6} dv={2} o={0.5} />
        <Box3 u0={76} u1={92} v0={164} v1={180} h={10} c="#7a4a6a" />
        <g transform={onFloor(10)}><rect x="80" y="168" width="8" height="10" fill="#e8c8d8" opacity=".6" /></g>
      </g>
      {/* 장난감 상자 */}
      <g data-o="toybox">
        <Shadow u0={196} u1={238} v0={70} v1={112} du={10} dv={4} o={0.55} blur="r1blur" />
        <Box3 u0={196} u1={238} v0={70} v1={112} h={28} c="#5e3c2a"
          fu={({ w }) => <g>{[0, 1, 2].map((i) => <rect key={i} x={4 + i * (w / 3)} y="6" width={w / 3 - 6} height="14" fill={['#8a4a3a', '#4a6a3a', '#3a4a7a'][i]} opacity=".7" />)}</g>}
          fv={({ w }) => <path d={`M${w * 0.5} 0 q3 12 -1 22`} stroke="#5e0909" strokeWidth="2" fill="none" />} />
        {boxOpen ? <polygon points={pts([196, 70, 28], [196, 112, 28], [180, 112, 52], [180, 70, 52])} fill="#4a2e20" stroke="#0c0806" /> : <Box3 u0={194} u1={240} v0={68} v1={114} h={5} z={28} c="#6e4632" />}
      </g>
      {/* 바닥 문(지하로) */}
      <g data-o="hatch">
        <g transform={onFloor(0)}>
          <rect x="176" y="176" width="64" height="58" fill={exit ? '#020101' : '#2a1d14'} stroke="#0c0806" strokeWidth="2" />
          {!exit && <>{[0, 1, 2, 3].map((i) => <rect key={i} x={179 + i * 15} y="179" width="13" height="52" fill="#352418" />)}
            <path d="M180 184 q28 22 56 0 M180 226 q28 -18 56 0" stroke="#6d6860" strokeWidth="2.4" fill="none" strokeDasharray="4 2" /></>}
          {exit && <>{[0, 1, 2].map((i) => <rect key={i} x={186 + i * 6} y={186 + i * 12} width={44 - i * 12} height="6" fill="#1a120c" />)}</>}
        </g>
        {!exit && (() => { const [x, y] = P(208, 205); return <g transform={`translate(${x} ${y - 4})`}><path d="M-5 -1 v-5 a5 5 0 0 1 10 0 v5" fill="none" stroke="#8e8670" strokeWidth="2" /><rect x="-7" y="-1" width="14" height="11" rx="2" fill="#6d6450" /><circle cy="3" r="1.6" fill="#000" /></g>; })()}
      </g>
      {/* 핏자국(시간 따라 번짐)·끌린 자국 */}
      <Pool u={250} v={160} r={10} stage={stage} />
      <Pool u={60} v={270} r={8} stage={stage} />
      <Drag d="M40 300 q40 -30 90 -40 q40 -6 60 -40" o={0.4 + stage * 0.1} />
      <CrawlRoach path="M370 470 C 300 440, 260 470, 220 452 S 120 470, -20 440" dur={11} begin={3} s={0.9} reduce={reduce} />
      <CrawlRoach path="M380 300 C 330 290, 290 250, 250 240" dur={9} begin={8} s={0.7} reduce={reduce} />
      <Drip x={P(0, 60, 170)[0]} y={P(0, 60, 170)[1]} len={20} dur={5} reduce={reduce} />
      {stage >= 1 && <Drip x={300} y={110} len={16 + stage * 8} dur={6.5} delay={2} reduce={reduce} />}
      <Deco1 reduce={reduce} stage={stage} />
      <CreepShadow stage={stage} reduce={reduce} />
      {/* 시선 유도(2026-12-16): 바탕은 더 어둡게 누르고, 단서 물건 쪽에만 흐린 빛 웅덩이(윤곽·반짝임 없이 명암만) */}
      <Lighting id="r1L" lights={[{ x: wx, y: wy, r: 90, k: 1 }, { x: P(110, 110)[0], y: P(110, 110)[1], r: 100, k: 0.55 }, { x: 140, y: 80, r: 62, k: 0.6 }, { x: 250, y: 115, r: 56, k: 0.5 }, { x: 310, y: 230, r: 58, k: 0.45 }, { x: 140, y: 225, r: 58, k: 0.55 }, { x: 183, y: 414, r: 62, k: 0.5 }]} dark={0.36} flicker={9} reduce={reduce} />
    </svg>
  );
});

// ── 2방: 지하 병실(입체) ───────────────────────────────────────
// 빛: 천장 형광등 하나(깜빡임). 스위치를 내리면 형광등이 꺼지고 거울·필름만 희미하게 빛난다.
export const Room2 = memo(function Room2({ run, reduce, stage = 0 }) {
  const dark = fl(run, 'r2.dark'), cab = fl(run, 'r2.cabinet'), locker = fl(run, 'r2.locker'), exit = fl(run, 'r2.exit'), handle = fl(run, 'r2.handle'), film = fl(run, 'r2.film'), sheet = fl(run, 'r2.sheet'), cur = fl(run, 'r2.curtain');
  const lamp = P(90, 90, 230);
  return (
    <svg viewBox="0 0 360 480" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" style={{ display: 'block' }}>
      <defs>
        <pattern id="r2tL" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="skewY(-26.565)"><rect width="16" height="16" fill="#2c3a34" /><path d="M0 0 h16 M0 0 v16" stroke="#17201c" strokeWidth="1.2" /></pattern>
        <pattern id="r2tR" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="skewY(26.565)"><rect width="16" height="16" fill="#34443d" /><path d="M0 0 h16 M0 0 v16" stroke="#1b2520" strokeWidth="1.2" /></pattern>
        <pattern id="r2fl" width="24" height="24" patternUnits="userSpaceOnUse" patternTransform="matrix(1 0.5 -1 0.5 180 206)"><rect width="24" height="24" fill="#1f2622" /><rect width="12" height="12" fill="#2f3833" /><rect x="12" y="12" width="12" height="12" fill="#2f3833" /></pattern>
        <radialGradient id="r2cone" cx="50%" cy="0%" r="100%"><stop offset="0" stopColor="#e6fff0" stopOpacity=".28" /><stop offset="1" stopColor="#e6fff0" stopOpacity="0" /></radialGradient>
        <filter id="r2blur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3" /></filter>
      </defs>
      <Shell id="r2" wallL="url(#r2tL)" wallR="url(#r2tR)" floor="url(#r2fl)" base="#0d1310" />
      <Mold x={60} y={30} r={30} c="#1a2a1a" o={0.6} />
      <Mold x={320} y={40} r={22} c="#2a2414" o={0.45} />
      <g transform={onRight(196, 250)} opacity=".5"><path d="M0 0 q6 40 2 90 M30 0 q-4 30 4 70" stroke="#3a2a14" strokeWidth="5" fill="none" /></g>
      {/* 형광등(천장에 매달림) */}
      <line x1={lamp[0]} y1="-10" x2={lamp[0]} y2={lamp[1] - 4} stroke="#555" strokeWidth="1.5" />
      <rect x={lamp[0] - 46} y={lamp[1] - 4} width="92" height="8" rx="3" fill={dark ? '#2a2f2c' : '#effff4'} />
      {!dark && <polygon points={`${lamp[0] - 46},${lamp[1] + 4} ${lamp[0] + 46},${lamp[1] + 4} 360,420 0,420`} fill="url(#r2cone)">{!reduce && <animate attributeName="opacity" values="1;1;.2;1;1;.4;1" keyTimes="0;.6;.62;.64;.9;.91;1" dur="5.5s" repeatCount="indefinite" />}</polygon>}
      {/* 거울 + 세면대(왼쪽 벽) */}
      <g data-o="mirror">
        <g transform={onLeft(14, 214)}>
          <rect x="-3" y="-3" width="56" height="76" fill="#8a948f" />
          <rect width="50" height="70" fill={dark ? '#08100c' : '#58706a'} />
          {!dark && <path d="M6 64 L40 6" stroke="#b9cdc6" strokeWidth="2.5" opacity=".35" />}
          <path d="M10 10 l14 16 l-6 8 l16 22" stroke="#1f2a27" strokeWidth="1.2" fill="none" />
          {dark && <g fill="#9fe8b0" opacity=".9">{[0, 1, 2, 3, 4].map((i) => <rect key={i} x={4 + i * 9} y="30" width="6" height="6" rx="1.5" />)}</g>}
        </g>
        <Box3 u0={0} u1={26} v0={124} v1={162} h={62} c="#c9cfcc" />
        <g transform={onFloor(62)}><ellipse cx="12" cy="143" rx="9" ry="12" fill="#7d8480" /></g>
        <Drag d="M20 150 q20 10 24 30" o={0.6} />
      </g>
      {/* 엑스레이 라이트박스(왼쪽 벽) */}
      <g data-o="lightbox" transform={onLeft(78, 200)}>
        <rect x="-3" y="-3" width="50" height="54" fill="#5a625e" />
        <rect width="44" height="48" fill={dark ? '#bfe6ff' : '#e8f6ff'} opacity={dark ? 0.95 : 0.8} />
        {film && <g opacity=".88"><rect x="4" y="3" width="36" height="42" fill="#0b1320" /><ellipse cx="22" cy="16" rx="8" ry="7" fill="none" stroke="#cfe6ff" strokeWidth="1.6" /><path d="M22 23 v16 M17 28 q5 -3 10 0 M17 32 q5 -3 10 0 M17 36 q5 -3 10 0" stroke="#cfe6ff" strokeWidth="1.2" fill="none" /></g>}
      </g>
      {/* 사물함(왼쪽 벽에 붙은 철제 상자) */}
      <g data-o="locker">
        <Shadow u0={0} u1={30} v0={20} v1={62} du={10} dv={4} o={0.5} blur="r2blur" />
        <Box3 u0={0} u1={30} v0={20} v1={62} h={150} c="#4b5a62"
          fu={({ w }) => <g>{[0, 1, 2, 3, 4].map((i) => <rect key={i} x="8" y={10 + i * 5} width={w - 16} height="1.6" fill="#29333a" />)}
            {!locker && <g transform={`translate(${w / 2} 74)`}><circle r="7" fill="#2f3a40" stroke="#9aa6ad" strokeWidth="1.6" /><path d="M0 -4 v8 M-4 0 h8" stroke="#9aa6ad" strokeWidth="1.6" /></g>}
            {locker && <rect x="2" y="2" width={w - 4} height="146" fill="#0b0e10" />}
            <path d={`M6 100 q14 8 20 40`} stroke="#6e0a0a" strokeWidth="2.4" fill="none" opacity=".8" /></g>} />
        {locker && <polygon points={pts([30, 62, 150], [48, 70, 150], [48, 70, 0], [30, 62, 0])} fill="#33404a" stroke="#0c0806" />}
      </g>
      {/* 약 선반(오른쪽 벽) */}
      <g data-o="shelf" transform={onRight(194, 190)}>
        <rect y="40" width="62" height="5" fill="#6b6f6c" /><rect y="45" width="62" height="3" fill="#2a2e2c" />
        {['#d0a51a', '#b31b1b', '#2a4fb0', '#2c8a3c'].map((c, i) => (
          <g key={i} transform={`translate(${4 + i * 15} ${14 + (i % 2) * 3})`}>
            <rect x="2" y="-4" width="6" height="4" fill="#ddd" /><rect width="10" height={26 - (i % 2) * 3} rx="2.5" fill={c} opacity=".9" /><rect x="1.5" y="8" width="7" height="7" fill="#eee" opacity=".8" /><rect x="1" y="2" width="2" height="16" fill="#fff" opacity=".25" />
          </g>
        ))}
      </g>
      {/* 약장(오른쪽 벽 앞 상자) */}
      <g data-o="cabinet">
        <Shadow u0={14} u1={78} v0={0} v1={26} du={-4} dv={10} o={0.5} blur="r2blur" />
        <Box3 u0={14} u1={78} v0={0} v1={26} h={118} c="#cfd6d2" lit="v"
          fv={({ w }) => <g>
            <rect x="4" y="4" width={w - 8} height="70" fill={cab ? '#0f1513' : '#3f504a'} opacity=".95" />
            {!cab && <><rect x="8" y="38" width={w - 16} height="2" fill="#a9b1ad" opacity=".7" />{[0, 1, 2, 3].map((i) => <rect key={i} x={12 + i * (w - 24) / 4} y="22" width="6" height="16" rx="1.5" fill={['#b31b1b', '#2c8a3c', '#2a4fb0', '#d0a51a'][i]} opacity=".75" />)}
              <path d="M10 10 l14 46" stroke="#dfe" strokeWidth="1.6" opacity=".35" /><g transform={`translate(${w / 2} 78)`}><rect x="-11" y="0" width="22" height="13" rx="2" fill="#565c58" /><rect x="-8" y="3" width="16" height="6" fill="#e3e6dc" /></g>
              {[0, 1, 2, 3].map((i) => <circle key={i} cx={w / 2 - 9 + i * 6} cy="88" r="2.2" fill={['#b31b1b', '#2c8a3c', '#2a4fb0', '#d0a51a'][i]} />)}</>}
            {cab && !run.inv.includes('r2_film') && !film && <rect x={w * 0.26} y="18" width={w * 0.48} height="40" fill="#0b1320" stroke="#9fc4e8" />}
            <rect x="4" y="96" width={w - 8} height="16" fill="#a9b1ad" /><path d={`M${w / 2 - 6} 104 h12 M${w / 2} 98 v12`} stroke="#c41818" strokeWidth="3.4" />
            <path d={`M${w * 0.7} 96 q3 10 0 22`} stroke="#5e0909" strokeWidth="2" fill="none" />
          </g>} />
      </g>
      {/* 스위치 */}
      <g data-o="light" transform={onRight(262, 100)}><rect width="14" height="22" rx="2" fill="#d7dbd6" /><rect x="4.5" y={dark ? 11 : 4} width="5" height="7" rx="1.5" fill="#7d8480" /><circle cx="7" cy="19" r="1.4" fill="#9fffc0" opacity={dark ? 1 : 0.7} /></g>
      {/* 문(오른쪽 벽) */}
      <g data-o="door" transform={onRight(282, 150)}>
        <rect x="-4" y="-4" width="66" height="154" fill="#2a302d" />
        <rect width="58" height="150" fill={exit ? '#030303' : '#56605c'} />
        {!exit && <><rect x="6" y="10" width="46" height="50" fill="#47504c" /><rect x="6" y="70" width="46" height="74" fill="#47504c" />
          <rect x="9" y="14" width="18" height="12" fill="#1c2420" /><text x="18" y="23.5" fontSize="7" textAnchor="middle" fill="#7fe08f" fontFamily="monospace">444</text>
          <rect x="36" y="64" width="17" height="24" rx="2" fill="#1c1f1d" />{[0, 1, 2].map((r) => [0, 1, 2].map((c) => <rect key={`${r}${c}`} x={38.5 + c * 5} y={67 + r * 6} width="3.4" height="3.4" fill="#5c625e" />))}
          {handle ? <rect x="5" y="80" width="15" height="5" rx="2.5" fill="#b8bcb6" /> : <circle cx="11" cy="82" r="3" fill="#111" />}</>}
        <Hand x={22} y={112} r={-12} s={0.8} o={0.7} /><Hand x={40} y={130} r={6} s={0.75} o={0.6} />
      </g>
      <CrackEyes x={P(102, 0, 70)[0]} y={P(102, 0, 70)[1]} stage={stage} reduce={reduce} gap={5} />
      {/* 커튼(침대 옆 칸막이) */}
      <g data-o="curtain">
        <line x1={P(30, 146, 150)[0]} y1={P(36, 96, 150)[1]} x2={P(30, 206, 150)[0]} y2={P(36, 200, 150)[1]} stroke="#8a918d" strokeWidth="2.4" />
        {cur ? <polygon points={pts([30, 146, 148], [30, 166, 148], [30, 166, 4], [30, 146, 4])} fill="#8fa69a" stroke="#4e5e56" />
          : <g>
            <polygon points={pts([30, 146, 148], [30, 206, 148], [30, 206, 4], [30, 146, 4])} fill="#a7beb1" opacity=".95" />
            {[146, 156, 166, 176, 186, 196, 206].map((v) => <circle key={`k${v}`} cx={P(30, v, 149)[0]} cy={P(30, v, 149)[1]} r="1.8" fill="#d7dbd6" />)}
            {[156, 168, 180, 192].map((v) => <line key={v} x1={P(30, v, 146)[0]} y1={P(30, v, 146)[1]} x2={P(30, v, 6)[0]} y2={P(30, v, 6)[1]} stroke="#5f7568" strokeWidth="2.4" />)}
            {(() => { const [x, y] = P(30, 176, 90); return <path d={`M${x - 12} ${y + 14} q12 -26 24 0 v50 h-24z`} fill="#000" opacity=".18" />; })()}
            <Hand x={P(30, 190, 40)[0]} y={P(30, 190, 40)[1]} r={20} s={0.8} o={0.5} />
          </g>}
      </g>
      {/* 병상 */}
      <g data-o="bed">
        <Shadow u0={96} u1={186} v0={80} v1={120} du={12} dv={4} o={0.55} blur="r2blur" />
        {[[98, 82], [184, 82], [98, 118], [184, 118]].map(([u, v], i) => <line key={i} x1={P(u, v, 0)[0]} y1={P(u, v, 0)[1]} x2={P(u, v, 30)[0]} y2={P(u, v, 30)[1]} stroke="#7d8480" strokeWidth="2.4" />)}
        <Box3 u0={96} u1={186} v0={80} v1={120} h={10} z={30} c={sheet ? '#6e7672' : '#e2e6e0'} />
        <g transform={`${onFloor(40)} translate(26 10)`}>
          {sheet ? <><path d="M86 84 h50 M86 96 h40" stroke="#2c2c2c" strokeWidth="5" /><ellipse cx="116" cy="90" rx="26" ry="10" fill="#5e0909" opacity=".8" /></>
            : <><ellipse cx="110" cy="88" rx="30" ry="12" fill="#7a0b0b" opacity=".55" /><path d="M96 86 q30 -10 60 4 v20 h-60z" fill="#d9ddd6" opacity=".55" /></>}
          <ellipse cx="80" cy="90" rx="8" ry="14" fill="#f2f2ec" />
        </g>
        <Box3 u0={92} u1={98} v0={78} v1={122} h={44} c="#8a918d" />
        <path d={`M${P(166, 120, 40)[0]} ${P(140, 110, 40)[1]} q4 20 -2 40`} stroke="#6e0a0a" strokeWidth="2.6" fill="none" />
      </g>
      {/* 차트(침대 발치) */}
      {!run.docs.includes('r2_chart') && (() => { const [x, y] = P(190, 100, 56); return <g data-o="chart" transform={`translate(${x} ${y})`}><rect width="16" height="22" fill="#7b5a3a" transform="skewY(-26.565)" /><rect x="2" y="3" width="12" height="17" fill="#eef0e8" transform="skewY(-26.565)" /></g>; })()}
      {/* 명부(오른쪽 앞 책상) */}
      <g data-o="ledger">
        <Shadow u0={200} u1={236} v0={110} v1={146} du={10} dv={4} o={0.5} blur="r2blur" />
        {[[202, 112], [234, 112], [202, 144], [234, 144]].map(([u, v], i) => <line key={i} x1={P(u, v, 0)[0]} y1={P(u, v, 0)[1]} x2={P(u, v, 34)[0]} y2={P(u, v, 34)[1]} stroke="#3a2a1c" strokeWidth="3" />)}
        <Box3 u0={200} u1={236} v0={110} v1={146} h={5} z={34} c="#4a3a2a" />
        {!run.docs.includes('r2_ledger') && <Box3 u0={210} u1={224} v0={118} v1={136} h={5} z={39} c="#d8cdb0" />}
      </g>
      {/* 휠체어 */}
      <g data-o="wheelchair">
        {(() => { const [x, y] = P(176, 206); return (
          <g transform={`translate(${x} ${y})`}>
            {!reduce && <animateTransform attributeName="transform" type="translate" values={`${x} ${y};${x + 4} ${y + 2};${x} ${y}`} dur="9s" repeatCount="indefinite" />}
            <ellipse cx="0" cy="4" rx="34" ry="12" fill="#000" opacity=".45" />
            <ellipse cx="-14" cy="-18" rx="10" ry="22" fill="none" stroke="#7d8480" strokeWidth="3.5" />
            <ellipse cx="18" cy="-12" rx="10" ry="22" fill="none" stroke="#5d6460" strokeWidth="3.5" />
            <path d="M-20 -60 v30 l40 10 v-30" stroke="#7d8480" strokeWidth="3" fill="none" />
            <polygon points="-18,-30 22,-22 22,-30 -18,-38" fill="#2b2b2b" />
            <polygon points="-20,-62 -12,-60 -12,-34 -20,-36" fill="#2b2b2b" />
            <ellipse cx="4" cy="-40" rx="9" ry="7" fill="#d9c7b6" /><path d="M0 -42 h8" stroke="#000" strokeWidth="1.2" />
          </g>
        ); })()}
      </g>
      <Pool u={130} v={150} r={9} stage={stage} c="#3d0505" />
      <Drag d="M200 130 q-30 20 -40 50 q-10 30 -60 40" o={0.35 + stage * 0.1} />
      <CrawlRoach path="M380 300 C 300 330, 260 300, 200 320 S 60 300, -30 330" dur={10} begin={2} reduce={reduce} />
      <CrawlRoach path="M-20 470 C 60 450, 120 470, 200 460 S 330 470, 390 450" dur={12} begin={7} s={0.8} reduce={reduce} />
      <Drip x={P(0, 140, 70)[0]} y={P(0, 140, 70)[1]} len={18} dur={5} reduce={reduce} />
      {stage >= 1 && <Drip x={P(60, 0, 200)[0]} y={P(60, 0, 200)[1]} len={18 + stage * 8} dur={6} delay={1} reduce={reduce} />}
      <Deco2 reduce={reduce} stage={stage} />
      <CreepShadow stage={stage} reduce={reduce} />
      {!dark && <Lighting id="r2L" lights={[{ x: lamp[0], y: lamp[1] + 90, r: 130, k: 0.9 }, { x: 225, y: 70, r: 50, k: 0.6 }, { x: 222, y: 190, r: 58, k: 0.55 }, { x: 150, y: 150, r: 56, k: 0.5 }, { x: 310, y: 200, r: 60, k: 0.55 }, { x: 100, y: 75, r: 48, k: 0.5 }, { x: 278, y: 310, r: 40, k: 0.5 }]} dark={0.36} flicker={5.5} reduce={reduce} />}
      {dark && <Lighting id="r2D" lights={[{ ...xy(P(0, 141, 180)), r: 50, k: 0.9 }, { ...xy(P(0, 80, 200)), r: 50, k: 0.9 }]} dark={0.82} reduce={reduce} />}
      {dark && <g pointerEvents="none" transform={onLeft(14, 214)}><g fill="#9fe8b0" opacity=".9">{[0, 1, 2, 3, 4].map((i) => <rect key={i} x={4 + i * 9} y="30" width="6" height="6" rx="1.5" />)}</g></g>}
      {dark && <text x="186" y="40" fontSize="11" fill="#b9ffc8" opacity=".95" fontFamily="'Gamja Flower',cursive" textAnchor="middle" transform="rotate(-4 186 40)" style={{ filter: 'drop-shadow(0 0 3px #7dff9a)' }}>거울 속 아이는 늘 반대 손을 들어</text>}
      {dark && <g pointerEvents="none" transform={onLeft(78, 200)}><rect width="44" height="48" fill="#bfe6ff" opacity=".4" /></g>}
    </svg>
  );
});

// ── 3방: 의식의 방(입체) ───────────────────────────────────────
// 빛: 촛불을 켜기 전엔 문틈의 붉은빛과 바닥 오망성만 희미하게, 켜면 촛불 다섯 개가 방을 밝힌다(일렁임).
const CANDLE_AT = (i) => [44 + i * 24, 126 - i * 4];   // 왼→오 (u, v)
export const Room3 = memo(function Room3({ run, reduce, stage = 0 }) {
  const lit = fl(run, 'r3.candles'), clock = fl(run, 'r3.clock'), exit = fl(run, 'r3.exit');
  const cx = (u, v, z = 0) => xy(P(u, v, z));
  return (
    <svg viewBox="0 0 360 480" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" style={{ display: 'block' }}>
      <defs>
        <pattern id="r3sL" width="34" height="20" patternUnits="userSpaceOnUse" patternTransform="skewY(-26.565)"><rect width="34" height="20" fill="#3a2823" /><path d="M0 0 h34 M0 10 h34 M8 0 v10 M25 10 v10" stroke="#160d0b" strokeWidth="2" /><rect x="10" y="2" width="10" height="4" fill="#3a2824" opacity=".5" /></pattern>
        <pattern id="r3sR" width="34" height="20" patternUnits="userSpaceOnUse" patternTransform="skewY(26.565)"><rect width="34" height="20" fill="#42302a" /><path d="M0 0 h34 M0 10 h34 M8 0 v10 M25 10 v10" stroke="#140c0a" strokeWidth="2" /><rect x="12" y="12" width="9" height="4" fill="#40302a" opacity=".5" /></pattern>
        <pattern id="r3fl" width="30" height="30" patternUnits="userSpaceOnUse" patternTransform="matrix(1 0.5 -1 0.5 180 206)"><rect width="30" height="30" fill="#1c1310" /><path d="M0 0 h30 M0 0 v30" stroke="#0c0706" strokeWidth="2" /></pattern>
        <radialGradient id="r3glow" cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#ff9a4a" stopOpacity=".55" /><stop offset="1" stopColor="#ff5a1a" stopOpacity="0" /></radialGradient>
        <filter id="r3blur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3" /></filter>
      </defs>
      <Shell id="r3" wallL="url(#r3sL)" wallR="url(#r3sR)" floor="url(#r3fl)" base="#0b0605" />
      <Mold x={150} y={30} r={24} c="#1e2a14" o={0.5} />
      {/* 바닥 오망성 */}
      <g transform={onFloor(0)} opacity=".8">
        <circle cx="110" cy="110" r="66" fill="none" stroke="#6a0a0a" strokeWidth="4" />
        <path d="M110 44 L149 163 L48 90 L172 90 L71 163z" fill="none" stroke="#6a0a0a" strokeWidth="4" />
      </g>
      {/* 케이지 벽(왼쪽 벽) */}
      <g data-o="cages" transform={onLeft(8, 208)}>
        {Array.from({ length: 5 }, (_, r) => Array.from({ length: 5 }, (_, c) => (
          <g key={`${r}${c}`} transform={`translate(${c * 28} ${r * 32})`}>
            <rect width="26" height="30" fill="#090505" />
            {[0, 1, 2, 3, 4].map((k) => <rect key={k} x={k * 6} width="1.2" height="30" fill="#5a524c" />)}
            <rect width="26" height="2" fill="#5a524c" /><rect y="28" width="26" height="2" fill="#5a524c" />
            {(r * 5 + c) % 6 === 2 && <ellipse cx="13" cy="25" rx="7" ry="2.6" fill="#5e0909" />}
            {(r * 5 + c) % 7 === 3 && <g><circle cx="10" cy="22" r="1.6" fill="#d8cfb4" /><circle cx="15" cy="22" r="1.6" fill="#d8cfb4" /></g>}
          </g>
        )))}
        <g transform="translate(84 128)"><rect width="26" height="30" fill="#140404" /><path d="M0 0 l-10 8 v24 l10 -2z" fill="#5a524c" /><text x="13" y="19" fontSize="7" fill="#c22" textAnchor="middle" fontFamily="monospace">444</text></g>
      </g>
      {/* 444 문(오른쪽 벽) */}
      <g data-o="door" transform={onRight(196, 176)}>
        <path d="M-6 176 V34 a38 34 0 0 1 76 0 V176z" fill="#120a08" />
        <path d="M0 176 V36 a32 30 0 0 1 64 0 V176z" fill={exit ? '#fffbe8' : '#2a1d18'} />
        {!exit && <><path d="M32 6 V176" stroke="#0d0807" strokeWidth="2.5" />{[54, 98, 142].map((y) => <rect key={y} x="0" y={y} width="64" height="5" fill="#3d2a20" />)}
          {[0, 1, 2, 3].map((i) => <circle key={i} cx={12 + i * 13} cy="84" r="5" fill="#120a08" stroke="#6b4f2a" strokeWidth="1.6" />)}
          <circle cx="32" cy="116" r="7" fill="none" stroke="#6b4f2a" strokeWidth="3" />
          <text x="32" y="30" fontSize="12" textAnchor="middle" fill="#8a1010" fontFamily="serif">444</text>
          <path d="M2 174 h60" stroke="#ff3a1a" strokeWidth="2" opacity=".7">{!reduce && <animate attributeName="opacity" values=".3;.8;.3" dur="2.4s" repeatCount="indefinite" />}</path></>}
        {exit && !reduce && <rect width="64" height="176" fill="#fff" opacity=".6"><animate attributeName="opacity" values=".2;.9;.2" dur="1.2s" repeatCount="indefinite" /></rect>}
      </g>
      <CrackEyes x={P(32, 0, 6)[0] - 4} y={P(32, 0, 6)[1] - 2} stage={stage} reduce={reduce} gap={6} />
      {/* 피 글씨(오른쪽 벽) */}
      <g data-o="writing" transform={onRight(270, 210)}>
        <text x="20" y="28" fontSize="22" textAnchor="middle" fill="#a81212" fontFamily="'Gamja Flower',cursive">444</text>
        <text x="20" y="56" fontSize="11" textAnchor="middle" fill="#a81212" fontFamily="'Gamja Flower',cursive">다음은</text>
        <text x="20" y="72" fontSize="11" textAnchor="middle" fill="#a81212" fontFamily="'Gamja Flower',cursive">너야</text>
        <Drip x={10} y={32} len={18 + stage * 6} dur={4} reduce={reduce} /><Drip x={28} y={34} len={24 + stage * 6} dur={5.5} delay={1} reduce={reduce} /><Drip x={18} y={74} len={14} dur={6} delay={2} reduce={reduce} />
      </g>
      {/* 거미줄(오른쪽 벽 위) */}
      <g data-o="web" transform={onRight(306, 236)} stroke="#a8a8a0" strokeWidth=".8" fill="none" opacity=".75">
        <path d="M54 0 L0 36 M54 0 L18 42 M54 0 L40 44 M54 0 L0 12" />
        <path d="M42 8 q-8 6 -12 -2 M32 18 q-14 10 -22 -6 M22 28 q-16 12 -22 -6" />
        <g fill="#111" stroke="none"><circle cx="26" cy="22" r="3.6" /><path d="M22 22 l-6 -4 M22 24 l-6 4 M30 22 l6 -4 M30 24 l6 4" stroke="#111" strokeWidth="1" />{!reduce && <animateTransform attributeName="transform" type="translate" values="0 0;0 8;0 0" dur="7s" repeatCount="indefinite" />}</g>
      </g>
      {/* 괘종시계(오른쪽 벽 앞) */}
      <g data-o="clock">
        <Shadow u0={142} u1={168} v0={0} v1={20} du={-4} dv={10} o={0.5} blur="r3blur" />
        <Box3 u0={142} u1={168} v0={0} v1={20} h={150} c="#3a2418" lit="v"
          fv={({ w }) => (
            <g>
              <circle cx={w / 2} cy="26" r="11" fill="#d8cfb4" stroke="#6b4f2a" strokeWidth="2" />
              {Array.from({ length: 12 }, (_, i) => { const an = (i / 12) * Math.PI * 2; return <circle key={i} cx={w / 2 + Math.sin(an) * 8.5} cy={26 - Math.cos(an) * 8.5} r=".7" fill="#2a1a12" />; })}
              <path d={clock ? `M${w / 2} 26 L${w / 2 + 4} 23` : `M${w / 2} 26 L${w / 2 + 6} 28`} stroke="#1a0f0a" strokeWidth="1.8" strokeLinecap="round" />
              {clock && <path d={`M${w / 2} 26 L${w / 2 - 7} 22`} stroke="#1a0f0a" strokeWidth="1.2" strokeLinecap="round" />}
              <rect x="4" y="46" width={w - 8} height="96" fill={clock ? '#0b0605' : '#2a1a12'} stroke="#6b4f2a" strokeWidth="1.5" />
              {!clock && <><path d={`M${w / 2} 48 V110`} stroke="#8a7a5a" strokeWidth="1.5" /><circle cx={w / 2} cy="114" r="5" fill="#a8923a" /></>}
              {clock && !run.inv.includes('r3_ribbon') && <path d={`M${w / 2 - 5} 86 q5 -6 10 0 q-5 6 -10 0 M${w / 2} 86 l-4 16 M${w / 2} 86 l4 16`} stroke="#c22a4a" strokeWidth="2.6" fill="none" />}
            </g>
          )} />
      </g>
      {/* 제단 */}
      <g data-o="altar">
        <Shadow u0={70} u1={130} v0={56} v1={96} du={12} dv={4} o={0.6} blur="r3blur" />
        <Box3 u0={70} u1={130} v0={56} v1={96} h={34} c="#2c211c"
          fu={({ w }) => <g><path d={`M${w * 0.3} 0 q3 16 -1 30 M${w * 0.7} 0 q-3 12 1 30`} stroke="#6e0a0a" strokeWidth="2.4" fill="none" /></g>}
          fv={({ w }) => <path d={`M${w * 0.4} 0 q4 18 -2 32`} stroke="#6e0a0a" strokeWidth="2.4" fill="none" />} />
        <Box3 u0={66} u1={134} v0={52} v1={100} h={6} z={34} c="#3c2c24" />
        {(() => { const [x, y] = P(100, 76, 40); return <g transform={`translate(${x} ${y})`}><ellipse rx="16" ry={lit ? 10 : 3} fill="#000" /><circle cx="-8" cy="-9" r="2.4" fill="#8a0a0a" /><circle cx="8" cy="-9" r="2.4" fill="#8a0a0a" /></g>; })()}
        {(() => { const [x, y] = P(80, 62, 40); return <g transform={`translate(${x} ${y})`} fill="#d8cfb4"><circle cy="-6" r="7" /><rect x="-4" y="-1" width="8" height="5" rx="1" /><circle cx="-2.6" cy="-6" r="1.8" fill="#000" /><circle cx="2.6" cy="-6" r="1.8" fill="#000" /></g>; })()}
        {(() => { const [x, y] = P(124, 88, 40); return <g transform={`translate(${x} ${y})`}><rect x="-8" y="-6" width="16" height="7" rx="3" fill="#d8cfb4" />{[0, 1, 2].map((k) => <rect key={k} x={-6 + k * 5} y="-8" width="1.6" height="10" fill="#a89a80" />)}</g>; })()}
      </g>
      {/* 촛불 다섯 개 */}
      <g data-o="candles">
        {CANDLE_ORDER.map((c, i) => { const [u, v] = CANDLE_AT(i), [x, y] = P(u, v); return (
          <g key={c} transform={`translate(${x} ${y})`}>
            <ellipse cx="0" cy="2" rx="9" ry="4" fill="#000" opacity=".5" />
            <rect x="-5" y="-22" width="10" height="24" rx="2" fill={CANDLE_COLORS[c]} />
            <rect x="-5" y="-22" width="4" height="24" fill="#fff" opacity=".18" />
            <ellipse cx="0" cy="-22" rx="5" ry="2" fill={CANDLE_COLORS[c]} /><ellipse cx="0" cy="-22" rx="3" ry="1.2" fill="#000" opacity=".25" />
            <rect x="-.7" y="-28" width="1.4" height="6" fill="#111" />
            {lit && <g><ellipse cx="0" cy="-33" rx="3.6" ry="7" fill="#ffcf5a">{!reduce && <animate attributeName="ry" values="7;5;8;6;7" dur={`${0.7 + i * 0.11}s`} repeatCount="indefinite" />}</ellipse><ellipse cx="0" cy="-31" rx="1.8" ry="3.6" fill="#fff6d0" /></g>}
          </g>
        ); })}
      </g>
      {/* 의식서(독서대) */}
      <g data-o="book">
        {(() => { const [x, y] = P(200, 118); return (
          <g transform={`translate(${x} ${y})`}>
            <ellipse cx="0" cy="2" rx="16" ry="6" fill="#000" opacity=".5" />
            <rect x="-3" y="-44" width="6" height="46" fill="#2a1a12" /><rect x="-3" y="-44" width="2" height="46" fill="#4a3022" />
            <path d="M-22 -48 l22 -10 l22 10 l-22 10z" fill="#3a2418" stroke="#120a08" />
            {!run.docs.includes('r3_book') && <path d="M-18 -50 l18 -8 l18 8 l-18 8z" fill="#8a6a44" />}
          </g>
        ); })()}
      </g>
      {/* 현하의 인형 */}
      <g data-o="doll">
        {(() => { const [x, y] = P(24, 150); return (
          <g transform={`translate(${x} ${y})`}>
            <ellipse cx="0" cy="4" rx="20" ry="7" fill="#000" opacity=".5" />
            <ellipse cx="0" cy="-10" rx="16" ry="13" fill="#cbb9a8" /><ellipse cx="4" cy="-8" rx="10" ry="9" fill="#000" opacity=".1" />
            <circle cx="0" cy="-36" r="14" fill="#e6d6c6" /><path d="M-14 -40 q14 -18 28 0 q-2 -9 -14 -11 q-12 2 -14 11z" fill="#2a1a12" />
            <path d="M-7 -37 l4 4 M-3 -37 l-4 4 M3 -37 l4 4 M7 -37 l-4 4" stroke="#000" strokeWidth="1.4" />
            <path d="M-7 -27 q7 4 14 0" stroke="#7a0a0a" strokeWidth="1.4" fill="none" />
            <path d="M-12 -52 q-6 -8 2 -11 q6 3 4 9z M12 -52 q6 -8 -2 -11 q-6 3 -4 9z" fill="#c22a4a" />
            {!run.docs.includes('r3_dollnote') && <rect x="12" y="-8" width="10" height="7" fill="#d8c9a6" transform="rotate(-12 17 -4)" />}
          </g>
        ); })()}
      </g>
      {/* 구더기 웅덩이 */}
      <g data-o="pool" transform={onFloor(0)}>
        <ellipse cx="80" cy="206" rx="34" ry="26" fill="#2e0606" /><ellipse cx="80" cy="204" rx="27" ry="19" fill="#4a0a0a" />
        {Array.from({ length: 14 }, (_, i) => { const mx = 60 + (i * 37) % 42, my = 192 + (i * 13) % 26; return <ellipse key={i} cx={mx} cy={my} rx="3.4" ry="1.6" fill="#e8e0c8" transform={`rotate(${i * 40} ${mx} ${my})`}>{!reduce && <animate attributeName="rx" values="3.4;2.2;3.4" dur={`${0.6 + (i % 5) * 0.15}s`} repeatCount="indefinite" />}</ellipse>; })}
      </g>
      {/* 목걸이 더미 */}
      <g data-o="collars" transform={onFloor(0)}>
        <ellipse cx="216" cy="168" rx="30" ry="22" fill="#140c0a" />
        {Array.from({ length: 9 }, (_, i) => <ellipse key={i} cx={196 + (i * 23) % 44} cy={156 + (i * 7) % 24} rx="9" ry="6" fill="none" stroke={['#b31b1b', '#2a4fb0', '#d0a51a', '#6a3fc4'][i % 4]} strokeWidth="2.4" />)}
        {[[204, 162], [226, 174]].map(([x, y], i) => <g key={i}><circle cx={x} cy={y} r="6" fill="#d8cfb4" /><circle cx={x - 2} cy={y - 1} r="1.4" fill="#000" /><circle cx={x + 2} cy={y - 1} r="1.4" fill="#000" /></g>)}
      </g>
      <Pool u={150} v={40} r={8} stage={stage} />
      <Drag d="M20 80 q40 30 60 70 q10 30 50 40" o={0.35 + stage * 0.1} />
      <CrawlRoach path="M-20 330 C 60 360, 120 320, 200 340 S 330 320, 390 350" dur={13} begin={5} s={0.8} reduce={reduce} />
      <Deco3 reduce={reduce} stage={stage} lit={lit} />
      <CreepShadow stage={stage} reduce={reduce} />
      {lit && <g pointerEvents="none">{CANDLE_ORDER.map((c, i) => { const [u, v] = CANDLE_AT(i), p = cx(u, v, 30); return <circle key={c} cx={p.x} cy={p.y} r="60" fill="url(#r3glow)" />; })}</g>}
      <Lighting id="r3L" reduce={reduce} flicker={lit ? 3.2 : 0}
        lights={lit ? [...CANDLE_ORDER.map((c, i) => { const [u, v] = CANDLE_AT(i); return { ...cx(u, v, 20), r: 120, k: 0.75 }; }), { ...cx(30, 0, 10), r: 50, k: 0.5 }]
          : [{ ...cx(32, 0, 10), r: 90, k: 0.8 }, { ...cx(110, 110), r: 170, k: 0.7 }, { ...cx(0, 60, 120), r: 90, k: 0.4 }]}
        dark={lit ? 0.32 : 0.38} tint={lit ? '#120400' : '#000'} />
    </svg>
  );
});
