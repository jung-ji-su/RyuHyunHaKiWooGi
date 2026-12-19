// 공포 테마 확대 화면 그림 부품(2026-12-15) — 평면 도형 대신 부피가 보이게: 윗면·앞면·옆면 명암, 바닥 그림자, 나뭇결·녹·때 질감, 닳은 모서리.
// 빛은 늘 왼쪽 위에서 온다(윗면 밝게, 앞면 위→아래로 어둡게, 오른쪽 옆면 어둡게). 깊이는 오른쪽 위로 비스듬히(DX, DY).
// 누를 물건을 따로 밝히거나 테두리를 두르지 않는다(단서가 티 나지 않게) — 모든 물건에 같은 명암을 준다.
// 크기·위치는 SVG 좌표로 직접(transform: scale 안 씀 — iOS 전례). 무늬는 <ZDefs />의 패턴을 url(#zk-…)로 덧칠한다.
import { shade, DX, DY, cylId, ballId } from './iso';

// 원기둥 명암(왼쪽 밝은 띠 → 오른쪽 어둡게)
export const CylGrad = ({ c, o = 1 }) => (
  <linearGradient id={cylId(c)} x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stopColor={shade(c, 0.42)} stopOpacity={o} /><stop offset=".18" stopColor={shade(c, 0.95)} stopOpacity={o} />
    <stop offset=".3" stopColor={shade(c, 1.45)} stopOpacity={o} /><stop offset=".42" stopColor={shade(c, 1.05)} stopOpacity={o} />
    <stop offset=".78" stopColor={shade(c, 0.7)} stopOpacity={o} /><stop offset="1" stopColor={shade(c, 0.32)} stopOpacity={o} />
  </linearGradient>
);
// 공 모양 명암(왼쪽 위가 밝음)
export const BallGrad = ({ c }) => (
  <radialGradient id={ballId(c)} cx=".36" cy=".32" r=".78">
    <stop offset="0" stopColor={shade(c, 1.4)} /><stop offset=".45" stopColor={c} /><stop offset="1" stopColor={shade(c, 0.4)} />
  </radialGradient>
);
// 그라데이션 정의 묶음(쓰는 색만): <Grads cyl={['#…']} ball={['#…']} />
export const Grads = ({ cyl = [], ball = [] }) => <defs>{cyl.map((c) => <CylGrad key={`c${c}`} c={c} />)}{ball.map((c) => <BallGrad key={`b${c}`} c={c} />)}</defs>;

// 공용 패턴·명암(확대 화면마다 한 번)
export function ZDefs() {
  return (
    <defs>
      {/* 앞면 빛: 위는 살짝 밝게, 아래는 어둡게 */}
      <linearGradient id="zk-lv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".16" /><stop offset=".35" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".5" /></linearGradient>
      {/* 앞면 빛: 왼쪽 밝게 → 오른쪽 어둡게 */}
      <linearGradient id="zk-lh" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff" stopOpacity=".1" /><stop offset=".5" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".32" /></linearGradient>
      {/* 윗면: 앞쪽 밝게, 안쪽 어둡게 */}
      <linearGradient id="zk-top" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#fff" stopOpacity=".12" /><stop offset="1" stopColor="#000" stopOpacity=".28" /></linearGradient>
      {/* 옆면: 앞 모서리에서 멀어질수록 어둡게 */}
      <linearGradient id="zk-side" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#000" stopOpacity=".05" /><stop offset="1" stopColor="#000" stopOpacity=".45" /></linearGradient>
      {/* 안쪽(구멍·서랍 속): 위 가장자리가 가장 어둡다 */}
      <linearGradient id="zk-in" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity=".85" /><stop offset=".5" stopColor="#000" stopOpacity=".35" /><stop offset="1" stopColor="#000" stopOpacity=".1" /></linearGradient>
      {/* 배경(벽·바닥)이 가장자리에서 어둠 속으로 사라지게 */}
      <radialGradient id="zk-fadeg" cx=".5" cy=".48" r=".5"><stop offset=".38" stopColor="#fff" /><stop offset="1" stopColor="#000" /></radialGradient>
      <mask id="zk-fade" maskUnits="userSpaceOnUse" x="-40" y="-40" width="380" height="340"><rect x="-40" y="-40" width="380" height="340" fill="url(#zk-fadeg)" /></mask>
      {/* 바닥 그림자 */}
      <radialGradient id="zk-sh"><stop offset="0" stopColor="#000" stopOpacity=".85" /><stop offset=".6" stopColor="#000" stopOpacity=".45" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
      {/* 유리 반사 */}
      <linearGradient id="zk-glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".22" /><stop offset=".3" stopColor="#fff" stopOpacity=".04" /><stop offset=".55" stopColor="#fff" stopOpacity="0" /><stop offset=".62" stopColor="#fff" stopOpacity=".1" /><stop offset=".7" stopColor="#fff" stopOpacity="0" /></linearGradient>
      {/* 금속 */}
      <linearGradient id="zk-metal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".35" /><stop offset=".45" stopColor="#fff" stopOpacity="0" /><stop offset=".55" stopColor="#000" stopOpacity=".15" /><stop offset="1" stopColor="#000" stopOpacity=".45" /></linearGradient>
      {/* 쇠막대(세로) — 막대마다 가운데 빛 */}
      <linearGradient id="zk-bar" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#2a2622" /><stop offset=".35" stopColor="#bcb6aa" /><stop offset=".7" stopColor="#625d56" /><stop offset="1" stopColor="#24201c" /></linearGradient>
      <linearGradient id="zk-barh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#bcb6aa" /><stop offset=".5" stopColor="#6a655e" /><stop offset="1" stopColor="#24201c" /></linearGradient>
      {/* 가장자리 어둡게(종이·천) */}
      <radialGradient id="zk-vig" cx=".45" cy=".4" r=".75"><stop offset=".55" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#3a2410" stopOpacity=".45" /></radialGradient>
      {/* 나뭇결 */}
      <pattern id="zk-wood" width="90" height="26" patternUnits="userSpaceOnUse">
        <path d="M0 4 q22 -3 45 1 t45 -1 M0 11 q30 3 60 -1 t30 2 M0 18 q18 -2 40 1 t50 -2 M0 23 q40 2 90 -1" stroke="#000" strokeOpacity=".22" strokeWidth=".9" fill="none" />
        <path d="M0 7 q25 2 50 -1 t40 1 M0 15 q35 -2 90 1" stroke="#fff" strokeOpacity=".06" strokeWidth=".8" fill="none" />
        <ellipse cx="62" cy="13" rx="5" ry="2.2" fill="none" stroke="#000" strokeOpacity=".3" strokeWidth=".9" /><ellipse cx="62" cy="13" rx="1.6" ry=".8" fill="#000" fillOpacity=".35" />
      </pattern>
      {/* 세로 나뭇결(문·판자) */}
      <pattern id="zk-woodv" width="26" height="90" patternUnits="userSpaceOnUse">
        <path d="M4 0 q-3 22 1 45 t-1 45 M11 0 q3 30 -1 60 t2 30 M18 0 q-2 18 1 40 t-2 50 M23 0 q2 40 -1 90" stroke="#000" strokeOpacity=".22" strokeWidth=".9" fill="none" />
        <path d="M7 0 q2 25 -1 50 t1 40" stroke="#fff" strokeOpacity=".06" strokeWidth=".8" fill="none" />
      </pattern>
      {/* 때·얼룩 점 */}
      <pattern id="zk-grime" width="47" height="41" patternUnits="userSpaceOnUse">
        {[[4, 6, 1.4, 0.3], [19, 3, 0.8, 0.25], [33, 12, 1.8, 0.18], [9, 22, 0.9, 0.3], [27, 28, 1.2, 0.22], [41, 33, 0.7, 0.3], [14, 36, 2.2, 0.12], [38, 4, 1, 0.2], [24, 17, 0.6, 0.35], [2, 31, 1.1, 0.2]].map(([x, y, r, o], i) => <circle key={i} cx={x} cy={y} r={r} fill="#000" fillOpacity={o} />)}
        <path d="M30 20 l6 3 M6 14 l3 4" stroke="#000" strokeOpacity=".2" strokeWidth=".6" />
      </pattern>
      {/* 긁힌 금속 */}
      <pattern id="zk-brush" width="60" height="9" patternUnits="userSpaceOnUse">
        <path d="M0 2 h40 M10 5 h50 M0 7.5 h22 M30 8 h20" stroke="#fff" strokeOpacity=".07" strokeWidth=".6" /><path d="M5 3.5 h30 M40 6.5 h18" stroke="#000" strokeOpacity=".1" strokeWidth=".6" />
      </pattern>
      {/* 천 결 */}
      <pattern id="zk-cloth" width="6" height="6" patternUnits="userSpaceOnUse">
        <path d="M0 1.5 h6 M1.5 0 v6" stroke="#000" strokeOpacity=".12" strokeWidth=".7" /><path d="M0 4.5 h6 M4.5 0 v6" stroke="#fff" strokeOpacity=".05" strokeWidth=".7" />
      </pattern>
      {/* 종이 결 */}
      <pattern id="zk-paper" width="30" height="30" patternUnits="userSpaceOnUse">
        {[[3, 4], [17, 9], [25, 21], [8, 26], [21, 2], [12, 16]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r=".7" fill="#5a4020" fillOpacity=".25" />)}
        <path d="M2 12 q6 -2 12 1 M16 27 q5 2 11 0" stroke="#5a4020" strokeOpacity=".1" strokeWidth=".6" fill="none" />
      </pattern>
      {/* 녹 */}
      <pattern id="zk-rust" width="40" height="34" patternUnits="userSpaceOnUse">
        {[[5, 5, 2.6], [22, 9, 1.5], [33, 24, 3], [12, 26, 1.8], [28, 3, 1], [3, 18, 1.2]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="#6a3010" fillOpacity=".35" />)}
      </pattern>
    </defs>
  );
}

// 바닥 접지 그림자
export const Ground = ({ cx, cy, rx, ry, o = 0.8 }) => <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="url(#zk-sh)" opacity={o} pointerEvents="none" />;

// 입체 상자: 앞면(x, y, w, h) + 윗면 + 오른쪽 옆면. c = 기본색, tex = 앞면 무늬(wood·woodv·brush·cloth·rust·none)
//   noTop/noSide로 안 보이는 면을 뺀다. children = 앞면 위 그림(같은 좌표계).
export function Box3({ x, y, w, h, d = 18, c, tex = 'wood', topTex, noTop, noSide, wear = true, edge, children, grime = true }) {
  const dx = d * DX, dy = d * DY;
  const ln = edge ?? shade(c, 0.35);
  const top = `M${x} ${y} L${x + dx} ${y - dy} L${x + w + dx} ${y - dy} L${x + w} ${y}z`;
  const side = `M${x + w} ${y} L${x + w + dx} ${y - dy} L${x + w + dx} ${y + h - dy} L${x + w} ${y + h}z`;
  return (
    <g>
      {!noSide && <g><path d={side} fill={shade(c, 0.58)} /><path d={side} fill="url(#zk-side)" />{tex !== 'none' && <path d={side} fill={`url(#zk-${tex === 'wood' ? 'woodv' : tex})`} opacity=".7" />}<path d={side} fill="none" stroke={ln} strokeWidth="1" strokeLinejoin="round" /></g>}
      {!noTop && <g><path d={top} fill={shade(c, 1.22)} /><path d={top} fill="url(#zk-top)" />{(topTex ?? tex) !== 'none' && <path d={top} fill={`url(#zk-${topTex ?? tex})`} opacity=".8" />}<path d={top} fill="none" stroke={ln} strokeWidth="1" strokeLinejoin="round" /></g>}
      <rect x={x} y={y} width={w} height={h} fill={c} />
      {tex !== 'none' && <rect x={x} y={y} width={w} height={h} fill={`url(#zk-${tex})`} />}
      {grime && <rect x={x} y={y} width={w} height={h} fill="url(#zk-grime)" />}
      <rect x={x} y={y} width={w} height={h} fill="url(#zk-lv)" />
      <rect x={x} y={y} width={w} height={h} fill="url(#zk-lh)" />
      <rect x={x} y={y} width={w} height={h} fill="none" stroke={ln} strokeWidth="1" />
      {wear && <Wear x={x} y={y} w={w} h={h} c={c} />}
      {children}
    </g>
  );
}
// 닳은 모서리: 위 모서리 빛 받은 선, 이 빠진 귀퉁이, 긁힌 자국
export function Wear({ x, y, w, h, c }) {
  const lite = shade(c, 1.6), dark = shade(c, 0.3);
  return (
    <g pointerEvents="none">
      <path d={`M${x + 1} ${y + 1} H${x + w * 0.42} M${x + w * 0.5} ${y + 1} H${x + w - 2}`} stroke={lite} strokeOpacity=".45" strokeWidth="1.2" />
      <path d={`M${x + 1} ${y + 2} V${y + h * 0.55}`} stroke={lite} strokeOpacity=".2" strokeWidth="1" />
      <path d={`M${x} ${y + 5} l4 -5 h-4z M${x + w} ${y + h - 7} l-5 7 h5z`} fill={dark} />
      <path d={`M${x + w * 0.18} ${y + h * 0.3} l${w * 0.08} ${h * 0.05} M${x + w * 0.7} ${y + h * 0.62} l${w * 0.1} -${h * 0.04} M${x + w * 0.4} ${y + h * 0.82} l${w * 0.05} ${h * 0.06}`} stroke={lite} strokeOpacity=".22" strokeWidth=".8" />
      <rect x={x} y={y + h - 3} width={w} height="3" fill="#000" opacity=".35" />
    </g>
  );
}
// 패인 칸(서랍 입구·구멍 등): 안쪽 어둡게 + 아래 턱에 빛
export function Recess({ x, y, w, h, c = '#0b0806', rx = 0 }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={rx} fill={c} />
      <rect x={x} y={y} width={w} height={h} rx={rx} fill="url(#zk-in)" />
      <path d={`M${x + rx} ${y + h} H${x + w - rx}`} stroke="#fff" strokeOpacity=".14" strokeWidth="1.2" />
      <path d={`M${x} ${y + h - rx} V${y + rx}`} stroke="#000" strokeOpacity=".6" strokeWidth="2" />
    </g>
  );
}
// 손잡이(둥근 막대, 금속)
export const Knob = ({ x, y, w = 40, h = 10, c = '#8a7a5a' }) => (
  <g>
    <rect x={x + 2} y={y + 4} width={w} height={h} rx={h / 2} fill="#000" opacity=".45" />
    <rect x={x} y={y} width={w} height={h} rx={h / 2} fill={c} />
    <rect x={x} y={y} width={w} height={h} rx={h / 2} fill="url(#zk-metal)" />
    <rect x={x + 3} y={y + 1.6} width={w - 10} height="1.6" rx=".8" fill="#fff" opacity=".35" />
  </g>
);
// 흐르는 피(굵기 변하는 줄 + 끝에 방울)
export const Drip = ({ x, y, len = 30, w = 4, c = '#6e0a0a', bend = 3 }) => (
  <g pointerEvents="none" opacity=".7">
    <path d={`M${x - w / 2} ${y} q${bend} ${len * 0.5} ${-bend * 0.3 + w * 0.15} ${len} h${w * 0.7} q${-bend * 0.4} ${-len * 0.5} ${bend * 0.2 + w * 0.15} ${-len}z`} fill={c} />
    <ellipse cx={x + w * 0.1} cy={y + len + w * 0.4} rx={w * 0.62} ry={w * 0.8} fill={c} />
    <ellipse cx={x - w * 0.1} cy={y + len + w * 0.1} rx={w * 0.18} ry={w * 0.26} fill="#fff" opacity=".25" />
  </g>
);
// 말라붙은 피 얼룩(번진 가장자리)
export const Stain = ({ x, y, r = 20, c = '#5a0707', o = 0.85 }) => (
  <g opacity={o * 0.65} pointerEvents="none">
    <ellipse cx={x} cy={y} rx={r} ry={r * 0.62} fill={c} />
    <ellipse cx={x + r * 0.7} cy={y - r * 0.3} rx={r * 0.34} ry={r * 0.24} fill={c} />
    <ellipse cx={x - r * 0.8} cy={y + r * 0.22} rx={r * 0.24} ry={r * 0.16} fill={c} />
    <circle cx={x + r * 1.15} cy={y + r * 0.3} r={r * 0.09} fill={c} /><circle cx={x - r * 1.1} cy={y - r * 0.35} r={r * 0.07} fill={c} />
    <ellipse cx={x - r * 0.25} cy={y - r * 0.2} rx={r * 0.5} ry={r * 0.22} fill="#000" opacity=".3" />
    <ellipse cx={x - r * 0.35} cy={y - r * 0.28} rx={r * 0.2} ry={r * 0.07} fill="#fff" opacity=".1" />
  </g>
);
// 종이 한 장(살짝 휘고, 결·누런 가장자리·그림자)
export function Sheet({ x, y, w, h, c = '#e3dcc8', rot = 0, children, fold = true }) {
  const cx = x + w / 2, cy = y + h / 2;
  return (
    <g transform={`rotate(${rot} ${cx} ${cy})`}>
      <rect x={x + 3} y={y + 5} width={w} height={h} fill="#000" opacity=".45" />
      <path d={`M${x} ${y} H${x + w} V${y + h} Q${x + w * 0.5} ${y + h - 3} ${x} ${y + h}z`} fill={c} />
      <path d={`M${x} ${y} H${x + w} V${y + h} Q${x + w * 0.5} ${y + h - 3} ${x} ${y + h}z`} fill="url(#zk-paper)" />
      <path d={`M${x} ${y} H${x + w} V${y + h} Q${x + w * 0.5} ${y + h - 3} ${x} ${y + h}z`} fill="url(#zk-vig)" />
      {fold && <path d={`M${x + w * 0.5} ${y} V${y + h - 2}`} stroke="#000" strokeOpacity=".08" strokeWidth="1.4" />}
      {children}
    </g>
  );
}
